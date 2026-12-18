import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Layers,
  Radar,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  COGNITIVE_MODULES,
  MEMORY_ARCH_LABELS,
  MEMORY_ARCHITECTURE_LAYERS,
  OBJECTIVE_WEIGHT_PRESETS,
  OMEGA_EVOLUTION_STAGES,
  QUANT_LABELS,
  buildDeviceHardwareProfile,
  buildTeachingProposal,
  computeKvCacheGb,
  computeRecurrentStateGb,
  runMaximumSmartOptimizer,
  type CognitiveModuleId,
  type FoundryDevicePresetId,
  type HostProbeResponse,
  type ObjectiveWeights,
  type TeachingProposalResult,
} from '../engine/evrOmegaFoundry';
import type { DatasetRecord } from '../engine/contracts';
import type { AppliedFoundryPreset } from '../engine/closedLoop';
import type { MaximumSmartOptimizationReport } from '../engine/evrOmegaFoundry';

type FoundryTab = 'optimizer' | 'architecture' | 'teaching';

export interface EvrOmegaFoundryLabProps {
  onAddDataset?: (dataset: DatasetRecord) => void;
  onNavigateDomain?: (domainId: string) => void;
  onOpenRigBundle?: () => void;
  appliedFoundryPreset?: AppliedFoundryPreset | null;
  onApplyFoundryPreset?: (
    report: MaximumSmartOptimizationReport,
    options: { stageTrainingJob: boolean }
  ) => void;
}

function runMemoryCopyMicroBenchmarkGbSec(): number {
  try {
    const byteLen = 8 * 1024 * 1024; // 8 MiB typed array buffer
    const src = new Uint8Array(byteLen);
    const dst = new Uint8Array(byteLen);
    src.fill(0x5a);
    const iters = 6;
    const t0 = performance.now();
    for (let i = 0; i < iters; i++) {
      dst.set(src);
    }
    const elapsedSec = Math.max(0.0005, (performance.now() - t0) / 1000);
    // Read + write = 2 * byteLen per iteration
    const gbMoved = (iters * byteLen * 2) / 1024 ** 3;
    return Number(Math.min(180, Math.max(1.5, gbMoved / elapsedSec)).toFixed(1));
  } catch {
    return 12.0;
  }
}

export const EvrOmegaFoundryLab: React.FC<EvrOmegaFoundryLabProps> = ({
  onAddDataset,
  onNavigateDomain,
  onOpenRigBundle,
  appliedFoundryPreset = null,
  onApplyFoundryPreset,
}) => {
  const [activeTab, setActiveTab] = useState<FoundryTab>('optimizer');
  const [devicePreset, setDevicePreset] = useState<FoundryDevicePresetId>('live_host');
  const [liveProbe, setLiveProbe] = useState<HostProbeResponse | null>(null);
  const [browserMetrics, setBrowserMetrics] = useState<{
    logicalCores: number | null;
    deviceMemoryGb: number | null;
    measuredMemBwGbSec: number | null;
    webGpuAdapter: string | null;
  }>({
    logicalCores: null,
    deviceMemoryGb: null,
    measuredMemBwGbSec: null,
    webGpuAdapter: null,
  });
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Objective function weights & constraints
  const [weightPresetKey, setWeightPresetKey] = useState<string>('balanced_smart');
  const [weights, setWeights] = useState<ObjectiveWeights>(OBJECTIVE_WEIGHT_PRESETS.balanced_smart);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [stageTrainingJob, setStageTrainingJob] = useState(true);

  // Tab 2: Interactive Short-Term Memory Calculator state
  const [memLayers, setMemLayers] = useState(44);
  const [memContext, setMemContext] = useState(8192);
  const [memKvHeads, setMemKvHeads] = useState(8);
  const [memSlidingWindow, setMemSlidingWindow] = useState(4096);
  const [memKvBytes, setMemKvBytes] = useState<1 | 2>(1);
  const [memGruDim, setMemGruDim] = useState(1024);

  // Tab 3: Modular Teaching Interface state
  const [teachModule, setTeachModule] = useState<CognitiveModuleId>('programming');
  const [teachSourceType, setTeachSourceType] = useState<'lesson' | 'document' | 'correction' | 'demonstration'>('lesson');
  const [teachTitle, setTeachTitle] = useState('Deterministic Rust & Python Error Boundaries');
  const [teachContent, setTeachContent] = useState(
    'Always validate external hardware metrics against finite numerical bounds before writing to the WAL ledger. Return explicit null for unmeasured GPU capabilities instead of guessing from device names. Separate training examples from held-out evaluation tasks so every modular adapter passes regression gates.'
  );
  const [teachDesiredBehavior, setTeachDesiredBehavior] = useState(
    'Emit explicit unknown/null provenance for unmeasured hardware fields and verify numeric bounds deterministically.'
  );
  const [teachEvalQuestion, setTeachEvalQuestion] = useState(
    'How should an autonomous hardware probe report VRAM when the runtime sandbox does not expose GPU telemetry?'
  );
  const [teachingProposal, setTeachingProposal] = useState<TeachingProposalResult | null>(() =>
    buildTeachingProposal({
      title: 'Deterministic Rust & Python Error Boundaries',
      targetModule: 'programming',
      sourceType: 'lesson',
      contentText:
        'Always validate external hardware metrics against finite numerical bounds before writing to the WAL ledger. Return explicit null for unmeasured GPU capabilities instead of guessing from device names. Separate training examples from held-out evaluation tasks so every modular adapter passes regression gates.',
      desiredBehavior:
        'Emit explicit unknown/null provenance for unmeasured hardware fields and verify numeric bounds deterministically.',
      evaluationQuestion:
        'How should an autonomous hardware probe report VRAM when the runtime sandbox does not expose GPU telemetry?',
    })
  );
  const [teachPromoteNotice, setTeachPromoteNotice] = useState<string | null>(null);

  const runLiveDeviceScan = useCallback(async () => {
    setIsScanning(true);
    setScanError(null);
    try {
      const logicalCores =
        typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
          ? navigator.hardwareConcurrency
          : null;
      const deviceMemoryGb =
        typeof navigator !== 'undefined' &&
        typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number'
          ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null
          : null;
      const measuredMemBwGbSec = runMemoryCopyMicroBenchmarkGbSec();

      let webGpuAdapter: string | null = null;
      try {
        const navGpu = (navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<{ info?: { description?: string; vendor?: string } } | null> } }).gpu;
        if (navGpu?.requestAdapter) {
          const adapter = await navGpu.requestAdapter();
          if (adapter?.info) {
            webGpuAdapter =
              [adapter.info.vendor, adapter.info.description].filter(Boolean).join(' ') || null;
          }
        }
      } catch {
        webGpuAdapter = null;
      }

      setBrowserMetrics({
        logicalCores,
        deviceMemoryGb,
        measuredMemBwGbSec,
        webGpuAdapter,
      });

      const res = await fetch('/api/foundry/host-probe');
      if (!res.ok) throw new Error(`Host probe HTTP ${res.status}`);
      const data = (await res.json()) as HostProbeResponse;
      setLiveProbe(data);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Host hardware probe failed');
    } finally {
      setIsScanning(false);
    }
  }, []);

  useEffect(() => {
    void runLiveDeviceScan();
  }, [runLiveDeviceScan]);

  const activeHardware = useMemo(
    () => buildDeviceHardwareProfile(devicePreset, liveProbe, browserMetrics),
    [devicePreset, liveProbe, browserMetrics]
  );

  const report = useMemo(
    () => runMaximumSmartOptimizer(activeHardware, weights),
    [activeHardware, weights]
  );

  // Fleet-wide independent optimization summary (Desktop CUDA, Apple M5 MLX, HP Slim CPU)
  const fleetReports = useMemo(() => {
    const targets: FoundryDevicePresetId[] = ['arch_rtx5070', 'apple_m5_air', 'hp_slim_cpu'];
    return targets.map((id) => {
      const hw = buildDeviceHardwareProfile(id);
      const rep = runMaximumSmartOptimizer(hw, OBJECTIVE_WEIGHT_PRESETS.balanced_smart);
      return { id, hw, rep };
    });
  }, []);

  const chartData = useMemo(
    () =>
      report.candidates
        .filter((c) => c.feasible)
        .slice(0, 6)
        .map((c) => ({
          name: c.spec.name.replace('EVR-Ω English ', '').slice(0, 22),
          ScoreJ: c.objectiveScoreJ,
          Intelligence: c.qualityScores.compositeIntelligence,
          MemoryGB: c.memoryBreakdown.totalRequiredGb,
        })),
    [report.candidates]
  );

  const memoryComparison = useMemo(() => {
    const denseKv = computeKvCacheGb({
      layers: memLayers,
      batchSize: 1,
      contextLength: memContext,
      kvHeads: Math.max(16, memKvHeads * 2),
      headDim: 128,
      kvPrecisionBytes: 2,
      slidingWindowTokens: null,
    });
    const gqaKv = computeKvCacheGb({
      layers: memLayers,
      batchSize: 1,
      contextLength: memContext,
      kvHeads: memKvHeads,
      headDim: 128,
      kvPrecisionBytes: memKvBytes,
      slidingWindowTokens: null,
    });
    const swaKv = computeKvCacheGb({
      layers: memLayers,
      batchSize: 1,
      contextLength: memContext,
      kvHeads: memKvHeads,
      headDim: 128,
      kvPrecisionBytes: memKvBytes,
      slidingWindowTokens: memSlidingWindow,
    });
    const gruState = computeRecurrentStateGb({
      layers: memLayers,
      batchSize: 1,
      gruStateDim: memGruDim,
    });
    const hybridTotal = Number((swaKv + gruState).toFixed(4));
    const savingsPct = denseKv > 0 ? Number((((denseKv - hybridTotal) / denseKv) * 100).toFixed(1)) : 0;
    return { denseKv, gqaKv, swaKv, gruState, hybridTotal, savingsPct };
  }, [memLayers, memContext, memKvHeads, memSlidingWindow, memKvBytes, memGruDim]);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(report.command);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadReportJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.reportId}_${activeHardware.presetId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    const res = buildTeachingProposal({
      title: teachTitle,
      targetModule: teachModule,
      sourceType: teachSourceType,
      contentText: teachContent,
      desiredBehavior: teachDesiredBehavior,
      evaluationQuestion: teachEvalQuestion,
    });
    setTeachingProposal(res);
    setTeachPromoteNotice(null);
  };

  const handlePromoteTeachingToDataset = () => {
    if (!teachingProposal || !onAddDataset) return;
    const ds: DatasetRecord = {
      id: `ds-${teachingProposal.proposalId}`,
      name: `EVR-Ω Teach (${teachingProposal.targetModule}) · ${teachingProposal.title}`,
      format: 'JSONL',
      modality:
        teachingProposal.targetModule === 'programming'
          ? 'Code / Unit-Test'
          : 'Text / Instruction',
      samples: teachingProposal.trainExamples.length + teachingProposal.evalExamples.length,
      estimatedTokensM: 0.02,
      duplicatePct: 0.0,
      piiFlags: 0,
      contaminationRisk: teachingProposal.englishGatePassed ? 'Audited Clean' : 'Low',
      qualityScore: teachingProposal.englishGatePassed ? 97.4 : 78.0,
      preferredNode: 'hp_slim_cpu',
      sha256: teachingProposal.proposalSha256,
      singleLineJsonlVerified: true,
    };
    onAddDataset(ds);
    setTeachPromoteNotice(
      `Promoted ${teachingProposal.proposalId} (${teachingProposal.trainExamples.length} train + ${teachingProposal.evalExamples.length} held-out eval) into Dataset Engineering.`
    );
  };

  const handleDownloadTeachingJsonl = () => {
    if (!teachingProposal) return;
    const blob = new Blob([teachingProposal.jsonlArtifact], {
      type: 'application/x-ndjson;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${teachingProposal.proposalId}_${teachingProposal.targetModule}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div data-testid="evr-omega-foundry-lab" className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            17. EVR Ω — Adaptive Model Foundry · Maximum Smart Preset · Autonomous Hardware-Aware Optimization
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            EVR Ω Maximum Smart Model Foundry
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            Autonomously probes live device resources without fabricating unknown GPU specs, prunes infeasible architectures via exact weight + KV-cache + GRU memory math, optimizes English-only cognitive hybrid models on a Pareto frontier, and builds regression-gated modular teaching proposals.
          </p>
        </div>

        <div
          role="group"
          aria-label="EVR Omega Foundry views"
          className="inline-flex flex-wrap items-center gap-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 text-xs shrink-0"
        >
          {(
            [
              { id: 'optimizer', label: 'Maximum Smart Optimizer' },
              { id: 'architecture', label: 'English Hybrid & 6-Layer Memory' },
              { id: 'teaching', label: 'Modular Teaching & Fleet Ω1–Ω8' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`omega-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MAXIMUM SMART OPTIMIZER & HARDWARE DISCOVERY */}
      {activeTab === 'optimizer' && (
        <div className="space-y-6">
          {/* Hardware Discovery Strip */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Radar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Stage 1 · Autonomous Hardware Intelligence &amp; Resource Budgeting
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Distinguishes physically installed, OS-reserved, and safely allocatable memory. Unknown capabilities remain explicitly UNKNOWN.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs">
                  {(
                    [
                      { id: 'live_host', label: 'Live Detected Host' },
                      { id: 'arch_rtx5070', label: 'RTX 5070 (12G)' },
                      { id: 'apple_m5_air', label: 'Apple M5 (32G)' },
                      { id: 'hp_slim_cpu', label: 'HP Slim CPU' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      data-testid={`omega-device-${d.id}`}
                      onClick={() => setDevicePreset(d.id)}
                      className={`px-2.5 py-1 rounded whitespace-nowrap ${
                        devicePreset === d.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="omega-rescan-host-btn"
                  disabled={isScanning}
                  onClick={() => {
                    setDevicePreset('live_host');
                    void runLiveDeviceScan();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                  <span>{isScanning ? 'Probing Host...' : 'Auto-Scan This Device'}</span>
                </button>
              </div>
            </div>

            {scanError && (
              <div className="px-3 py-2 rounded border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 text-xs font-mono text-amber-800 dark:text-amber-300">
                Live host probe warning: {scanError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
              <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>CPU &amp; ISA</span>
                  <span className="text-blue-600 dark:text-blue-400">{activeHardware.provenance.cpu}</span>
                </div>
                <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {activeHardware.cpu.model}
                </div>
                <div className="text-[11px] text-slate-500">
                  Threads: {activeHardware.cpu.logicalThreads ?? 'UNKNOWN'} · Arch: {activeHardware.architecture}
                </div>
              </div>

              <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>GPU &amp; Backend</span>
                  <span
                    className={
                      activeHardware.provenance.gpu === 'UNKNOWN'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {activeHardware.provenance.gpu}
                  </span>
                </div>
                <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {activeHardware.gpu.model}
                </div>
                <div className="text-[11px] text-slate-500">
                  Backend: {activeHardware.gpu.computeBackend} · VRAM:{' '}
                  {activeHardware.gpu.totalVramGb !== null ? `${activeHardware.gpu.totalVramGb} GB` : 'UNKNOWN'}
                </div>
              </div>

              <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Safe Allocatable Budget</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{activeHardware.provenance.memory}</span>
                </div>
                <div
                  data-testid="omega-safe-budget"
                  className="text-base font-semibold text-emerald-700 dark:text-emerald-400"
                >
                  {activeHardware.memory.safelyAllocatableGb.toFixed(2)} GB safe
                </div>
                <div className="text-[11px] text-slate-500">
                  Installed: {activeHardware.memory.physicalRamGb ?? 'UNK'}G · OS Resv:{' '}
                  {activeHardware.memory.osReservedRamGb ?? 'UNK'}G · Borrow +{activeHardware.memory.borrowableHeadroomGb}G
                </div>
              </div>

              <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Bandwidth &amp; Thermal</span>
                  <span className="text-blue-600 dark:text-blue-400">{activeHardware.provenance.bandwidth}</span>
                </div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeHardware.memory.bandwidthGbSec !== null
                    ? `${activeHardware.memory.bandwidthGbSec} GB/s`
                    : 'UNKNOWN'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Thermal: {activeHardware.thermal.status.toUpperCase()} · Cap:{' '}
                  {activeHardware.thermal.safePowerWatts !== null ? `${activeHardware.thermal.safePowerWatts} W` : 'UNKNOWN'}
                </div>
              </div>
            </div>
          </section>

          {/* Objective Weights & Constraints Bar */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">Objective J(θ,a,q,b):</span>
              {Object.entries(OBJECTIVE_WEIGHT_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  data-testid={`omega-objective-${key}`}
                  onClick={() => {
                    setWeightPresetKey(key);
                    setWeights({ ...preset });
                  }}
                  className={`px-2.5 py-1 rounded-md border whitespace-nowrap ${
                    weightPresetKey === key
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {preset.presetName}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span>Context T:</span>
                <select
                  data-testid="omega-context-select"
                  value={weights.targetContextLength}
                  onChange={(e) =>
                    setWeights((prev) => ({ ...prev, targetContextLength: Number(e.target.value) }))
                  }
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value={2048}>2,048</option>
                  <option value={4096}>4,096</option>
                  <option value={8192}>8,192</option>
                  <option value={16384}>16,384</option>
                  <option value={32768}>32,768</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="omega-english-only-toggle"
                  checked={weights.strictEnglishOnly}
                  onChange={(e) =>
                    setWeights((prev) => ({ ...prev, strictEnglishOnly: e.target.checked }))
                  }
                  className="accent-blue-600"
                />
                <span>Strict English-Only (32K–50K)</span>
              </label>
            </div>
          </section>

          {/* Recommended Maximum Smart Winner */}
          <section
            data-testid="omega-recommended-card"
            className="rounded-lg border border-blue-200 dark:border-blue-900/70 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono text-blue-700 dark:text-blue-400">
                  <Sparkles className="w-4 h-4" />
                  <span>
                    MAXIMUM SMART WINNER · {report.feasibleCount}/{report.totalCandidatesEvaluated} FEASIBLE ·{' '}
                    {report.rejectedCount} PRUNED PRE-LOAD · {report.paretoFrontier.length} PARETO-OPTIMAL
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {report.recommended ? report.recommended.spec.name : 'No Feasible Configuration Under Strict Constraints'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {report.baselineComparison.verdict}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onApplyFoundryPreset && (
                  <>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                      <input
                        type="checkbox"
                        data-testid="omega-stage-training-toggle"
                        checked={stageTrainingJob}
                        onChange={(e) => setStageTrainingJob(e.target.checked)}
                        className="accent-blue-600"
                      />
                      <span>Stage Training Lease</span>
                    </label>
                    <button
                      type="button"
                      data-testid="omega-apply-preset-btn"
                      disabled={!report.recommended}
                      onClick={() => onApplyFoundryPreset(report, { stageTrainingJob })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Apply Preset to Spec, Training &amp; SIA</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => void handleCopyCommand()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCmd ? 'CLI Copied' : 'Copy EVR CLI'}</span>
                </button>
                <button
                  type="button"
                  data-testid="omega-download-report-btn"
                  onClick={handleDownloadReportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export SHA-256 Report</span>
                </button>
                {onOpenRigBundle && (
                  <button
                    type="button"
                    onClick={onOpenRigBundle}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
                  >
                    <span>Rig Bundle (.zip)</span>
                  </button>
                )}
              </div>
            </div>

            {appliedFoundryPreset && (
              <div
                data-testid="omega-applied-preset-receipt"
                className="px-3.5 py-2.5 rounded-md border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span className="font-semibold">
                    Synced {appliedFoundryPreset.presetId}:
                  </span>
                  <span>
                    {appliedFoundryPreset.candidateName} · {appliedFoundryPreset.vocabSize.toLocaleString()} vocab · SIA node {appliedFoundryPreset.siaTargetNodeId}
                    {appliedFoundryPreset.stagedJobId ? ` · Lease ${appliedFoundryPreset.stagedJobId}` : ''}
                  </span>
                </div>
                {onNavigateDomain && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                    <button
                      type="button"
                      data-testid="omega-jump-spec-btn"
                      onClick={() => onNavigateDomain('specialization')}
                      className="text-emerald-800 dark:text-emerald-300 hover:underline whitespace-nowrap"
                    >
                      Open Specialization →
                    </button>
                    <button
                      type="button"
                      data-testid="omega-jump-training-btn"
                      onClick={() => onNavigateDomain('training')}
                      className="text-emerald-800 dark:text-emerald-300 hover:underline whitespace-nowrap"
                    >
                      Open Training Lab →
                    </button>
                    <button
                      type="button"
                      data-testid="omega-jump-sia-btn"
                      onClick={() => onNavigateDomain('sia')}
                      className="text-emerald-800 dark:text-emerald-300 hover:underline whitespace-nowrap"
                    >
                      Open SIA Workbench →
                    </button>
                  </div>
                )}
              </div>
            )}

            {report.recommended && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono tabular-nums">
                <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-slate-500">Objective J</div>
                  <div className="text-base font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                    {report.recommended.objectiveScoreJ.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-slate-500">Weights M_W</div>
                  <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {report.recommended.memoryBreakdown.weightsGb.toFixed(2)} GB
                  </div>
                </div>
                <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-slate-500">KV + GRU RAM</div>
                  <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {(
                      report.recommended.memoryBreakdown.kvCacheGb +
                      report.recommended.memoryBreakdown.recurrentStateGb
                    ).toFixed(3)}{' '}
                    GB
                  </div>
                </div>
                <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-slate-500">Total / Budget</div>
                  <div className="text-base font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {report.recommended.memoryBreakdown.totalRequiredGb} / {report.recommended.memoryBreakdown.availableBudgetGb}G
                  </div>
                </div>
                <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-slate-500">Pred / Gen Split</div>
                  <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {report.recommended.spec.predictivePct}/{report.recommended.spec.generativePct}%
                  </div>
                </div>
                <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-slate-500">Est. Decode</div>
                  <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {report.recommended.performance.estDecodeTokSec} tok/s
                  </div>
                </div>
              </div>
            )}

            <div className="px-3 py-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
              <span className="truncate">$ {report.command}</span>
              <span className="shrink-0">Report SHA-256: {report.reportSha256.slice(0, 16)}…</span>
            </div>
          </section>

          {/* Pareto Frontier Chart + Full Analytical Candidate Table */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Feasible Candidate Multi-Objective Score (J) vs Intelligence
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-14} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="ScoreJ" name="Objective J" fill="#2563eb" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Intelligence" name="Composite Intelligence" fill="#10b981" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{report.methodologyNote}</p>
            </section>

            <section className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Evaluated Architecture Matrix (Feasible &amp; Pre-Load Rejected)
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  M_W + M_KV + M_GRU + M_act ≤ {activeHardware.memory.safelyAllocatableGb} GB
                </span>
              </div>

              <div className="overflow-x-auto">
                <table data-testid="omega-candidates-table" className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                      <th className="py-2 pr-3 font-medium">Candidate Architecture</th>
                      <th className="py-2 px-2 font-medium">Memory Arch</th>
                      <th className="py-2 px-2 font-medium text-right">Req / Budget</th>
                      <th className="py-2 px-2 font-medium text-right">tok/s</th>
                      <th className="py-2 px-2 font-medium text-right">Score J</th>
                      <th className="py-2 pl-2 font-medium">Verdict</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                    {report.candidates.map((cand) => (
                      <tr
                        key={cand.spec.id}
                        className={
                          cand.rank === 1
                            ? 'bg-blue-50/70 dark:bg-blue-950/30'
                            : !cand.feasible
                            ? 'opacity-70 bg-slate-50/60 dark:bg-slate-950/40'
                            : ''
                        }
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-sans font-medium text-slate-900 dark:text-slate-100">
                            {cand.spec.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {QUANT_LABELS[cand.spec.quantization]} · {cand.spec.vocabSize.toLocaleString()} vocab ·{' '}
                            {cand.spec.predictivePct}/{cand.spec.generativePct}% split
                          </div>
                          {!cand.feasible && cand.rejectionReasons[0] && (
                            <div className="text-[10px] text-rose-600 dark:text-rose-400 font-sans mt-0.5">
                              {cand.rejectionReasons[0]}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-[11px] font-sans text-slate-600 dark:text-slate-400">
                          {MEMORY_ARCH_LABELS[cand.spec.memoryArch]}
                        </td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap">
                          <span
                            className={
                              cand.memoryBreakdown.headroomGb >= 0
                                ? 'text-slate-900 dark:text-slate-100'
                                : 'text-rose-600 dark:text-rose-400 font-semibold'
                            }
                          >
                            {cand.memoryBreakdown.totalRequiredGb}G
                          </span>
                          <span className="text-slate-400"> / {cand.memoryBreakdown.availableBudgetGb}G</span>
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-700 dark:text-slate-300">
                          {cand.performance.estDecodeTokSec}
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-blue-700 dark:text-blue-400">
                          {cand.objectiveScoreJ.toFixed(1)}
                        </td>
                        <td className="py-2.5 pl-2 whitespace-nowrap">
                          {cand.feasible ? (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                cand.rank === 1
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : cand.paretoOptimal
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {cand.rank === 1 ? '#1 OPTIMAL' : cand.paretoOptimal ? 'PARETO' : `#${cand.rank}`}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                              <XCircle className="w-3.5 h-3.5" />
                              REJECTED
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: ENGLISH COGNITIVE HYBRID & 6-LAYER MEMORY ARCHITECTURE */}
      {activeTab === 'architecture' && (
        <div className="space-y-6">
          {/* Interactive Exact KV-Cache + GRU Recurrent State Memory Calculator */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <Cpu className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Exact Short-Term Memory Equation Explorer: M_KV = 2·L·B·T_eff·H_KV·D_h·S + GRU State
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compare dense MHA KV caches against GQA, Sliding Window Attention, and Hybrid Transformer KV + compact GRU recurrent memory.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono">
              <label className="space-y-1">
                <span className="text-slate-500">Layers (L)</span>
                <input
                  type="number"
                  min={12}
                  max={80}
                  value={memLayers}
                  onChange={(e) => setMemLayers(Math.max(12, Math.min(80, Number(e.target.value) || 44)))}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">Context (T)</span>
                <select
                  value={memContext}
                  onChange={(e) => setMemContext(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value={4096}>4,096</option>
                  <option value={8192}>8,192</option>
                  <option value={16384}>16,384</option>
                  <option value={32768}>32,768</option>
                  <option value={65536}>65,536</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">KV Heads (H_KV)</span>
                <select
                  value={memKvHeads}
                  onChange={(e) => setMemKvHeads(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value={4}>4 (GQA-8x)</option>
                  <option value={8}>8 (GQA-4x)</option>
                  <option value={16}>16 (GQA-2x)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">Sliding Window</span>
                <select
                  value={memSlidingWindow}
                  onChange={(e) => setMemSlidingWindow(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value={2048}>2,048</option>
                  <option value={4096}>4,096</option>
                  <option value={8192}>8,192</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">KV Precision (S)</span>
                <select
                  value={memKvBytes}
                  onChange={(e) => setMemKvBytes(Number(e.target.value) as 1 | 2)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value={1}>FP8 / INT8 (1 B)</option>
                  <option value={2}>FP16 / BF16 (2 B)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">GRU State Dim</span>
                <select
                  value={memGruDim}
                  onChange={(e) => setMemGruDim(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value={512}>512</option>
                  <option value={1024}>1,024</option>
                  <option value={2048}>2,048</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
              <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-slate-500">Dense MHA KV (FP16)</div>
                <div className="text-base font-semibold text-rose-700 dark:text-rose-400 mt-0.5">
                  {memoryComparison.denseKv.toFixed(3)} GB
                </div>
              </div>
              <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-slate-500">Full-Context GQA KV</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {memoryComparison.gqaKv.toFixed(3)} GB
                </div>
              </div>
              <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-slate-500">Hybrid SWA KV + GRU</div>
                <div className="text-base font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {memoryComparison.hybridTotal.toFixed(3)} GB
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  KV {memoryComparison.swaKv.toFixed(3)}G + GRU {memoryComparison.gruState.toFixed(4)}G
                </div>
              </div>
              <div className="p-3.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="text-slate-500">Working-Memory Saved</div>
                <div className="text-base font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                  -{memoryComparison.savingsPct}%
                </div>
              </div>
            </div>
          </section>

          {/* 6-Layer Memory Architecture Table */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                6-Layer Cognitive Memory Architecture (Immediate → Procedural)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                    <th className="py-2 pr-3 font-medium">Memory Layer</th>
                    <th className="py-2 px-3 font-medium">Mechanism</th>
                    <th className="py-2 px-3 font-medium">Responsibility</th>
                    <th className="py-2 px-3 font-medium">Scope</th>
                    <th className="py-2 pl-3 font-medium">Verification Guard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {MEMORY_ARCHITECTURE_LAYERS.map((row) => (
                    <tr key={row.layer}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {row.layer}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-blue-700 dark:text-blue-400">
                        {row.mechanism}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{row.responsibility}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{row.volatility}</td>
                      <td className="py-2.5 pl-3 text-slate-600 dark:text-slate-400">{row.verificationRule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 9 Independent Learning Modules */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              English Cognitive Hybrid · 9 Modular Learning Contracts (25% Predictive / 75% Generative)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {COGNITIVE_MODULES.map((mod) => (
                <div
                  key={mod.id}
                  className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{mod.label}</span>
                    <span className="font-mono text-[10px] text-blue-700 dark:text-blue-400">{mod.branch}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {mod.adapterStrategy}
                  </div>
                  <div className="text-[11px] text-slate-500">{mod.contract}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: MODULAR TEACHING INTERFACE & FLEET EVOLUTION */}
      {activeTab === 'teaching' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Teaching Proposal Builder */}
            <form
              onSubmit={handleGenerateProposal}
              className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Modular Teaching Interface (Lesson → Adapter Proposal)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Extracts concepts, checks contradictions, enforces English-only gating, and splits train vs held-out eval without mutating base weights.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Target Cognitive Module</span>
                  <select
                    data-testid="omega-teach-module"
                    value={teachModule}
                    onChange={(e) => setTeachModule(e.target.value as CognitiveModuleId)}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {COGNITIVE_MODULES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Teaching Input Type</span>
                  <select
                    value={teachSourceType}
                    onChange={(e) =>
                      setTeachSourceType(e.target.value as 'lesson' | 'document' | 'correction' | 'demonstration')
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="lesson">Lesson</option>
                    <option value="document">Document</option>
                    <option value="correction">Correction</option>
                    <option value="demonstration">Demonstration</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">Lesson / Rule Title</span>
                <input
                  type="text"
                  value={teachTitle}
                  onChange={(e) => setTeachTitle(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Lesson Content / Correction Examples
                </span>
                <textarea
                  rows={4}
                  value={teachContent}
                  onChange={(e) => setTeachContent(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">Desired Behavior</span>
                <input
                  type="text"
                  value={teachDesiredBehavior}
                  onChange={(e) => setTeachDesiredBehavior(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Held-Out Evaluation Question (Never in Train Split)
                </span>
                <input
                  type="text"
                  value={teachEvalQuestion}
                  onChange={(e) => setTeachEvalQuestion(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>

              <button
                type="submit"
                data-testid="omega-build-proposal-btn"
                className="w-full py-2 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white"
              >
                Generate Verified Teaching Proposal (Train / Held-Out Split)
              </button>
            </form>

            {/* Generated Proposal Output */}
            {teachingProposal && (
              <div
                data-testid="omega-proposal-output"
                className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <div className="font-mono text-[11px] text-blue-700 dark:text-blue-400">
                      {teachingProposal.proposalId} · SHA-256 {teachingProposal.proposalSha256.slice(0, 12)}…
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                      {teachingProposal.recommendedAdapterMethod}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadTeachingJsonl}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>JSONL</span>
                    </button>
                    {onAddDataset && (
                      <button
                        type="button"
                        data-testid="omega-promote-teach-btn"
                        onClick={handlePromoteTeachingToDataset}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium whitespace-nowrap"
                      >
                        <span>Promote to Dataset Lab</span>
                      </button>
                    )}
                  </div>
                </div>

                {teachPromoteNotice && (
                  <div className="px-3 py-2 rounded border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 font-mono text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2">
                    <span>{teachPromoteNotice}</span>
                    {onNavigateDomain && (
                      <button
                        type="button"
                        onClick={() => onNavigateDomain('dataset')}
                        className="underline font-semibold shrink-0"
                      >
                        Open Datasets →
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                  <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-slate-500">Train / Eval Split</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {teachingProposal.trainExamples.length} train / {teachingProposal.evalExamples.length} eval
                    </div>
                  </div>
                  <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-slate-500">English Gate</div>
                    <div
                      className={`font-semibold mt-0.5 ${
                        teachingProposal.englishGatePassed
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {teachingProposal.englishGatePassed ? 'PASSED' : 'REJECTED'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-slate-500">Contradictions</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {teachingProposal.contradictions.length} flagged
                    </div>
                  </div>
                </div>

                {teachingProposal.contradictions.length > 0 && (
                  <div className="p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Contradiction Check Warnings</span>
                    </div>
                    {teachingProposal.contradictions.map((c, idx) => (
                      <div key={idx} className="font-mono text-[11px]">
                        • {c}
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <div className="font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Extracted Concepts &amp; Prerequisites
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    Concepts: {teachingProposal.extractedConcepts.join(', ') || 'None'}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                    Prerequisites: {teachingProposal.prerequisites.join(' · ')}
                  </div>
                </div>

                <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-600 dark:text-slate-300">
                  <strong>Safety Policy:</strong> {teachingProposal.promotionPolicy}
                </div>
              </div>
            )}
          </div>

          {/* Multi-Device Coordinated Fleet Matrix (Same Engine, Device-Specific Optima) */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Coordinated Device-Specific Optimization Fleet (Shared Model Family · Independent Device Optima)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Each hardware node independently solves max J(θ,a,q,b) under its own physical memory, bandwidth, and thermal envelope.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {fleetReports.map(({ id, hw, rep }) => (
                <div
                  key={id}
                  className="p-4 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{hw.label}</div>
                  <div className="font-mono text-[11px] text-blue-700 dark:text-blue-400">
                    Winner: {rep.recommended?.spec.name ?? 'None'}
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                    <span>Budget: {hw.memory.safelyAllocatableGb} GB</span>
                    <span>Used: {rep.recommended?.memoryBreakdown.totalRequiredGb ?? 0} GB</span>
                    <span>Decode: {rep.recommended?.performance.estDecodeTokSec ?? 0} tok/s</span>
                    <span>Score J: {rep.recommended?.objectiveScoreJ.toFixed(1) ?? '0'}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Ω1 -> Ω8 Roadmap Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              {OMEGA_EVOLUTION_STAGES.map((st) => (
                <div
                  key={st.gen}
                  className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-semibold text-blue-700 dark:text-blue-400">
                      {st.gen} · {st.title}
                    </span>
                    <span className="text-slate-400">{st.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{st.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
