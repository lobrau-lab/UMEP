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
  Play,
  Save,
  OctagonX,
  ShieldAlert,
  Scale,
  Copy,
  Check,
  CheckCircle2,
  Cpu,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import type { EngineeringSubject, JobLeaseRecord } from '../engine/contracts';
import {
  LOSS_OBJECTIVES,
  estimatePreferenceAlignmentMemory,
  generatePreferenceMlxCli,
  type DpoReferenceStrategy,
  type MlxBasePrecision,
  type PreferenceAlgorithm,
  type PreferenceLossObjective,
} from '../engine/mlxTools';
import {
  assessAnePreparation,
  type AnePalettizationBits,
  type AnePrepBackend,
} from '../engine/ane';

interface TrainingLabProps {
  subjects: EngineeringSubject[];
  jobs: JobLeaseRecord[];
  onLaunchJob: (job: JobLeaseRecord) => void;
  onSignalJob: (jobId: string, signal: 'SIGUSR1_CHECKPOINT' | 'SIGINT_CANCEL' | 'STEP_ADVANCE') => void;
}

const LOSS_SERIES = [
  { step: 50, trainLoss: 1.92, valLoss: 1.98 },
  { step: 100, trainLoss: 1.54, valLoss: 1.62 },
  { step: 150, trainLoss: 1.29, valLoss: 1.38 },
  { step: 200, trainLoss: 1.11, valLoss: 1.22 },
  { step: 250, trainLoss: 0.99, valLoss: 1.12 },
  { step: 300, trainLoss: 0.91, valLoss: 1.05 },
  { step: 350, trainLoss: 0.86, valLoss: 1.01 },
  { step: 380, trainLoss: 0.84, valLoss: 0.99 },
];

const TRAINING_METHODS = [
  { id: 'DoRA (MLX 4-bit QLoRA)', label: 'DoRA (4-bit QLoRA)', tier: 'M5 32 GB Native', opt: 'AdamW' },
  { id: 'LoRA (BF16 Checkpointed)', label: 'LoRA (BF16)', tier: 'M5 32 GB / RTX 5070', opt: 'AdamW' },
  { id: 'ORPO (Ref-Free Preference)', label: 'ORPO (Preference)', tier: 'M5 32 GB Native', opt: 'AdamW' },
  { id: 'SFT (Instruction Tuning)', label: 'Supervised Fine-Tuning', tier: 'M5 32 GB / CUDA', opt: 'Adafactor' },
  { id: 'DPO (Cached Ref Log-Probs)', label: 'DPO (Preference)', tier: 'Requires Ref Cache on 32 GB', opt: 'AdamW' },
  { id: 'GRPO (Group Rollout)', label: 'GRPO (RL Policy)', tier: 'Cloud RTX 5090 / A100 Recommended', opt: 'Muon' },
];

export const TrainingLab: React.FC<TrainingLabProps> = ({
  subjects,
  jobs,
  onLaunchJob,
  onSignalJob,
}) => {
  // General SFT / LoRA Lease form state
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[2]?.id ?? subjects[0]?.id ?? '');
  const [method, setMethod] = useState(TRAINING_METHODS[0].id);
  const [optimizer, setOptimizer] = useState('AdamW');
  const [targetNode, setTargetNode] = useState('macos_m5_air');
  const [gradCheckpoint, setGradCheckpoint] = useState(true);
  const [maskPrompt, setMaskPrompt] = useState(true);

  // Dedicated DPO / ORPO Preference Alignment (Apple MLX) module state
  const [prefAlgo, setPrefAlgo] = useState<PreferenceAlgorithm>('dpo');
  const [lossObjective, setLossObjective] = useState<PreferenceLossObjective>('sigmoid');
  const [prefSubjectId, setPrefSubjectId] = useState(subjects[2]?.id ?? subjects[0]?.id ?? '');
  const [prefPrecision, setPrefPrecision] = useState<MlxBasePrecision>('mlx_4bit');
  const [dpoRefStrategy, setDpoRefStrategy] = useState<DpoReferenceStrategy>('in_memory_ref');
  const [beta, setBeta] = useState(0.1);
  const [prefLoraRank, setPrefLoraRank] = useState(16);
  const [prefAdaptedLayers, setPrefAdaptedLayers] = useState(16);
  const [prefSeqLen, setPrefSeqLen] = useState(2048);
  const [prefGradCkpt, setPrefGradCkpt] = useState(true);
  const [copiedPrefCli, setCopiedPrefCli] = useState(false);
  const [prefLaunchNotice, setPrefLaunchNotice] = useState<string | null>(null);

  // Stage 1: ANE-Targeted Training & Compression (training.ane_prepare) state
  const [aneSubjectId, setAneSubjectId] = useState(subjects[1]?.id ?? subjects[0]?.id ?? '');
  const [anePrepBackend, setAnePrepBackend] = useState<AnePrepBackend>('metal_mlx');
  const [aneSourcePrecision, setAneSourcePrecision] = useState<'bf16' | 'fp16'>('bf16');
  const [anePalBits, setAnePalBits] = useState<AnePalettizationBits>(4);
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
  const aneAssessment = useMemo(
    () =>
      assessAnePreparation({
        modelName: aneSubject?.identity.name ?? 'Gemma-3-4B-IT-ANE-Pal4',
        paramsBillions: aneParamsBillions,
        sourcePrecision: aneSourcePrecision,
        prepBackend: anePrepBackend,
        palettizationBits: anePalBits,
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
      aneFp16Clamp,
      aneBuckets,
      aneAlign128,
      aneOptimizer,
    ]
  );

  const toggleAneBucket = (bucket: number) => {
    setAneLaunchNotice(null);
    setAneBuckets((prev) =>
      prev.includes(bucket) ? prev.filter((b) => b !== bucket) : [...prev, bucket].sort((a, b) => a - b)
    );
  };

  const handleCopyAneRecipe = () => {
    navigator.clipboard?.writeText(aneAssessment.pythonRecipe).catch(() => {});
    setCopiedAneRecipe(true);
    setTimeout(() => setCopiedAneRecipe(false), 1800);
  };

  const handleLaunchAnePrepareLease = () => {
    if (!aneSubject || !aneAssessment.readyForCoreMlLowering) return;
    const nextToken = Math.max(70, ...jobs.map((j) => j.fencingToken)) + 1;
    const jobNum = 212 + jobs.length;
    const nodeId = anePrepBackend === 'cuda' ? 'arch_rtx5070' : 'macos_m5_air';
    onLaunchJob({
      jobId: `job-${jobNum}`,
      title: `${aneSubject.identity.name} · training.ane_prepare (${anePalBits}-bit LUT QAT · FP16 Clamped)`,
      domain: '04. Training Lab',
      method: `ANE-Prepare QAT (${anePrepBackend === 'cuda' ? 'RTX 5070 CUDA' : 'M5 Metal GPU'})`,
      modelName: aneSubject.identity.name,
      trustTier: aneSubject.trustTier,
      nodeId,
      leaseId: `lease-0${nextToken}`,
      fencingToken: nextToken,
      outcome: 'PROCESSING',
      currentStep: 15,
      totalSteps: 300,
      loss: 0.94,
      tokensPerSec: anePrepBackend === 'cuda' ? 780 : 184,
      peakMemoryGb: Number((aneAssessment.estimatedWeightGb * 2.2 + 4.4).toFixed(2)),
      telemetryFile: `runs/job-${jobNum}/ane_prepare_qat.jsonl`,
      checkpointStatus: 'none',
    });
    setAneLaunchNotice(
      `Issued fenced GPU lease job-${jobNum} on ${nodeId} for Stage 1 training.ane_prepare (${anePalBits}-bit LUT, buckets [${aneBuckets.join(', ')}]).`
    );
  };

  const availableObjectives = useMemo(
    () => LOSS_OBJECTIVES.filter((o) => o.algorithm === prefAlgo),
    [prefAlgo]
  );

  const prefSubject = subjects.find((s) => s.id === prefSubjectId) ?? subjects[0];
  const prefParamsBillions = Number(
    ((prefSubject?.resourceProfile.parameterCount ?? 12_180_000_000) / 1e9).toFixed(2)
  );

  const prefConfig = useMemo(
    () => ({
      algorithm: prefAlgo,
      lossObjective,
      modelName: prefSubject?.identity.name ?? 'gpt-oss:20b-MLX-4bit',
      paramsBillions: prefParamsBillions,
      basePrecision: prefPrecision,
      dpoRefStrategy,
      beta,
      loraRank: prefLoraRank,
      adaptedLayers: prefAdaptedLayers,
      seqLen: prefSeqLen,
      gradCheckpoint: prefGradCkpt,
    }),
    [
      prefAlgo,
      lossObjective,
      prefSubject,
      prefParamsBillions,
      prefPrecision,
      dpoRefStrategy,
      beta,
      prefLoraRank,
      prefAdaptedLayers,
      prefSeqLen,
      prefGradCkpt,
    ]
  );

  const prefMem = useMemo(() => estimatePreferenceAlignmentMemory(prefConfig), [prefConfig]);
  const prefCli = useMemo(() => generatePreferenceMlxCli(prefConfig), [prefConfig]);

  const handleCopyPrefCli = () => {
    navigator.clipboard?.writeText(prefCli).catch(() => {});
    setCopiedPrefCli(true);
    setTimeout(() => setCopiedPrefCli(false), 1800);
  };

  const handleLaunchPreferenceLease = () => {
    if (!prefSubject) return;
    const nextToken = Math.max(70, ...jobs.map((j) => j.fencingToken)) + 1;
    const jobNum = 212 + jobs.length;
    const refTag =
      prefAlgo === 'orpo'
        ? 'Ref-Free'
        : dpoRefStrategy === 'in_memory_ref'
        ? 'In-Mem Ref 2x'
        : dpoRefStrategy === 'adapter_toggle_ref'
        ? 'Adapter-Toggle Ref'
        : 'Cached Ref Log-Probs';

    onLaunchJob({
      jobId: `job-${jobNum}`,
      title: `${prefSubject.identity.name} · ${prefAlgo.toUpperCase()} [${prefMem.resolvedLoss.cliValue}] (β=${beta.toFixed(2)}, ${refTag})`,
      domain: '04. Training Lab',
      method: `${prefAlgo.toUpperCase()} · ${prefMem.resolvedLoss.label}`,
      modelName: prefSubject.identity.name,
      trustTier: prefSubject.trustTier,
      nodeId: 'macos_m5_air',
      leaseId: `lease-0${nextToken}`,
      fencingToken: nextToken,
      outcome: 'PROCESSING',
      currentStep: 10,
      totalSteps: 400,
      loss: prefAlgo === 'orpo' ? 1.18 : 0.68,
      tokensPerSec: prefAlgo === 'orpo' ? 168 : dpoRefStrategy === 'adapter_toggle_ref' ? 96 : 132,
      peakMemoryGb: prefMem.totalPeakGb,
      telemetryFile: `runs/job-${jobNum}/${prefAlgo}_${prefMem.resolvedLoss.cliValue}_metrics.jsonl`,
      checkpointStatus: 'none',
    });
    setPrefLaunchNotice(
      `Issued fenced lease job-${jobNum} (${prefAlgo.toUpperCase()} · ${prefMem.resolvedLoss.label}, β=${beta.toFixed(2)}, est. ${prefMem.totalPeakGb.toFixed(2)} GB peak) on Apple M5 MLX.`
    );
  };

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];
    if (!subject) return;
    const nextToken = Math.max(70, ...jobs.map((j) => j.fencingToken)) + 1;
    const jobNum = 212 + jobs.length;
    onLaunchJob({
      jobId: `job-${jobNum}`,
      title: `${subject.identity.name} · ${method} (${optimizer})`,
      domain: '04. Training Lab',
      method,
      modelName: subject.identity.name,
      trustTier: subject.trustTier,
      nodeId: targetNode,
      leaseId: `lease-0${nextToken}`,
      fencingToken: nextToken,
      outcome: 'PROCESSING',
      currentStep: 20,
      totalSteps: 600,
      loss: 1.74,
      tokensPerSec: targetNode === 'arch_rtx5070' ? 920 : 198,
      peakMemoryGb: gradCheckpoint ? 16.8 : 29.4,
      telemetryFile: `runs/job-${jobNum}/step_metrics.jsonl`,
      checkpointStatus: 'none',
    });
  };

  const barScale = Math.max(26, prefMem.totalPeakGb);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          04. Training Laboratory · IPC-001 Independent UDS Telemetry, DPO/ORPO Alignment &amp; POSIX Signal Control
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Training &amp; Preference Alignment Console
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Launch LoRA, QLoRA, DoRA, DPO, ORPO, or GRPO leases with task-level node placement. Step
          metrics stream to append-only JSONL files so SQLite WAL never bloats during long runs.
        </p>
      </div>

      {/* Dedicated DPO & ORPO Preference Alignment Module (Apple MLX) */}
      <section
        aria-label="DPO and ORPO Preference Alignment Module"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Scale className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Direct Preference Optimization (DPO) &amp; ORPO Alignment Module (Apple MLX)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Configure β penalty and model reference-weight memory overhead on 32 GB Apple M5 unified memory.
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Preference algorithm"
            className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                setPrefAlgo('dpo');
                setLossObjective('sigmoid');
                setPrefLaunchNotice(null);
              }}
              className={`px-3 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                prefAlgo === 'dpo'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              DPO (Reference KL)
            </button>
            <button
              type="button"
              onClick={() => {
                setPrefAlgo('orpo');
                setLossObjective('orpo_odds_ratio');
                setPrefLaunchNotice(null);
              }}
              className={`px-3 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                prefAlgo === 'orpo'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              ORPO (Ref-Free)
            </button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: DPO/ORPO Hyperparameters & Reference Model Strategy */}
          <div className="xl:col-span-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="pref-subject"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Base Policy Subject
                </label>
                <select
                  id="pref-subject"
                  value={prefSubjectId}
                  onChange={(e) => {
                    setPrefSubjectId(e.target.value);
                    setPrefLaunchNotice(null);
                  }}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.identity.name} ({((s.resourceProfile.parameterCount ?? 8e9) / 1e9).toFixed(1)}B)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pref-precision"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  MLX Checkpoint Precision
                </label>
                <select
                  id="pref-precision"
                  value={prefPrecision}
                  onChange={(e) => setPrefPrecision(e.target.value as MlxBasePrecision)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value="mlx_4bit">MLX Affine 4-bit (~0.56 B/param)</option>
                  <option value="mlx_8bit">MLX Affine 8-bit (~1.06 B/param)</option>
                  <option value="bf16">BF16 Full Precision (2.0 B/param)</option>
                </select>
              </div>
            </div>

            {/* Loss Objective Selector */}
            <div>
              <label
                htmlFor="pref-loss-objective"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Preference Loss Objective (--loss-type)
              </label>
              <select
                id="pref-loss-objective"
                value={prefMem.resolvedLoss.id}
                onChange={(e) => {
                  setLossObjective(e.target.value as PreferenceLossObjective);
                  setPrefLaunchNotice(null);
                }}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                {availableObjectives.map((obj) => (
                  <option key={obj.id} value={obj.id}>
                    {obj.label}
                  </option>
                ))}
              </select>
              <div className="mt-1.5 flex flex-col gap-0.5 text-[11px]">
                <span className="font-mono text-blue-700 dark:text-blue-400">
                  {prefMem.resolvedLoss.formula}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {prefMem.resolvedLoss.guidance}
                </span>
              </div>
            </div>

            {/* Configurable Beta Slider */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="pref-beta"
                  className="font-medium text-slate-800 dark:text-slate-200"
                >
                  {prefAlgo === 'dpo'
                    ? 'KL Divergence Penalty (β)'
                    : 'Odds-Ratio Alignment Weight (β / λ)'}
                </label>
                <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                  β = {beta.toFixed(2)}
                </span>
              </div>
              <input
                id="pref-beta"
                type="range"
                min={0.05}
                max={0.5}
                step={0.01}
                value={beta}
                onChange={(e) => setBeta(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>0.05 (Strong Shift)</span>
                <span>0.10–0.20 (Standard)</span>
                <span>0.50 (Strict Anchor)</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                {prefMem.betaGuidance}
              </p>
            </div>

            {/* DPO Reference Model Strategy Selector */}
            {prefAlgo === 'dpo' ? (
              <div>
                <label
                  htmlFor="pref-ref-strategy"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  DPO Reference Model Memory Strategy (Apple MLX)
                </label>
                <select
                  id="pref-ref-strategy"
                  value={dpoRefStrategy}
                  onChange={(e) => setDpoRefStrategy(e.target.value as DpoReferenceStrategy)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value="in_memory_ref">
                    In-Memory Frozen Reference Model (2× Base Weights)
                  </option>
                  <option value="adapter_toggle_ref">
                    Adapter-Toggle Reference (1× Weights · Disable LoRA Pass)
                  </option>
                  <option value="offline_cached_ref">
                    Pre-Computed Offline Ref Log-Probs Cache (1× Weights · Fastest)
                  </option>
                </select>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Step throughput impact: <span className="font-mono">{prefMem.stepTimeFactor}</span>
                </p>
              </div>
            ) : (
              <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  ORPO combines SFT + odds-ratio preference penalty in a single forward pass with{' '}
                  <strong>0.00 GB reference model weights</strong>, saving{' '}
                  <strong className="font-mono">{prefMem.orpoSavingsVsStandardDpoGb.toFixed(2)} GB</strong>{' '}
                  vs standard in-memory DPO.
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="pref-rank"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  LoRA Rank
                </label>
                <select
                  id="pref-rank"
                  value={prefLoraRank}
                  onChange={(e) => setPrefLoraRank(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={8}>r = 8</option>
                  <option value={16}>r = 16</option>
                  <option value={32}>r = 32</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pref-layers"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Adapted Layers
                </label>
                <select
                  id="pref-layers"
                  value={prefAdaptedLayers}
                  onChange={(e) => setPrefAdaptedLayers(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={8}>8 layers</option>
                  <option value={16}>16 layers</option>
                  <option value={24}>24 layers</option>
                  <option value={32}>All (32)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pref-seq"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Pair Seq Len
                </label>
                <select
                  id="pref-seq"
                  value={prefSeqLen}
                  onChange={(e) => setPrefSeqLen(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={1024}>1,024</option>
                  <option value={2048}>2,048</option>
                  <option value={4096}>4,096</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefGradCkpt}
                  onChange={(e) => setPrefGradCkpt(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Enable --grad-checkpoint (paired chosen/rejected activation savings)</span>
              </label>

              <button
                type="button"
                onClick={handleLaunchPreferenceLease}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Launch {prefAlgo.toUpperCase()} Lease (MLX)</span>
              </button>
            </div>

            {prefLaunchNotice && (
              <div className="p-2.5 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200">
                {prefLaunchNotice}
              </div>
            )}
          </div>

          {/* Right: Apple MLX Reference-Model Memory Estimator & Generated CLI */}
          <div className="xl:col-span-6 space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Estimated Apple MLX Unified Memory Peak ({prefAlgo.toUpperCase()})
                </div>
                <div
                  className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
                    prefMem.m5FitLevel === 'ok'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : prefMem.m5FitLevel === 'warn'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {prefMem.totalPeakGb.toFixed(2)} GB
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  32 GB M5 Verdict (24 GB default cap)
                </div>
                <div
                  className={`text-xs font-mono font-semibold mt-0.5 ${
                    prefMem.m5FitLevel === 'ok'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : prefMem.m5FitLevel === 'warn'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {prefMem.m5FitVerdict}
                </div>
              </div>
            </div>

            {/* Stacked Memory Proportion Bar */}
            <div className="space-y-1.5">
              <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
                <div
                  title={`Policy Weights: ${prefMem.policyWeightsGb} GB`}
                  style={{ width: `${(prefMem.policyWeightsGb / barScale) * 100}%` }}
                  className="bg-blue-600 h-full"
                />
                {prefMem.referenceWeightsGb > 0 && (
                  <div
                    title={`Reference Model Weights: ${prefMem.referenceWeightsGb} GB`}
                    style={{ width: `${(prefMem.referenceWeightsGb / barScale) * 100}%` }}
                    className="bg-red-500 h-full"
                  />
                )}
                <div
                  title={`Paired Activations: ${prefMem.pairedActivationsGb} GB`}
                  style={{ width: `${(prefMem.pairedActivationsGb / barScale) * 100}%` }}
                  className="bg-amber-500 h-full"
                />
                <div
                  title={`FP32 Paired Logits + Adapter + WS`}
                  style={{
                    width: `${
                      ((prefMem.pairedLogitsFp32Gb +
                        prefMem.adapterGradsAndOptGb +
                        prefMem.metalWorkspaceGb) /
                        barScale) *
                      100
                    }%`,
                  }}
                  className="bg-teal-500 h-full"
                />
              </div>
              <div className="flex flex-wrap justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Blue: Policy Weights · Red: Frozen Ref Model · Amber: Paired Acts · Teal: Logits &amp; Opt</span>
                <span className="font-mono tabular-nums">Ref Ceiling: 24.0 GB</span>
              </div>
            </div>

            {/* Exact Memory Components Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-mono tabular-nums">
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Policy Weights
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {prefMem.policyWeightsGb.toFixed(2)} GB
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Reference Model
                </div>
                <div
                  className={`mt-0.5 font-semibold ${
                    prefMem.referenceWeightsGb > 1
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {prefMem.referenceWeightsGb.toFixed(2)} GB
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Adapter Grads+Opt
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {prefMem.adapterGradsAndOptGb.toFixed(2)} GB
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Paired Activations
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {prefMem.pairedActivationsGb.toFixed(2)} GB
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Paired FP32 Logits
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {prefMem.pairedLogitsFp32Gb.toFixed(2)} GB
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Metal Workspace
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {prefMem.metalWorkspaceGb.toFixed(2)} GB
                </div>
              </div>
            </div>

            {/* Generated MLX Command */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Generated Apple MLX {prefAlgo.toUpperCase()} Command
                </span>
                <button
                  type="button"
                  onClick={handleCopyPrefCli}
                  className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                >
                  {copiedPrefCli ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrefCli ? 'Copied' : 'Copy CLI'}</span>
                </button>
              </div>
              <pre className="p-3 text-[11px] font-mono leading-relaxed bg-slate-950 text-slate-100 overflow-x-auto">
                {prefCli}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Stage 1: ANE-Targeted Training & Compression (training.ane_prepare) */}
      <section
        aria-label="ANE-Targeted Training and Compression Stage 1"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Cpu className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Stage 1: ANE-Targeted Training &amp; Compression (training.ane_prepare)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Honest Execution Contract: QAT, CoreML LUT palettization, and BF16→FP16 clamping execute on M5 Metal GPU or RTX 5070 CUDA—never falsely claiming ANE autograd backprop.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
            Executes on GPU · Targets CoreML ANE
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: ANE-Prepare Configuration */}
          <div className="xl:col-span-6 space-y-4">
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
                  <option value="bf16">BF16 (Gemma Default)</option>
                  <option value="fp16">FP16 Pre-Clamped</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="ane-pal-bits"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  CoreML LUT Palettization
                </label>
                <select
                  id="ane-pal-bits"
                  value={anePalBits}
                  onChange={(e) => setAnePalBits(Number(e.target.value) as AnePalettizationBits)}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={2}>2-bit LUT (4 centroids)</option>
                  <option value={4}>4-bit LUT (16 centroids)</option>
                  <option value={6}>6-bit LUT (64 centroids)</option>
                  <option value={8}>8-bit LUT (256 centroids)</option>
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

            {/* FP16 Range Clamp & 128-byte Vocab Alignment Toggles */}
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
                  id="ane-vocab-128"
                  type="checkbox"
                  checked={aneAlign128}
                  onChange={(e) => setAneAlign128(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Pad Pruned Vocab V&apos; to 128-byte ANE Channel Tiles (Default: 64-byte)</span>
              </label>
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

          {/* Right: FP16 Overflow Risk Assessment & coremltools.optimize Recipe */}
          <div className="xl:col-span-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Palettized Size
                </div>
                <div className="mt-0.5 font-semibold text-blue-700 dark:text-blue-400">
                  {aneAssessment.estimatedWeightGb.toFixed(2)} GB
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  LUT Centroids
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {aneAssessment.lutClusterCount} ({anePalBits}-bit)
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  Aligned Vocab V&apos;
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {aneAssessment.paddedVocabSize.toLocaleString()}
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
                  Generated coremltools.optimize.torch Stage 1 Recipe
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
                {aneAssessment.pythonRecipe}
              </pre>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Launch Form */}
        <form
          onSubmit={handleLaunch}
          className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 border-b border-slate-200 dark:border-slate-800 pb-3">
            Configure Fenced Training Lease
          </h2>

          <div>
            <label
              htmlFor="train-subject"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Base Engineering Subject
            </label>
            <select
              id="train-subject"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.identity.name} ({s.maturity} · {s.trustTier})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="train-method"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Training Method Registry
            </label>
            <select
              id="train-method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              {TRAINING_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} — {m.tier}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="train-opt"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Optimizer Research
              </label>
              <select
                id="train-opt"
                value={optimizer}
                onChange={(e) => setOptimizer(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="AdamW">AdamW (BF16/FP32)</option>
                <option value="Adafactor">Adafactor</option>
                <option value="Lion">Lion</option>
                <option value="Muon">Muon (Experimental)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="train-node"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Target Execution Node
              </label>
              <select
                id="train-node"
                value={targetNode}
                onChange={(e) => setTargetNode(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="macos_m5_air">M5 MacBook 32 GB (MLX)</option>
                <option value="arch_rtx5070">Arch RTX 5070 12 GB (CUDA)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={gradCheckpoint}
                onChange={(e) => setGradCheckpoint(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Enable --grad-checkpoint (mandatory for &gt;8 GB base weights)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={maskPrompt}
                onChange={(e) => setMaskPrompt(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Enable --mask-prompt (compute loss on completions only)</span>
            </label>
          </div>

          {!gradCheckpoint && (
            <div className="p-3 text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Disabling gradient checkpointing projects ~29.4 GB peak memory on a 13 GB checkpoint,
                exceeding macOS Metal&apos;s ~24 GB working set.
              </span>
            </div>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>Issue Fenced Lease &amp; Start Worker</span>
          </button>
        </form>

        {/* Right: Step-level JSONL Telemetry Chart + Cooperative Signal Controls */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Loss Telemetry Stream (runs/job-209/step_metrics.jsonl)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Append-only JSONL stream decoupled from SQLite WAL state ledger · M5 MLX DoRA r=16
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                194 tok/s · 17.97 GB peak
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={LOSS_SERIES}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="step" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis domain={[0.6, 2.1]} tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="trainLoss"
                    name="Train Loss"
                    stroke="#1d4ed8"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="valLoss"
                    name="Val Loss"
                    stroke="#d97706"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Active Jobs with IPC-001 POSIX Signal Controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Worker Process Supervision (IPC-001 Out-of-Band Signals)
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                SIGUSR1 safe-point · SIGINT abort
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {jobs.map((job) => (
                <div key={job.jobId} className="px-5 py-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {job.title}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                        {job.jobId} · Lease {job.leaseId} · Fence #{job.fencingToken} · Checkpoint:{' '}
                        {job.checkpointStatus}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-mono font-medium inline-flex items-center gap-1.5 ${
                        job.outcome === 'WARMING_UP'
                          ? 'text-amber-700 dark:text-amber-400'
                          : job.outcome === 'PROCESSING'
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {job.outcome === 'WARMING_UP' && <Clock className="w-3.5 h-3.5" />}
                      <span>
                        {job.outcome} ({job.currentStep}/{job.totalSteps})
                      </span>
                    </span>
                  </div>

                  {job.outcome === 'WARMING_UP' && (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-mono text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded px-2.5 py-1.5">
                        ABI-001 Warmup Contract: health() responds ≤500 ms while aned compiles .mlmodelc within 180,000 ms budget (exclusive 32 GB M5 lease).
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSignalJob(job.jobId, 'STEP_ADVANCE')}
                          className="px-3 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded transition-colors"
                        >
                          Complete Warmup → Processing
                        </button>
                        <button
                          type="button"
                          onClick={() => onSignalJob(job.jobId, 'SIGINT_CANCEL')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 hover:bg-red-100 dark:hover:bg-red-900/50 rounded transition-colors"
                        >
                          <OctagonX className="w-3.5 h-3.5" />
                          <span>SIGINT Cancel Lease</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {job.outcome === 'PROCESSING' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onSignalJob(job.jobId, 'STEP_ADVANCE')}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded transition-colors"
                      >
                        Advance +50 Steps
                      </button>
                      <button
                        type="button"
                        onClick={() => onSignalJob(job.jobId, 'SIGUSR1_CHECKPOINT')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded transition-colors"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>SIGUSR1 Safe-Point Checkpoint</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSignalJob(job.jobId, 'SIGINT_CANCEL')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 hover:bg-red-100 dark:hover:bg-red-900/50 rounded transition-colors"
                      >
                        <OctagonX className="w-3.5 h-3.5" />
                        <span>SIGINT Cancel Lease</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
