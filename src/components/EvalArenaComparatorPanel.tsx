import React, { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CheckCircle2,
  FileUp,
  Play,
  Scale,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  EVAL_ARENA_PRESETS,
  SAMPLE_OFFLINE_BENCHMARK_JSONL,
  SEED_EXPERIMENT_PROFILES,
  buildUaiOutcomeFromArenaRun,
  compareExperiments,
  parseOfflineBenchmarkJsonl,
  scoreEvalArenaResponse,
  type EvalArenaRunRecord,
  type EvalEndpointKind,
} from '../engine/evalArena';
import type { OutcomeSubmission } from '../engine/uai';

export interface EvalArenaComparatorPanelProps {
  onPushOutcomeToUai?: (outcome: OutcomeSubmission) => void;
  onNavigateToUai?: () => void;
}

export const EvalArenaComparatorPanel: React.FC<EvalArenaComparatorPanelProps> = ({
  onPushOutcomeToUai,
  onNavigateToUai,
}) => {
  const [endpointKind, setEndpointKind] = useState<EvalEndpointKind>('deterministic_ref');
  const [localEndpointUrl, setLocalEndpointUrl] = useState('http://127.0.0.1:8000/v1/chat/completions');
  const [localModelId, setLocalModelId] = useState('gemma3-12b-en-code-int4');
  const [selectedPresetId, setSelectedPresetId] = useState(EVAL_ARENA_PRESETS[0].id);
  const [customPrompt, setCustomPrompt] = useState(EVAL_ARENA_PRESETS[0].prompt);
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [runs, setRuns] = useState<EvalArenaRunRecord[]>([]);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Side-by-side comparator state
  const [profileAId, setProfileAId] = useState(SEED_EXPERIMENT_PROFILES[0].id);
  const [profileBId, setProfileBId] = useState(SEED_EXPERIMENT_PROFILES[1].id);

  const selectedPreset = useMemo(
    () => EVAL_ARENA_PRESETS.find((p) => p.id === selectedPresetId) ?? EVAL_ARENA_PRESETS[0],
    [selectedPresetId]
  );

  const profileA = useMemo(
    () => SEED_EXPERIMENT_PROFILES.find((p) => p.id === profileAId) ?? SEED_EXPERIMENT_PROFILES[0],
    [profileAId]
  );
  const profileB = useMemo(
    () => SEED_EXPERIMENT_PROFILES.find((p) => p.id === profileBId) ?? SEED_EXPERIMENT_PROFILES[1],
    [profileBId]
  );
  const comparison = useMemo(() => compareExperiments(profileA, profileB), [profileA, profileB]);

  const compareChartData = useMemo(
    () => [
      { metric: 'Pass Rate %', A: profileA.passRatePct, B: profileB.passRatePct },
      { metric: 'Wilson 95% LB %', A: profileA.wilsonLowerPct, B: profileB.wilsonLowerPct },
      { metric: 'Decode tok/s', A: profileA.tokensPerSec, B: profileB.tokensPerSec },
      { metric: 'Peak RAM (GB)', A: profileA.peakRamGb, B: profileB.peakRamGb },
    ],
    [profileA, profileB]
  );

  const handleSelectPreset = (id: string) => {
    setSelectedPresetId(id);
    const next = EVAL_ARENA_PRESETS.find((p) => p.id === id);
    if (next) setCustomPrompt(next.prompt);
  };

  const handleExecuteEval = async () => {
    setIsRunning(true);
    setRunError(null);
    const startMs = performance.now();

    try {
      if (endpointKind === 'deterministic_ref') {
        const latencyMs = Math.max(42, Math.round(performance.now() - startMs + 165));
        const record = scoreEvalArenaResponse({
          endpointKind: 'deterministic_ref',
          endpointLabel: 'Deterministic English+Code Verifier',
          modelId: 'gemma3-12b-en-code-ref',
          tier: 'local_rtx5070_12b',
          mode: selectedPreset.mode,
          language: selectedPreset.language,
          taskTag: selectedPreset.taskTag,
          prompt: customPrompt,
          response: selectedPreset.referenceResponse,
          latencyMs,
          tokensPerSec: 118.4,
        });
        setRuns((prev) => [record, ...prev]);
        return;
      }

      if (endpointKind === 'local_openai_compat') {
        // Strictly browser-direct fetch (never proxied through Express server.ts to prevent SSRF)
        const parsedUrl = new URL(localEndpointUrl.trim());
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('Endpoint URL must start with http:// or https://');
        }
        const res = await fetch(parsedUrl.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: localModelId.trim() || 'local-model',
            messages: [
              {
                role: 'system',
                content:
                  'Respond strictly in English and valid programming code only. Do not include non-English text.',
              },
              { role: 'user', content: customPrompt },
            ],
            temperature: 0.2,
            max_tokens: 768,
          }),
        });
        if (!res.ok) throw new Error(`Local OpenAI server returned HTTP ${res.status}`);
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          model?: string;
        };
        const text = data.choices?.[0]?.message?.content ?? '';
        const latencyMs = Math.max(1, Math.round(performance.now() - startMs));
        const record = scoreEvalArenaResponse({
          endpointKind: 'local_openai_compat',
          endpointLabel: `Local OpenAI (${parsedUrl.host})`,
          modelId: data.model || localModelId.trim() || 'local-openai',
          tier: 'local_openai_compat',
          mode: selectedPreset.mode,
          language: selectedPreset.language,
          taskTag: selectedPreset.taskTag,
          prompt: customPrompt,
          response: text,
          latencyMs,
        });
        setRuns((prev) => [record, ...prev]);
        return;
      }

      if (endpointKind === 'server_gemini') {
        const res = await fetch('/api/eval/run-gemini', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: customPrompt,
            mode: selectedPreset.mode,
            language: selectedPreset.language,
          }),
        });
        const data = (await res.json()) as {
          response?: string;
          model?: string;
          latencyMs?: number;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || `Server Gemini eval failed with HTTP ${res.status}`);
        }
        const record = scoreEvalArenaResponse({
          endpointKind: 'server_gemini',
          endpointLabel: 'Server Gemini API',
          modelId: data.model || 'gemini-4-hydrogen',
          tier: 'server_gemini_api',
          mode: selectedPreset.mode,
          language: selectedPreset.language,
          taskTag: selectedPreset.taskTag,
          prompt: customPrompt,
          response: data.response || '',
          latencyMs: data.latencyMs ?? Math.round(performance.now() - startMs),
        });
        setRuns((prev) => [record, ...prev]);
        return;
      }

      // offline_jsonl
      const parsed = parseOfflineBenchmarkJsonl(SAMPLE_OFFLINE_BENCHMARK_JSONL, 'sample_en_code_bench.jsonl');
      setOfflineNotice(parsed.summary);
      setRuns((prev) => [...parsed.runs, ...prev]);
    } catch (err) {
      setRunError(
        err instanceof Error
          ? err.message
          : 'Evaluation request failed. Verify the selected endpoint is reachable.'
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleUploadJsonl = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseOfflineBenchmarkJsonl(text, file.name);
      setOfflineNotice(parsed.summary);
      setRuns((prev) => [...parsed.runs, ...prev]);
    } catch {
      setRunError(`Could not parse ${file.name} as JSONL.`);
    } finally {
      e.target.value = '';
    }
  };

  const handlePushRun = (run: EvalArenaRunRecord) => {
    if (!onPushOutcomeToUai) return;
    const submission = buildUaiOutcomeFromArenaRun(run);
    onPushOutcomeToUai(submission);
    setRuns((prev) =>
      prev.map((r) => (r.runId === run.runId ? { ...r, pushedToUaiWal: true } : r))
    );
  };

  return (
    <div data-testid="eval-arena-comparator" className="space-y-6">
      {/* Live Model Eval Arena */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Live Model Eval Arena → UAI-1 SQLite WAL Ledger
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Test Deterministic Reference, Local OpenAI-Compatible endpoints (direct browser fetch to vLLM / MLX / GGUF), Server Gemini API, or Offline JSONL batches under strict English+Code gates and push signed outcomes to UAI-1.
            </p>
          </div>
          {onNavigateToUai && (
            <button
              type="button"
              onClick={onNavigateToUai}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Inspect UAI-1 WAL</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Endpoint Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Evaluation Target Endpoint
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'deterministic_ref', label: 'Deterministic Ref' },
                  { id: 'local_openai_compat', label: 'Local OpenAI (Browser)' },
                  { id: 'server_gemini', label: 'Server Gemini API' },
                  { id: 'offline_jsonl', label: 'Offline JSONL Batch' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`arena-endpoint-${opt.id}`}
                  onClick={() => {
                    setEndpointKind(opt.id);
                    setRunError(null);
                  }}
                  className={`px-2.5 py-2 text-xs font-medium rounded-md border text-left transition-colors ${
                    endpointKind === opt.id
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {endpointKind === 'local_openai_compat' && (
              <div className="space-y-2 p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div>
                  <label className="block text-[11px] font-mono text-slate-500 mb-1">
                    Local OpenAI URL (Browser Direct Fetch — Zero Server Proxy)
                  </label>
                  <input
                    type="url"
                    value={localEndpointUrl}
                    onChange={(e) => setLocalEndpointUrl(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-slate-500 mb-1">Model ID</label>
                  <input
                    type="text"
                    value={localModelId}
                    onChange={(e) => setLocalModelId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {endpointKind === 'offline_jsonl' && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jsonl,.txt,.json"
                  onChange={handleUploadJsonl}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Upload JSONL</span>
                </button>
                <span className="text-[11px] text-slate-500">
                  Or click Run Eval to score the built-in 3-row English+Code benchmark suite.
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Benchmark Prompt ({selectedPreset.language} · {selectedPreset.taskTag})
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {EVAL_ARENA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${
                      selectedPresetId === preset.id
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {preset.title}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-500">
                Gate: Strict English-only + balanced code syntax verification
              </span>
              <button
                type="button"
                data-testid="arena-run-eval-btn"
                disabled={isRunning}
                onClick={() => void handleExecuteEval()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isRunning ? 'Evaluating...' : 'Run Eval & Verify'}</span>
              </button>
            </div>
          </div>
        </div>

        {runError && (
          <div className="px-3 py-2 rounded-md border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs font-mono text-rose-700 dark:text-rose-300">
            {runError}
          </div>
        )}
        {offlineNotice && (
          <div className="px-3 py-2 rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 text-xs font-mono text-blue-800 dark:text-blue-300">
            {offlineNotice}
          </div>
        )}

        {/* Evaluation Run History */}
        {runs.length > 0 && (
          <div
            data-testid="arena-runs-list"
            className="divide-y divide-slate-200 dark:divide-slate-800 rounded-md border border-slate-200 dark:border-slate-800"
          >
            {runs.slice(0, 8).map((run) => (
              <div key={run.runId} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    {run.verifiedPass ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    )}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {run.modelId}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600 dark:text-slate-400">{run.endpointLabel}</span>
                    <span className="text-slate-400">·</span>
                    <span className="tabular-nums text-slate-600 dark:text-slate-400">
                      {run.latencyMs}ms · {run.tokensPerSec} tok/s
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        run.verifiedPass
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {run.verifiedPass ? 'VERIFIED PASS' : 'FAILED GATE'}
                    </span>
                    <button
                      type="button"
                      data-testid="arena-push-uai-btn"
                      disabled={run.pushedToUaiWal || !onPushOutcomeToUai}
                      onClick={() => handlePushRun(run)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${
                        run.pushedToUaiWal
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      <Send className="w-3 h-3" />
                      <span>{run.pushedToUaiWal ? 'Committed to WAL' : 'Push to UAI-1 WAL'}</span>
                    </button>
                  </div>
                </div>

                {run.failureReasons.length > 0 && (
                  <div className="text-[11px] font-mono text-rose-700 dark:text-rose-400">
                    Gate diagnostics: {run.failureReasons.join(' · ')}
                  </div>
                )}

                <pre className="p-2.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto max-h-36 whitespace-pre-wrap">
                  {run.response}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Side-by-Side Experiment Comparator */}
      <section
        data-testid="experiment-comparator-section"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Side-by-Side Experiment Comparator (20 GB Cap &amp; Pareto Frontier)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compare unpruned multilingual baselines against pruned English+Code specialists across Wilson 95% lower bound, peak RAM, and throughput.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Experiment A (Baseline / Reference)
            </label>
            <select
              data-testid="comparator-select-a"
              value={profileAId}
              onChange={(e) => setProfileAId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {SEED_EXPERIMENT_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.peakRamGb} GB · {p.tokensPerSec} tok/s)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Experiment B (Candidate Specialist)
            </label>
            <select
              data-testid="comparator-select-b"
              value={profileBId}
              onChange={(e) => setProfileBId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {SEED_EXPERIMENT_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.peakRamGb} GB · {p.tokensPerSec} tok/s)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
          <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <div className="text-slate-500">RAM Delta (B − A)</div>
            <div
              className={`text-base font-semibold mt-1 ${
                comparison.ramDeltaGb <= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {comparison.ramDeltaGb > 0 ? `+${comparison.ramDeltaGb}` : comparison.ramDeltaGb} GB
            </div>
          </div>
          <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <div className="text-slate-500">Throughput Delta</div>
            <div
              className={`text-base font-semibold mt-1 ${
                comparison.tokSecDelta >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {comparison.tokSecDelta >= 0 ? `+${comparison.tokSecDelta}` : comparison.tokSecDelta} tok/s
            </div>
          </div>
          <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <div className="text-slate-500">Wilson 95% LB Delta</div>
            <div
              className={`text-base font-semibold mt-1 ${
                comparison.wilsonDeltaPct >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {comparison.wilsonDeltaPct >= 0
                ? `+${comparison.wilsonDeltaPct}%`
                : `${comparison.wilsonDeltaPct}%`}
            </div>
          </div>
          <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <div className="text-slate-500">Vocab Reduction</div>
            <div className="text-base font-semibold mt-1 text-blue-700 dark:text-blue-400">
              {comparison.vocabReductionPct}%
            </div>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compareChartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
              <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="A" name={`A: ${profileA.name}`} fill="#64748b" radius={[3, 3, 0, 0]} />
              <Bar dataKey="B" name={`B: ${profileB.name}`} fill="#2563eb" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div
          data-testid="comparator-verdict"
          className="px-3.5 py-2.5 rounded-md border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-mono text-emerald-800 dark:text-emerald-300"
        >
          Pareto Winner ({comparison.paretoWinner}): {comparison.verdict}
        </div>
      </section>
    </div>
  );
};
