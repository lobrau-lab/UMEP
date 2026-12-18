import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  ShieldCheck,
  Download,
  PlusCircle,
  AlertTriangle,
  Copy,
  Check,
  Search,
  Info,
} from 'lucide-react';
import {
  auditAneCompileAndDispatch,
  compareAnePalettizationDispatch,
  getMilOpDeviceDiagnostics,
  type AneComputeUnit,
  type AneHandoffPayload,
  type AnePalettizationBits,
} from '../engine/ane';
import type { OptimizationCandidate } from '../engine/compatibility';

const MODEL_SIZE_PRESETS = [
  { label: 'Gemma-3-4B', paramsBillions: 4.3 },
  { label: 'Gemma-3-12B', paramsBillions: 12.18 },
  { label: 'gpt-oss:20b', paramsBillions: 20.91 },
];

interface MlComputePlanInspectorProps {
  handoff?: AneHandoffPayload | null;
  onInjectCandidate: (candidate: OptimizationCandidate, notice: string) => void;
}

export const MlComputePlanInspector: React.FC<MlComputePlanInspectorProps> = ({
  handoff,
  onInjectCandidate,
}) => {
  const [aneModelLabel, setAneModelLabel] = useState(
    handoff?.modelName ?? MODEL_SIZE_PRESETS[0].label
  );
  const [aneParamsB, setAneParamsB] = useState(
    handoff?.paramsBillions ?? MODEL_SIZE_PRESETS[0].paramsBillions
  );
  const [aneComputeUnit, setAneComputeUnit] = useState<AneComputeUnit>('CPU_AND_NE');
  const [anePalBits, setAnePalBits] = useState<AnePalettizationBits>(
    handoff?.palettizationBits ?? 4
  );
  const [aneMlStateKv, setAneMlStateKv] = useState(true);
  const [aneStaticBuckets, setAneStaticBuckets] = useState(
    handoff?.staticBucketsEnabled ?? true
  );
  const [aneVocabAligned64, setAneVocabAligned64] = useState(
    handoff?.vocabAligned64 ?? true
  );
  const [aneFp16Clamped, setAneFp16Clamped] = useState(
    handoff?.fp16RangeClamped ?? true
  );
  const [aneConcurrentMlx, setAneConcurrentMlx] = useState(false);
  const [aneDeviceFilter, setAneDeviceFilter] = useState<'ALL' | 'NeuralEngine' | 'GPU' | 'CPU'>('ALL');
  const [opSearchQuery, setOpSearchQuery] = useState('');
  const [selectedOpId, setSelectedOpId] = useState<string | null>(null);
  const [copiedAneCli, setCopiedAneCli] = useState(false);
  const [aneFunnelNotice, setAneFunnelNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!handoff) return;
    setAneModelLabel(handoff.modelName);
    setAneParamsB(handoff.paramsBillions);
    setAnePalBits(handoff.palettizationBits);
    setAneFp16Clamped(handoff.fp16RangeClamped);
    setAneStaticBuckets(handoff.staticBucketsEnabled);
    setAneVocabAligned64(handoff.vocabAligned64);
    setAneFunnelNotice(null);
  }, [handoff]);

  const aneAudit = useMemo(
    () =>
      auditAneCompileAndDispatch({
        modelName: aneModelLabel,
        paramsBillions: aneParamsB,
        palettizationBits: anePalBits,
        computeUnit: aneComputeUnit,
        statefulMlStateKv: aneMlStateKv,
        staticBucketsEnabled: aneStaticBuckets,
        vocabAligned64: aneVocabAligned64,
        fp16RangeClamped: aneFp16Clamped,
        concurrentMlxOrEvrdActive: aneConcurrentMlx,
      }),
    [
      aneModelLabel,
      aneParamsB,
      anePalBits,
      aneComputeUnit,
      aneMlStateKv,
      aneStaticBuckets,
      aneVocabAligned64,
      aneFp16Clamped,
      aneConcurrentMlx,
    ]
  );

  const altAneAudit = useMemo(
    () =>
      auditAneCompileAndDispatch({
        modelName: aneModelLabel,
        paramsBillions: aneParamsB,
        palettizationBits: anePalBits,
        computeUnit: aneComputeUnit === 'CPU_AND_NE' ? 'ALL' : 'CPU_AND_NE',
        statefulMlStateKv: aneMlStateKv,
        staticBucketsEnabled: aneStaticBuckets,
        vocabAligned64: aneVocabAligned64,
        fp16RangeClamped: aneFp16Clamped,
        concurrentMlxOrEvrdActive: aneConcurrentMlx,
      }),
    [
      aneModelLabel,
      aneParamsB,
      anePalBits,
      aneComputeUnit,
      aneMlStateKv,
      aneStaticBuckets,
      aneVocabAligned64,
      aneFp16Clamped,
      aneConcurrentMlx,
    ]
  );

  const aneBitMatrix = useMemo(
    () =>
      compareAnePalettizationDispatch({
        modelName: aneModelLabel,
        paramsBillions: aneParamsB,
        computeUnit: aneComputeUnit,
        statefulMlStateKv: aneMlStateKv,
        staticBucketsEnabled: aneStaticBuckets,
        vocabAligned64: aneVocabAligned64,
        fp16RangeClamped: aneFp16Clamped,
        concurrentMlxOrEvrdActive: aneConcurrentMlx,
      }),
    [
      aneModelLabel,
      aneParamsB,
      aneComputeUnit,
      aneMlStateKv,
      aneStaticBuckets,
      aneVocabAligned64,
      aneFp16Clamped,
      aneConcurrentMlx,
    ]
  );

  const deviceCostShare = useMemo(() => {
    const totals = { NeuralEngine: 0, GPU: 0, CPU: 0 };
    for (const row of aneAudit.opPlacements) {
      totals[row.preferredDevice] += row.costSharePct;
    }
    const grand = Math.max(0.001, totals.NeuralEngine + totals.GPU + totals.CPU);
    return {
      anePct: (totals.NeuralEngine / grand) * 100,
      gpuPct: (totals.GPU / grand) * 100,
      cpuPct: (totals.CPU / grand) * 100,
      conservedOps: aneAudit.aneOps + aneAudit.gpuOps + aneAudit.cpuFallbackOps,
      conservationVerified:
        aneAudit.aneOps + aneAudit.gpuOps + aneAudit.cpuFallbackOps === aneAudit.totalMilOps &&
        aneAudit.opPlacements.reduce((s, r) => s + r.opCount, 0) === aneAudit.totalMilOps,
    };
  }, [aneAudit]);

  const placementChartData = useMemo(
    () => [
      {
        device: 'Apple Neural Engine',
        opRatioPct: Number((aneAudit.aneDispatchRatio * 100).toFixed(1)),
        costSharePct: Number(deviceCostShare.anePct.toFixed(1)),
      },
      {
        device: 'Metal GPU',
        opRatioPct: Number((aneAudit.gpuDispatchRatio * 100).toFixed(1)),
        costSharePct: Number(deviceCostShare.gpuPct.toFixed(1)),
      },
      {
        device: 'CPU Fallback',
        opRatioPct: Number((aneAudit.cpuFallbackRatio * 100).toFixed(1)),
        costSharePct: Number(deviceCostShare.cpuPct.toFixed(1)),
      },
    ],
    [aneAudit, deviceCostShare]
  );

  const filteredOps = useMemo(() => {
    const q = opSearchQuery.trim().toLowerCase();
    return aneAudit.opPlacements.filter((row) => {
      if (aneDeviceFilter !== 'ALL' && row.preferredDevice !== aneDeviceFilter) return false;
      if (!q) return true;
      return (
        row.milOp.toLowerCase().includes(q) ||
        row.layerGroup.toLowerCase().includes(q) ||
        row.note.toLowerCase().includes(q)
      );
    });
  }, [aneAudit.opPlacements, aneDeviceFilter, opSearchQuery]);

  const inspectedOp =
    filteredOps.find((r) => r.opId === selectedOpId) ?? filteredOps[0] ?? null;
  const inspectedDiagnostics = inspectedOp ? getMilOpDeviceDiagnostics(inspectedOp) : null;

  const handleCopyAneCli = () => {
    navigator.clipboard?.writeText(aneAudit.compileCli).catch(() => {});
    setCopiedAneCli(true);
    setTimeout(() => setCopiedAneCli(false), 1800);
  };

  const handleDownloadComputePlan = () => {
    const payload = {
      schema: 'umep-mlcomputeplan-audit/v1',
      model: aneModelLabel,
      paramsBillions: aneParamsB,
      computeUnit: aneComputeUnit,
      palettizationBits: anePalBits,
      verdict: aneAudit.verdict,
      conservationVerified: deviceCostShare.conservationVerified,
      opPlacementSummary: {
        totalMilOps: aneAudit.totalMilOps,
        neuralEngine: {
          ops: aneAudit.aneOps,
          opRatioPct: Number((aneAudit.aneDispatchRatio * 100).toFixed(2)),
          costSharePct: Number(deviceCostShare.anePct.toFixed(2)),
        },
        gpu: {
          ops: aneAudit.gpuOps,
          opRatioPct: Number((aneAudit.gpuDispatchRatio * 100).toFixed(2)),
          costSharePct: Number(deviceCostShare.gpuPct.toFixed(2)),
        },
        cpu: {
          ops: aneAudit.cpuFallbackOps,
          opRatioPct: Number((aneAudit.cpuFallbackRatio * 100).toFixed(2)),
          costSharePct: Number(deviceCostShare.cpuPct.toFixed(2)),
        },
      },
      opPlacements: aneAudit.opPlacements,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mlcomputeplan-${aneModelLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleInjectAneIntoFunnel = () => {
    const id = `custom-ane-${aneModelLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${anePalBits}b`;
    const estPpl = anePalBits === 2 ? 18.4 : anePalBits === 4 ? 1.8 : anePalBits === 6 ? 0.6 : 0.2;
    const estBench = Number(
      Math.max(48, 77.6 - estPpl * 0.85 - aneAudit.cpuFallbackRatio * 18).toFixed(1)
    );
    const estLatency = Math.max(7, Math.round(1000 / Math.max(1, aneAudit.estimatedDecodeTokSec)));
    const candidate: OptimizationCandidate = {
      id,
      label: `CoreML ANE ${aneModelLabel} (${anePalBits}-bit LUT · ${(aneAudit.aneDispatchRatio * 100).toFixed(0)}% ANE)`,
      transforms: [
        `CoreML ${anePalBits}-bit LUT`,
        aneMlStateKv ? 'MLState KV' : 'Stateless KV',
        `MLComputePlan ${(aneAudit.aneDispatchRatio * 100).toFixed(1)}% NE`,
      ],
      supportedBackends: ['apple_ane', 'metal_mlx'],
      memoryGb: aneAudit.compiledArtifactGb,
      latencyMs: estLatency,
      throughputTokSec: aneAudit.estimatedDecodeTokSec,
      proxyPplRegressionPct: estPpl,
      jsonValidityPct: aneFp16Clamped ? 98.4 : 42.0,
      benchmarkScore: estBench,
    };
    const notice = `Injected "${candidate.label}" into the Pareto Funnel and switched Target Backend to apple_ane.`;
    setAneFunnelNotice(notice);
    onInjectCandidate(candidate, notice);
  };

  return (
    <section
      aria-label="CoreML MIL Lowering and MLComputePlan ANE Dispatch Auditor"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Stages 2 &amp; 3: CoreML / MIL Lowering &amp; MLComputePlan ANE Dispatch Auditor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Verify exact Apple Neural Engine, Metal GPU, and CPU op placement ratios so ComputeUnit.ALL never masks silent fallbacks on macOS Tahoe.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MODEL_SIZE_PRESETS.map((preset) => (
            <button
              key={`ane-${preset.label}`}
              type="button"
              onClick={() => {
                setAneModelLabel(preset.label);
                setAneParamsB(preset.paramsBillions);
                setAneFunnelNotice(null);
              }}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors ${
                aneModelLabel === preset.label
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-900 dark:border-slate-100 font-medium'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            data-testid="ane-export-plan-btn"
            onClick={handleDownloadComputePlan}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export mlcomputeplan.json</span>
          </button>
        </div>
      </div>

      {handoff && (
        <div
          data-testid="ane-handoff-banner"
          className="px-6 py-2.5 bg-blue-50/80 dark:bg-blue-950/35 border-b border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            Loaded Stage 1 QAT handoff from Training Lab: <span className="font-mono font-semibold">{handoff.modelName}</span> ({handoff.palettizationBits}-bit LUT · {handoff.sourceStageLabel})
          </span>
          <span className="font-mono text-[11px]">
            FP16 Clamp: {handoff.fp16RangeClamped ? 'ON' : 'OFF'} · Buckets: {handoff.staticBucketsEnabled ? 'Static' : 'Dynamic'}
          </span>
        </div>
      )}

      <div className="p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: CoreML Lowering Controls & Op/Cost Comparison Chart */}
        <div className="xl:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ane-compute-unit"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                CoreML ComputeUnits
              </label>
              <select
                id="ane-compute-unit"
                value={aneComputeUnit}
                onChange={(e) => setAneComputeUnit(e.target.value as AneComputeUnit)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="CPU_AND_NE">CPU_AND_NE (Strict ANE)</option>
                <option value="ALL">ALL (Check Silent Fallback)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="ane-audit-bits"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Weight Palettization
              </label>
              <select
                id="ane-audit-bits"
                value={anePalBits}
                onChange={(e) => setAnePalBits(Number(e.target.value) as AnePalettizationBits)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value={2}>2-bit LUT</option>
                <option value={4}>4-bit LUT (Recommended)</option>
                <option value={6}>6-bit LUT</option>
                <option value={8}>8-bit LUT</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="ane-mlstate"
                type="checkbox"
                checked={aneMlStateKv}
                onChange={(e) => setAneMlStateKv(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>MLState Stateful KV-Cache (macOS 15+ / Tahoe Zero-Copy)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="ane-static-buckets"
                type="checkbox"
                checked={aneStaticBuckets}
                onChange={(e) => setAneStaticBuckets(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Enumerated Static Sequence Buckets (128 / 512 / 1024 / 2048)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="ane-align-64"
                type="checkbox"
                checked={aneVocabAligned64}
                onChange={(e) => setAneVocabAligned64(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>64-Byte Channel &amp; Vocab Tile Alignment (V&apos; % 64 = 0)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="ane-audit-fp16"
                type="checkbox"
                checked={aneFp16Clamped}
                onChange={(e) => setAneFp16Clamped(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>BF16 → FP16 Range Clamped (|x| ≤ 65,504 Verified)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="ane-concurrent-mlx"
                type="checkbox"
                checked={aneConcurrentMlx}
                onChange={(e) => setAneConcurrentMlx(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Simulate Concurrent MLX/evrd Active (32 GB M5 RAM Contention)</span>
            </label>
          </div>

          {/* Op Ratio vs Compute Cost Share Bar Chart */}
          <div
            data-testid="ane-placement-chart"
            className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Op Ratio vs. Compute Cost Share (%)
              </span>
              <div className="flex items-center gap-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  Op Ratio %
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 inline-block" />
                  Cost Share %
                </span>
              </div>
            </div>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={placementChartData}
                  margin={{ top: 6, right: 8, left: -18, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                  <XAxis dataKey="device" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: '11px',
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      color: '#f8fafc',
                    }}
                    formatter={(val) => `${val ?? 0}%`}
                  />
                  <Bar dataKey="opRatioPct" name="Op Ratio" fill="#059669" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="costSharePct" name="Cost Share" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <button
            type="button"
            onClick={handleInjectAneIntoFunnel}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Inject ANE .mlmodelc into Pareto Funnel (apple_ane)</span>
          </button>

          {aneFunnelNotice && (
            <div className="p-2.5 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200">
              {aneFunnelNotice}
            </div>
          )}
        </div>

        {/* Right: MLComputePlan Op Placement, Conservation Check & Compile CLI */}
        <div className="xl:col-span-7 space-y-4">
          <div
            data-testid="ane-audit-verdict"
            className={`p-3.5 rounded-md border text-xs flex items-start justify-between gap-3 ${
              aneAudit.verdict === 'AUTHORIZED_ANE'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : aneAudit.verdict === 'DEGRADED_CPU_FALLBACK'
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
            }`}
          >
            <div className="space-y-0.5">
              <div className="font-mono font-semibold">{aneAudit.verdict}</div>
              <div>{aneAudit.verdictSummary}</div>
            </div>
            <span className="font-mono font-semibold whitespace-nowrap shrink-0">
              {aneAudit.estimatedDecodeTokSec} tok/s
            </span>
          </div>

          {aneAudit.memoryContentionWarning && (
            <div className="p-3 rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{aneAudit.memoryContentionWarning}</span>
            </div>
          )}

          {/* Stacked MLComputePlan Op Placement Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                MLComputePlan Op Placement ({aneAudit.totalMilOps.toLocaleString()} MIL ops)
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                NE {(aneAudit.aneDispatchRatio * 100).toFixed(1)}% · GPU {(aneAudit.gpuDispatchRatio * 100).toFixed(1)}% · CPU {(aneAudit.cpuFallbackRatio * 100).toFixed(1)}% ({aneAudit.fallbackOpCount} ops)
              </span>
            </div>
            <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
              <div
                title={`Apple Neural Engine: ${aneAudit.aneOps} ops`}
                style={{ width: `${aneAudit.aneDispatchRatio * 100}%` }}
                className="bg-emerald-600 h-full"
              />
              <div
                title={`Metal GPU: ${aneAudit.gpuOps} ops`}
                style={{ width: `${aneAudit.gpuDispatchRatio * 100}%` }}
                className="bg-blue-600 h-full"
              />
              <div
                title={`CPU Fallback: ${aneAudit.cpuFallbackOps} ops`}
                style={{ width: `${aneAudit.cpuFallbackRatio * 100}%` }}
                className="bg-red-500 h-full"
              />
            </div>
          </div>

          {/* Exact 3-Device Op Placement Ratio Verification Cards */}
          <div
            data-testid="ane-ratio-verification"
            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono tabular-nums"
          >
            <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-md">
              <div className="flex items-center justify-between font-sans text-[11px] text-emerald-900 dark:text-emerald-300">
                <span className="font-semibold">Apple Neural Engine</span>
                <span>ANE</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {(aneAudit.aneDispatchRatio * 100).toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">
                  {aneAudit.aneOps.toLocaleString()} ops
                </span>
              </div>
              <div className="mt-1 text-[11px] font-sans text-slate-600 dark:text-slate-400">
                Compute cost share: <span className="font-mono font-semibold">{deviceCostShare.anePct.toFixed(1)}%</span>
              </div>
            </div>

            <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-md">
              <div className="flex items-center justify-between font-sans text-[11px] text-blue-900 dark:text-blue-300">
                <span className="font-semibold">Metal GPU</span>
                <span>MPS</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-lg font-bold text-blue-700 dark:text-blue-400">
                  {(aneAudit.gpuDispatchRatio * 100).toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">
                  {aneAudit.gpuOps.toLocaleString()} ops
                </span>
              </div>
              <div className="mt-1 text-[11px] font-sans text-slate-600 dark:text-slate-400">
                Compute cost share: <span className="font-mono font-semibold">{deviceCostShare.gpuPct.toFixed(1)}%</span>
              </div>
            </div>

            <div className="p-3 bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-md">
              <div className="flex items-center justify-between font-sans text-[11px] text-rose-900 dark:text-rose-300">
                <span className="font-semibold">CPU Fallback</span>
                <span>AMX</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-lg font-bold text-rose-700 dark:text-rose-400">
                  {(aneAudit.cpuFallbackRatio * 100).toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">
                  {aneAudit.cpuFallbackOps.toLocaleString()} ops
                </span>
              </div>
              <div className="mt-1 text-[11px] font-sans text-slate-600 dark:text-slate-400">
                Compute cost share: <span className="font-mono font-semibold">{deviceCostShare.cpuPct.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* Op Conservation & CPU_AND_NE vs ALL Silent-Fallback Comparison */}
          <div
            data-testid="ane-computeunit-diff"
            className="p-3 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          >
            <div className="space-y-0.5">
              <div className="font-medium text-slate-800 dark:text-slate-200">
                Op Conservation Check:{' '}
                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                  {deviceCostShare.conservedOps.toLocaleString()} / {aneAudit.totalMilOps.toLocaleString()} MIL ops{' '}
                  {deviceCostShare.conservationVerified ? 'VERIFIED' : 'MISMATCH'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Counterfactual under{' '}
                <span className="font-mono font-semibold">
                  ComputeUnits.{aneComputeUnit === 'CPU_AND_NE' ? 'ALL' : 'CPU_AND_NE'}:
                </span>{' '}
                <span className="font-mono tabular-nums">
                  NE {(altAneAudit.aneDispatchRatio * 100).toFixed(1)}% · GPU{' '}
                  {(altAneAudit.gpuDispatchRatio * 100).toFixed(1)}% · CPU{' '}
                  {(altAneAudit.cpuFallbackRatio * 100).toFixed(1)}% ({altAneAudit.estimatedDecodeTokSec} tok/s)
                </span>
              </div>
            </div>
            <div className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
              aned Peak {aneAudit.anedCompilePeakRamGb.toFixed(1)} GB · Warmup{' '}
              {(aneAudit.estimatedWarmupMs / 1000).toFixed(0)}s / 180s
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Generated CoreML / aned Compilation &amp; MLComputePlan Audit CLI
              </span>
              <button
                type="button"
                onClick={handleCopyAneCli}
                className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
              >
                {copiedAneCli ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedAneCli ? 'Copied' : 'Copy CLI'}</span>
              </button>
            </div>
            <pre className="p-3 text-[11px] font-mono leading-relaxed bg-slate-950 text-slate-100 overflow-x-auto">
              {aneAudit.compileCli}
            </pre>
          </div>
        </div>
      </div>

      {/* 2 / 4 / 6 / 8-Bit LUT Op-Placement Ratio Verification Matrix */}
      <div
        data-testid="ane-bit-placement-matrix"
        className="border-t border-slate-200 dark:border-slate-800 px-6 py-4 bg-slate-50/40 dark:bg-slate-950/30"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              2 / 4 / 6 / 8-Bit LUT Cross-Device Placement Ratio Matrix ({aneComputeUnit})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Compare exact Apple Neural Engine, Metal GPU, and CPU fallback op ratios across all CoreML LUT bit-widths. Click a row to inspect its MIL ops below.
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {aneModelLabel} ({aneParamsB}B)
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {aneBitMatrix.map((row) => {
            const selected = row.bits === anePalBits;
            return (
              <button
                key={row.bits}
                type="button"
                data-testid={`ane-matrix-row-${row.bits}bit`}
                onClick={() => setAnePalBits(row.bits)}
                className={`text-left p-3 rounded-md border transition-colors ${
                  selected
                    ? 'bg-white dark:bg-slate-900 border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/30'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {row.bits}-bit LUT ({row.centroids})
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {row.compiledArtifactGb.toFixed(2)} GB
                  </span>
                </div>
                <div className="mt-2 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
                  <div
                    style={{ width: `${row.aneDispatchRatio * 100}%` }}
                    className="bg-emerald-600 h-full"
                  />
                  <div
                    style={{ width: `${row.gpuDispatchRatio * 100}%` }}
                    className="bg-blue-600 h-full"
                  />
                  <div
                    style={{ width: `${row.cpuFallbackRatio * 100}%` }}
                    className="bg-red-500 h-full"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    NE {(row.aneDispatchRatio * 100).toFixed(1)}%
                  </span>
                  <span className="text-blue-700 dark:text-blue-400">
                    GPU {(row.gpuDispatchRatio * 100).toFixed(1)}%
                  </span>
                  <span className="text-rose-700 dark:text-rose-400">
                    CPU {(row.cpuFallbackRatio * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <span>{row.estimatedDecodeTokSec} tok/s</span>
                  <span className="truncate max-w-[130px]">{row.verdict}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Op-by-Op MLComputePlan MIL Inspection Table + Click-to-Inspect Detail Strip */}
      <div className="border-t border-slate-200 dark:border-slate-800">
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              MLComputePlan MIL Operation Placement Inspector
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any MIL operation row to inspect supported compute devices and fallback remediation details.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Filter MIL operations by name"
                value={opSearchQuery}
                onChange={(e) => setOpSearchQuery(e.target.value)}
                placeholder="Filter MIL op or layer..."
                className="pl-7 pr-2.5 py-1 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-800 dark:text-slate-200 w-44"
              />
            </div>
            <div role="group" aria-label="Filter MIL operations by device" className="inline-flex items-center gap-1">
              {(['ALL', 'NeuralEngine', 'GPU', 'CPU'] as const).map((dev) => (
                <button
                  key={dev}
                  type="button"
                  onClick={() => setAneDeviceFilter(dev)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-colors ${
                    aneDeviceFilter === dev
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-900 dark:border-slate-100 font-medium'
                      : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                  }`}
                >
                  {dev === 'ALL' ? `All (${aneAudit.opPlacements.length})` : dev}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-6 py-2 font-medium">MIL Operation</th>
                <th className="px-3 py-2 font-medium">Graph Layer Group</th>
                <th className="px-3 py-2 font-medium">Ops</th>
                <th className="px-3 py-2 font-medium">Op Ratio</th>
                <th className="px-3 py-2 font-medium">Cost Share</th>
                <th className="px-3 py-2 font-medium">Compute Device</th>
                <th className="px-6 py-2 font-medium">MLComputePlan Diagnostic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredOps.map((row) => {
                const isSelected = inspectedOp?.opId === row.opId;
                return (
                  <tr
                    key={row.opId}
                    onClick={() => setSelectedOpId(row.opId)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/60 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="px-6 py-2.5 font-mono text-[11px] text-slate-900 dark:text-slate-100">
                      {row.milOp}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">
                      {row.layerGroup}
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {row.opCount.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {((row.opCount / Math.max(1, aneAudit.totalMilOps)) * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {row.costSharePct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold whitespace-nowrap">
                      <span
                        className={
                          row.preferredDevice === 'NeuralEngine'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : row.preferredDevice === 'GPU'
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-red-700 dark:text-red-400'
                        }
                      >
                        {row.preferredDevice}
                      </span>
                    </td>
                    <td className="px-6 py-2.5 text-slate-600 dark:text-slate-400">{row.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {inspectedOp && inspectedDiagnostics && (
          <div
            data-testid="ane-op-detail-strip"
            className="px-6 py-3 bg-slate-50/90 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          >
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {inspectedOp.milOp}
                </span>{' '}
                <span className="text-slate-600 dark:text-slate-400">
                  — {inspectedDiagnostics.remediation}
                </span>
              </div>
            </div>
            <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
              Supported: [{inspectedDiagnostics.supportedDevices.join(', ')}]
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
