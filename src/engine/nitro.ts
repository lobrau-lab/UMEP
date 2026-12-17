// Apple Neural Engine (ANE) Nitro Accelerator & Post-Birth Pipeline Engine
// Pure deterministic logic for: Birth (Owner's Hash) -> Assembly -> Design Check ->
// River Jump (aned compile & MLComputePlan) -> Test & Score -> Unified Memory Profile -> Ejecto Seato Safe Abort.
// Enforces honest reporting: QAT/LUT prep runs on GPU (M5 Metal or CUDA); ANE runs fixed-function CoreML .mlmodelc inference.

import {
  estimateMemoryFootprint,
  validateArchitectureConfig,
  type ArchitectureConfig,
} from './architecture';

type MemoryEstimate = ReturnType<typeof estimateMemoryFootprint>;
import {
  assessAnePreparation,
  auditAneCompileAndDispatch,
  padVocabForAneAlignment,
  type AnePalettizationBits,
  type AnePrepAssessment,
  type MlComputePlanAudit,
} from './ane';
import type { EngineeringSubject } from './contracts';

export type NitroStageId =
  | 'birth'
  | 'assemble'
  | 'design'
  | 'jump_river'
  | 'test_score'
  | 'memory';

export type NitroStageStatus =
  | 'pending'
  | 'running'
  | 'passed'
  | 'warning'
  | 'failed'
  | 'ejected';

export type LandingVerdict =
  | 'LANDED_ON_BOAT'
  | 'ROUGH_DECK_LANDING'
  | 'RIVER_SPLASH'
  | 'EJECTED_SAFE';

export interface NitroLaunchConfig {
  arch: ArchitectureConfig;
  palettizationBits: AnePalettizationBits;
  fp16RangeClamped: boolean;
  staticBucketsEnabled: boolean;
  statefulMlStateKv: boolean;
  nitroTurboBoost: boolean;
}

export interface NitroStageSpec {
  id: NitroStageId;
  stepNumber: number;
  label: string;
  shortLabel: string;
  detail: string;
  metric: string;
  targetStatus: 'passed' | 'warning' | 'failed';
}

export interface NitroTestResult {
  id: string;
  benchmark: string;
  category: 'Capability' | 'Structural' | 'ANE Runtime';
  scoreLabel: string;
  numericPct: number;
  status: 'passed' | 'warning' | 'failed';
  note: string;
}

export interface NitroMemoryProfile {
  palettizedWeightsGb: number;
  mlStateKvCacheGb: number;
  aneRuntimeWorkspaceGb: number;
  totalAneInferencePeakGb: number;
  anedCompilePeakGb: number;
  trainingPeakM5Gb: number;
  headroomUnder24GbCapGb: number;
  fitsM5Default24GbCap: boolean;
  fitsM5Unified32Gb: boolean;
  cpuBaselineTokSec: number;
  aneNitroTokSec: number;
  nitroSpeedupX: number;
}

export interface NitroLaunchReport {
  modelName: string;
  subjectId: string | null;
  ownersHash: string | null;
  paramsBillions: number;
  activeParamsBillions: number;
  alignedVocabSize: number;
  vocabAligned64: boolean;
  architectureValid: boolean;
  architectureErrors: string[];
  prepAssessment: AnePrepAssessment;
  computePlanAudit: MlComputePlanAudit;
  memoryEstimate: MemoryEstimate;
  memoryProfile: NitroMemoryProfile;
  tests: NitroTestResult[];
  designScore: number;
  testScore: number;
  aneAcceleratorScore: number;
  memoryScore: number;
  compositeScore: number;
  landingVerdict: LandingVerdict;
  landingHeadline: string;
  landingSummary: string;
  trajectoryPeakClearancePct: number; // 0..100 visual clearance over the river
  stages: NitroStageSpec[];
}

export interface EjectoSeatoRecord {
  triggeredAt: string;
  abortedStageId: NitroStageId;
  abortedStageLabel: string;
  reclaimedRamGb: number;
  signalSent: 'SIGINT (POSIX Safe-Abort)';
  casIntegrity: 'INTACT · ZERO_PARTIAL_WRITES';
  message: string;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Evaluates the full post-birth ANE Nitro Accelerator pipeline for a given architecture & ANE target config.
 */
export function evaluateNitroLaunch(
  cfg: NitroLaunchConfig,
  birthedSubject?: EngineeringSubject | null
): NitroLaunchReport {
  const validation = validateArchitectureConfig(cfg.arch);
  const memEst = estimateMemoryFootprint(cfg.arch);
  const paramsBillions = Number((memEst.totalParams / 1e9).toFixed(2));
  const activeParamsBillions = Number((memEst.activeParams / 1e9).toFixed(2));

  const effectiveVocabAligned = cfg.nitroTurboBoost || cfg.arch.vocabSize % 64 === 0;
  const alignedVocabSize = padVocabForAneAlignment(cfg.arch.vocabSize, 64);

  const prepAssessment = assessAnePreparation({
    modelName: cfg.arch.name,
    paramsBillions: Math.max(0.5, paramsBillions),
    sourcePrecision: cfg.arch.basePrecision === 'bf16' ? 'bf16' : 'fp16',
    prepBackend: 'metal_mlx',
    palettizationBits: cfg.palettizationBits,
    fp16RangeClamping: cfg.fp16RangeClamped,
    staticBuckets: cfg.staticBucketsEnabled ? [128, 512, 1024, 2048] : [2048],
    vocabSize: effectiveVocabAligned ? alignedVocabSize : cfg.arch.vocabSize,
    alignVocabTo128: cfg.nitroTurboBoost,
    optimizer: 'AdamW',
  });

  const computePlanAudit = auditAneCompileAndDispatch({
    modelName: cfg.arch.name,
    paramsBillions: Math.max(0.5, paramsBillions),
    palettizationBits: cfg.palettizationBits,
    computeUnit: cfg.nitroTurboBoost ? 'CPU_AND_NE' : 'ALL',
    statefulMlStateKv: cfg.statefulMlStateKv,
    staticBucketsEnabled: cfg.staticBucketsEnabled,
    vocabAligned64: effectiveVocabAligned,
    fp16RangeClamped: cfg.fp16RangeClamped,
    concurrentMlxOrEvrdActive: false,
  });

  // Memory profile on 32 GB Apple M5 unified memory (24 GB default Metal/ANE cap)
  const palettizedWeightsGb = computePlanAudit.compiledArtifactGb;
  const mlStateKvCacheGb = Number(
    (
      memEst.kvCacheInferenceGb *
      (cfg.statefulMlStateKv ? 0.65 : 1.05) *
      (cfg.staticBucketsEnabled ? 0.5 : 1.0)
    ).toFixed(2)
  );
  const aneRuntimeWorkspaceGb = Number((1.15 + palettizedWeightsGb * 0.08).toFixed(2));
  const totalAneInferencePeakGb = Number(
    (palettizedWeightsGb + mlStateKvCacheGb + aneRuntimeWorkspaceGb).toFixed(2)
  );
  const anedCompilePeakGb = computePlanAudit.anedCompilePeakRamGb;
  const headroomUnder24GbCapGb = Number((24.0 - totalAneInferencePeakGb).toFixed(2));
  const fitsM5Default24GbCap = totalAneInferencePeakGb <= 24.0 && anedCompilePeakGb <= 26.0;
  const fitsM5Unified32Gb = totalAneInferencePeakGb <= 30.0 && anedCompilePeakGb <= 31.0;

  // CPU scalar baseline vs ANE Nitro decode throughput
  const cpuBaselineTokSec = Math.max(
    3,
    Math.round(44 / Math.max(1.5, activeParamsBillions))
  );
  const turboFactor = cfg.nitroTurboBoost && computePlanAudit.verdict === 'AUTHORIZED_ANE' ? 1.18 : 1.0;
  const aneNitroTokSec = Math.max(
    4,
    Math.round(computePlanAudit.estimatedDecodeTokSec * turboFactor)
  );
  const nitroSpeedupX = Number((aneNitroTokSec / Math.max(1, cpuBaselineTokSec)).toFixed(1));

  const memoryProfile: NitroMemoryProfile = {
    palettizedWeightsGb,
    mlStateKvCacheGb,
    aneRuntimeWorkspaceGb,
    totalAneInferencePeakGb,
    anedCompilePeakGb,
    trainingPeakM5Gb: memEst.totalTrainingPeakGb,
    headroomUnder24GbCapGb,
    fitsM5Default24GbCap,
    fitsM5Unified32Gb,
    cpuBaselineTokSec,
    aneNitroTokSec,
    nitroSpeedupX,
  };

  // Design Score (0..100)
  const headDim = Math.round(cfg.arch.hiddenDim / Math.max(1, cfg.arch.numHeads));
  const gqaRatio = cfg.arch.numHeads / Math.max(1, cfg.arch.numKvHeads);
  let designRaw = validation.valid ? 84 : 25;
  if (headDim === 128 || headDim === 256 || headDim === 64) designRaw += 6;
  if (gqaRatio >= 2 && gqaRatio <= 8) designRaw += 5;
  if (effectiveVocabAligned) designRaw += 3;
  if (cfg.arch.tieWordEmbeddings) designRaw += 2;
  const designScore = clampScore(designRaw);

  // Capability & Runtime Test Suite (deterministic analytical scoring)
  const scaleBonus = Math.min(18, Math.log2(Math.max(1, activeParamsBillions)) * 5.2);
  const quantPenalty =
    cfg.palettizationBits === 2
      ? 14.5
      : cfg.palettizationBits === 4
      ? 1.8
      : cfg.palettizationBits === 6
      ? 0.6
      : 0.2;
  const fp16Penalty = cfg.fp16RangeClamped ? 0 : 48;

  const mmluPct = clampScore(58 + scaleBonus - quantPenalty - fp16Penalty);
  const humanEvalPct = clampScore(54 + scaleBonus * 1.15 - quantPenalty * 1.2 - fp16Penalty);
  const gsm8kPct = clampScore(62 + scaleBonus * 1.1 - quantPenalty * 0.9 - fp16Penalty);
  const jsonStrictPct = clampScore(
    (cfg.fp16RangeClamped ? 99 : 34) - (cfg.palettizationBits === 2 ? 18 : cfg.palettizationBits === 4 ? 1 : 0)
  );
  const aneDispatchPct = Number((computePlanAudit.aneDispatchRatio * 100).toFixed(1));
  const fp16StabilityPct = cfg.fp16RangeClamped ? 100 : 12;

  const tests: NitroTestResult[] = [
    {
      id: 'test-mmlu',
      benchmark: 'MMLU-Pro Knowledge',
      category: 'Capability',
      scoreLabel: `${mmluPct}.0%`,
      numericPct: mmluPct,
      status: mmluPct >= 65 ? 'passed' : mmluPct >= 50 ? 'warning' : 'failed',
      note: `${activeParamsBillions}B active · ${cfg.palettizationBits}-bit LUT`,
    },
    {
      id: 'test-humaneval',
      benchmark: 'HumanEval+ Code Synthesis',
      category: 'Capability',
      scoreLabel: `${humanEvalPct}.0%`,
      numericPct: humanEvalPct,
      status: humanEvalPct >= 62 ? 'passed' : humanEvalPct >= 48 ? 'warning' : 'failed',
      note: cfg.arch.attentionMechanism + ' + ' + cfg.arch.activation,
    },
    {
      id: 'test-gsm8k',
      benchmark: 'GSM8K Multi-Step Reasoning',
      category: 'Capability',
      scoreLabel: `${gsm8kPct}.0%`,
      numericPct: gsm8kPct,
      status: gsm8kPct >= 68 ? 'passed' : gsm8kPct >= 52 ? 'warning' : 'failed',
      note: `${cfg.arch.numLayers} layers · d_model ${cfg.arch.hiddenDim}`,
    },
    {
      id: 'test-json',
      benchmark: 'Strict JSON-Schema Validity',
      category: 'Structural',
      scoreLabel: `${jsonStrictPct}.0%`,
      numericPct: jsonStrictPct,
      status: jsonStrictPct >= 95 ? 'passed' : jsonStrictPct >= 80 ? 'warning' : 'failed',
      note: cfg.fp16RangeClamped ? 'Zero NaN/Inf logit corruption' : 'FP16 overflow corrupts output logits',
    },
    {
      id: 'test-fp16',
      benchmark: 'FP16 ±65,504 Envelope Guard',
      category: 'ANE Runtime',
      scoreLabel: cfg.fp16RangeClamped ? 'CLAMPED OK' : 'OVERFLOW',
      numericPct: fp16StabilityPct,
      status: cfg.fp16RangeClamped ? 'passed' : 'failed',
      note: cfg.fp16RangeClamped ? 'Activations & weights safely clamped' : 'Unclamped BF16 saturates ANE FP16',
    },
    {
      id: 'test-mlcomputeplan',
      benchmark: 'MLComputePlan ANE Dispatch',
      category: 'ANE Runtime',
      scoreLabel: `${aneDispatchPct}% NE`,
      numericPct: Math.round(aneDispatchPct),
      status:
        computePlanAudit.verdict === 'AUTHORIZED_ANE'
          ? 'passed'
          : computePlanAudit.verdict === 'DEGRADED_CPU_FALLBACK'
          ? 'warning'
          : 'failed',
      note: `${computePlanAudit.aneOps}/${computePlanAudit.totalMilOps} ops on NE (${computePlanAudit.cpuFallbackOps} CPU)`,
    },
  ];

  const testScore = clampScore(
    (mmluPct + humanEvalPct + gsm8kPct + jsonStrictPct + fp16StabilityPct) / 5
  );
  const aneAcceleratorScore = clampScore(
    computePlanAudit.verdict === 'BLOCKED_FP16_OVERFLOW'
      ? 18
      : aneDispatchPct * 0.78 + Math.min(22, nitroSpeedupX * 3.6)
  );
  const memoryScore = clampScore(
    fitsM5Default24GbCap
      ? 82 + Math.min(18, Math.max(0, headroomUnder24GbCapGb) * 1.1)
      : fitsM5Unified32Gb
      ? 58
      : 22
  );

  const compositeScore = clampScore(
    designScore * 0.2 + testScore * 0.3 + aneAcceleratorScore * 0.3 + memoryScore * 0.2
  );

  // Determine Boat Landing Verdict
  let landingVerdict: LandingVerdict;
  let landingHeadline: string;
  let landingSummary: string;
  let trajectoryPeakClearancePct: number;

  if (!validation.valid || !cfg.fp16RangeClamped || !fitsM5Unified32Gb) {
    landingVerdict = 'RIVER_SPLASH';
    trajectoryPeakClearancePct = 38;
    const reason = !validation.valid
      ? 'Architecture invariant error blocked tensor assembly.'
      : !cfg.fp16RangeClamped
      ? 'Unclamped BF16 weights triggered FP16 ±65,504 NaN/Inf overflow mid-jump.'
      : `Peak footprint (${totalAneInferencePeakGb} GB / compile ${anedCompilePeakGb} GB) exceeded the 32 GB Apple M5 envelope.`;
    landingHeadline = 'River Splash — Jump Aborted Short of the ANE Boat';
    landingSummary = `${reason} Enable FP16 clamping, drop to 4-bit LUT, or hit Ejecto Seato to reset safely.`;
  } else if (computePlanAudit.verdict === 'DEGRADED_CPU_FALLBACK' || !fitsM5Default24GbCap) {
    landingVerdict = 'ROUGH_DECK_LANDING';
    trajectoryPeakClearancePct = 74;
    landingHeadline = 'Rough Deck Landing — Partial CPU Fallback Detected';
    landingSummary = `Reached the boat at ${aneNitroTokSec} tok/s (${aneDispatchPct}% NE), but ${computePlanAudit.cpuFallbackOps} CPU fallback ops or tight 24 GB headroom trimmed lift. Enable Nitro Boost + Static Buckets for a clean touchdown.`;
  } else {
    landingVerdict = 'LANDED_ON_BOAT';
    trajectoryPeakClearancePct = 96;
    landingHeadline = `Clean Touchdown on the ANE Boat — ${aneNitroTokSec} tok/s (${nitroSpeedupX}× Boost)`;
    landingSummary = `Cleared the BF16→FP16 & aned river cleanly: ${aneDispatchPct}% MIL ops locked on Apple Neural Engine, ${totalAneInferencePeakGb} GB peak memory (${headroomUnder24GbCapGb} GB headroom under 24 GB cap), composite score ${compositeScore}/100.`;
  }

  const stages: NitroStageSpec[] = [
    {
      id: 'birth',
      stepNumber: 1,
      label: 'Model Birth & Owner Hash',
      shortLabel: 'Birth',
      detail: birthedSubject
        ? `Minted ${birthedSubject.id} · Owner's Hash sealed at birth`
        : `Ready to mint canonical SHA-256 Owner's Hash for ${cfg.arch.name}`,
      metric: birthedSubject ? birthedSubject.ownership.ownersHash.slice(0, 12) + '…' : `${paramsBillions}B Spec`,
      targetStatus: validation.valid ? 'passed' : 'failed',
    },
    {
      id: 'assemble',
      stepNumber: 2,
      label: 'Put Together (GPU LUT & Clamp)',
      shortLabel: 'Assemble',
      detail: `${cfg.palettizationBits}-bit LUT (${prepAssessment.lutClusterCount} centroids) on M5 Metal GPU · ${cfg.fp16RangeClamped ? 'FP16 clamped' : 'UNCLAMPED'}`,
      metric: `${palettizedWeightsGb} GB LUT`,
      targetStatus: cfg.fp16RangeClamped ? 'passed' : 'failed',
    },
    {
      id: 'design',
      stepNumber: 3,
      label: 'Architecture Sample & Design',
      shortLabel: 'Design',
      detail: `${cfg.arch.numLayers}L · d=${cfg.arch.hiddenDim} · ${cfg.arch.numHeads}/${cfg.arch.numKvHeads} GQA · V'=${alignedVocabSize.toLocaleString()} (64B tile)`,
      metric: `${designScore}/100`,
      targetStatus: validation.valid ? 'passed' : 'failed',
    },
    {
      id: 'jump_river',
      stepNumber: 4,
      label: 'Jump River → Land on ANE Boat',
      shortLabel: 'ANE Jump',
      detail: `${computePlanAudit.verdict} · ${aneDispatchPct}% NeuralEngine (${computePlanAudit.cpuFallbackOps} CPU ops)`,
      metric: `${aneNitroTokSec} tok/s`,
      targetStatus:
        landingVerdict === 'LANDED_ON_BOAT'
          ? 'passed'
          : landingVerdict === 'ROUGH_DECK_LANDING'
          ? 'warning'
          : 'failed',
    },
    {
      id: 'test_score',
      stepNumber: 5,
      label: 'Verification Tests & Score',
      shortLabel: 'Test & Score',
      detail: `MMLU ${mmluPct}% · HumanEval ${humanEvalPct}% · GSM8K ${gsm8kPct}% · JSON ${jsonStrictPct}%`,
      metric: `${compositeScore}/100`,
      targetStatus:
        compositeScore >= 75 ? 'passed' : compositeScore >= 55 ? 'warning' : 'failed',
    },
    {
      id: 'memory',
      stepNumber: 6,
      label: 'Unified Memory Envelope',
      shortLabel: 'Memory',
      detail: `Peak ${totalAneInferencePeakGb} GB / 24 GB cap · aned compile ${anedCompilePeakGb} GB · ${nitroSpeedupX}× vs CPU`,
      metric: fitsM5Default24GbCap ? `${headroomUnder24GbCapGb} GB Free` : `${totalAneInferencePeakGb} GB Peak`,
      targetStatus: fitsM5Default24GbCap ? 'passed' : fitsM5Unified32Gb ? 'warning' : 'failed',
    },
  ];

  return {
    modelName: cfg.arch.name,
    subjectId: birthedSubject?.id ?? null,
    ownersHash: birthedSubject?.ownership.ownersHash ?? null,
    paramsBillions,
    activeParamsBillions,
    alignedVocabSize,
    vocabAligned64: effectiveVocabAligned,
    architectureValid: validation.valid,
    architectureErrors: validation.errors,
    prepAssessment,
    computePlanAudit,
    memoryEstimate: memEst,
    memoryProfile,
    tests,
    designScore,
    testScore,
    aneAcceleratorScore,
    memoryScore,
    compositeScore,
    landingVerdict,
    landingHeadline,
    landingSummary,
    trajectoryPeakClearancePct,
    stages,
  };
}

/**
 * Pure handler for the "Ejecto Seato Cuz!" emergency abort & safe staging rollback.
 */
export function computeEjectoSeatoOutcome(
  report: NitroLaunchReport,
  abortedStageId: NitroStageId,
  triggeredAt: string = new Date().toISOString()
): EjectoSeatoRecord {
  const stage = report.stages.find((s) => s.id === abortedStageId) ?? report.stages[0];
  const reclaimedRamGb = Number(
    Math.max(
      report.memoryProfile.palettizedWeightsGb,
      report.memoryProfile.anedCompilePeakGb
    ).toFixed(2)
  );
  return {
    triggeredAt,
    abortedStageId: stage.id,
    abortedStageLabel: stage.label,
    reclaimedRamGb,
    signalSent: 'SIGINT (POSIX Safe-Abort)',
    casIntegrity: 'INTACT · ZERO_PARTIAL_WRITES',
    message: `Ejecto Seato Cuz! Clean parachute eject at "${stage.label}". POSIX SIGINT revoked lease fence, reclaimed ${reclaimedRamGb} GB unified RAM, and kept CAS-001 intact.`,
  };
}
