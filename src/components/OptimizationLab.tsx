import React, { useMemo, useState } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  Sliders,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Cpu,
  Copy,
  Check,
  PlusCircle,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import {
  runThreeStageOptimizationFunnel,
  SEED_OPTIMIZATION_CANDIDATES,
  type OptimizationCandidate,
  type OptimizationTarget,
} from '../engine/compatibility';
import {
  estimateMlxGroupQuantization,
  generateMlxConvertCli,
  type MlxGroupSize,
  type MlxQuantBits,
} from '../engine/mlxTools';
import {
  auditAneCompileAndDispatch,
  type AneComputeUnit,
  type AnePalettizationBits,
} from '../engine/ane';
import type { ComputeBackend } from '../engine/contracts';

const MLX_BIT_STEPS: MlxQuantBits[] = [2, 3, 4, 8];
const MLX_GROUP_STEPS: MlxGroupSize[] = [32, 64, 128];

const MODEL_SIZE_PRESETS = [
  { label: 'Gemma-3-4B', paramsBillions: 4.3 },
  { label: 'Gemma-3-12B', paramsBillions: 12.18 },
  { label: 'gpt-oss:20b', paramsBillions: 20.91 },
  { label: 'Gemma-3-27B', paramsBillions: 27.43 },
];

export const OptimizationLab: React.FC = () => {
  const [target, setTarget] = useState<OptimizationTarget>({
    maxMemoryGb: 10.0,
    minBenchmarkScore: 76.0,
    maxLatencyMs: 25,
    maxPplRegressionPct: 15,
    preferredBackend: 'metal_mlx',
    maxTrials: 12,
    maxWallClockMinutes: 45,
    maxThermalThrottleSeconds: 300,
  });

  // Interactive MLX 2/3/4/8-bit Group-Size Quantization Estimator state
  const [quantModelLabel, setQuantModelLabel] = useState(MODEL_SIZE_PRESETS[1].label);
  const [quantParamsB, setQuantParamsB] = useState(MODEL_SIZE_PRESETS[1].paramsBillions);
  const [bitIndex, setBitIndex] = useState(2); // 0=2-bit, 1=3-bit, 2=4-bit, 3=8-bit
  const [groupIndex, setGroupIndex] = useState(1); // 0=32, 1=64, 2=128
  const [keepEmbeddingsBf16, setKeepEmbeddingsBf16] = useState(true);
  const [evalContextLength, setEvalContextLength] = useState(4096);
  const [copiedQuantCli, setCopiedQuantCli] = useState(false);
  const [customCandidates, setCustomCandidates] = useState<OptimizationCandidate[]>([]);
  const [addedToFunnelNotice, setAddedToFunnelNotice] = useState<string | null>(null);

  // Stages 2 & 3: CoreML / MIL Lowering & MLComputePlan ANE Dispatch Auditor state
  const [aneModelLabel, setAneModelLabel] = useState(MODEL_SIZE_PRESETS[0].label);
  const [aneParamsB, setAneParamsB] = useState(MODEL_SIZE_PRESETS[0].paramsBillions);
  const [aneComputeUnit, setAneComputeUnit] = useState<AneComputeUnit>('CPU_AND_NE');
  const [anePalBits, setAnePalBits] = useState<AnePalettizationBits>(4);
  const [aneMlStateKv, setAneMlStateKv] = useState(true);
  const [aneStaticBuckets, setAneStaticBuckets] = useState(true);
  const [aneVocabAligned64, setAneVocabAligned64] = useState(true);
  const [aneFp16Clamped, setAneFp16Clamped] = useState(true);
  const [aneConcurrentMlx, setAneConcurrentMlx] = useState(false);
  const [aneDeviceFilter, setAneDeviceFilter] = useState<'ALL' | 'NeuralEngine' | 'GPU' | 'CPU'>('ALL');
  const [copiedAneCli, setCopiedAneCli] = useState(false);
  const [aneFunnelNotice, setAneFunnelNotice] = useState<string | null>(null);

  const selectedBits = MLX_BIT_STEPS[bitIndex];
  const selectedGroupSize = MLX_GROUP_STEPS[groupIndex];

  const quantEstimate = useMemo(
    () =>
      estimateMlxGroupQuantization({
        modelLabel: quantModelLabel,
        paramsBillions: quantParamsB,
        bits: selectedBits,
        groupSize: selectedGroupSize,
        keepEmbeddingsBf16,
        evalContextLength,
      }),
    [quantModelLabel, quantParamsB, selectedBits, selectedGroupSize, keepEmbeddingsBf16, evalContextLength]
  );

  const quantCli = useMemo(
    () =>
      generateMlxConvertCli({
        modelLabel: quantModelLabel,
        paramsBillions: quantParamsB,
        bits: selectedBits,
        groupSize: selectedGroupSize,
        keepEmbeddingsBf16,
        evalContextLength,
      }),
    [quantModelLabel, quantParamsB, selectedBits, selectedGroupSize, keepEmbeddingsBf16, evalContextLength]
  );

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

  const allCandidates = useMemo(
    () => [...customCandidates, ...SEED_OPTIMIZATION_CANDIDATES],
    [customCandidates]
  );

  const results = useMemo(
    () => runThreeStageOptimizationFunnel(allCandidates, target),
    [allCandidates, target]
  );

  const handleCopyAneCli = () => {
    navigator.clipboard?.writeText(aneAudit.compileCli).catch(() => {});
    setCopiedAneCli(true);
    setTimeout(() => setCopiedAneCli(false), 1800);
  };

  const handleInjectAneIntoFunnel = () => {
    const id = `custom-ane-${aneModelLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${anePalBits}b`;
    const estPpl = anePalBits === 2 ? 18.4 : anePalBits === 4 ? 1.8 : anePalBits === 6 ? 0.6 : 0.2;
    const estBench = Number(Math.max(48, 77.6 - estPpl * 0.85 - (aneAudit.cpuFallbackRatio * 18)).toFixed(1));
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
    setCustomCandidates((prev) => [candidate, ...prev.filter((c) => c.id !== id)]);
    setTarget((prev) => ({ ...prev, preferredBackend: 'apple_ane' }));
    setAneFunnelNotice(
      `Injected "${candidate.label}" into the Pareto Funnel and switched Target Backend to apple_ane.`
    );
  };

  const handleCopyQuantCli = () => {
    navigator.clipboard?.writeText(quantCli).catch(() => {});
    setCopiedQuantCli(true);
    setTimeout(() => setCopiedQuantCli(false), 1800);
  };

  const handleInjectIntoFunnel = () => {
    const id = `custom-mlx-${quantModelLabel.toLowerCase()}-${selectedBits}b-g${selectedGroupSize}`;
    const estBench = Number(Math.max(46, 78.4 - quantEstimate.estimatedPplDeltaPct * 0.72).toFixed(1));
    const estLatency = Math.max(8, Math.round(quantEstimate.totalDiskWeightsGb * 2.4));
    const candidate: OptimizationCandidate = {
      id,
      label: `Custom ${quantModelLabel} MLX ${selectedBits}-bit (g=${selectedGroupSize})`,
      transforms: [
        `MLX Affine ${selectedBits}-bit`,
        `group_size=${selectedGroupSize}`,
        keepEmbeddingsBf16 ? 'BF16 Embed/Head' : 'Quantized Embeds',
      ],
      supportedBackends: ['metal_mlx'],
      memoryGb: quantEstimate.totalDiskWeightsGb,
      latencyMs: estLatency,
      throughputTokSec: Math.round(1000 / estLatency),
      proxyPplRegressionPct: quantEstimate.estimatedPplDeltaPct,
      jsonValidityPct: selectedBits === 2 ? 64.0 : selectedBits === 3 ? 94.2 : 98.8,
      benchmarkScore: estBench,
    };
    setCustomCandidates((prev) => [candidate, ...prev.filter((c) => c.id !== id)]);
    setAddedToFunnelNotice(
      `Injected "${candidate.label}" (${candidate.memoryGb} GB, +${candidate.proxyPplRegressionPct}% ΔPPL) into the 3-Stage Pareto Funnel below.`
    );
  };

  const paretoCount = results.filter((r) => r.stageOutcome === 'PARETO_OPTIMAL').length;
  const stage1Elim = results.filter((r) => r.stageOutcome === 'ELIMINATED_STAGE_1_ANALYTICAL').length;
  const stage2Elim = results.filter((r) => r.stageOutcome === 'ELIMINATED_STAGE_2_PROXY_GATE').length;
  const dominatedCount = results.filter((r) => r.stageOutcome === 'DOMINATED_STAGE_3').length;

  const getColor = (outcome: string) => {
    switch (outcome) {
      case 'PARETO_OPTIMAL':
        return '#1d4ed8';
      case 'DOMINATED_STAGE_3':
        return '#0f766e';
      case 'ELIMINATED_STAGE_2_PROXY_GATE':
        return '#d97706';
      default:
        return '#94a3b8';
    }
  };

  const weightBarScale = Math.max(1, quantEstimate.bf16BaselineGb);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          07. Optimization Laboratory · Sub-Engines 09 (Optimization) &amp; 10 (MLX Affine Quantization)
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          MLX Group-Size Quantizer &amp; 3-Stage Pareto Elimination Funnel
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Model exact 2-bit, 3-bit, 4-bit, and 8-bit Apple MLX affine group-size memory footprints,
          then gate candidate compression recipes through analytical pre-filtering, fast proxy PPL checks,
          and Pareto frontier selection.
        </p>
      </div>

      {/* Interactive 2/3/4/8-bit MLX Group-Size Quantization Slider & Memory Estimator Card */}
      <section
        aria-label="MLX Group-Size Quantization Estimator"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Cpu className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Apple MLX Affine Quantization (2 / 3 / 4 / 8-bit) &amp; Group-Size Memory Estimator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Effective bits/param = b + 32 / group_size (FP16 scale + FP16 bias stored per group).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MODEL_SIZE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setQuantModelLabel(preset.label);
                  setQuantParamsB(preset.paramsBillions);
                  setAddedToFunnelNotice(null);
                }}
                className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors ${
                  quantModelLabel === preset.label
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-900 dark:border-slate-100 font-medium'
                    : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Bit-Width & Group-Size Sliders */}
          <div className="xl:col-span-5 space-y-5">
            {/* Bit-Width Slider (2, 3, 4, 8-bit) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="mlx-bits-slider"
                  className="font-medium text-slate-800 dark:text-slate-200"
                >
                  Quantization Bit-Width (--q-bits)
                </label>
                <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                  {selectedBits}-bit Affine
                </span>
              </div>
              <input
                id="mlx-bits-slider"
                type="range"
                min={0}
                max={3}
                step={1}
                value={bitIndex}
                onChange={(e) => {
                  setBitIndex(Number(e.target.value));
                  setAddedToFunnelNotice(null);
                }}
                className="w-full accent-blue-700"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {MLX_BIT_STEPS.map((b, idx) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      setBitIndex(idx);
                      setAddedToFunnelNotice(null);
                    }}
                    className={`py-1 text-xs font-mono rounded border transition-colors ${
                      bitIndex === idx
                        ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                    }`}
                  >
                    {b}-bit
                  </button>
                ))}
              </div>
            </div>

            {/* Group-Size Slider (32, 64, 128) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="mlx-group-slider"
                  className="font-medium text-slate-800 dark:text-slate-200"
                >
                  MLX Group Size (--q-group-size)
                </label>
                <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                  g = {selectedGroupSize} (+{(32 / selectedGroupSize).toFixed(2)} bpp metadata)
                </span>
              </div>
              <input
                id="mlx-group-slider"
                type="range"
                min={0}
                max={2}
                step={1}
                value={groupIndex}
                onChange={(e) => {
                  setGroupIndex(Number(e.target.value));
                  setAddedToFunnelNotice(null);
                }}
                className="w-full accent-blue-700"
              />
              <div className="grid grid-cols-3 gap-1.5">
                {MLX_GROUP_STEPS.map((g, idx) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGroupIndex(idx);
                      setAddedToFunnelNotice(null);
                    }}
                    className={`py-1 text-xs font-mono rounded border transition-colors ${
                      groupIndex === idx
                        ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                    }`}
                  >
                    g={g}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                g=32 maximizes accuracy (+1.00 bpp overhead) · g=64 is MLX default (+0.50 bpp) · g=128 minimizes RAM (+0.25 bpp).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="mlx-eval-ctx"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  KV Cache Context
                </label>
                <select
                  id="mlx-eval-ctx"
                  value={evalContextLength}
                  onChange={(e) => setEvalContextLength(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={4096}>4,096 tokens</option>
                  <option value={8192}>8,192 tokens</option>
                  <option value={16384}>16,384 tokens</option>
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepEmbeddingsBf16}
                    onChange={(e) => setKeepEmbeddingsBf16(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Keep Embed/LM-Head BF16</span>
                </label>
              </div>
            </div>

            <button
              type="button"
              onClick={handleInjectIntoFunnel}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Test {selectedBits}-bit (g={selectedGroupSize}) in Pareto Funnel Below</span>
            </button>

            {addedToFunnelNotice && (
              <div className="p-2.5 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200">
                {addedToFunnelNotice}
              </div>
            )}
          </div>

          {/* Right: Live MLX Memory Footprint, Quality Drift & CLI */}
          <div className="xl:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Quantized Disk</div>
                <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  {quantEstimate.totalDiskWeightsGb.toFixed(2)} GB
                </div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {quantEstimate.compressionRatio.toFixed(2)}× vs BF16
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Effective Bits</div>
                <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {quantEstimate.effectiveBitsPerParam.toFixed(2)} bpp
                </div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  +{quantEstimate.scaleBiasOverheadGb.toFixed(2)} GB scales
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Inference Peak</div>
                <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {quantEstimate.inferencePeakGb.toFixed(2)} GB
                </div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  QLoRA: {quantEstimate.qloraTrainingPeakGb.toFixed(1)} GB
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Est. Proxy ΔPPL</div>
                <div
                  className={`mt-1 text-lg font-semibold font-mono tabular-nums ${
                    quantEstimate.qualityLevel === 'ok'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : quantEstimate.qualityLevel === 'warn'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  +{quantEstimate.estimatedPplDeltaPct.toFixed(2)}%
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {quantEstimate.qualityTier}
                </div>
              </div>
            </div>

            {/* Compression Ratio Bar vs BF16 */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  Weight Footprint vs BF16 Baseline ({quantEstimate.bf16BaselineGb.toFixed(1)} GB)
                </span>
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  Body {quantEstimate.quantizedBodyGb.toFixed(2)} GB · Scales {quantEstimate.scaleBiasOverheadGb.toFixed(2)} GB · Embeds {quantEstimate.embeddingsAndHeadGb.toFixed(2)} GB
                </span>
              </div>
              <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
                <div
                  style={{ width: `${(quantEstimate.quantizedBodyGb / weightBarScale) * 100}%` }}
                  className="bg-blue-600 h-full"
                />
                <div
                  style={{ width: `${(quantEstimate.scaleBiasOverheadGb / weightBarScale) * 100}%` }}
                  className="bg-amber-500 h-full"
                />
                <div
                  style={{ width: `${(quantEstimate.embeddingsAndHeadGb / weightBarScale) * 100}%` }}
                  className="bg-teal-500 h-full"
                />
              </div>
            </div>

            {/* Hardware & Funnel Verdicts */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Apple M5 32 GB (Infer)</div>
                <div className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                  {quantEstimate.m5InferenceFit}
                </div>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Apple M5 QLoRA Train</div>
                <div className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                  {quantEstimate.m5TrainFit}
                </div>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Funnel Gate Prediction</div>
                <div
                  className={`mt-0.5 font-mono font-semibold ${
                    quantEstimate.funnelStageVerdict === 'PASSES_STAGE_1_AND_2'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {quantEstimate.funnelStageVerdict}
                </div>
              </div>
            </div>

            {/* Generated mlx_lm.convert Command */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Generated MLX Convert &amp; Quantize Command
                </span>
                <button
                  type="button"
                  onClick={handleCopyQuantCli}
                  className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                >
                  {copiedQuantCli ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedQuantCli ? 'Copied' : 'Copy CLI'}</span>
                </button>
              </div>
              <pre className="p-3 text-[11px] font-mono leading-relaxed bg-slate-950 text-slate-100 overflow-x-auto">
                {quantCli}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Stages 2 & 3: CoreML / MIL Lowering & MLComputePlan ANE Dispatch Auditor */}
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
                Audit exact NeuralEngine vs GPU vs CPU op placement so ComputeUnit.ALL never hides silent CPU fallbacks on macOS Tahoe.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MODEL_SIZE_PRESETS.slice(0, 3).map((preset) => (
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
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: CoreML Lowering Controls */}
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

          {/* Right: MLComputePlan Op Placement, aned Warmup & Compile CLI */}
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">ANE Dispatch</div>
                <div className="mt-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  {(aneAudit.aneDispatchRatio * 100).toFixed(1)}%
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">CPU Fallbacks</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {aneAudit.fallbackOpCount} ops
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">aned Compile Peak</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {aneAudit.anedCompilePeakRamGb.toFixed(1)} GB
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">WARMING_UP</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {(aneAudit.estimatedWarmupMs / 1000).toFixed(0)}s / 180s
                </div>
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

        {/* Op-by-Op MLComputePlan MIL Inspection Table */}
        <div className="border-t border-slate-200 dark:border-slate-800">
          <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                MLComputePlan MIL Operation Placement Inspector
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Exact per-operation device routing reported by CoreML MLComputePlan across NeuralEngine, GPU, and CPU.
              </p>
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-2 font-medium">MIL Operation</th>
                  <th className="px-3 py-2 font-medium">Graph Layer Group</th>
                  <th className="px-3 py-2 font-medium">Ops</th>
                  <th className="px-3 py-2 font-medium">Share</th>
                  <th className="px-3 py-2 font-medium">Compute Device</th>
                  <th className="px-6 py-2 font-medium">MLComputePlan Diagnostic</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {aneAudit.opPlacements
                  .filter((row) => aneDeviceFilter === 'ALL' || row.preferredDevice === aneDeviceFilter)
                  .map((row) => (
                    <tr key={row.opId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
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
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Controls + Scatter Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Sliders className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Target Envelope &amp; Budget Circuit Breakers
            </h2>
          </div>

          <div>
            <label htmlFor="opt-backend" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Accelerator Backend
            </label>
            <select
              id="opt-backend"
              value={target.preferredBackend}
              onChange={(e) =>
                setTarget((t) => ({ ...t, preferredBackend: e.target.value as ComputeBackend }))
              }
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              <option value="metal_mlx">Apple M5 MLX (metal_mlx)</option>
              <option value="apple_ane">Apple M5 ANE (apple_ane)</option>
              <option value="cuda">Arch RTX 5070 (cuda)</option>
              <option value="cpu">HP Slim CPU (cpu)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="opt-mem" className="font-medium text-slate-700 dark:text-slate-300">
                Max Memory Ceiling
              </label>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {target.maxMemoryGb.toFixed(1)} GB
              </span>
            </div>
            <input
              id="opt-mem"
              type="range"
              min={3}
              max={18}
              step={0.5}
              value={target.maxMemoryGb}
              onChange={(e) => setTarget((t) => ({ ...t, maxMemoryGb: Number(e.target.value) }))}
              className="w-full accent-blue-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="opt-bench" className="font-medium text-slate-700 dark:text-slate-300">
                Min Benchmark Score Floor
              </label>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {target.minBenchmarkScore.toFixed(1)}
              </span>
            </div>
            <input
              id="opt-bench"
              type="range"
              min={60}
              max={78}
              step={0.5}
              value={target.minBenchmarkScore}
              onChange={(e) => setTarget((t) => ({ ...t, minBenchmarkScore: Number(e.target.value) }))}
              className="w-full accent-blue-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="opt-lat" className="font-medium text-slate-700 dark:text-slate-300">
                Max Token Latency Ceiling
              </label>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {target.maxLatencyMs} ms/tok
              </span>
            </div>
            <input
              id="opt-lat"
              type="range"
              min={8}
              max={45}
              step={1}
              value={target.maxLatencyMs}
              onChange={(e) => setTarget((t) => ({ ...t, maxLatencyMs: Number(e.target.value) }))}
              className="w-full accent-blue-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="opt-ppl" className="font-medium text-slate-700 dark:text-slate-300">
                Stage 2 Proxy PPL Hard Cutoff
              </label>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                +{target.maxPplRegressionPct}%
              </span>
            </div>
            <input
              id="opt-ppl"
              type="range"
              min={1}
              max={25}
              step={1}
              value={target.maxPplRegressionPct}
              onChange={(e) => setTarget((t) => ({ ...t, maxPplRegressionPct: Number(e.target.value) }))}
              className="w-full accent-blue-700"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="font-medium text-slate-900 dark:text-slate-100">
              Hardware Circuit Breakers (Enforced by UMEP Core)
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">maxTrials</div>
                <div>{target.maxTrials}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">wallClock</div>
                <div>{target.maxWallClockMinutes}m</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">thermalCap</div>
                <div>{target.maxThermalThrottleSeconds}s</div>
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-8 space-y-5">
          {/* Funnel Stage Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Stage 1 Cut (0s)</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {stage1Elim}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Stage 2 Proxy Cut</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                {stage2Elim}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Stage 3 Dominated</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-teal-700 dark:text-teal-400">
                {dominatedCount}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Pareto Optimal</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                {paretoCount}
              </div>
            </div>
          </div>

          {/* Pareto Frontier ScatterChart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Pareto Frontier: Memory Footprint (GB) vs Benchmark Score
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Blue = Pareto Optimal · Teal = Dominated · Amber = Proxy Cut · Slate = Analytical Cut
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {allCandidates.length} candidates evaluated
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 20, bottom: 16, left: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis
                    type="number"
                    dataKey="memoryGb"
                    name="Memory"
                    unit=" GB"
                    domain={[0, 18]}
                    tick={{ fontSize: 11 }}
                    stroke="#64748b"
                  />
                  <YAxis
                    type="number"
                    dataKey="benchmarkScore"
                    name="Score"
                    domain={[45, 80]}
                    tick={{ fontSize: 11 }}
                    stroke="#64748b"
                  />
                  <ReferenceLine
                    x={target.maxMemoryGb}
                    stroke="#dc2626"
                    strokeDasharray="4 4"
                    label={{ value: 'Mem Cap', position: 'insideTopRight', fontSize: 10, fill: '#dc2626' }}
                  />
                  <ReferenceLine
                    y={target.minBenchmarkScore}
                    stroke="#1d4ed8"
                    strokeDasharray="4 4"
                    label={{ value: 'Min Score', position: 'insideTopRight', fontSize: 10, fill: '#1d4ed8' }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    formatter={(val: unknown, name: unknown) => [String(val), String(name)]}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.label ? String(payload[0].payload.label) : ''
                    }
                  />
                  <Scatter name="Candidates" data={results}>
                    {results.map((entry) => (
                      <Cell key={entry.id} fill={getColor(entry.stageOutcome)} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Candidate Funnel Ledger */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Candidate Elimination Ledger (Quantization, Pruning &amp; Speculative Pairs)
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Backend: {target.preferredBackend}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-2.5 font-medium">Candidate</th>
                <th className="px-3 py-2.5 font-medium">Mem (GB)</th>
                <th className="px-3 py-2.5 font-medium">Latency</th>
                <th className="px-3 py-2.5 font-medium">Proxy ΔPPL</th>
                <th className="px-3 py-2.5 font-medium">Score</th>
                <th className="px-3 py-2.5 font-medium">Funnel Verdict</th>
                <th className="px-5 py-2.5 font-medium">Elimination / Retention Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {results.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{r.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {r.transforms.join(' · ')}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {r.memoryGb.toFixed(1)}
                  </td>
                  <td className="px-3 py-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {r.latencyMs} ms
                  </td>
                  <td className="px-3 py-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    +{r.proxyPplRegressionPct.toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {r.benchmarkScore.toFixed(1)}
                  </td>
                  <td className="px-3 py-3 font-mono whitespace-nowrap">
                    {r.stageOutcome === 'PARETO_OPTIMAL' && (
                      <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        PARETO_OPTIMAL
                      </span>
                    )}
                    {r.stageOutcome === 'DOMINATED_STAGE_3' && (
                      <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400">
                        <MinusCircle className="w-3.5 h-3.5" />
                        DOMINATED
                      </span>
                    )}
                    {r.stageOutcome === 'ELIMINATED_STAGE_2_PROXY_GATE' && (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <XCircle className="w-3.5 h-3.5" />
                        STAGE_2_CUT
                      </span>
                    )}
                    {r.stageOutcome === 'ELIMINATED_STAGE_1_ANALYTICAL' && (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <XCircle className="w-3.5 h-3.5" />
                        STAGE_1_CUT
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
