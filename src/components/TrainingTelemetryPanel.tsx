import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Check,
  Copy,
  FileUp,
  Radio,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  SAMPLE_HF_TRAINER_STATE_JSON,
  SAMPLE_MLX_LORA_JSONL,
  auditTrainingRunHealth,
  generateTrainingCallbackSnippet,
  parseTrainingLogText,
  type TrainingTelemetryPoint,
} from '../engine/trainingTelemetry';

type TelemetrySourceTab = 'upload_log' | 'live_push';

export const TrainingTelemetryPanel: React.FC = () => {
  const [sourceTab, setSourceTab] = useState<TelemetrySourceTab>('upload_log');
  const [uploadedPoints, setUploadedPoints] = useState<TrainingTelemetryPoint[]>(
    () => parseTrainingLogText(SAMPLE_HF_TRAINER_STATE_JSON, 'trainer_state.json').points
  );
  const [uploadedSummary, setUploadedSummary] = useState<string>(
    'Loaded sample HuggingFace trainer_state.json (10 steps · gemma3-12b-en-code-qlora-20g).'
  );
  const [livePoints, setLivePoints] = useState<TrainingTelemetryPoint[]>([]);
  const [liveRunId, setLiveRunId] = useState('qlora-20g-live-01');
  const [liveLastIngestAt, setLiveLastIngestAt] = useState<string | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [isSendingProbe, setIsSendingProbe] = useState(false);
  const [showCallbackSnippet, setShowCallbackSnippet] = useState(false);
  const [copiedCallback, setCopiedCallback] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activePoints = sourceTab === 'live_push' ? livePoints : uploadedPoints;
  const audit = useMemo(() => auditTrainingRunHealth(activePoints, 19.2), [activePoints]);

  const bridgeBaseUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';
  const callbackCode = useMemo(
    () => generateTrainingCallbackSnippet(bridgeBaseUrl),
    [bridgeBaseUrl]
  );

  const fetchLivePoints = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/training/telemetry/latest?runId=${encodeURIComponent(liveRunId)}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        lastIngestAt: string | null;
        points: TrainingTelemetryPoint[];
      };
      setLivePoints(Array.isArray(data.points) ? data.points : []);
      setLiveLastIngestAt(data.lastIngestAt ?? null);
      setLiveError(null);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Unable to poll /api/training/telemetry/latest');
    }
  }, [liveRunId]);

  useEffect(() => {
    if (sourceTab !== 'live_push') return;
    void fetchLivePoints();
    const timer = window.setInterval(() => {
      void fetchLivePoints();
    }, 1800);
    return () => window.clearInterval(timer);
  }, [sourceTab, fetchLivePoints]);

  const handleSendLiveStepProbe = async () => {
    setIsSendingProbe(true);
    try {
      const nextIdx = livePoints.length + 1;
      const step = nextIdx * 20;
      const loss = Number(Math.max(0.62, 2.25 * Math.exp(-0.14 * nextIdx) + 0.12).toFixed(3));
      const evalLoss = nextIdx % 2 === 0 ? Number((loss + 0.05).toFixed(3)) : null;
      const lr = Number((0.0002 * Math.max(0.15, 1 - nextIdx * 0.06)).toExponential(3));
      const peakRamGb = Number(Math.min(18.7, 14.8 + nextIdx * 0.42).toFixed(2));
      const res = await fetch('/api/training/telemetry/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          run_id: liveRunId,
          step,
          epoch: Number((nextIdx * 0.25).toFixed(2)),
          loss,
          eval_loss: evalLoss,
          learning_rate: lr,
          grad_norm: Number(Math.max(0.45, 1.45 - nextIdx * 0.08).toFixed(2)),
          peak_ram_gb: peakRamGb,
          tokens_per_sec: Number((45.2 + (nextIdx % 4) * 0.9).toFixed(1)),
        }),
      });
      if (!res.ok) throw new Error(`Ingest HTTP ${res.status}`);
      await fetchLivePoints();
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Step probe failed');
    } finally {
      setIsSendingProbe(false);
    }
  };

  const handleClearLiveRun = async () => {
    try {
      await fetch(`/api/training/telemetry/clear?runId=${encodeURIComponent(liveRunId)}`, {
        method: 'DELETE',
      });
      await fetchLivePoints();
    } catch {
      // Ignore transient delete error
    }
  };

  const handleUploadLog = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseTrainingLogText(text, file.name);
      setUploadedPoints(parsed.points);
      setUploadedSummary(parsed.summary);
    } catch {
      setUploadedSummary(`Failed to parse ${file.name}.`);
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyCallback = async () => {
    try {
      await navigator.clipboard.writeText(callbackCode);
      setCopiedCallback(true);
      window.setTimeout(() => setCopiedCallback(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section
      data-testid="training-telemetry-panel"
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      {/* Header Toolbar */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Real Training Loss, Learning Rate &amp; 20 GB RAM Pressure Telemetry
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Inspect HuggingFace trainer_state.json, MLX LoRA JSONL, CSV logs, or stream live checkpoints over HTTP POST /api/training/telemetry/ingest.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs">
            <button
              type="button"
              data-testid="train-telemetry-tab-upload"
              onClick={() => setSourceTab('upload_log')}
              className={`px-2.5 py-1 rounded whitespace-nowrap ${
                sourceTab === 'upload_log'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Upload Log
            </button>
            <button
              type="button"
              data-testid="train-telemetry-tab-live"
              onClick={() => setSourceTab('live_push')}
              className={`px-2.5 py-1 rounded whitespace-nowrap ${
                sourceTab === 'live_push'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Live HTTP Push
            </button>
          </div>

          <button
            type="button"
            data-testid="train-callback-toggle-btn"
            onClick={() => setShowCallbackSnippet((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Python Callback</span>
          </button>
        </div>
      </div>

      {/* Mode Controls */}
      <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2 text-xs">
        {sourceTab === 'upload_log' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.jsonl,.csv,.log,.txt"
                onChange={handleUploadLog}
                className="hidden"
              />
              <button
                type="button"
                data-testid="train-upload-log-btn"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 font-medium whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Upload trainer_state.json / JSONL / CSV</span>
              </button>
              <button
                type="button"
                data-testid="train-load-sample-hf-btn"
                onClick={() => {
                  const res = parseTrainingLogText(SAMPLE_HF_TRAINER_STATE_JSON, 'trainer_state.json');
                  setUploadedPoints(res.points);
                  setUploadedSummary(res.summary);
                }}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Sample HF trainer_state
              </button>
              <button
                type="button"
                data-testid="train-load-sample-mlx-btn"
                onClick={() => {
                  const res = parseTrainingLogText(SAMPLE_MLX_LORA_JSONL, 'm5_mlx_lora.jsonl');
                  setUploadedPoints(res.points);
                  setUploadedSummary(res.summary);
                }}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Sample M5 MLX JSONL
              </button>
            </div>
            <span className="text-[11px] font-mono text-slate-500 truncate">{uploadedSummary}</span>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <label className="font-mono text-[11px] text-slate-500">run_id:</label>
              <input
                type="text"
                value={liveRunId}
                onChange={(e) => setLiveRunId(e.target.value)}
                className="px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-44"
              />
              <button
                type="button"
                data-testid="train-live-probe-btn"
                disabled={isSendingProbe}
                onClick={() => void handleSendLiveStepProbe()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 font-medium disabled:opacity-60 whitespace-nowrap"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{isSendingProbe ? 'Pushing...' : 'Send Live Step Probe'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleClearLiveRun()}
                aria-label="Clear live training run buffer"
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {livePoints.length} live steps{liveLastIngestAt ? ` · last ${liveLastIngestAt.slice(11, 19)}Z` : ' · ready'}
            </span>
          </>
        )}
      </div>

      {liveError && sourceTab === 'live_push' && (
        <div className="px-5 py-2 border-b border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs font-mono text-rose-700 dark:text-rose-300">
          Live push warning: {liveError}
        </div>
      )}

      {/* Health Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums">
        <div className="p-3.5">
          <div className="text-slate-500">Latest Step</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {audit.latestStep} ({audit.pointCount} pts)
          </div>
        </div>
        <div className="p-3.5">
          <div className="text-slate-500">Latest / Best Loss</div>
          <div className="text-sm font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
            {audit.latestLoss.toFixed(3)} / {audit.bestLoss.toFixed(3)}
          </div>
        </div>
        <div className="p-3.5">
          <div className="text-slate-500">Peak RAM vs 20G Cap</div>
          <div
            data-testid="train-telemetry-ram-status"
            className={`text-sm font-semibold mt-0.5 ${
              audit.ramStatus === 'OOM_RISK'
                ? 'text-rose-700 dark:text-rose-400'
                : audit.ramStatus === 'HEADROOM_TIGHT'
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {audit.maxRamGb.toFixed(2)} / 19.2 GB ({audit.ramStatus})
          </div>
        </div>
        <div className="p-3.5">
          <div className="text-slate-500">Avg Throughput</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {audit.avgTokensPerSec.toFixed(1)} tok/s
          </div>
        </div>
        <div className="p-3.5">
          <div className="text-slate-500">Grad Norm Spikes</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {audit.gradSpikeCount} (&gt;5.0)
          </div>
        </div>
      </div>

      {/* Dual Charts: Loss/LR + 20 GB RAM Pressure */}
      {activePoints.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500">
          No checkpoints received for <span className="font-mono">{liveRunId}</span> yet. Click{' '}
          <strong>Send Live Step Probe</strong> or attach <code className="font-mono">UmepTelemetryCallback</code> to your trainer.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Train &amp; Eval Loss Convergence
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                Δ Loss: {audit.lossDelta.toFixed(3)}
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activePoints} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="step" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    type="monotone"
                    dataKey="loss"
                    name="Train Loss"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="evalLoss"
                    name="Eval Loss"
                    stroke="#10b981"
                    strokeWidth={2}
                    connectNulls
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Peak RAM / VRAM vs 19.2 GB Safe Cap &amp; 20 GB Ceiling
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                Max {audit.maxRamGb.toFixed(2)} GB
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activePoints} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="step" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 22]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <ReferenceLine
                    y={19.2}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{ value: '19.2G Safe', position: 'insideTopRight', fontSize: 10, fill: '#f59e0b' }}
                  />
                  <ReferenceLine
                    y={20.0}
                    stroke="#e11d48"
                    strokeDasharray="3 3"
                    label={{ value: '20G Cap', position: 'insideBottomRight', fontSize: 10, fill: '#e11d48' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="peakRamGb"
                    name="Peak RAM/VRAM (GB)"
                    stroke="#0ea5e9"
                    fill="#0ea5e9"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {showCallbackSnippet && (
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              umep_telemetry_callback.py (HuggingFace TrainerCallback)
            </span>
            <button
              type="button"
              onClick={() => void handleCopyCallback()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            >
              {copiedCallback ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCallback ? 'Copied' : 'Copy Snippet'}</span>
            </button>
          </div>
          <pre className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-800 dark:text-slate-200 overflow-x-auto max-h-56">
            <code>{callbackCode}</code>
          </pre>
        </div>
      )}
    </section>
  );
};
