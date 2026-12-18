import type { ComputeBackend, EngineeringSubject, SubjectKind } from './contracts';
import { sha256Hex } from './tokenizer';

export type ArchitectureFamily =
  | 'dense_transformer'
  | 'moe_transformer'
  | 'state_space_mamba'
  | 'hybrid_transformer_ssm'
  | 'vision_transformer'
  | 'diffusion_dit';

export type ActivationType = 'SwiGLU' | 'GeGLU' | 'GELU' | 'SiLU' | 'ReLU2';
export type NormType = 'RMSNorm' | 'LayerNorm' | 'QKNorm+RMSNorm';
export type PositionalEncoding = 'RoPE' | 'YaRN-RoPE' | 'ALiBi' | 'NoPE' | 'Learned-2D';
export type AttentionMechanism = 'GQA' | 'MHA' | 'MQA' | 'MLA' | 'SlidingWindow' | 'LinearSSM';
export type WeightPrecision = 'bf16' | 'fp16' | 'int8' | 'mlx_4bit' | 'fp8';
export type TrainingMethod =
  | 'full_adamw'
  | 'full_adafactor'
  | 'lora'
  | 'qlora_4bit'
  | 'qlora_8bit'
  | 'dora'
  | 'orpo'
  | 'dpo'
  | 'grpo';

export type LanguageCreationPolicy = 'english_code_only' | 'multilingual_legacy';

export interface ArchitectureConfig {
  name: string;
  ownerId: string;
  family: ArchitectureFamily;
  languagePolicy?: LanguageCreationPolicy;
  numLayers: number;
  hiddenDim: number;
  intermediateDim: number;
  numHeads: number;
  numKvHeads: number;
  vocabSize: number;
  contextLength: number;
  activation: ActivationType;
  normalization: NormType;
  positionalEncoding: PositionalEncoding;
  attentionMechanism: AttentionMechanism;
  tieWordEmbeddings: boolean;
  initMethod: 'Scaled-Normal' | 'Xavier-Glorot' | 'He-Kaiming' | 'Orthogonal';
  // MoE parameters
  isMoE: boolean;
  totalExperts: number;
  activeExperts: number;
  // Hybrid / SSM parameters
  ssmRatio: number; // 0..1 fraction of layers that are SSM blocks
  stateDim: number;
  // Precision & training estimation
  basePrecision: WeightPrecision;
  trainingMethod: TrainingMethod;
  loraRank: number;
  batchSize: number;
  trainSeqLen: number;
  gradCheckpoint: boolean;
  maskPrompt: boolean;
  numTrainedLayers: number; // for mlx_lm.lora --num-layers
  grpoGroupSize: number;
}

export interface ArchitectureValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface MemoryBreakdown {
  totalParams: number;
  activeParams: number;
  weightsGb: number;
  gradsAndOptGb: number;
  activationsGb: number;
  fp32LogitsGb: number;
  runtimeWorkspaceGb: number;
  kvCacheInferenceGb: number;
  totalTrainingPeakGb: number;
  totalInferencePeakGb: number;
  fitsM5Default24Gb: boolean;
  fitsM5Sysctl26Gb: boolean;
  fitsRtx5070_12Gb: boolean;
  fits20GbPool: boolean;
  m5Verdict: 'Fits Comfortably' | 'Tight (Use sysctl 26 GB or reduce layers)' | 'Impossible (OOM / SSD Swap)';
  rtx5070Verdict: 'Fits' | 'Exceeds 12 GB VRAM';
  recommendCloudOffload: boolean;
  cloudOffloadReason?: string;
}

export interface EnglishCodeGenesisAnalysis {
  isEnglishCodeLocked: boolean;
  multilingualBaselineVocab: number;
  currentVocabSize: number;
  currentEmbedParams: number;
  multilingualEmbedParams: number;
  reclaimedParams: number;
  computeParams: number;
  totalParams: number;
  computeParamSharePct: number;
  multilingualComputeSharePct: number;
  paramsPerLayer: number;
  extraLayersReinvestable: number;
  extraMlpWidthReinvestable: number;
  zeroForeignTokensEnforced: boolean;
}

export const ARCHITECTURE_PRESETS: Record<string, ArchitectureConfig> = {
  'english-code-8b-maxcap': {
    name: 'English-Code-8B-ZeroForeign-MaxCap',
    ownerId: 'umep-owner@local',
    family: 'dense_transformer',
    languagePolicy: 'english_code_only',
    numLayers: 36,
    hiddenDim: 4096,
    intermediateDim: 14336,
    numHeads: 32,
    numKvHeads: 8,
    vocabSize: 32768,
    contextLength: 32768,
    activation: 'SwiGLU',
    normalization: 'QKNorm+RMSNorm',
    positionalEncoding: 'RoPE',
    attentionMechanism: 'GQA',
    tieWordEmbeddings: true,
    initMethod: 'Scaled-Normal',
    isMoE: false,
    totalExperts: 1,
    activeExperts: 1,
    ssmRatio: 0,
    stateDim: 0,
    basePrecision: 'mlx_4bit',
    trainingMethod: 'qlora_4bit',
    loraRank: 32,
    batchSize: 1,
    trainSeqLen: 4096,
    gradCheckpoint: true,
    maskPrompt: true,
    numTrainedLayers: 16,
    grpoGroupSize: 4,
  },
  'gemma3-12b-bf16': {
    name: 'Gemma-3-12B-IT-BF16',
    ownerId: 'umep-owner@local',
    family: 'dense_transformer',
    numLayers: 48,
    hiddenDim: 3840,
    intermediateDim: 15360,
    numHeads: 16,
    numKvHeads: 8,
    vocabSize: 262144,
    contextLength: 32768,
    activation: 'GeGLU',
    normalization: 'QKNorm+RMSNorm',
    positionalEncoding: 'RoPE',
    attentionMechanism: 'GQA',
    tieWordEmbeddings: true,
    initMethod: 'Scaled-Normal',
    isMoE: false,
    totalExperts: 1,
    activeExperts: 1,
    ssmRatio: 0,
    stateDim: 0,
    basePrecision: 'mlx_4bit',
    trainingMethod: 'qlora_4bit',
    loraRank: 16,
    batchSize: 1,
    trainSeqLen: 2048,
    gradCheckpoint: true,
    maskPrompt: true,
    numTrainedLayers: 16,
    grpoGroupSize: 4,
  },
  'gemma3-4b-ane': {
    name: 'Gemma-3-4B-IT-ANE-Prep',
    ownerId: 'umep-owner@local',
    family: 'dense_transformer',
    numLayers: 34,
    hiddenDim: 2560,
    intermediateDim: 10240,
    numHeads: 8,
    numKvHeads: 4,
    vocabSize: 262144,
    contextLength: 32768,
    activation: 'GeGLU',
    normalization: 'QKNorm+RMSNorm',
    positionalEncoding: 'RoPE',
    attentionMechanism: 'GQA',
    tieWordEmbeddings: true,
    initMethod: 'Scaled-Normal',
    isMoE: false,
    totalExperts: 1,
    activeExperts: 1,
    ssmRatio: 0,
    stateDim: 0,
    basePrecision: 'bf16',
    trainingMethod: 'lora',
    loraRank: 16,
    batchSize: 1,
    trainSeqLen: 2048,
    gradCheckpoint: true,
    maskPrompt: true,
    numTrainedLayers: 16,
    grpoGroupSize: 4,
  },
  'gpt-oss-20b-4bit': {
    name: 'gpt-oss:20b-MLX-4bit',
    ownerId: 'umep-owner@local',
    family: 'moe_transformer',
    numLayers: 24,
    hiddenDim: 2880,
    intermediateDim: 2880,
    numHeads: 64,
    numKvHeads: 8,
    vocabSize: 201088,
    contextLength: 65536,
    activation: 'SwiGLU',
    normalization: 'RMSNorm',
    positionalEncoding: 'YaRN-RoPE',
    attentionMechanism: 'GQA',
    tieWordEmbeddings: false,
    initMethod: 'Scaled-Normal',
    isMoE: true,
    totalExperts: 32,
    activeExperts: 4,
    ssmRatio: 0,
    stateDim: 0,
    basePrecision: 'mlx_4bit',
    trainingMethod: 'dora',
    loraRank: 16,
    batchSize: 1,
    trainSeqLen: 2048,
    gradCheckpoint: true,
    maskPrompt: true,
    numTrainedLayers: 16,
    grpoGroupSize: 4,
  },
  'deltanet-hybrid-3b': {
    name: 'Gated-DeltaNet-Hybrid-3B',
    ownerId: 'research-lab@local',
    family: 'hybrid_transformer_ssm',
    numLayers: 28,
    hiddenDim: 2560,
    intermediateDim: 7168,
    numHeads: 20,
    numKvHeads: 4,
    vocabSize: 65536,
    contextLength: 131072,
    activation: 'SwiGLU',
    normalization: 'RMSNorm',
    positionalEncoding: 'NoPE',
    attentionMechanism: 'LinearSSM',
    tieWordEmbeddings: true,
    initMethod: 'Orthogonal',
    isMoE: false,
    totalExperts: 1,
    activeExperts: 1,
    ssmRatio: 0.75,
    stateDim: 128,
    basePrecision: 'bf16',
    trainingMethod: 'dora',
    loraRank: 16,
    batchSize: 1,
    trainSeqLen: 4096,
    gradCheckpoint: true,
    maskPrompt: true,
    numTrainedLayers: 16,
    grpoGroupSize: 4,
  },
};

export function validateArchitectureConfig(cfg: ArchitectureConfig): ArchitectureValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!cfg.name.trim()) {
    errors.push('Model name is required.');
  }
  if (!cfg.ownerId || !cfg.ownerId.trim()) {
    errors.push("Model Owner ID is required to mint the Owner's Hash at model generation time.");
  }
  if (cfg.numLayers < 1 || cfg.numLayers > 160) {
    errors.push('Layer count must be between 1 and 160.');
  }
  if (cfg.hiddenDim < 128 || cfg.hiddenDim % 64 !== 0) {
    errors.push('Hidden dimension must be at least 128 and divisible by 64.');
  }
  if (cfg.numHeads < 1) {
    errors.push('Attention head count must be at least 1.');
  }
  if (cfg.hiddenDim % cfg.numHeads !== 0) {
    errors.push(
      `Hidden dimension (${cfg.hiddenDim}) must be evenly divisible by attention heads (${cfg.numHeads}).`
    );
  }
  if (cfg.attentionMechanism === 'GQA' && cfg.numHeads % cfg.numKvHeads !== 0) {
    errors.push(
      `GQA invariant violated: attention heads (${cfg.numHeads}) must be divisible by KV heads (${cfg.numKvHeads}).`
    );
  }
  if (cfg.numKvHeads > cfg.numHeads) {
    errors.push(`KV heads (${cfg.numKvHeads}) cannot exceed query heads (${cfg.numHeads}).`);
  }
  if (cfg.isMoE || cfg.family === 'moe_transformer') {
    if (cfg.totalExperts < 2) {
      errors.push('Mixture of Experts requires at least 2 total experts.');
    }
    if (cfg.activeExperts < 1 || cfg.activeExperts > cfg.totalExperts) {
      errors.push(
        `Active experts (${cfg.activeExperts}) must be between 1 and total experts (${cfg.totalExperts}).`
      );
    }
  }
  if (cfg.vocabSize < 256) {
    errors.push('Vocabulary size must be at least 256 to preserve byte-fallback pathways.');
  }
  if (cfg.languagePolicy === 'english_code_only') {
    if (cfg.vocabSize > 65536) {
      errors.push(
        `English + Code-Only creation policy blocks vocabSize=${cfg.vocabSize.toLocaleString()} (> 65,536) to eliminate foreign-language & translation table overhead. Use 32,768 or 49,152 English+Code BPE tokens.`
      );
    }
    if (cfg.vocabSize % 64 !== 0) {
      warnings.push(
        `English + Code-Only vocab (${cfg.vocabSize}) is not a multiple of 64; pad to ${Math.ceil(cfg.vocabSize / 64) * 64} for optimal GPU/ANE tensor core alignment.`
      );
    }
  }
  if (cfg.basePrecision === 'fp8') {
    warnings.push(
      'Apple Silicon M5 lacks native FP8 training hardware and silently upcasts to BF16/FP32. Do not debug Blackwell FP8/FP4 quantization stability on M5.'
    );
  }
  if (cfg.trainingMethod === 'dpo') {
    warnings.push(
      'Standard DPO keeps a frozen reference model in RAM (~2x base weights) unless reference log-probs are cached offline. Consider ORPO for reference-free alignment on 32 GB M5.'
    );
  }
  if (!cfg.gradCheckpoint) {
    warnings.push(
      'Gradient checkpointing is disabled. Activation memory grows 5-8x and typically pushes 13 GB checkpoints over the ~24 GB macOS Metal working set.'
    );
  }
  if (cfg.family === 'hybrid_transformer_ssm' || cfg.family === 'state_space_mamba') {
    warnings.push(
      'Hybrid/SSM custom operators require a promoted OperatorCapabilityBundle before EVR-universe (evrd) can serve checkpoints.'
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function calculateParameterCounts(cfg: ArchitectureConfig): {
  totalParams: number;
  activeParams: number;
} {
  const H = cfg.hiddenDim;
  const I = cfg.intermediateDim;
  const L = cfg.numLayers;
  const V = cfg.vocabSize;
  const headDim = H / Math.max(1, cfg.numHeads);
  const kvDim = headDim * cfg.numKvHeads;

  // Input embedding + optional untied lm_head
  const embedParams = V * H;
  const lmHeadParams = cfg.tieWordEmbeddings ? 0 : V * H;

  // Per attention layer: Q (H*H), K (H*kvDim), V (H*kvDim), O (H*H)
  const attnParamsPerLayer = H * H + 2 * H * kvDim + H * H;
  // Per SSM layer (Mamba-2 / Gated DeltaNet approx): in_proj + conv + state_proj + out_proj
  const ssmParamsPerLayer = 3 * H * H + H * Math.max(64, cfg.stateDim) * 2;

  const isGatedFfn = cfg.activation === 'SwiGLU' || cfg.activation === 'GeGLU';
  const ffnMultiplier = isGatedFfn ? 3 : 2;
  const singleFfnParams = ffnMultiplier * H * I;

  const isMoeActive = cfg.isMoE || cfg.family === 'moe_transformer';
  const ffnTotalPerLayer = isMoeActive
    ? singleFfnParams * cfg.totalExperts + H * cfg.totalExperts
    : singleFfnParams;
  const ffnActivePerLayer = isMoeActive
    ? singleFfnParams * cfg.activeExperts + H * cfg.totalExperts
    : singleFfnParams;

  const normParamsPerLayer = 2 * H;

  const ssmFraction =
    cfg.family === 'state_space_mamba'
      ? 1
      : cfg.family === 'hybrid_transformer_ssm'
      ? Math.min(1, Math.max(0, cfg.ssmRatio))
      : 0;

  const ssmLayers = Math.round(L * ssmFraction);
  const attnLayers = L - ssmLayers;

  const totalLayerParams =
    attnLayers * (attnParamsPerLayer + ffnTotalPerLayer + normParamsPerLayer) +
    ssmLayers * (ssmParamsPerLayer + ffnTotalPerLayer + normParamsPerLayer);

  const activeLayerParams =
    attnLayers * (attnParamsPerLayer + ffnActivePerLayer + normParamsPerLayer) +
    ssmLayers * (ssmParamsPerLayer + ffnActivePerLayer + normParamsPerLayer);

  return {
    totalParams: Math.round(embedParams + lmHeadParams + totalLayerParams + H),
    activeParams: Math.round(embedParams + lmHeadParams + activeLayerParams + H),
  };
}

/**
 * Quantifies how many embedding parameters are reclaimed by locking a newly created LLM
 * strictly to English + Code/Programming (zero foreign languages, zero translation tables),
 * and calculates exact transformer depth (+layers) or MLP width (+d_ff) gained inside the same budget.
 */
export function analyzeEnglishCodeGenesisCapacity(
  cfg: ArchitectureConfig,
  multilingualBaselineVocab = 262144
): EnglishCodeGenesisAnalysis {
  const { totalParams } = calculateParameterCounts(cfg);
  const H = cfg.hiddenDim;
  const I = cfg.intermediateDim;
  const embedMatrices = cfg.tieWordEmbeddings ? 1 : 2;
  const currentEmbedParams = cfg.vocabSize * H * embedMatrices;
  const multilingualEmbedParams = multilingualBaselineVocab * H * embedMatrices;
  const reclaimedParams = Math.max(0, multilingualEmbedParams - currentEmbedParams);
  const computeParams = Math.max(1, totalParams - currentEmbedParams);
  const computeParamSharePct = Number(((computeParams / Math.max(1, totalParams)) * 100).toFixed(1));
  const multilingualTotal = computeParams + multilingualEmbedParams;
  const multilingualComputeSharePct = Number(
    ((computeParams / Math.max(1, multilingualTotal)) * 100).toFixed(1)
  );

  // Exact per-layer parameter footprint for reinvestment math
  const headDim = H / Math.max(1, cfg.numHeads);
  const kvDim = headDim * cfg.numKvHeads;
  const attnPerLayer = 2 * H * H + 2 * H * kvDim;
  const isGated = cfg.activation === 'SwiGLU' || cfg.activation === 'GeGLU';
  const ffnMult = isGated ? 3 : 2;
  const isMoe = cfg.isMoE || cfg.family === 'moe_transformer';
  const ffnPerLayer = isMoe
    ? ffnMult * H * I * cfg.totalExperts + H * cfg.totalExperts
    : ffnMult * H * I;
  const paramsPerLayer = Math.max(1, Math.round(attnPerLayer + ffnPerLayer + 2 * H));

  const extraLayersReinvestable = Math.floor(reclaimedParams / paramsPerLayer);
  const mlpDenom = Math.max(1, cfg.numLayers * ffnMult * H * (isMoe ? cfg.totalExperts : 1));
  const rawExtraMlp = Math.floor(reclaimedParams / mlpDenom);
  const extraMlpWidthReinvestable = Math.floor(rawExtraMlp / 256) * 256;

  return {
    isEnglishCodeLocked: cfg.languagePolicy === 'english_code_only',
    multilingualBaselineVocab,
    currentVocabSize: cfg.vocabSize,
    currentEmbedParams,
    multilingualEmbedParams,
    reclaimedParams,
    computeParams,
    totalParams,
    computeParamSharePct,
    multilingualComputeSharePct,
    paramsPerLayer,
    extraLayersReinvestable,
    extraMlpWidthReinvestable,
    zeroForeignTokensEnforced:
      cfg.languagePolicy === 'english_code_only' && cfg.vocabSize <= 65536,
  };
}

/**
 * Converts a model genesis config to strict English + Code-Only (zero foreign languages)
 * and reinvests reclaimed embedding parameters directly into deeper transformer layers or wider MLP.
 */
export function applyEnglishCodeOnlyMaxCapacity(
  cfg: ArchitectureConfig,
  targetVocab: 32768 | 49152 = 32768,
  reinvestInto: 'layers' | 'mlp' = 'layers'
): {
  nextConfig: ArchitectureConfig;
  reclaimedParams: number;
  addedLayers: number;
  addedMlpWidth: number;
} {
  const prevVocab = cfg.vocabSize;
  const embedMatrices = cfg.tieWordEmbeddings ? 1 : 2;
  const reclaimedFromShrink = Math.max(0, (prevVocab - targetVocab) * cfg.hiddenDim * embedMatrices);
  const analysis = analyzeEnglishCodeGenesisCapacity(
    { ...cfg, languagePolicy: 'english_code_only', vocabSize: targetVocab },
    Math.max(prevVocab, 262144)
  );

  // Use actual shrink delta if coming from a multilingual vocab, otherwise keep existing depth/width
  const effectiveReclaimed = reclaimedFromShrink;
  let addedLayers = 0;
  let addedMlpWidth = 0;
  let nextLayers = cfg.numLayers;
  let nextIntermediate = cfg.intermediateDim;

  if (effectiveReclaimed > 0) {
    if (reinvestInto === 'layers') {
      addedLayers = Math.min(160 - cfg.numLayers, Math.floor(effectiveReclaimed / analysis.paramsPerLayer));
      nextLayers = cfg.numLayers + addedLayers;
    } else {
      const isGated = cfg.activation === 'SwiGLU' || cfg.activation === 'GeGLU';
      const ffnMult = isGated ? 3 : 2;
      const isMoe = cfg.isMoE || cfg.family === 'moe_transformer';
      const mlpDenom = Math.max(1, cfg.numLayers * ffnMult * cfg.hiddenDim * (isMoe ? cfg.totalExperts : 1));
      addedMlpWidth = Math.floor(Math.floor(effectiveReclaimed / mlpDenom) / 256) * 256;
      nextIntermediate = Math.min(65536, cfg.intermediateDim + addedMlpWidth);
    }
  }

  return {
    nextConfig: {
      ...cfg,
      languagePolicy: 'english_code_only',
      vocabSize: targetVocab,
      numLayers: nextLayers,
      intermediateDim: nextIntermediate,
    },
    reclaimedParams: effectiveReclaimed,
    addedLayers,
    addedMlpWidth,
  };
}

function bytesPerParamForPrecision(p: WeightPrecision): number {
  switch (p) {
    case 'bf16':
    case 'fp16':
      return 2.0;
    case 'int8':
      return 1.06; // includes group scales
    case 'fp8':
      return 1.02;
    case 'mlx_4bit':
      return 0.58; // g=64 scales/biases + unquantized embed/head
  }
}

/**
 * Analytical mixed-precision memory model grounded in the 32 GB M5 MacBook & 12 GB RTX 5070 constraints.
 * Explicitly separates: base weights, gradients + optimizer states, saved activations, FP32 logits, and runtime workspace.
 */
export function estimateMemoryFootprint(cfg: ArchitectureConfig): MemoryBreakdown {
  const { totalParams, activeParams } = calculateParameterCounts(cfg);
  const GB = 1e9;

  // Base precision override when user picks QLoRA 4-bit or 8-bit explicitly
  let effectiveBytesPerParam = bytesPerParamForPrecision(cfg.basePrecision);
  if (cfg.trainingMethod === 'qlora_4bit') {
    effectiveBytesPerParam = 0.58;
  } else if (cfg.trainingMethod === 'qlora_8bit') {
    effectiveBytesPerParam = 1.06;
  }

  let weightsGb = (totalParams * effectiveBytesPerParam) / GB;
  if (cfg.trainingMethod === 'dpo') {
    // Standard DPO retains a frozen reference copy in RAM alongside active policy
    weightsGb *= 2.0;
  }

  let gradsAndOptGb = 0;
  if (cfg.trainingMethod === 'full_adamw') {
    // Mixed-precision AdamW: 2B BF16 grads + 4B FP32 master weights + 8B AdamW m/v moments = 14 bytes/param
    gradsAndOptGb = (totalParams * 14) / GB;
  } else if (cfg.trainingMethod === 'full_adafactor') {
    // Adafactor: ~6.5 bytes/param across grads + factored states + master
    gradsAndOptGb = (totalParams * 6.5) / GB;
  } else {
    // LoRA / QLoRA / DoRA / ORPO / DPO / GRPO adapter parameters
    const adaptedLayers = Math.min(cfg.numLayers, Math.max(1, cfg.numTrainedLayers));
    // 7 linear projections per layer (q,k,v,o,gate,up,down) * 2 * rank * hidden_avg
    const avgProjDim = (cfg.hiddenDim + cfg.intermediateDim) / 2;
    const adapterParams = adaptedLayers * 7 * 2 * cfg.loraRank * avgProjDim;
    const doraExtra = cfg.trainingMethod === 'dora' ? adaptedLayers * 7 * cfg.hiddenDim : 0;
    const trainableParams = adapterParams + doraExtra;
    // Adapter BF16 weights + grads + FP32 AdamW states (~16 bytes/trainable param)
    weightsGb += (trainableParams * 2) / GB;
    gradsAndOptGb = (trainableParams * 14) / GB;
  }

  // FP32 cross-entropy logits buffer: batch * seq_len * vocab_size * 4 bytes
  const grpoMultiplier = cfg.trainingMethod === 'grpo' ? Math.max(2, cfg.grpoGroupSize) : 1;
  const fp32LogitsGb = (cfg.batchSize * grpoMultiplier * cfg.trainSeqLen * cfg.vocabSize * 4) / GB;

  // Activations: scales with batch * seq * hidden * layers. Grad checkpointing cuts ~6x.
  const rawActivationsGb =
    (cfg.batchSize * grpoMultiplier * cfg.trainSeqLen * cfg.hiddenDim * cfg.numLayers * 30) / GB;
  const activationsGb = cfg.gradCheckpoint ? rawActivationsGb / 6.2 : rawActivationsGb;

  const runtimeWorkspaceGb = 1.2;

  // Inference KV cache at configured contextLength (BF16 = 2 bytes * 2 (K+V))
  const headDim = cfg.hiddenDim / Math.max(1, cfg.numHeads);
  const attnFraction =
    cfg.family === 'state_space_mamba'
      ? 0.05
      : cfg.family === 'hybrid_transformer_ssm'
      ? 1 - cfg.ssmRatio
      : 1;
  const kvLayers = Math.max(1, Math.round(cfg.numLayers * attnFraction));
  const kvCacheInferenceGb =
    (2 * kvLayers * cfg.numKvHeads * headDim * cfg.contextLength * 2) / GB;

  const totalTrainingPeakGb =
    weightsGb + gradsAndOptGb + activationsGb + fp32LogitsGb + runtimeWorkspaceGb;
  const totalInferencePeakGb =
    (totalParams * effectiveBytesPerParam) / GB + kvCacheInferenceGb + 0.8;

  const fitsM5Default24Gb = totalTrainingPeakGb <= 24.0;
  const fitsM5Sysctl26Gb = totalTrainingPeakGb <= 26.0;
  const fitsRtx5070_12Gb = totalTrainingPeakGb <= 11.4;
  const fits20GbPool = totalTrainingPeakGb <= 19.2;

  let m5Verdict: MemoryBreakdown['m5Verdict'];
  if (fitsM5Default24Gb) {
    m5Verdict = 'Fits Comfortably';
  } else if (fitsM5Sysctl26Gb) {
    m5Verdict = 'Tight (Use sysctl 26 GB or reduce layers)';
  } else {
    m5Verdict = 'Impossible (OOM / SSD Swap)';
  }

  let recommendCloudOffload = false;
  let cloudOffloadReason: string | undefined;
  if (!fitsM5Sysctl26Gb && !fitsRtx5070_12Gb) {
    recommendCloudOffload = true;
    cloudOffloadReason =
      totalTrainingPeakGb > 80
        ? `Peak ${totalTrainingPeakGb.toFixed(1)} GB requires H200 141 GB ($3.59-$5.29/hr) or 2x A100 80 GB.`
        : `Peak ${totalTrainingPeakGb.toFixed(1)} GB exceeds local 32 GB M5 ceiling; offload to RTX 5090 32 GB or A100 80 GB.`;
  } else if (cfg.trainingMethod === 'grpo' && cfg.grpoGroupSize >= 4) {
    recommendCloudOffload = true;
    cloudOffloadReason =
      'Rollout-heavy GRPO on 153 GB/s unified memory causes multi-day thermal load; consider RTX 5090 / A100 cloud burst.';
  }

  return {
    totalParams,
    activeParams,
    weightsGb: Number(weightsGb.toFixed(2)),
    gradsAndOptGb: Number(gradsAndOptGb.toFixed(2)),
    activationsGb: Number(activationsGb.toFixed(2)),
    fp32LogitsGb: Number(fp32LogitsGb.toFixed(2)),
    runtimeWorkspaceGb,
    kvCacheInferenceGb: Number(kvCacheInferenceGb.toFixed(2)),
    totalTrainingPeakGb: Number(totalTrainingPeakGb.toFixed(2)),
    totalInferencePeakGb: Number(totalInferencePeakGb.toFixed(2)),
    fitsM5Default24Gb,
    fitsM5Sysctl26Gb,
    fitsRtx5070_12Gb,
    fits20GbPool,
    m5Verdict,
    rtx5070Verdict: fitsRtx5070_12Gb ? 'Fits' : 'Exceeds 12 GB VRAM',
    recommendCloudOffload,
    cloudOffloadReason,
  };
}

export function generateMlxPlaybookCommand(cfg: ArchitectureConfig, mem: MemoryBreakdown): string {
  const ftType = cfg.trainingMethod === 'dora' ? 'dora' : 'lora';
  const lines: string[] = [];
  if (!mem.fitsM5Default24Gb && mem.fitsM5Sysctl26Gb) {
    lines.push('# Raise Metal wired limit temporarily to ~26 GB (clears on reboot):');
    lines.push('sudo sysctl iogpu.wired_limit_mb=26624');
    lines.push('');
  }
  if (cfg.trainingMethod === 'qlora_4bit' || cfg.basePrecision === 'mlx_4bit') {
    lines.push('# Step 1: Convert base checkpoint to 4-bit MLX (group_size=64)');
    lines.push(
      `python -m mlx_lm.convert --hf-path ./${cfg.name.toLowerCase()} -q --q-bits 4 --q-group-size 64`
    );
    lines.push('');
  }
  lines.push('# Step 2: Run checkpointed micro-batch MLX training (macOS 26.2+ Metal 4 NAX)');
  lines.push('mlx_lm.lora \\');
  lines.push(`  --model ./mlx_${cfg.name.toLowerCase()} \\`);
  lines.push('  --train \\');
  lines.push('  --data ./data \\');
  lines.push(`  --fine-tune-type ${ftType} \\`);
  lines.push(`  --batch-size ${cfg.batchSize} \\`);
  lines.push('  --grad-accumulation-steps 8 \\');
  lines.push(`  --num-layers ${Math.min(cfg.numLayers, cfg.numTrainedLayers)} \\`);
  if (cfg.gradCheckpoint) {
    lines.push('  --grad-checkpoint \\');
  }
  if (cfg.maskPrompt) {
    lines.push('  --mask-prompt \\');
  }
  lines.push('  --iters 600 \\');
  lines.push('  --adapter-path ./adapters');
  return lines.join('\n');
}

export interface OwnersHashGenesisResult {
  ownerId: string;
  ownersHash: string;
  genesisPayloadDigest: string;
  generatedAt: string;
  canonicalInput: string;
}

export interface OwnersHashVerificationResult {
  valid: boolean;
  checks: Array<{
    label: string;
    passed: boolean;
    detail: string;
  }>;
}

/**
 * Generates the model's canonical SHA-256 hash — the "Owner's Hash" — at the exact moment
 * the model is created, binding Owner ID, architecture specification, and genesis timestamp.
 */
export function computeModelOwnersHash(
  cfg: ArchitectureConfig,
  generatedAt: string
): OwnersHashGenesisResult {
  const normalizedOwner = (cfg.ownerId ?? '').trim();
  const canonicalInput = [
    'UMEP-OWNER-HASH-SHA256-v1',
    `owner:${normalizedOwner}`,
    `name:${cfg.name.trim()}`,
    `family:${cfg.family}`,
    `layers:${cfg.numLayers}`,
    `hidden:${cfg.hiddenDim}`,
    `inter:${cfg.intermediateDim}`,
    `heads:${cfg.numHeads}`,
    `kv:${cfg.numKvHeads}`,
    `vocab:${cfg.vocabSize}`,
    `ctx:${cfg.contextLength}`,
    `act:${cfg.activation}`,
    `norm:${cfg.normalization}`,
    `pos:${cfg.positionalEncoding}`,
    `attn:${cfg.attentionMechanism}`,
    `tied:${cfg.tieWordEmbeddings}`,
    `init:${cfg.initMethod}`,
    `moe:${cfg.isMoE}:${cfg.totalExperts}:${cfg.activeExperts}`,
    `ssm:${cfg.ssmRatio}:${cfg.stateDim}`,
    `prec:${cfg.basePrecision}`,
    `generatedAt:${generatedAt}`,
  ].join('|');

  const ownersHash = sha256Hex(canonicalInput);
  const genesisPayloadDigest = sha256Hex(`UMEP-MODEL-CONFIG-v1|${canonicalInput}`);

  return {
    ownerId: normalizedOwner,
    ownersHash,
    genesisPayloadDigest,
    generatedAt,
    canonicalInput,
  };
}

/**
 * Verifies that a registered model's canonical artifact hash IS its Owner's Hash
 * and was minted simultaneously at model creation time.
 */
export function verifyModelOwnersHash(subject: EngineeringSubject): OwnersHashVerificationResult {
  const ownerRec = subject.ownership;
  const primaryArtifact =
    subject.artifacts.find((a) => a.role === 'weights' || a.role === 'state_graph') ??
    subject.artifacts[0];

  const isSha256 = /^[a-f0-9]{64}$/i.test(ownerRec?.ownersHash ?? '');
  const hasOwner = Boolean(ownerRec?.ownerId && ownerRec.ownerId.trim().length > 0);
  const simultaneousTimestamp =
    Boolean(ownerRec?.generatedAt) &&
    ownerRec.generatedAt === subject.createdAt &&
    subject.lineage.producedAt === subject.createdAt;
  const hashMatchesModel =
    Boolean(primaryArtifact) &&
    primaryArtifact.sha256 === ownerRec?.ownersHash &&
    subject.lineage.artifactSha256 === ownerRec?.ownersHash &&
    subject.lineage.ownersHash === ownerRec?.ownersHash;

  const checks = [
    {
      label: "Owner's Hash SHA-256 Format",
      passed: isSha256,
      detail: isSha256 ? 'Valid 64-char SHA-256 hex digest' : 'Invalid or missing SHA-256 digest',
    },
    {
      label: 'Model Hash === Owner\'s Hash',
      passed: hashMatchesModel,
      detail: hashMatchesModel
        ? 'Primary weights artifact & LIN-001 lineage hash are identical to ownersHash'
        : 'Divergence detected between model artifact hash and ownersHash',
    },
    {
      label: 'Simultaneous Genesis Timestamp',
      passed: simultaneousTimestamp,
      detail: simultaneousTimestamp
        ? `Co-generated at ${subject.createdAt}`
        : `Timestamp mismatch (model: ${subject.createdAt}, hash: ${ownerRec?.generatedAt ?? 'missing'})`,
    },
    {
      label: 'Owner Identity Bound',
      passed: hasOwner,
      detail: hasOwner ? `Owner: ${ownerRec.ownerId}` : 'Missing owner identity',
    },
  ];

  return {
    valid: checks.every((c) => c.passed),
    checks,
  };
}

export function createEngineeringSubjectFromArchitecture(
  cfg: ArchitectureConfig,
  mem: MemoryBreakdown,
  generatedAt?: string
): EngineeringSubject {
  const slug = cfg.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'model';
  const now = generatedAt ?? new Date().toISOString();
  const subjectKind: SubjectKind =
    cfg.family === 'state_space_mamba'
      ? 'state_space'
      : cfg.family === 'hybrid_transformer_ssm'
      ? 'hybrid_graph'
      : cfg.family === 'diffusion_dit'
      ? 'diffusion'
      : 'neural_network';

  const supportedBackends: ComputeBackend[] = ['metal_mlx', 'cuda'];

  // Mint the model's canonical SHA-256 Owner's Hash at the exact same instant as model creation
  const genesis = computeModelOwnersHash(cfg, now);
  const shortHash = genesis.ownersHash.slice(0, 8);

  return {
    id: `subj-${slug}-${shortHash}`,
    subjectKind,
    schemaVersion: '1.0.0',
    maturity: subjectKind === 'state_space' || subjectKind === 'hybrid_graph' ? 'EXPERIMENTAL' : 'CREATED',
    trustTier:
      subjectKind === 'state_space' || subjectKind === 'hybrid_graph'
        ? 'research_laboratory'
        : 'extensions',
    identity: {
      name: cfg.name.trim(),
      version: '0.1.0-init',
      architectureId: `${cfg.family}_${cfg.attentionMechanism.toLowerCase()}`,
      architectureVersion: '1.0.0',
      family: `${cfg.family} (${cfg.attentionMechanism} · ${cfg.activation} · ${cfg.normalization}${
        cfg.languagePolicy === 'english_code_only' ? ' · English+Code Only' : ''
      })`,
    },
    artifacts: [
      {
        role: 'weights',
        relativePath: `cas/${slug}/${shortHash}/model.safetensors`,
        sha256: genesis.ownersHash,
        sizeBytes: Math.round(mem.weightsGb * 1e9),
        format: cfg.basePrecision === 'mlx_4bit' ? 'mlx_safetensors' : 'safetensors',
      },
      {
        role: 'config',
        relativePath: `cas/${slug}/${shortHash}/config.json`,
        sha256: genesis.genesisPayloadDigest,
        sizeBytes: 4096,
        format: 'json_config',
      },
    ],
    resourceProfile: {
      parameterCount: mem.totalParams,
      staticFootprintBytes: Math.round(mem.weightsGb * 1e9),
      minimumVramBytes: Math.round(mem.totalInferencePeakGb * 1e9),
      minimumRamBytes: Math.round(Math.max(mem.totalInferencePeakGb * 1.2, mem.weightsGb + 4) * 1e9),
      supportedBackends,
    },
    declaredCapabilities: ['inspect', 'initialize', 'finetune', 'evaluate'],
    extensions: {
      'umep.architecture': {
        schemaUri: 'cas://schemas/architecture-config-1.0.schema.json',
        payload: {
          languagePolicy: cfg.languagePolicy ?? 'multilingual_legacy',
          foreignLanguagesAllowed: cfg.languagePolicy !== 'english_code_only',
          numLayers: cfg.numLayers,
          hiddenDim: cfg.hiddenDim,
          intermediateDim: cfg.intermediateDim,
          numHeads: cfg.numHeads,
          numKvHeads: cfg.numKvHeads,
          vocabSize: cfg.vocabSize,
          contextLength: cfg.contextLength,
          tieWordEmbeddings: cfg.tieWordEmbeddings,
          isMoE: cfg.isMoE,
          totalExperts: cfg.totalExperts,
          activeExperts: cfg.activeExperts,
        },
      },
    },
    createdAt: now,
    ownership: {
      ownerId: genesis.ownerId,
      ownersHash: genesis.ownersHash,
      generatedAt: now,
      bindingScheme: 'UMEP-OWNER-HASH-SHA256-v1',
      genesisPayloadDigest: genesis.genesisPayloadDigest,
    },
    lineage: {
      artifactSha256: genesis.ownersHash,
      ownersHash: genesis.ownersHash,
      ownerId: genesis.ownerId,
      producingCapabilityId: 'umep.model_creator.initializer',
      producingCapabilityVersion: '1.0.0',
      operatorBundleSha256: 'b120e4a98f7c3312',
      runtimeEnvironmentHash: 'sha256:9f41c8e2b7a0d19e',
      sourceArtifactHashes: [`init://${cfg.initMethod}`, `owner://${genesis.ownerId}`],
      jobId: `job-init-${shortHash.slice(0, 4)}`,
      leaseId: `lease-init-${shortHash.slice(0, 4)}`,
      fencingToken: 1,
      producedAt: now,
    },
  };
}
