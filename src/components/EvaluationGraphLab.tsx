import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw, ShieldAlert, Network } from 'lucide-react';
import {
  resolveCompatibilityEvidence,
  type CompatibilityQuery,
} from '../engine/compatibility';
import type {
  CompatibilityEvidence,
  ComputeBackend,
  EngineeringSubject,
} from '../engine/contracts';
import type { OutcomeSubmission } from '../engine/uai';
import { EvalArenaComparatorPanel } from './EvalArenaComparatorPanel';

interface EvaluationGraphLabProps {
  subjects: EngineeringSubject[];
  evidence: CompatibilityEvidence[];
  onSimulateEnvChange: (change: {
    type: 'os_patch_update' | 'runtime_upgrade' | 'kernel_backend_change';
    targetBackend: ComputeBackend;
    description: string;
  }) => number;
  onRevalidateStale: () => void;
  onPushOutcomeToUai?: (outcome: OutcomeSubmission) => void;
  onNavigateToUai?: () => void;
}

export const EvaluationGraphLab: React.FC<EvaluationGraphLabProps> = ({
  subjects,
  evidence,
  onSimulateEnvChange,
  onRevalidateStale,
  onPushOutcomeToUai,
  onNavigateToUai,
}) => {
  const [evalSubTab, setEvalSubTab] = useState<'arena' | 'compat_graph'>('arena');
  const [subjectSha, setSubjectSha] = useState(
    subjects[0]?.artifacts[0]?.sha256 ?? evidence[0]?.subjectArtifactSha256 ?? ''
  );
  const [operation, setOperation] = useState<CompatibilityEvidence['operation']>('infer');
  const [backend, setBackend] = useState<ComputeBackend>('cuda');
  const [weightDtype, setWeightDtype] = useState('int4');
  const [contextLength, setContextLength] = useState(4096);
  const [batchSize, setBatchSize] = useState(1);
  const [lastEventNote, setLastEventNote] = useState<string | null>(null);

  const query: CompatibilityQuery = useMemo(
    () => ({
      subjectArtifactSha256: subjectSha,
      operation,
      acceleratorBackend: backend,
      weightDtype,
      requestedContextLength: contextLength,
      requestedBatchSize: batchSize,
    }),
    [subjectSha, operation, backend, weightDtype, contextLength, batchSize]
  );

  const resolution = useMemo(
    () => resolveCompatibilityEvidence(evidence, query),
    [evidence, query]
  );

  const staleCount = evidence.filter((e) => e.lifecycleStatus === 'stale').length;

  const triggerChange = (
    type: 'os_patch_update' | 'runtime_upgrade' | 'kernel_backend_change',
    targetBackend: ComputeBackend,
    description: string
  ) => {
    const count = onSimulateEnvChange({ type, targetBackend, description });
    if (type === 'os_patch_update') {
      setLastEventNote(
        `OS patch metadata updated on ${targetBackend}: 0 active evidence edges invalidated (zero cache thrash).`
      );
    } else {
      setLastEventNote(
        `${description}: ${count} active evidence edge(s) marked lifecycleStatus=stale while preserving historical test outcome.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            08. Evaluation &amp; Capability Graph · Live Model Eval Arena, Pareto Comparator &amp; COMP-001 Resolution
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Live Eval Arena, Comparator &amp; Capability Graph
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            Run deterministic, local OpenAI-compatible, Server Gemini, or offline JSONL evaluations feeding directly into the UAI-1 WAL ledger, or audit environment-bound COMP-001 compatibility edges.
          </p>
        </div>

        <div
          role="group"
          aria-label="Evaluation Lab view"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 text-xs shrink-0"
        >
          <button
            type="button"
            data-testid="eval-tab-arena"
            onClick={() => setEvalSubTab('arena')}
            className={`px-3 py-1.5 rounded font-medium whitespace-nowrap ${
              evalSubTab === 'arena'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Eval Arena &amp; Comparator
          </button>
          <button
            type="button"
            data-testid="eval-tab-compat"
            onClick={() => setEvalSubTab('compat_graph')}
            className={`px-3 py-1.5 rounded font-medium whitespace-nowrap ${
              evalSubTab === 'compat_graph'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            COMP-001 Capability Graph
          </button>
        </div>
      </div>

      {evalSubTab === 'arena' && (
        <EvalArenaComparatorPanel
          onPushOutcomeToUai={onPushOutcomeToUai}
          onNavigateToUai={onNavigateToUai}
        />
      )}

      {evalSubTab === 'compat_graph' && (
      <>
      {/* 6-step Interactive Resolver + Invalidation Simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Network className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              COMP-001 6-Step Authorization Query
            </h2>
          </div>

          <div>
            <label htmlFor="comp-subject" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Subject Artifact
            </label>
            <select
              id="comp-subject"
              value={subjectSha}
              onChange={(e) => setSubjectSha(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.artifacts[0]?.sha256 ?? s.id}>
                  {s.identity.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="comp-op" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Operation
              </label>
              <select
                id="comp-op"
                value={operation}
                onChange={(e) => setOperation(e.target.value as CompatibilityEvidence['operation'])}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="infer">infer</option>
                <option value="finetune">finetune</option>
                <option value="train">train</option>
                <option value="quantize">quantize</option>
                <option value="speculative_draft">speculative_draft</option>
              </select>
            </div>
            <div>
              <label htmlFor="comp-backend" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Accelerator Backend
              </label>
              <select
                id="comp-backend"
                value={backend}
                onChange={(e) => setBackend(e.target.value as ComputeBackend)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="cuda">cuda (Arch RTX 5070)</option>
                <option value="metal_mlx">metal_mlx (Apple M5 GPU)</option>
                <option value="apple_ane">apple_ane (Apple M5 Neural Engine)</option>
                <option value="cpu">cpu (HP Slim)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="comp-dtype" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Weight Dtype
              </label>
              <select
                id="comp-dtype"
                value={weightDtype}
                onChange={(e) => setWeightDtype(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="int4">int4</option>
                <option value="affine_4bit">affine_4bit</option>
                <option value="palettized_4bit_fp16">palettized_4bit_fp16</option>
                <option value="bf16">bf16</option>
              </select>
            </div>
            <div>
              <label htmlFor="comp-ctx" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Context Len
              </label>
              <select
                id="comp-ctx"
                value={contextLength}
                onChange={(e) => setContextLength(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 font-mono"
              >
                <option value={2048}>2,048</option>
                <option value={4096}>4,096</option>
                <option value={8192}>8,192</option>
                <option value={32768}>32,768</option>
              </select>
            </div>
            <div>
              <label htmlFor="comp-batch" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Batch Size
              </label>
              <input
                id="comp-batch"
                type="number"
                min={1}
                max={16}
                value={batchSize}
                onChange={(e) => setBatchSize(Math.max(1, Number(e.target.value)))}
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Dependency-Aware Invalidation Simulator
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerChange('os_patch_update', backend, `Routine OS patch bump on ${backend}`)
                }
                className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded transition-colors"
              >
                Simulate OS Patch Bump
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerChange(
                    'runtime_upgrade',
                    backend,
                    `Runtime upgrade on ${backend} (invalidates active cache)`
                  )
                }
                className="px-3 py-1.5 text-xs font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded transition-colors"
              >
                Simulate Runtime Upgrade
              </button>
              {staleCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onRevalidateStale();
                    setLastEventNote('Independent verification worker re-certified stale edges as active.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Re-Verify Stale ({staleCount})</span>
                </button>
              )}
            </div>
            {lastEventNote && (
              <div className="p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300">
                {lastEventNote}
              </div>
            )}
          </div>
        </div>

        {/* Right: Resolution Verdict */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Resolver Verdict
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {resolution.explanation}
              </p>
            </div>
            <span
              className={`text-sm font-mono font-semibold shrink-0 ${
                resolution.status === 'authorized'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : resolution.status === 'out_of_envelope' || resolution.status === 'stale_only'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-red-700 dark:text-red-400'
              }`}
            >
              {resolution.status.toUpperCase()}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {resolution.checks.map((chk) => (
              <div key={chk.label} className="py-2.5 flex items-start gap-3 text-xs">
                {chk.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                )}
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{chk.label}</div>
                  <div className="text-slate-500 dark:text-slate-400 font-mono">{chk.detail}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
            <span>
              Try setting Context Length to <strong className="text-slate-800 dark:text-slate-200">32,768</strong> on Gemma-3-12B-IT-BF16 CUDA (tested only at 4,096) or querying <strong className="text-slate-800 dark:text-slate-200">Gemma-3-4B-IT-ANE-Pal4</strong> on <strong className="text-slate-800 dark:text-slate-200">apple_ane</strong> with <strong className="text-slate-800 dark:text-slate-200">palettized_4bit_fp16</strong> to verify strict COMP-001 backend and ANE dispatch isolation.
            </span>
          </div>
        </div>
      </div>

      {/* Independent 3D Compatibility Evidence Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Environment-Bound Compatibility Evidence Ledger (3 Independent Dimensions)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Outcome (immutable) separated from LifecycleStatus (active / stale / revoked)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-2.5 font-medium">Evidence ID &amp; Subject</th>
                <th className="px-3 py-2.5 font-medium">Env Identity</th>
                <th className="px-3 py-2.5 font-medium">Envelope</th>
                <th className="px-3 py-2.5 font-medium">Structural</th>
                <th className="px-3 py-2.5 font-medium">Behavioral</th>
                <th className="px-3 py-2.5 font-medium">Operational</th>
                <th className="px-3 py-2.5 font-medium">Outcome</th>
                <th className="px-5 py-2.5 font-medium">Lifecycle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {evidence.map((ev) => (
                <tr key={ev.evidenceId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{ev.subjectName}</div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {ev.evidenceId} · {ev.operation} · OS {ev.environment.auditMetadata.osPatch}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    <div>
                      {ev.environment.invalidationKeys.acceleratorBackend} ·{' '}
                      {ev.environment.invalidationKeys.weightDtype}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {ev.environment.invalidationKeys.runtimeName}{' '}
                      {ev.environment.invalidationKeys.runtimeVersion}
                    </div>
                    {ev.measurements.aneDispatchRatio !== undefined && (
                      <div className="text-emerald-700 dark:text-emerald-400">
                        ANE {(ev.measurements.aneDispatchRatio * 100).toFixed(1)}% ·{' '}
                        {ev.measurements.fallbackOpCount ?? 0} CPU fallback ops
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    ≤{ev.applicability.maxContextLength.toLocaleString()} ctx · b≤
                    {ev.applicability.maxBatchSize}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-700 dark:text-slate-300">
                    {ev.dimensions.structural}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-700 dark:text-slate-300">
                    {ev.dimensions.behavioral}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-700 dark:text-slate-300">
                    {ev.dimensions.operational}
                  </td>
                  <td
                    className={`px-3 py-3 font-mono font-medium ${
                      ev.outcome === 'passed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {ev.outcome}
                  </td>
                  <td
                    className={`px-5 py-3 font-mono font-medium ${
                      ev.lifecycleStatus === 'active'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {ev.lifecycleStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      </>
      )}
    </div>
  );
};
