import React, { useMemo, useState } from 'react';
import {
  DEFAULT_QAT_PROFILES,
  EVR_ADAPTIVE_CACHES,
  EVR_EVOLUTION_LOOPS,
  EVR_OMEGA_ENGINES,
  MATURITY_SEQUENCE,
  SAMPLE_UCGI_IR_GRAPH,
  UCGI_STAGES,
  UCGI_TRANSFORMATION_FAMILIES,
  UCGI_VALIDATION_LEVELS,
  UFKB_BENCHMARK_CANDIDATES,
  UNIVERSAL_LOADER_ADAPTERS,
  computeQualityAdjustedThroughput,
  computeRelativeL2Error,
  simulateEvrDigitalTwinScenario,
  solveUcgiParetoFrontier,
  validateUcgiIrGraph,
  type DigitalTwinScenarioId,
  type EvrPlaneId,
  type UcgiOptimizationLevel,
} from '../engine/evrUcgi';

const PLANE_FILTERS: Array<'ALL' | EvrPlaneId> = [
  'ALL',
  'Intelligence',
  'Execution',
  'Resource',
  'Information',
  'Evidence',
  'Evolution',
];

const UCGI_LEVEL_FILTERS: Array<'ALL' | UcgiOptimizationLevel> = [
  'ALL',
  'Graph-level',
  'Execution-level',
  'Ecosystem-level',
];

const DIGITAL_TWIN_SCENARIOS: Array<{ id: DigitalTwinScenarioId; label: string }> = [
  { id: 'move_gpu_to_m5', label: 'Migrate RTX 5070 -> M5 Air' },
  { id: 'three_concurrent_agents', label: '3 Concurrent Agents' },
  { id: 'double_context_window', label: 'Double Context (8K -> 16K)' },
  { id: 'disable_semantic_cache', label: 'Disable Prefix/Semantic Cache' },
];

const NUMERICAL_VECTORS: Record<
  string,
  { label: string; reference: number[]; candidate: number[]; description: string }
> = {
  rmsnorm_fp32_acc: {
    label: 'Fused RMSNorm+MatMul (FP32 Acc)',
    reference: [1.0425, -0.8812, 2.3104, -0.1455, 0.7721, 1.5092],
    candidate: [1.0424, -0.8813, 2.3105, -0.1456, 0.7722, 1.5091],
    description: 'Accumulates in FP32 and matches reference within E_rel <= 1e-4.',
  },
  quant_drift: {
    label: 'Aggressive 2-bit Drift',
    reference: [1.0425, -0.8812, 2.3104, -0.1455, 0.7721, 1.5092],
    candidate: [1.12, -0.81, 2.19, -0.22, 0.69, 1.44],
    description: 'Violates Level 4 numerical differential tolerance; rejected before promotion.',
  },
  nan_overflow: {
    label: 'FP16 Overflow (NaN)',
    reference: [1.0425, -0.8812, 2.3104, -0.1455, 0.7721, 1.5092],
    candidate: [1.0425, -0.8812, Number.NaN, -0.1455, 0.7721, 1.5092],
    description: 'Non-finite activation detected at index 2; immediately blocked by semantic guard.',
  },
};

export const EvrUcgiArchitecturePanel: React.FC = () => {
  // EVR Omega 6-Plane / 24-Engine Matrix state
  const [planeFilter, setPlaneFilter] = useState<'ALL' | EvrPlaneId>('ALL');
  const [gen1Only, setGen1Only] = useState<boolean>(false);

  // QAT & UIE interactive evaluator state
  const [customRawTps, setCustomRawTps] = useState<number>(118);
  const [customCompleted, setCustomCompleted] = useState<number>(37);
  const [customTotalTasks, setCustomTotalTasks] = useState<number>(40);
  const [customExecSec, setCustomExecSec] = useState<number>(182);
  const [customWatts, setCustomWatts] = useState<number>(165);

  // EVR Digital Twin (EVR-DT) scenario state
  const [twinScenarioId, setTwinScenarioId] = useState<DigitalTwinScenarioId>('move_gpu_to_m5');

  // UCGI Pareto Frontier & Numerical Validation state
  const [ucgiLevelFilter, setUcgiLevelFilter] = useState<'ALL' | UcgiOptimizationLevel>('ALL');
  const [minAccuracyPct, setMinAccuracyPct] = useState<number>(98.0);
  const [maxMemoryGb, setMaxMemoryGb] = useState<number>(9.0);
  const [maxLatencyMs, setMaxLatencyMs] = useState<number>(100);
  const [numVectorKey, setNumVectorKey] = useState<string>('rmsnorm_fp32_acc');

  const filteredEngines = useMemo(
    () =>
      EVR_OMEGA_ENGINES.filter(
        (e) => (planeFilter === 'ALL' || e.plane === planeFilter) && (!gen1Only || e.inGen1Slice)
      ),
    [planeFilter, gen1Only]
  );

  const qatBenchmarks = useMemo(
    () => DEFAULT_QAT_PROFILES.map((p) => computeQualityAdjustedThroughput(p)),
    []
  );

  const customQat = useMemo(
    () =>
      computeQualityAdjustedThroughput({
        label: 'Interactive Candidate Profile',
        hardwareNode: 'RTX 5070 Desktop (12 GB VRAM)',
        rawTokensPerSec: customRawTps,
        totalTasks: customTotalTasks,
        verifiedCompletedTasks: customCompleted,
        totalExecutionSeconds: customExecSec,
        powerWatts: customWatts,
      }),
    [customRawTps, customTotalTasks, customCompleted, customExecSec, customWatts]
  );

  const twinResult = useMemo(
    () => simulateEvrDigitalTwinScenario(twinScenarioId),
    [twinScenarioId]
  );

  const irValidation = useMemo(() => validateUcgiIrGraph(SAMPLE_UCGI_IR_GRAPH), []);

  const activeNumVector = NUMERICAL_VECTORS[numVectorKey] ?? NUMERICAL_VECTORS.rmsnorm_fp32_acc;
  const numericalCheck = useMemo(
    () => computeRelativeL2Error(activeNumVector.candidate, activeNumVector.reference),
    [activeNumVector]
  );

  const paretoCandidates = useMemo(
    () =>
      solveUcgiParetoFrontier(UFKB_BENCHMARK_CANDIDATES, {
        minAccuracyPct,
        maxMemoryGb,
        maxLatencyMs,
        requireSemanticValid: true,
        requirePolicyCompliant: true,
      }),
    [minAccuracyPct, maxMemoryGb, maxLatencyMs]
  );

  const paretoOptimalCount = paretoCandidates.filter((c) => c.paretoOptimal).length;
  const gen1Count = EVR_OMEGA_ENGINES.filter((e) => e.inGen1Slice).length;

  return (
    <div data-testid="evr-ucgi-architecture-panel" className="space-y-6">
      {/* EVR Omega Governing Thesis & Architecture Constitution */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-4xl">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              EVR-Ω-001 (6 Planes / 24 Engines) · EVR-Ω-002 (Math &amp; Determinism) · EVR-Ω-003
              (Rust Substrate Roadmap) · UCGI-IR
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              EVR Ω Universal Adaptive Intelligence Infrastructure &amp; UCGI Graph Engine
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              The model proposes. The runtime executes. The infrastructure optimizes. The telemetry
              observes. The ledger remembers. The evaluation engine measures. The optimization
              engine learns. Deterministic validation decides what changes.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0 font-mono tabular-nums text-xs">
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">EVR Ω Engines</div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                {EVR_OMEGA_ENGINES.length}
              </div>
              <div className="text-[11px] text-slate-500">{gen1Count} in GEN 1</div>
            </div>
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Pareto Optimal</div>
              <div
                data-testid="ucgi-pareto-count"
                className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-0.5"
              >
                {paretoOptimalCount} / {paretoCandidates.length}
              </div>
              <div className="text-[11px] text-slate-500">UFKB frontier</div>
            </div>
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Opaque Nodes</div>
              <div className="text-base font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                {irValidation.opaqueBoundaries}
              </div>
              <div className="text-[11px] text-slate-500">Rewrite blocked</div>
            </div>
          </div>
        </div>

        {/* Implementation Language Boundaries */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              1. Rust Owns the Substrate
            </div>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              Memory-safe supervisor, resource scheduler, capability registry, API gateway, SQLite
              WAL ledger, telemetry collector, and security boundaries.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              2. Native C++/CUDA/MLX Own Execution
            </div>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              RTX 5070 (CUDA/TensorRT) and M5 MacBook Air (MLX/Metal) execute kernels through
              standardized ModelBackend adapters without duplicating compilers.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              3. Python Owns Experimentation
            </div>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              Deterministic evaluation suites, QAT/UIE benchmarks, offline fine-tuning, and Digital
              Twin simulations — never direct production mutation.
            </p>
          </div>
        </div>
      </section>

      {/* Section 1: 6 Planes / 24 Architectural Engines & Honest Implementation Maturity */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              EVR Ω Six-Plane / 24-Engine Architecture &amp; Honest Maturity Registry
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Maturity ladder: {MATURITY_SEQUENCE.join(' → ')}. Prevents architectural blueprints
              from masquerading as shipped capabilities.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Filter EVR engines by plane"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            >
              {PLANE_FILTERS.map((plane) => (
                <button
                  key={plane}
                  type="button"
                  data-testid={`evr-plane-filter-${plane.toLowerCase()}`}
                  onClick={() => setPlaneFilter(plane)}
                  className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    planeFilter === plane
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {plane}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                data-testid="evr-gen1-only-toggle"
                checked={gen1Only}
                onChange={(e) => setGen1Only(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600"
              />
              <span className="whitespace-nowrap">EVR GEN 1 Slice ({gen1Count})</span>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table data-testid="evr-engines-table" className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10">
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Engine</th>
                <th className="py-2 px-2 font-medium">Plane</th>
                <th className="py-2 px-2 font-medium">Priority</th>
                <th className="py-2 px-2 font-medium">Maturity</th>
                <th className="py-2 px-2 font-medium">GEN 1</th>
                <th className="py-2 pl-3 font-medium">Contract &amp; Responsibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredEngines.map((eng) => (
                <tr key={eng.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/35">
                  <td className="py-2 pr-3 whitespace-nowrap">
                    <span className="font-mono text-slate-400 mr-1.5">{eng.number}</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">{eng.name}</span>
                  </td>
                  <td className="py-2 px-2 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {eng.plane}
                  </td>
                  <td className="py-2 px-2 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {eng.priority}
                  </td>
                  <td className="py-2 px-2 font-mono whitespace-nowrap">
                    <span
                      className={
                        eng.maturity === 'tested' || eng.maturity === 'validated'
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : eng.maturity === 'implemented'
                          ? 'text-blue-700 dark:text-blue-400 font-semibold'
                          : eng.maturity === 'prototyped'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {eng.maturity}
                    </span>
                  </td>
                  <td className="py-2 px-2 font-mono text-[11px] whitespace-nowrap">
                    {eng.inGen1Slice ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        IN SLICE
                      </span>
                    ) : (
                      <span className="text-slate-400">DEFERRED</span>
                    )}
                  </td>
                  <td className="py-2 pl-3 text-slate-600 dark:text-slate-400">
                    <div>{eng.responsibility}</div>
                    <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                      {eng.contractSummary}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Quality-Adjusted Throughput (QAT / UIE) + Universal Model Loader & Digital Twin */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Quality-Adjusted Throughput (QAT) &amp; Universal Intelligence Efficiency (UIE)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Optimization ≠ Improvement: raw tokens/s is secondary. Verified completed work per
              minute and Joules per task govern promotion.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table data-testid="evr-qat-table" className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Hardware / Strategy</th>
                  <th className="py-2 px-2 font-medium text-right">Raw tok/s</th>
                  <th className="py-2 px-2 font-medium text-right">Verified</th>
                  <th className="py-2 px-2 font-medium text-right">QAT /min</th>
                  <th className="py-2 px-2 font-medium text-right">J/task</th>
                  <th className="py-2 pl-2 font-medium">Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                {qatBenchmarks.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2 pr-3 font-sans">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {row.label}
                      </div>
                      <div className="text-[11px] text-slate-500">{row.hardwareNode}</div>
                    </td>
                    <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-400">
                      {row.rawTokensPerSec}
                    </td>
                    <td className="py-2 px-2 text-right text-slate-800 dark:text-slate-200">
                      {row.verifiedCompletedTasks}/{row.totalTasks} (
                      {(row.verifiedSuccessRate * 100).toFixed(0)}%)
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-slate-900 dark:text-slate-50">
                      {row.qatTasksPerMin.toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-400">
                      {row.energyJoulesPerCompletedTask ?? '—'}
                    </td>
                    <td className="py-2 pl-2 whitespace-nowrap">
                      <span
                        className={
                          row.verdict === 'OPTIMAL_QAT'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : row.verdict === 'DECEPTIVE_SPEED_REGRESSION'
                            ? 'text-rose-700 dark:text-rose-400 font-semibold'
                            : 'text-slate-600 dark:text-slate-400'
                        }
                      >
                        {row.verdict === 'DECEPTIVE_SPEED_REGRESSION'
                          ? 'REGRESSION'
                          : row.verdict === 'OPTIMAL_QAT'
                          ? 'OPTIMAL'
                          : 'BALANCED'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Interactive QAT / UIE Calculator */}
          <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Interactive QAT / UIE Evaluator
              </span>
              <span
                data-testid="evr-custom-qat-readout"
                className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400"
              >
                QAT = {customQat.qatTasksPerMin.toFixed(2)} tasks/min · UIE ={' '}
                {customQat.uieIndex.toFixed(3)} · {customQat.energyJoulesPerCompletedTask ?? '—'}{' '}
                J/task
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-500">Raw tok/s</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={customRawTps}
                  onChange={(e) => setCustomRawTps(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-500">Completed</span>
                <input
                  type="number"
                  min={0}
                  max={customTotalTasks}
                  value={customCompleted}
                  onChange={(e) =>
                    setCustomCompleted(
                      Math.max(0, Math.min(customTotalTasks, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-500">Total Tasks</span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={customTotalTasks}
                  onChange={(e) => {
                    const next = Math.max(1, Number(e.target.value) || 1);
                    setCustomTotalTasks(next);
                    if (customCompleted > next) setCustomCompleted(next);
                  }}
                  className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-500">Time (sec)</span>
                <input
                  type="number"
                  min={1}
                  max={3600}
                  value={customExecSec}
                  onChange={(e) => setCustomExecSec(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-500">Power (W)</span>
                <input
                  type="number"
                  min={5}
                  max={600}
                  value={customWatts}
                  onChange={(e) => setCustomWatts(Math.max(5, Number(e.target.value) || 5))}
                  className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
            </div>
          </div>

          {/* Universal Model Loader Adapter Contract Matrix */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Universal Model Loader (Rust ModelBackend Trait &amp; Capability Contracts)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                    <th className="py-1.5 pr-2 font-medium">Format / Runtime</th>
                    <th className="py-1.5 px-2 font-medium">Target Node</th>
                    <th className="py-1.5 px-2 font-medium">State</th>
                    <th className="py-1.5 pl-2 font-medium">Telemetry Contract</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {UNIVERSAL_LOADER_ADAPTERS.map((adp) => (
                    <tr key={adp.id}>
                      <td className="py-1.5 pr-2">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {adp.format}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">{adp.runtime}</div>
                      </td>
                      <td className="py-1.5 px-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {adp.targetHardware}
                      </td>
                      <td className="py-1.5 px-2 font-mono whitespace-nowrap">
                        <span
                          className={
                            adp.supportState === 'NATIVE'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : adp.supportState === 'ADAPTED'
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-rose-700 dark:text-rose-400 font-semibold'
                          }
                        >
                          {adp.supportState}
                        </span>
                      </td>
                      <td className="py-1.5 pl-2 text-[11px] text-slate-600 dark:text-slate-400">
                        {adp.telemetryHooks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right Column: EVR Digital Twin + 5 Separated Learning Loops + 8-Layer Cache */}
        <section className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          {/* EVR Digital Twin (EVR-DT) */}
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                EVR Digital Twin (EVR-DT) Pre-Deployment Simulator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stress-tests topology and cache shifts before live deployment. Explicitly marked
                SIMULATED — never presented as measured reality.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DIGITAL_TWIN_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  data-testid={`evr-dt-${sc.id}`}
                  onClick={() => setTwinScenarioId(sc.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors ${
                    twinScenarioId === sc.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
            <div
              data-testid="evr-digital-twin-output"
              className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  {twinResult.evidenceClass}
                </span>
                <span
                  className={
                    twinResult.bottleneckRisk === 'HIGH'
                      ? 'text-rose-700 dark:text-rose-400 font-semibold'
                      : twinResult.bottleneckRisk === 'MODERATE'
                      ? 'text-amber-700 dark:text-amber-400 font-semibold'
                      : 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  }
                >
                  RISK: {twinResult.bottleneckRisk}
                </span>
              </div>
              <div className="font-medium text-slate-900 dark:text-slate-100">
                {twinResult.title}
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-[11px] pt-1">
                <div>
                  <span className="text-slate-500 block">Latency Δ</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {twinResult.projectedLatencyDeltaPct > 0 ? '+' : ''}
                    {twinResult.projectedLatencyDeltaPct}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Mem Headroom</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {twinResult.projectedMemoryHeadroomGb.toFixed(1)} GB
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Energy Δ</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {twinResult.projectedEnergyDeltaPct > 0 ? '+' : ''}
                    {twinResult.projectedEnergyDeltaPct}%
                  </span>
                </div>
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {twinResult.recommendation}
              </p>
            </div>
          </div>

          {/* 5 Independent Learning Loops */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Five Separated Controlled Evolution Loops
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {EVR_EVOLUTION_LOOPS.map((loop) => (
                <div key={loop.id} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {loop.name}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        loop.riskLevel === 'Highest'
                          ? 'text-rose-700 dark:text-rose-400'
                          : loop.riskLevel === 'High'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      {loop.riskLevel}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">{loop.changes}</div>
                  <div className="font-mono text-[11px] text-slate-500">{loop.governance}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 8-Layer Cache Guardrails */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              8-Layer Adaptive Cache Equivalence Guards
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {EVR_ADAPTIVE_CACHES.map((c) => (
                <div
                  key={c.layer}
                  className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                >
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{c.layer}</div>
                  <div className="text-slate-500 dark:text-slate-400 truncate" title={c.guardRule}>
                    {c.guardRule}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Section 3: UCGI Multi-Objective Pareto Frontier & UFKB Evidence Solver */}
      <section
        data-testid="ucgi-pareto-section"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              UCGI Multi-Objective Pareto Frontier &amp; Universal Fusion Knowledge Base (UFKB)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Minimizes [Latency, Memory, Energy, Risk] subject to A(F) &ge; A_min, M(F) &le;
              M_avail, L(F) &le; L_max, Semantic Validity, and Policy Compliance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
            <label className="flex items-center gap-1.5">
              <span className="text-slate-500">A_min %</span>
              <input
                type="number"
                step={0.1}
                min={90}
                max={99.9}
                data-testid="ucgi-min-acc-input"
                value={minAccuracyPct}
                onChange={(e) => setMinAccuracyPct(Number(e.target.value) || 98.0)}
                className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-slate-500">M_max GB</span>
              <input
                type="number"
                step={0.5}
                min={4}
                max={32}
                data-testid="ucgi-max-mem-input"
                value={maxMemoryGb}
                onChange={(e) => setMaxMemoryGb(Number(e.target.value) || 8.0)}
                className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-slate-500">L_max ms</span>
              <input
                type="number"
                step={5}
                min={40}
                max={200}
                data-testid="ucgi-max-lat-input"
                value={maxLatencyMs}
                onChange={(e) => setMaxLatencyMs(Number(e.target.value) || 100)}
                className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table data-testid="ucgi-pareto-table" className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Candidate Configuration</th>
                <th className="py-2 px-2 font-medium">Level / Hardware</th>
                <th className="py-2 px-2 font-medium text-right">Latency</th>
                <th className="py-2 px-2 font-medium text-right">Memory</th>
                <th className="py-2 px-2 font-medium text-right">Energy</th>
                <th className="py-2 px-2 font-medium text-right">Accuracy</th>
                <th className="py-2 pl-3 font-medium">Pareto Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
              {paretoCandidates.map((cand) => (
                <tr
                  key={cand.id}
                  className={
                    cand.paretoOptimal
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                      : !cand.feasible
                      ? 'bg-rose-50/30 dark:bg-rose-950/15'
                      : ''
                  }
                >
                  <td className="py-2.5 pr-3 font-sans">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {cand.name}
                    </div>
                    <div className="text-[11px] text-slate-500">{cand.ufkbNote}</div>
                  </td>
                  <td className="py-2.5 px-2 font-sans text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    <div>{cand.level}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {cand.hardware} · {cand.backend}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {cand.latencyMs} ms
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {cand.memoryGb.toFixed(1)} GB
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {cand.energyJoules.toFixed(1)} J
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {cand.accuracyPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 pl-3">
                    {cand.paretoOptimal ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap">
                        PARETO OPTIMAL
                      </span>
                    ) : !cand.feasible ? (
                      <div>
                        <span className="text-rose-700 dark:text-rose-400 font-semibold">
                          BLOCKED
                        </span>
                        <div className="font-sans text-[11px] text-rose-700/80 dark:text-rose-300/80">
                          {cand.rejectionReasons[0]}
                        </div>
                      </div>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-400">
                        DOMINATED ({cand.dominatedBy.length})
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: UCGI-IR Semantic Preservation Inspector + 7-Level Validation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                UCGI-IR Semantic Graph G = (V, E, T, O, C, M, P) &amp; 3-Level Taxonomy
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                An unknown operation is never an optimization opportunity — it is an opaque boundary.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0">
              {UCGI_LEVEL_FILTERS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setUcgiLevelFilter(lvl)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    ucgiLevelFilter === lvl
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {lvl === 'ALL' ? 'All Levels' : lvl.replace('-level', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                  <th className="py-1.5 pr-3 font-medium">Family</th>
                  <th className="py-1.5 px-2 font-medium">Level</th>
                  <th className="py-1.5 pl-2 font-medium">Pattern &amp; Semantic Guard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {UCGI_TRANSFORMATION_FAMILIES.filter(
                  (tf) => ucgiLevelFilter === 'ALL' || tf.level === ucgiLevelFilter
                ).map((tf) => (
                  <tr key={tf.id}>
                    <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {tf.family}
                    </td>
                    <td className="py-2 px-2 font-mono text-[11px] text-blue-700 dark:text-blue-400 whitespace-nowrap">
                      {tf.level}
                    </td>
                    <td className="py-2 pl-2 text-slate-600 dark:text-slate-400">
                      <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                        {tf.example}
                      </div>
                      <div className="mt-0.5">{tf.guardInvariant}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Inspected UCGI-IR Nodes ({irValidation.fusibleNodes} fusible ·{' '}
                {irValidation.statefulNodes} stateful · {irValidation.opaqueBoundaries} opaque)
              </span>
              <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400">
                canFuseAcrossOpaque=false
              </span>
            </div>
            <div className="space-y-1.5">
              {SAMPLE_UCGI_IR_GRAPH.map((node) => (
                <div
                  key={node.id}
                  className={`rounded border px-3 py-2 text-[11px] font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${
                    node.opaqueBoundary
                      ? 'border-rose-300 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {node.op}
                    </span>{' '}
                    <span className="text-slate-500">
                      {node.inputShape} → {node.outputShape} · {node.dtype} (acc {node.accumulation}
                      ) · {node.layout}
                    </span>
                  </div>
                  <div
                    className={`shrink-0 font-semibold ${
                      node.opaqueBoundary
                        ? 'text-rose-700 dark:text-rose-400'
                        : node.sideEffects !== 'none'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {node.opaqueBoundary
                      ? 'OPAQUE BOUNDARY'
                      : node.sideEffects !== 'none'
                      ? `STATEFUL (${node.sideEffects})`
                      : 'SEMANTICALLY FUSIBLE'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              7-Level UCGI Semantic Validation &amp; Numerical L2 Gate
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Numerical equivalence ≠ task equivalence. Tests structural, stateful, algebraic,
              differential L2, logit distribution, task QAT, and live drift.
            </p>
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-2.5 text-xs">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Level 4 Numerical Differential Probe (E_relative = ||Y_cand - Y_ref||_2 / ||Y_ref||_2)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(NUMERICAL_VECTORS).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  data-testid={`ucgi-num-probe-${key}`}
                  onClick={() => setNumVectorKey(key)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors ${
                    numVectorKey === key
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              {activeNumVector.description}
            </p>
            <div
              data-testid="ucgi-l2-result"
              className={`rounded border p-2.5 font-mono text-[11px] tabular-nums flex flex-wrap items-center justify-between gap-2 ${
                numericalCheck.passedTolerance
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
              }`}
            >
              <span>
                E_rel={numericalCheck.relativeL2.toExponential(2)} · max|Δ|=
                {numericalCheck.maxAbsError.toExponential(2)} · NaN/Inf=
                {String(numericalCheck.hasNonFinite)}
              </span>
              <span className="font-semibold">
                {numericalCheck.passedTolerance ? 'PASS (<= 1e-3)' : 'REJECTED'}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            {UCGI_VALIDATION_LEVELS.map((lvl) => (
              <div
                key={lvl.level}
                className="flex items-baseline justify-between gap-3 py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0"
              >
                <span className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  <span className="font-mono text-slate-400 mr-1.5">L{lvl.level}</span>
                  {lvl.name}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 text-right">
                  {lvl.strength}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              UCGI Six-Stage Implementation Sequence
            </div>
            {UCGI_STAGES.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 text-[11px] font-mono"
              >
                <span className="text-slate-800 dark:text-slate-200 truncate">
                  <strong>{st.id}</strong> · {st.capability}
                </span>
                <span className="text-slate-500 shrink-0">{st.maturity}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
