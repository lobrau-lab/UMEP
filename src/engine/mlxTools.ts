// Dedicated Apple MLX Engineering Calculators:
// 1. DPO & ORPO Preference Alignment Memory & Reference-Model Estimator
// 2. MLX 2-bit / 3-bit / 4-bit / 8-bit Affine Group-Size Quantization Estimator

export type PreferenceAlgorithm = 'dpo' | 'orpo';

export type PreferenceLossObjective =
  | 'sigmoid'
  | 'ipo'
  | 'hinge'
  | 'cdpo'
  | 'orpo_odds_ratio'
  | 'orpo_length_norm';

export interface LossObjectiveMeta {
  id: PreferenceLossObjective;
  algorithm: PreferenceAlgorithm;
  label: string;
  cliValue: string;
  formula: string;
  guidance: string;
}

export const LOSS_OBJECTIVES: LossObjectiveMeta[] = [
  {
    id: 'sigmoid',
    algorithm: 'dpo',
    label: 'Sigmoid DPO (Bradley-Terry)',
    cliValue: 'sigmoid',
    formula: 'L = -log σ(β · [Δlog π_θ - Δlog π_ref])',
    guidance: 'Canonical DPO logistic objective; best default when preference labels are clean.',
  },
  {
    id: 'ipo',
    algorithm: 'dpo',
    label: 'IPO (Identity Preference Opt.)',
    cliValue: 'ipo',
    formula: 'L = ([Δlog π_θ - Δlog π_ref] - 1 / (2β))²',
    guidance: 'Quadratic margin regularizer that prevents overfitting on deterministic preference pairs.',
  },
  {
    id: 'hinge',
    algorithm: 'dpo',
    label: 'Hinge Margin DPO',
    cliValue: 'hinge',
    formula: 'L = max(0, 1 - β · [Δlog π_θ - Δlog π_ref])',
    guidance: 'Hard-margin ranking objective; stops pushing probability mass once margin exceeds 1/β.',
  },
  {
    id: 'cdpo',
    algorithm: 'dpo',
    label: 'Conservative DPO (Label Smoothing ε=0.1)',
    cliValue: 'cdpo',
    formula: 'L = -(1-ε)log σ(βΔ) - ε·log σ(-βΔ)',
    guidance: 'Mitigates noisy or synthetic preference flips with built-in label smoothing.',
  },
  {
    id: 'orpo_odds_ratio',
    algorithm: 'orpo',
    label: 'ORPO Monolithic Odds-Ratio',
    cliValue: 'odds_ratio',
    formula: 'L = L_SFT(y_w) - β · log σ(log [odds_θ(y_w) / odds_θ(y_l)])',
    guidance: 'Reference-free joint SFT + log-odds ratio loss; eliminates 2× reference model weights.',
  },
  {
    id: 'orpo_length_norm',
    algorithm: 'orpo',
    label: 'Length-Normalized ORPO',
    cliValue: 'odds_ratio_len_norm',
    formula: 'L = L_SFT(y_w) - β · log σ(log [odds_norm(y_w) / odds_norm(y_l)])',
    guidance: 'Normalizes chosen/rejected log-odds by token length to prevent verbosity bias on M5.',
  },
];

export type DpoReferenceStrategy =
  | 'in_memory_ref' // Standard DPO: separate frozen reference weights resident in unified memory (2x base weights)
  | 'adapter_toggle_ref' // PEFT / mlx-lm-lora LoRA disable-adapter forward pass (1x weights, ~1.8x step time)
  | 'offline_cached_ref'; // Pre-computed reference log-probs stored in JSONL/Parquet (1x weights, 0 online ref compute)

export type MlxBasePrecision = 'mlx_4bit' | 'mlx_8bit' | 'bf16';

export interface PreferenceTrainingConfig {
  algorithm: PreferenceAlgorithm;
  lossObjective?: PreferenceLossObjective;
  modelName: string;
  paramsBillions: number;
  basePrecision: MlxBasePrecision;
  dpoRefStrategy: DpoReferenceStrategy;
  beta: number; // 0.05 .. 0.50 (KL divergence weight for DPO; odds-ratio lambda/beta for ORPO)
  loraRank: number;
  adaptedLayers: number;
  seqLen: number;
  gradCheckpoint: boolean;
}

export interface PreferenceMemoryEstimate {
  policyWeightsGb: number;
  referenceWeightsGb: number;
  adapterGradsAndOptGb: number;
  pairedActivationsGb: number; // Chosen + Rejected forward/backward activations
  pairedLogitsFp32Gb: number; // Chosen + Rejected FP32 log-softmax buffer
  metalWorkspaceGb: number;
  totalPeakGb: number;
  orpoSavingsVsStandardDpoGb: number;
  m5FitVerdict: 'Fits Comfortably (<24 GB)' | 'Needs 26 GB sysctl Ceiling' | 'Exceeds 32 GB M5 — Use ORPO or Ref-Cache';
  m5FitLevel: 'ok' | 'warn' | 'fail';
  betaGuidance: string;
  stepTimeFactor: string;
  resolvedLoss: LossObjectiveMeta;
}

export function resolveLossObjective(
  algorithm: PreferenceAlgorithm,
  requested?: PreferenceLossObjective
): LossObjectiveMeta {
  const matched = LOSS_OBJECTIVES.find((o) => o.id === requested && o.algorithm === algorithm);
  if (matched) return matched;
  return LOSS_OBJECTIVES.find((o) => o.algorithm === algorithm) ?? LOSS_OBJECTIVES[0];
}

export function getBytesPerParam(precision: MlxBasePrecision): number {
  switch (precision) {
    case 'mlx_4bit':
      return 0.5625; // 4-bit + g64 FP16 scale/bias (~4.5 bpp)
    case 'mlx_8bit':
      return 1.0625; // 8-bit + g64 FP16 scale/bias (~8.5 bpp)
    case 'bf16':
      return 2.0;
  }
}

export function estimatePreferenceAlignmentMemory(
  cfg: PreferenceTrainingConfig
): PreferenceMemoryEstimate {
  const resolvedLoss = resolveLossObjective(cfg.algorithm, cfg.lossObjective);
  const bpp = getBytesPerParam(cfg.basePrecision);
  const policyWeightsGb = cfg.paramsBillions * bpp;

  // Reference model memory:
  // - ORPO is strictly reference-free (0 GB ref weights)
  // - Standard DPO with in_memory_ref keeps a second frozen copy of base weights (1.0x policyWeightsGb)
  // - Adapter-toggle or offline-cached DPO avoids duplicating base weights (small cache/staging overhead only)
  let referenceWeightsGb = 0;
  let stepTimeFactor = '1.0x (single policy pass)';

  if (cfg.algorithm === 'dpo') {
    if (cfg.dpoRefStrategy === 'in_memory_ref') {
      referenceWeightsGb = policyWeightsGb;
      stepTimeFactor = '1.35x (parallel frozen ref forward)';
    } else if (cfg.dpoRefStrategy === 'adapter_toggle_ref') {
      referenceWeightsGb = 0.08; // Tiny adapter state toggle buffer
      stepTimeFactor = '1.85x (2x forward passes with adapter toggled off)';
    } else {
      referenceWeightsGb = 0.15; // Memory-mapped cached log-prob shard buffer
      stepTimeFactor = '1.05x (pre-computed ref log-probs)';
    }
  }

  // Adapter trainable params (LoRA/DoRA on chosen layers) + FP32 AdamW states (~16 B/trainable param)
  const hiddenApprox = cfg.paramsBillions >= 20 ? 6144 : cfg.paramsBillions >= 12 ? 5120 : 4096;
  const trainableParamsM = (cfg.adaptedLayers * 7 * 2 * hiddenApprox * cfg.loraRank) / 1e6;
  const adapterGradsAndOptGb = Math.max(0.14, (trainableParamsM * 1e6 * 18) / 1e9);

  // Preference alignment processes paired (chosen, rejected) sequences = 2x micro-batch activations
  const baseAct = (cfg.seqLen / 2048) * (cfg.paramsBillions / 7) * 1.45;
  const pairedActivationsGb = cfg.gradCheckpoint ? baseAct * 1.35 : baseAct * 6.8;

  // Paired chosen + rejected FP32 logits (2 * seqLen * vocab * 4 bytes, chunked when checkpointed)
  const vocabApprox = 128_000;
  const rawPairedLogitsGb = (2 * cfg.seqLen * vocabApprox * 4) / 1e9;
  const pairedLogitsFp32Gb = cfg.gradCheckpoint ? rawPairedLogitsGb * 0.55 : rawPairedLogitsGb;

  const metalWorkspaceGb = cfg.algorithm === 'dpo' && cfg.dpoRefStrategy === 'in_memory_ref' ? 1.6 : 1.25;

  const totalPeakGb =
    policyWeightsGb +
    referenceWeightsGb +
    adapterGradsAndOptGb +
    pairedActivationsGb +
    pairedLogitsFp32Gb +
    metalWorkspaceGb;

  // Calculate exact memory saved compared to standard in-memory DPO on the same checkpoint
  const standardDpoPeakGb =
    policyWeightsGb * 2 +
    adapterGradsAndOptGb +
    pairedActivationsGb +
    pairedLogitsFp32Gb +
    1.6;
  const orpoSavingsVsStandardDpoGb = Math.max(0, standardDpoPeakGb - totalPeakGb);

  let m5FitVerdict: PreferenceMemoryEstimate['m5FitVerdict'] = 'Fits Comfortably (<24 GB)';
  let m5FitLevel: PreferenceMemoryEstimate['m5FitLevel'] = 'ok';

  if (totalPeakGb > 26.0) {
    m5FitVerdict = 'Exceeds 32 GB M5 — Use ORPO or Ref-Cache';
    m5FitLevel = 'fail';
  } else if (totalPeakGb > 23.5) {
    m5FitVerdict = 'Needs 26 GB sysctl Ceiling';
    m5FitLevel = 'warn';
  }

  let betaGuidance = '';
  if (cfg.algorithm === 'dpo') {
    if (cfg.beta < 0.08) {
      betaGuidance =
        'Aggressive alignment (β < 0.08): strong preference shift, higher risk of KL drift or verbosity collapse.';
    } else if (cfg.beta <= 0.2) {
      betaGuidance =
        'Balanced DPO range (0.08 ≤ β ≤ 0.20): standard sweet spot preserving base capabilities while aligning style.';
    } else {
      betaGuidance =
        'Conservative KL anchor (β > 0.20): stays close to reference policy; ideal for noisy preference pairs.';
    }
  } else {
    if (cfg.beta < 0.08) {
      betaGuidance =
        'Low odds-ratio penalty (λ/β < 0.08): behaves mostly like SFT with mild rejected-response suppression.';
    } else if (cfg.beta <= 0.25) {
      betaGuidance =
        'Recommended ORPO range (0.08 ≤ λ/β ≤ 0.25): jointly optimizes SFT + preference margin with 0 GB reference model.';
    } else {
      betaGuidance =
        'Strong odds-ratio weight (λ/β > 0.25): sharply separates chosen/rejected log-odds; monitor validation NLL.';
    }
  }

  return {
    policyWeightsGb: Number(policyWeightsGb.toFixed(2)),
    referenceWeightsGb: Number(referenceWeightsGb.toFixed(2)),
    adapterGradsAndOptGb: Number(adapterGradsAndOptGb.toFixed(2)),
    pairedActivationsGb: Number(pairedActivationsGb.toFixed(2)),
    pairedLogitsFp32Gb: Number(pairedLogitsFp32Gb.toFixed(2)),
    metalWorkspaceGb: Number(metalWorkspaceGb.toFixed(2)),
    totalPeakGb: Number(totalPeakGb.toFixed(2)),
    orpoSavingsVsStandardDpoGb: Number(orpoSavingsVsStandardDpoGb.toFixed(2)),
    m5FitVerdict,
    m5FitLevel,
    betaGuidance,
    stepTimeFactor,
    resolvedLoss,
  };
}

export function generatePreferenceMlxCli(cfg: PreferenceTrainingConfig): string {
  const safeModel = cfg.modelName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const lossMeta = resolveLossObjective(cfg.algorithm, cfg.lossObjective);
  const lines = [
    `# Apple MLX ${cfg.algorithm.toUpperCase()} (${lossMeta.label}) — macOS 26.2+ Metal 4 NAX`,
    `mlx_lm_lora.train \\`,
    `  --model ./cas/${safeModel} \\`,
    `  --train-mode ${cfg.algorithm} \\`,
    `  --loss-type ${lossMeta.cliValue} \\`,
    `  --data ./datasets/preference_pairs \\`,
    `  --beta ${cfg.beta.toFixed(2)} \\`,
    `  --batch-size 1 \\`,
    `  --max-seq-length ${cfg.seqLen} \\`,
    `  --num-layers ${cfg.adaptedLayers} \\`,
    `  --lora-parameters '{"rank": ${cfg.loraRank}, "scale": ${(cfg.loraRank * 2).toFixed(1)}, "dropout": 0.05}' \\`,
  ];

  if (cfg.algorithm === 'dpo') {
    if (cfg.dpoRefStrategy === 'in_memory_ref') {
      lines.push(`  --reference-model-path ./cas/${safeModel} \\`);
    } else if (cfg.dpoRefStrategy === 'adapter_toggle_ref') {
      lines.push(`  --reference-mode adapter-toggle \\`);
    } else {
      lines.push(`  --precomputed-ref-logprobs ./datasets/preference_pairs/ref_logprobs.parquet \\`);
    }
  }

  if (cfg.gradCheckpoint) {
    lines.push(`  --grad-checkpoint \\`);
  }

  lines.push(`  --adapter-path ./staging/adapters-${cfg.algorithm}-${lossMeta.cliValue}-b${cfg.beta.toFixed(2)}`);
  return lines.join('\n');
}

// ============================================================================
// MLX 2-bit / 3-bit / 4-bit / 8-bit Affine Group-Size Quantization Estimator
// ============================================================================

export type MlxQuantBits = 2 | 3 | 4 | 8;
export type MlxGroupSize = 32 | 64 | 128;

export interface MlxQuantConfig {
  modelLabel: string;
  paramsBillions: number;
  bits: MlxQuantBits;
  groupSize: MlxGroupSize;
  keepEmbeddingsBf16: boolean;
  evalContextLength: number;
}

export interface MlxQuantEstimate {
  bf16BaselineGb: number;
  quantizedBodyGb: number;
  scaleBiasOverheadGb: number;
  embeddingsAndHeadGb: number;
  totalDiskWeightsGb: number;
  effectiveBitsPerParam: number;
  compressionRatio: number;
  kvCacheGb: number;
  inferencePeakGb: number;
  qloraTrainingPeakGb: number;
  estimatedPplDeltaPct: number;
  qualityTier: 'Near-Lossless' | 'Sweet Spot' | 'Verify Bench' | 'High PPL Risk';
  qualityLevel: 'ok' | 'info' | 'warn' | 'fail';
  m5InferenceFit: 'Fits M5 32 GB (<24 GB)' | 'Tight (24–26 GB sysctl)' | 'Exceeds 32 GB M5';
  m5TrainFit: 'Fits M5 QLoRA (--grad-checkpoint)' | 'Needs 26 GB sysctl' | 'Exceeds M5 Training Cap';
  rtx5070Fit: 'Fits RTX 5070 (12 GB)' | 'Exceeds 12 GB VRAM';
  funnelStageVerdict: 'PASSES_STAGE_1_AND_2' | 'STAGE_2_PPL_RISK' | 'STAGE_1_MEMORY_EXCEEDED';
}

export function estimateMlxGroupQuantization(cfg: MlxQuantConfig): MlxQuantEstimate {
  const totalParams = cfg.paramsBillions * 1e9;
  const bf16BaselineGb = (totalParams * 2) / 1e9;

  // Embeddings + LM head represent ~8–11% of weights for 7B–14B models, ~5–6% for 22B–32B models
  const embedFraction = cfg.paramsBillions <= 9 ? 0.1 : cfg.paramsBillions <= 16 ? 0.08 : 0.055;
  const embedParams = totalParams * embedFraction;
  const bodyParams = totalParams - embedParams;

  // Affine quantization in MLX:
  // Each group of `groupSize` weights stores `groupSize * bits` weight bits + 16-bit scale + 16-bit bias (32 bits total)
  const quantBodyBitsOnly = (bodyParams * cfg.bits) / 8 / 1e9;
  const scaleBiasOverheadGb = ((bodyParams / cfg.groupSize) * 4) / 1e9; // 4 bytes (FP16 scale + FP16 bias) per group

  let embeddingsAndHeadGb = 0;
  let totalScaleBiasGb = scaleBiasOverheadGb;
  if (cfg.keepEmbeddingsBf16) {
    embeddingsAndHeadGb = (embedParams * 2) / 1e9;
  } else {
    embeddingsAndHeadGb = (embedParams * cfg.bits) / 8 / 1e9;
    totalScaleBiasGb += ((embedParams / cfg.groupSize) * 4) / 1e9;
  }

  const totalDiskWeightsGb = quantBodyBitsOnly + totalScaleBiasGb + embeddingsAndHeadGb;
  const effectiveBitsPerParam = (totalDiskWeightsGb * 1e9 * 8) / totalParams;
  const compressionRatio = bf16BaselineGb / Math.max(0.01, totalDiskWeightsGb);

  // Estimate KV cache for evalContextLength (GQA 4:1 approximation)
  const kvCacheGb = (cfg.evalContextLength / 4096) * (cfg.paramsBillions / 8) * 0.65;
  const inferenceWorkspaceGb = 1.1;
  const inferencePeakGb = totalDiskWeightsGb + kvCacheGb + inferenceWorkspaceGb;

  // Checkpointed QLoRA/DoRA training peak (weights + small adapter grads/opt + checkpointed acts + FP32 logits + WS)
  const qloraTrainingPeakGb =
    totalDiskWeightsGb + 0.42 + (cfg.paramsBillions / 14) * 1.85 + 1.05 + 1.25;

  // Analytical proxy perplexity delta model reflecting bit-width & group-size granularity:
  // Smaller group size (32) lowers quantization error vs 128 at the cost of extra scale/bias bytes
  const basePplByBits: Record<MlxQuantBits, number> = {
    8: 0.25,
    4: 1.25,
    3: 4.8,
    2: 24.5,
  };
  const groupMultiplier: Record<MlxGroupSize, number> = {
    32: 0.78,
    64: 1.0,
    128: 1.28,
  };
  const embedPenalty = cfg.keepEmbeddingsBf16 ? 1.0 : 1.18;
  const sizeResilience = cfg.paramsBillions >= 20 ? 0.85 : cfg.paramsBillions >= 12 ? 0.94 : 1.05;

  const estimatedPplDeltaPct = Number(
    (basePplByBits[cfg.bits] * groupMultiplier[cfg.groupSize] * embedPenalty * sizeResilience).toFixed(2)
  );

  let qualityTier: MlxQuantEstimate['qualityTier'] = 'Sweet Spot';
  let qualityLevel: MlxQuantEstimate['qualityLevel'] = 'info';
  if (cfg.bits === 8) {
    qualityTier = 'Near-Lossless';
    qualityLevel = 'ok';
  } else if (cfg.bits === 4) {
    qualityTier = 'Sweet Spot';
    qualityLevel = 'ok';
  } else if (cfg.bits === 3) {
    qualityTier = 'Verify Bench';
    qualityLevel = 'warn';
  } else {
    qualityTier = 'High PPL Risk';
    qualityLevel = 'fail';
  }

  const m5InferenceFit: MlxQuantEstimate['m5InferenceFit'] =
    inferencePeakGb <= 24.0
      ? 'Fits M5 32 GB (<24 GB)'
      : inferencePeakGb <= 26.0
      ? 'Tight (24–26 GB sysctl)'
      : 'Exceeds 32 GB M5';

  const m5TrainFit: MlxQuantEstimate['m5TrainFit'] =
    qloraTrainingPeakGb <= 24.0
      ? 'Fits M5 QLoRA (--grad-checkpoint)'
      : qloraTrainingPeakGb <= 26.0
      ? 'Needs 26 GB sysctl'
      : 'Exceeds M5 Training Cap';

  const rtx5070Fit: MlxQuantEstimate['rtx5070Fit'] =
    inferencePeakGb <= 11.4 ? 'Fits RTX 5070 (12 GB)' : 'Exceeds 12 GB VRAM';

  const funnelStageVerdict: MlxQuantEstimate['funnelStageVerdict'] =
    inferencePeakGb > 24.0
      ? 'STAGE_1_MEMORY_EXCEEDED'
      : estimatedPplDeltaPct > 15.0
      ? 'STAGE_2_PPL_RISK'
      : 'PASSES_STAGE_1_AND_2';

  return {
    bf16BaselineGb: Number(bf16BaselineGb.toFixed(2)),
    quantizedBodyGb: Number(quantBodyBitsOnly.toFixed(2)),
    scaleBiasOverheadGb: Number(totalScaleBiasGb.toFixed(2)),
    embeddingsAndHeadGb: Number(embeddingsAndHeadGb.toFixed(2)),
    totalDiskWeightsGb: Number(totalDiskWeightsGb.toFixed(2)),
    effectiveBitsPerParam: Number(effectiveBitsPerParam.toFixed(2)),
    compressionRatio: Number(compressionRatio.toFixed(2)),
    kvCacheGb: Number(kvCacheGb.toFixed(2)),
    inferencePeakGb: Number(inferencePeakGb.toFixed(2)),
    qloraTrainingPeakGb: Number(qloraTrainingPeakGb.toFixed(2)),
    estimatedPplDeltaPct,
    qualityTier,
    qualityLevel,
    m5InferenceFit,
    m5TrainFit,
    rtx5070Fit,
    funnelStageVerdict,
  };
}

export function generateMlxConvertCli(cfg: MlxQuantConfig): string {
  const slug = cfg.modelLabel.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const embedFlag = cfg.keepEmbeddingsBf16 ? '' : ' \\\n  --quantize-embeddings';
  return [
    `# Apple MLX Affine Quantization (${cfg.bits}-bit, group-size ${cfg.groupSize})`,
    `mlx_lm.convert \\`,
    `  --hf-path ./cas/${slug}-bf16 \\`,
    `  --mlx-path ./staging/${slug}-mlx-${cfg.bits}bit-g${cfg.groupSize} \\`,
    `  --quantize \\`,
    `  --q-bits ${cfg.bits} \\`,
    `  --q-group-size ${cfg.groupSize}${embedFlag}`,
  ].join('\n');
}
