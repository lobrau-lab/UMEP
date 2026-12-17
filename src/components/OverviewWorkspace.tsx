import React from 'react';
import { ArrowRight, CheckCircle2, Circle, ShieldCheck, Layers, Cpu, Lock } from 'lucide-react';
import {
  DOMAIN_MAPPINGS,
  type CompatibilityEvidence,
  type EngineeringSubject,
  type JobLeaseRecord,
  type OperatingLevel,
  type TierPromotionRecord,
} from '../engine/contracts';

interface OverviewWorkspaceProps {
  operatingLevel: OperatingLevel;
  subjects: EngineeringSubject[];
  jobs: JobLeaseRecord[];
  evidence: CompatibilityEvidence[];
  promotions: TierPromotionRecord[];
  p0Checks: Record<string, boolean>;
  onToggleP0Check: (id: string) => void;
  onNavigateDomain: (domainId: string) => void;
}

const P0_GATES = [
  { id: 'P0-001', label: 'Core starts and persists state across restart (SQLite WAL)' },
  { id: 'P0-002', label: 'Jobs receive durable leases and monotonic fencing tokens' },
  { id: 'P0-003', label: 'Per-lease UDS telemetry arrives independently of compute execution (IPC-001)' },
  { id: 'P0-004', label: 'Core can cancel workers via POSIX signals and verify termination' },
  { id: 'P0-005', label: 'Checkpoint requests use safe-point verification (no false success)' },
  { id: 'P0-006', label: 'Extensions and Research Lab share identical EngineContract protocol' },
  { id: 'P0-007', label: 'Trust tiers receive distinct OS sandbox policies (ISO-001)' },
  { id: 'P0-008', label: 'Worker environments scrubbed via env_clear and isolated from host' },
  { id: 'P0-009', label: 'Immutable uv COW base runtime cannot be mutated by workers (ENV-001)' },
  { id: 'P0-010', label: 'Same-mount staging-to-CAS commit survives crash at every boundary (CAS-001)' },
  { id: 'P0-011', label: 'Model and tokenizer inspection never mutates source artifacts' },
  { id: 'P0-012', label: 'Step-level training metrics stream to JSONL/Parquet, not SQLite WAL' },
  { id: 'P0-013', label: 'Startup recovery sweep reconciles interrupted jobs and PENDING_COMMIT' },
  { id: 'P0-014', label: 'Arch RTX 5070 CUDA and macOS M5 MLX pass separate COMP-001 evidence tests' },
];

export const OverviewWorkspace: React.FC<OverviewWorkspaceProps> = ({
  operatingLevel,
  subjects,
  jobs,
  evidence,
  promotions,
  p0Checks,
  onToggleP0Check,
  onNavigateDomain,
}) => {
  const activeEvidenceCount = evidence.filter((e) => e.lifecycleStatus === 'active').length;
  const activeJobsCount = jobs.filter(
    (j) => j.outcome === 'PROCESSING' || j.outcome === 'AWAITING_REVIEW' || j.outcome === 'QUEUED'
  ).length;
  const checkedP0Count = P0_GATES.filter((g) => p0Checks[g.id]).length;

  const visibleDomains = DOMAIN_MAPPINGS.filter((d) => {
    if (d.id === 'overview') return false;
    if (operatingLevel === 'research') return true;
    if (operatingLevel === 'advanced') return d.minLevel !== 'research';
    return d.minLevel === 'standard';
  });

  return (
    <div className="space-y-8">
      {/* Header summary */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Universal Model Engineering Platform · Control &amp; Trust Plane
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Unified Model Engineering Control Plane
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            One control plane governing 12 engineering domains, 24 pluggable sub-engines, and three
            authority-isolated execution tiers across Apple M5 (32 GB MLX), Arch RTX 5070 (12 GB
            CUDA), and HP Slim (32 GB CPU).
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateDomain('architecture')}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            ANE Nitro &amp; Architecture Lab
          </button>
          <button
            type="button"
            onClick={() => onNavigateDomain('security')}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Run SEC-001 Audit
          </button>
        </div>
      </div>

      {/* Key metrics strip — flat single elevation, tabular figures */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Registered Engineering Subjects
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {subjects.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {subjects.filter((s) => s.trustTier === 'extensions').length} Extensions ·{' '}
            {subjects.filter((s) => s.trustTier === 'research_laboratory').length} Research Lab
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Fenced Job Leases
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {activeJobsCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            SQLite WAL ledger · JSONL step telemetry
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active COMP-001 Graph Edges
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {activeEvidenceCount} / {evidence.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Environment-bound · CUDA &amp; M5 MLX separated
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            P0 Foundation Gates Verified
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {checkedP0Count} / {P0_GATES.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {promotions.length} pending Research-to-Extensions promotion
          </div>
        </div>
      </div>

      {/* Three-Tier Enforcement Matrix */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Three-Tier Authority &amp; Execution Architecture
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Extensions and Research Lab share one EngineContract protocol, differentiated strictly by trust policy, OS sandbox, and promotion eligibility.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            5 Independent Axes: Authority · Execution · Evidence · Artifacts · Maturity
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
              <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>UMEP Core (Control &amp; Trust Plane)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Single-host Tauri v2 (Rust) supervisor owning identity, SQLite WAL state ledger,
              fenced leases, DAG scheduling, provenance, and human release gates. Never loads
              arbitrary model weights or parses untrusted checkpoints in-process.
            </p>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div>Storage: Metadata ledger + CAS commit coordinator</div>
              <div>Ecosystem: Delegates multi-node tickets to SovereignGrid</div>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
              <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>UMEP Extensions (Vetted Execution)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Deterministic execution of verified architectures, tokenizers, trainers, optimizers,
              quantizers, and evaluators. Runs in isolated OS sandboxes atop immutable copy-on-write
              uv base runtimes with pinned dependency locks.
            </p>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div>Permitted Outputs: VALIDATED candidates (human approval required)</div>
              <div>Targets: M5 MLX, RTX 5070 CUDA, HP Slim CPU, evrd adapter</div>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
              <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>UMEP Research Lab (Quarantined)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Unverified architectures, custom .evrbin recurrent prototypes, Gated DeltaNet /
              BitNet b1.58 experiments, and custom Metal/Triton kernels. Zero outbound IP egress and
              disposable per-job workspaces.
            </p>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div>Permitted Outputs: EXPERIMENTAL only (blocked from RELEASED)</div>
              <div>Promotion: Must pass 6-stage TierPromotionRecord + BND-001</div>
            </div>
          </div>
        </div>
      </section>

      {/* Canonical 12 Domains -> 24 Sub-Engines Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Canonical 12 Control-Plane Domains &amp; 24 Execution Sub-Engines
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Showing {visibleDomains.length} domains active for{' '}
              <span className="font-medium capitalize text-slate-700 dark:text-slate-300">
                {operatingLevel}
              </span>{' '}
              operating level.{' '}
              {operatingLevel === 'research'
                ? 'All 12 control-plane domains and 24 sub-engines are unlocked.'
                : 'Switch to Research mode in the workspace toolbar to unlock all 12 domains.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleDomains.map((domain) => (
            <button
              key={domain.id}
              type="button"
              onClick={() => onNavigateDomain(domain.id)}
              className="group text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 rounded-lg p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {domain.number} · {domain.minLevel}
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-transform group-hover:translate-x-0.5 shrink-0" />
              </div>
              <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
                {domain.name}
              </h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {domain.ecosystemBoundary}
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 truncate">
                {domain.subEngines.join(' · ')}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Bottom 2-column split: Active Job Leases + P0 Foundation Acceptance Checklist */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Active Fenced Job Leases */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Active Fenced Job Leases (SQLite WAL)
            </h2>
            <button
              type="button"
              onClick={() => onNavigateDomain('training')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Open Training Lab
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {jobs.map((job) => (
              <div key={job.jobId} className="px-5 py-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {job.title}
                  </div>
                  <span
                    className={`text-xs font-mono shrink-0 ${
                      job.outcome === 'PROCESSING'
                        ? 'text-blue-700 dark:text-blue-400'
                        : job.outcome === 'AWAITING_REVIEW'
                        ? 'text-amber-700 dark:text-amber-400'
                        : job.outcome === 'SUCCEEDED'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {job.outcome}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  <span>{job.jobId}</span>
                  <span aria-hidden="true">·</span>
                  <span>Fence #{job.fencingToken}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.nodeId}</span>
                  <span aria-hidden="true">·</span>
                  <span>Peak {job.peakMemoryGb.toFixed(2)} GB</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Step {job.currentStep}/{job.totalSteps}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* P0 Foundation Acceptance Gates */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                P0 Foundation Acceptance Gates ({checkedP0Count}/{P0_GATES.length})
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Single-Host Freeze 001
            </span>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {P0_GATES.map((gate) => {
              const checked = Boolean(p0Checks[gate.id]);
              return (
                <button
                  key={gate.id}
                  type="button"
                  onClick={() => onToggleP0Check(gate.id)}
                  className="w-full text-left px-5 py-2.5 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                >
                  {checked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  )}
                  <div className="text-xs leading-relaxed">
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300 mr-2">
                      {gate.id}
                    </span>
                    <span
                      className={
                        checked
                          ? 'text-slate-500 dark:text-slate-400 line-through'
                          : 'text-slate-700 dark:text-slate-200'
                      }
                    >
                      {gate.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
