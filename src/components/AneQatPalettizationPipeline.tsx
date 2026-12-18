import React, { useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Cpu,
  Download,
  Play,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  ArrowRight,
  TableProperties,
} from 'lucide-react';
import type { EngineeringSubject, JobLeaseRecord } from '../engine/contracts';
import {
  generateLutCodebookProfile,
  simulateAneQatPalettizationPipeline,
  type AneHandoffPayload,
  type AneLutGranularity,
  type AneLutGroupSize,
  type AnePalettizationBits,
  type AnePrepBackend,
  type AneQatMode,
} from '../engine/ane';

interface AneQatPalettizationPipelineProps {
  subjects: EngineeringSubject[];
  jobs: JobLeaseRecord[];
  onLaunchJob: (job: JobLeaseRecord) => void;
  onHandoffToMlComputePlan?: (payload: AneHandoffPayload) => void;
}

export const AneQatPalettizationPipeline: React.FC<AneQatPalettizationPipelineProps> = ({
  subjects,
  jobs,
  onLaunchJob,
  onHandoffToMlComputePlan,
}) => {
  const [aneSubjectId, setAneSubjectId] = useState(subjects[1]?.id ?? subjects[0]?.id ?? '');
  const [anePrepBackend, setAnePrepBackend] = useState<AnePrepBackend>('metal_mlx');
  const [aneSourcePrecision, setAneSourcePrecision] = useState<'bf16' | 'fp16'>('bf16');
  const [anePalBits, setAnePalBits] = useState<AnePalettizationBits>(4);
  const [aneQatMode, setAneQatMode] = useState<AneQatMode>('dkm_differentiable');
  const [aneGranularity, setAneGranularity] = useState<AneLutGranularity>('per_grouped_channel');
  const [aneLutGroupSize, setAneLutGroupSize] = useState<AneLutGroupSize>(32);
  const [aneQatSteps, setAneQatSteps] = useState<number>(300);
  const [aneKeepEmbedHeadFp16, setAneKeepEmbedHeadFp16] = useState<boolean>(true);
  const [aneFp16Clamp, setAneFp16Clamp] = useState(true);
  const [aneAlign128, setAneAlign128] = useState(false);
  const [aneBuckets, setAneBuckets] = useState<number[]>([128, 512, 1024, 2048]);
  const [aneOptimizer, setAneOptimizer] = useState<'AdamW' | 'Adafactor' | 'Lion' | 'Muon'>('AdamW');
  const [copiedAneRecipe, setCopiedAneRecipe] = useState(false);
  const [aneLaunchNotice, setAneLaunchNotice] = useState<string | null>(null);

  const aneSubject = subjects.find((s) => s.id === aneSubjectId) ?? subjects[0];
  const aneParamsBillions = Number(
    ((aneSubject?.resourceProfile.parameterCount ?? 4_300_000_000) / 1e9).toFixed(2)
  );

  const anePipeline = useMemo(
    () =>
      simulateAneQatPalettizationPipeline({
        modelName: aneSubject?.identity.name ?? 'Gemma-3-4B-IT-ANE-Pal4',
        paramsBillions: aneParamsBillions,
        sourcePrecision: aneSourcePrecision,
        prepBackend: anePrepBackend,
        palettizationBits: anePalBits,
        qatMode: aneQatMode,
        granularity: aneGranularity,
        lutGroupSize: aneLutGroupSize,
        qatSteps: aneQatSteps,
        keepEmbedHeadFp16: aneKeepEmbedHeadFp16,
        fp16RangeClamping: aneFp16Clamp,
        staticBuckets: aneBuckets,
        vocabSize: 262144,
        alignVocabTo128: aneAlign128,
        optimizer: aneOptimizer,
      }),
    [
      aneSubject,
      aneParamsBillions,
      aneSourcePrecision,
      anePrepBackend,
      anePalBits,
      aneQatMode,
      aneGranularity,
      aneLutGroupSize,
      aneQatSteps,
      aneKeepEmbedHeadFp16,
      aneFp16Clamp,
      aneBuckets,
      aneAlign128,
      aneOptimizer,
    ]
  );

  const lutCodebook = useMemo(
    () => generateLutCodebookProfile(anePalBits, aneQatMode, aneFp16Clamp),
    [anePalBits, aneQatMode, aneFp16Clamp]
  );

  const aneAssessment = anePipeline.assessment;
  const maxDensity = Math.max(...lutCodebook.displayedCentroids.map((c) => c.weightDensityPct), 1);

  const toggleAneBucket = (bucket: number) => {
    setAneLaunchNotice(null);
    setAneBuckets((prev) =>
      prev.includes(bucket)
        ? prev.filter((b) => b !== bucket)
        : [...prev, bucket].sort((a, b) => a - b)
    );
  };

  const handleCopyAneRecipe = () => {
    navigator.clipboard?.writeText(anePipeline.pythonRecipe).catch(() => {});
    setCopiedAneRecipe(true);
    setTimeout(() => setCopiedAneRecipe(false), 1800);
  };

  const handleDownloadAneManifest = () => {
    const blob = new Blob([JSON.stringify(anePipeline.handoffManifest, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (aneSubject?.identity.name ?? 'model').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `ane-qat-palettize-${slug}-${anePalBits}bit.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLaunchAnePrepareLease = () => {
    if (!aneSubject || !aneAssessment.readyForCoreMlLowering) return;
    const nextToken = Math.max(70, ...jobs.map((j) => j.fencingToken)) + 1;
    const jobNum = 212 + jobs.length;
    const nodeId = anePrepBackend === 'cuda' ? 'arch_rtx5070' : 'macos_m5_air';
    const modeLabel = aneQatMode === 'dkm_differentiable' ? 'DKM QAT' : 'K-Means PTQ';
    onLaunchJob({
      jobId: `job-${jobNum}`,
      title: `${aneSubject.identity.name} · training.ane_prepare (${anePalBits}-bit ${modeLabel} · ${anePipeline.selectedRow.centroids} LUT)`,
      domain: '04. Training Lab',
      method: `ANE-Prepare ${modeLabel} (${anePrepBackend === 'cuda' ? 'RTX 5070 CUDA' : 'M5 Metal GPU'})`,
      modelName: aneSubject.identity.name,
      trustTier: aneSubject.trustTier,
      nodeId,
      leaseId: `lease-0${nextToken}`,
      fencingToken: nextToken,
      outcome: 'PROCESSING',
      currentStep: 15,
      totalSteps: aneQatMode === 'dkm_differentiable' ? aneQatSteps : 100,
      loss: anePipeline.qatCurve[anePipeline.qatCurve.length - 1]?.qatLutLoss ?? 0.94,
      tokensPerSec: anePrepBackend === 'cuda' ? 780 : 184,
      peakMemoryGb: anePipeline.estimatedGpuPeakGb,
      telemetryFile: `runs/job-${jobNum}/ane_prepare_qat.jsonl`,
      checkpointStatus: 'none',
    });
    setAneLaunchNotice(
      `Issued fenced GPU lease job-${jobNum} on ${nodeId} for Stage 1 ${modeLabel} (${anePalBits}-bit / ${anePipeline.selectedRow.centroids} centroids, buckets [${aneBuckets.join(', ')}]).`
    );
  };

  const handleSendToMlComputePlan = () => {
    if (!onHandoffToMlComputePlan) return;
    onHandoffToMlComputePlan({
      modelName: aneSubject?.identity.name ?? 'Gemma-3-4B',
      paramsBillions: aneParamsBillions,
      palettizationBits: anePalBits,
      fp16RangeClamped: aneFp16Clamp,
      staticBucketsEnabled: aneBuckets.length >= 2,
      vocabAligned64: aneAssessment.vocabAligned64 || aneAlign128,
      sourceStageLabel:
        aneQatMode === 'dkm_differentiable'
          ? `DKM QAT · ${aneQatSteps} steps · g=${aneLutGroupSize}`
          : `K-Means PTQ · g=${aneLutGroupSize}`,
    });
  };

  return (
    <section
      aria-label="ANE-Targeted Training and Compression Stage 1"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Cpu className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Stage 1: ANE-Targeted QAT &amp; 2 / 4 / 6 / 8-Bit Weight LUT Palettization Pipeline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Honest Execution Contract: Differentiable K-Means (DKM) QAT, CoreML weight lookup-table palettization, and BF16→FP16 clamping execute on M5 Metal GPU or RTX 5070 CUDA—never falsely claiming ANE autograd backprop.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            GPU Backprop Only · Targets CoreML ANE
          </span>
          <button
            type="button"
            data-testid="ane-export-manifest-btn"
            onClick={handleDownloadAneManifest}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          {onHandoffToMlComputePlan && (
            <button
              type="button"
              data-testid="ane-handoff-computeplan-btn"
              onClick={handleSendToMlComputePlan}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-blue-700 hover:bg-blue-800 text-white transition-colors"
            >
              <span>Inspect in MLComputePlan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4-Stage Pipeline Readiness Strip */}
      <div
        data-testid="ane-pipeline-stages"
        className="px-6 py-3 bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
      >
        {anePipeline.stages.map((st) => (
          <div
            key={st.id}
            className={`p-2.5 rounded-md border text-xs ${
              st.status === 'READY'
                ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-900/70'
                : st.status === 'WARNING'
                ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                : 'bg-red-50/70 dark:bg-red-950/25 border-red-300 dark:border-red-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                {st.stageCode} · {st.label}
              </span>
              <span
                className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                  st.status === 'READY'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                    : st.status === 'WARNING'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                    : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'
                }`}
              >
                {st.status}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
              {st.detail}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive 2 / 4 / 6 / 8-bit Weight LUT Comparison Selector */}
      <div className="px-6 pt-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            CoreML Weight Lookup-Table (LUT) Bit-Width Selector ({aneParamsBillions}B · FP16 Baseline {anePipeline.fp16BaselineGb.toFixed(1)} GB)
          </span>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Click a LUT tier to switch centroids &amp; recompute QAT curve
          </span>
        </div>
        <div
          data-testid="ane-lut-selector"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
        >
          {anePipeline.bitComparison.map((row) => {
            const active = row.bits === anePalBits;
            return (
              <button
                key={row.bits}
                type="button"
                data-testid={`ane-lut-card-${row.bits}bit`}
                onClick={() => {
                  setAnePalBits(row.bits);
                  setAneLaunchNotice(null);
                }}
                className={`text-left p-3 rounded-md border transition-colors ${
                  active
                    ? 'bg-blue-50/70 dark:bg-blue-950/35 border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/30'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-50">
                    {row.bits}-bit LUT
                  </span>
                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {row.centroids} centroids
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-base font-semibold text-blue-700 dark:text-blue-400">
                    {row.totalWeightGb.toFixed(2)} GB
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    {row.compressionRatioX.toFixed(2)}×
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span
                    className={
                      row.estimatedPplDeltaPct <= 2.5
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : row.estimatedPplDeltaPct <= 9.0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-red-700 dark:text-red-400'
                    }
                  >
                    ΔPPL +{row.estimatedPplDeltaPct.toFixed(2)}%
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{row.aneNativeStatus}</span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {row.recommendedUse}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: ANE QAT & Palettization Pipeline Controls + FP16 LUT Codebook Inspector */}
        <div className="xl:col-span-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ane-subject"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Source Checkpoint
              </label>
              <select
                id="ane-subject"
                value={aneSubjectId}
                onChange={(e) => {
                  setAneSubjectId(e.target.value);
                  setAneLaunchNotice(null);
                }}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.identity.name} ({((s.resourceProfile.parameterCount ?? 4.3e9) / 1e9).toFixed(1)}B)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="ane-backend"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                QAT Execution Host (GPU Only)
              </label>
              <select
                id="ane-backend"
                value={anePrepBackend}
                onChange={(e) => setAnePrepBackend(e.target.value as AnePrepBackend)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="metal_mlx">Apple M5 32 GB GPU (metal_mlx)</option>
                <option value="cuda">Arch RTX 5070 12 GB (cuda)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ane-qat-mode"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Palettization Method
              </label>
              <select
                id="ane-qat-mode"
                value={aneQatMode}
                onChange={(e) => setAneQatMode(e.target.value as AneQatMode)}
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="dkm_differentiable">DKM Differentiable K-Means QAT</option>
                <option value="kmeans_ptq">Post-Training K-Means LUT (PTQ)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="ane-granularity"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                LUT Granularity
              </label>
              <select
                id="ane-granularity"
                value={aneGranularity}
                onChange={(e) => setAneGranularity(e.target.value as AneLutGranularity)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="per_grouped_channel">per_grouped_channel</option>
                <option value="per_tensor">per_tensor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="ane-src-prec"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Source Weights
              </label>
              <select
                id="ane-src-prec"
                value={aneSourcePrecision}
                onChange={(e) => setAneSourcePrecision(e.target.value as 'bf16' | 'fp16')}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="bf16">BF16 (Gemma)</option>
                <option value="fp16">FP16 Clamped</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="ane-lut-group"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Channel Group Size
              </label>
              <select
                id="ane-lut-group"
                disabled={aneGranularity !== 'per_grouped_channel'}
                value={aneLutGroupSize}
                onChange={(e) => setAneLutGroupSize(Number(e.target.value) as AneLutGroupSize)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 disabled:opacity-50"
              >
                <option value={16}>group_size=16</option>
                <option value={32}>group_size=32</option>
                <option value={64}>group_size=64</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="ane-opt"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                QAT Optimizer
              </label>
              <select
                id="ane-opt"
                value={aneOptimizer}
                onChange={(e) =>
                  setAneOptimizer(e.target.value as 'AdamW' | 'Adafactor' | 'Lion' | 'Muon')
                }
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="AdamW">AdamW</option>
                <option value="Adafactor">Adafactor</option>
                <option value="Lion">Lion</option>
                <option value="Muon">Muon</option>
              </select>
            </div>
          </div>

          {aneQatMode === 'dkm_differentiable' && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="ane-qat-steps"
                  className="font-medium text-slate-700 dark:text-slate-300"
                >
                  DKM Centroid Fine-Tuning Steps (GPU)
                </label>
                <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                  {aneQatSteps} steps (~{anePipeline.estimatedDurationMin} min)
                </span>
              </div>
              <input
                id="ane-qat-steps"
                type="range"
                min={100}
                max={800}
                step={50}
                value={aneQatSteps}
                onChange={(e) => setAneQatSteps(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>
          )}

          {/* Static Sequence Buckets */}
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Enumerated Static Sequence Buckets (Prevents Dynamic-Shape CPU Bounce-Backs)
            </div>
            <div className="flex flex-wrap gap-2">
              {[128, 512, 1024, 2048].map((b) => {
                const active = aneBuckets.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleAneBucket(b)}
                    className={`px-3 py-1 text-xs font-mono rounded border transition-colors ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700 font-medium'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    seq={b}
                  </button>
                );
              })}
            </div>
          </div>

          {/* FP16 Range Clamp, Mixed-Precision Embeds & 128-byte Vocab Alignment Toggles */}
          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                id="ane-fp16-clamp"
                type="checkbox"
                checked={aneFp16Clamp}
                onChange={(e) => setAneFp16Clamp(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>
                Enable BF16 → FP16 Activation &amp; Weight Clamping (|x| ≤ 65,504 ANE NaN/Inf Guard)
              </span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                id="ane-keep-embed-fp16"
                type="checkbox"
                checked={aneKeepEmbedHeadFp16}
                onChange={(e) => setAneKeepEmbedHeadFp16(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Protect Embeddings &amp; LM-Head in FP16 (Mixed-Precision ANE Accuracy Guard)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                id="ane-vocab-128"
                type="checkbox"
                checked={aneAlign128}
                onChange={(e) => setAneAlign128(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Pad Pruned Vocab V&apos; to 128-byte ANE Channel Tiles (Default: 64-byte)</span>
            </label>
          </div>

          {/* FP16 Weight LUT Codebook & Centroid Distribution Inspector */}
          <div
            data-testid="ane-lut-codebook"
            className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <TableProperties className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                FP16 LUT Codebook ({lutCodebook.totalCentroids} Centroids)
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                SNR {lutCodebook.snrDb} dB · MSE {lutCodebook.quantizationMse}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {lutCodebook.displayedCentroids.map((entry) => (
                <div
                  key={entry.hexCode}
                  className="p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-mono tabular-nums"
                >
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span>{entry.hexCode}</span>
                    <span>{entry.weightDensityPct}%</span>
                  </div>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                    {entry.fp16Value >= 0 ? `+${entry.fp16Value.toFixed(3)}` : entry.fp16Value.toFixed(3)}
                  </div>
                  <div className="mt-1 h-1 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                    <div
                      style={{ width: `${(entry.weightDensityPct / maxDensity) * 100}%` }}
                      className="h-full bg-blue-600"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span>
                Showing {lutCodebook.displayedCentroids.length} of {lutCodebook.totalCentroids} centroids
              </span>
              <span>Active Utilization: {lutCodebook.activeUtilizationPct}%</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Host: {aneAssessment.executionHostLabel}
            </div>
            <button
              type="button"
              disabled={!aneAssessment.readyForCoreMlLowering}
              onClick={handleLaunchAnePrepareLease}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 disabled:cursor-not-allowed dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Launch ANE-Prepare Lease (GPU)</span>
            </button>
          </div>

          {aneLaunchNotice && (
            <div className="p-2.5 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200">
              {aneLaunchNotice}
            </div>
          )}
        </div>

        {/* Right: QAT Convergence Telemetry, FP16 Envelope & coremltools.optimize Recipe */}
        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
            <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                Palettized Size
              </div>
              <div className="mt-0.5 font-semibold text-blue-700 dark:text-blue-400">
                {anePipeline.selectedRow.totalWeightGb.toFixed(2)} GB ({anePipeline.selectedRow.compressionRatioX}×)
              </div>
            </div>
            <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                Est. ΔPPL / KL
              </div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                +{anePipeline.selectedRow.estimatedPplDeltaPct}% · {anePipeline.finalKlDivergence}
              </div>
            </div>
            <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                GPU QAT Peak
              </div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {anePipeline.estimatedGpuPeakGb.toFixed(1)} GB ({anePipeline.estimatedDurationMin}m)
              </div>
            </div>
            <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                FP16 Envelope
              </div>
              <div
                className={`mt-0.5 font-semibold ${
                  aneAssessment.fp16OverflowRisk === 'safe'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {aneAssessment.fp16OverflowRisk === 'safe' ? 'CLAMPED OK' : 'OVERFLOW RISK'}
              </div>
            </div>
          </div>

          {/* QAT vs FP16 Teacher Convergence Chart */}
          <div
            data-testid="ane-qat-curve"
            className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {aneQatMode === 'dkm_differentiable'
                  ? `DKM QAT Centroid Recovery Curve (${anePalBits}-bit / ${anePipeline.selectedRow.centroids} LUT)`
                  : `Post-Training K-Means Static Loss Gap (${anePalBits}-bit / ${anePipeline.selectedRow.centroids} LUT)`}
              </span>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-teal-700 inline-block" />
                  FP16 Teacher
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-blue-700 inline-block" />
                  {anePalBits}-bit LUT
                </span>
                <span>Peak |x|: {anePipeline.peakActivationAbs.toLocaleString()} / 65,504</span>
              </div>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={anePipeline.qatCurve}
                  margin={{ top: 6, right: 12, left: -12, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                  <XAxis
                    dataKey="step"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    tickFormatter={(v) => `s${v}`}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    tickFormatter={(v: number) => v.toFixed(2)}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: '11px',
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      color: '#f8fafc',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="fp16TeacherLoss"
                    name="FP16 Teacher Loss"
                    stroke="#0f766e"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="qatLutLoss"
                    name={`${anePalBits}-bit LUT Loss`}
                    stroke="#1d4ed8"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div
            data-testid="ane-fp16-banner"
            className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
              aneAssessment.fp16OverflowRisk === 'safe'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
            }`}
          >
            {aneAssessment.fp16OverflowRisk === 'safe' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{aneAssessment.fp16OverflowMessage}</span>
          </div>

          {aneAssessment.warnings.length > 0 && (
            <div className="space-y-1 text-xs text-amber-800 dark:text-amber-300">
              {aneAssessment.warnings.map((w) => (
                <div key={w} className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Generated coremltools.optimize.torch.palettization Stage 1 Recipe
              </span>
              <button
                type="button"
                onClick={handleCopyAneRecipe}
                className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
              >
                {copiedAneRecipe ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedAneRecipe ? 'Copied' : 'Copy Python'}</span>
              </button>
            </div>
            <pre className="p-3 text-[11px] font-mono leading-relaxed bg-slate-950 text-slate-100 overflow-x-auto">
              {anePipeline.pythonRecipe}
            </pre>
          </div>
        </div>
      </div>

      {/* Per-Layer LUT Bit-Allocation & Byte Breakdown Table */}
      <div
        data-testid="ane-layer-lut-table"
        className="border-t border-slate-200 dark:border-slate-800"
      >
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Per-Layer Weight LUT Allocation &amp; Centroid Table Footprint
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Exact parameter conservation across FP16-protected layers and {anePalBits}-bit CoreML LUT index + centroid tables.
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
            Index {anePipeline.selectedRow.indexBytesGb.toFixed(2)} GB · LUT Tables {(anePipeline.selectedRow.lutTableBytesGb * 1024).toFixed(1)} MB · FP16 Protected {anePipeline.selectedRow.fp16ProtectedGb.toFixed(2)} GB
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-6 py-2 font-medium">Layer Group</th>
                <th className="px-3 py-2 font-medium">Param Share</th>
                <th className="px-3 py-2 font-medium">Precision / LUT</th>
                <th className="px-3 py-2 font-medium">Index Footprint</th>
                <th className="px-3 py-2 font-medium">LUT Table</th>
                <th className="px-3 py-2 font-medium">Total</th>
                <th className="px-6 py-2 font-medium">Target CoreML MIL Op</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {anePipeline.layerBreakdown.map((layer) => (
                <tr key={layer.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="px-6 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {layer.layerGroup}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {layer.paramSharePct.toFixed(1)}% ({layer.paramsBillions.toFixed(2)}B)
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {layer.centroids !== null
                      ? `${anePalBits}-bit (${layer.centroids} LUT)`
                      : 'FP16 Protected'}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {layer.indexMb.toLocaleString()} MB
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {layer.lutTableMb > 0 ? `${layer.lutTableMb.toFixed(2)} MB` : '—'}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                    {layer.totalMb.toLocaleString()} MB
                  </td>
                  <td className="px-6 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {layer.aneOpTarget}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
