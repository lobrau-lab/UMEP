import type {
  ActivationType,
  ArchitectureConfig,
  AttentionMechanism,
  NormType,
  PositionalEncoding,
} from './architecture';
import { sha256Hex } from './tokenizer';

export type ArchForgeNorm = 'rmsnorm' | 'layernorm';
export type ArchForgePosEncoding = 'rope' | 'alibi' | 'learned' | 'none';
export type ArchForgeActivation = 'swiglu' | 'geglu' | 'gelu' | 'relu';
export type ArchForgeAttentionType = 'gqa' | 'mla';
export type ArchForgeAttentionPattern =
  | 'full'
  | 'sliding_window'
  | 'hybrid_alternating'
  | 'hybrid_5_1';
export type ArchForgeRopeScaling = 'none' | 'linear' | 'ntk' | 'yarn';
export type ArchForgeInitStrategy = 'normal_002' | 'scaled_residual' | 'mup_width';
export type ArchForgeTokenizerFamily =
  | 'sentencepiece_bpe'
  | 'tiktoken_o200k'
  | 'byte_level_bpe'
  | 'char_ascii_toy';

export type ArchForgePresetKey =
  | 'modern_gqa'
  | 'moe_sparse'
  | 'mla_latent'
  | 'gemma3'
  | 'gpt_oss'
  | 'mistral'
  | 'phi'
  | 'gpt2';

export interface ArchForgeTokenizerSpec {
  family: ArchForgeTokenizerFamily;
  byte_fallback: boolean;
  bos_token: string;
  eos_token: string;
  pad_token: string;
  add_bos_token: boolean;
}

export interface ArchForgeSpec {
  name: string;
  family: ArchForgePresetKey;
  vocab_size: number;
  max_seq_len: number;
  d_model: number;
  n_layers: number;
  n_heads: number;
  n_kv_heads: number;
  head_dim: number;
  d_ff: number;
  norm: ArchForgeNorm;
  pos_encoding: ArchForgePosEncoding;
  rope_theta: number;
  rope_scaling_type: ArchForgeRopeScaling;
  rope_scaling_factor: number;
  activation: ArchForgeActivation;
  tie_embeddings: boolean;
  attention_bias: boolean;
  mlp_bias: boolean;
  dropout: number;
  // Modern attention & stability topology
  attention_type: ArchForgeAttentionType;
  attention_pattern: ArchForgeAttentionPattern;
  sliding_window_size: number;
  kv_lora_rank: number;
  q_lora_rank: number;
  qk_rope_head_dim: number;
  qk_norm: boolean;
  attention_sinks: number;
  parallel_attn_mlp: boolean;
  // Sparse MoE topology (n_experts === 1 => Dense)
  n_experts: number;
  top_k: number;
  n_shared_experts: number;
  expert_d_ff: number;
  // Initialization & Tokenizer metadata
  init_strategy: ArchForgeInitStrategy;
  tokenizer: ArchForgeTokenizerSpec;
}

export interface ArchForgePresetMeta {
  key: ArchForgePresetKey;
  label: string;
  summary: string;
  mlpRatio: number;
  defaultGqaRatio: number;
  defaultHeadDim: number;
  defaults: Omit<ArchForgeSpec, 'name' | 'family'>;
}

const DEFAULT_SPM_TOKENIZER: ArchForgeTokenizerSpec = {
  family: 'sentencepiece_bpe',
  byte_fallback: true,
  bos_token: '<bos>',
  eos_token: '<eos>',
  pad_token: '<pad>',
  add_bos_token: true,
};

const DEFAULT_O200K_TOKENIZER: ArchForgeTokenizerSpec = {
  family: 'tiktoken_o200k',
  byte_fallback: true,
  bos_token: '<|startoftext|>',
  eos_token: '<|endoftext|>',
  pad_token: '<|pad|>',
  add_bos_token: false,
};

const DEFAULT_GPT2_TOKENIZER: ArchForgeTokenizerSpec = {
  family: 'byte_level_bpe',
  byte_fallback: true,
  bos_token: '<|endoftext|>',
  eos_token: '<|endoftext|>',
  pad_token: '<|endoftext|>',
  add_bos_token: false,
};

export const ARCHFORGE_PRESETS: Record<ArchForgePresetKey, ArchForgePresetMeta> = {
  modern_gqa: {
    key: 'modern_gqa',
    label: 'Modern GQA Dense (RMSNorm · RoPE · SwiGLU)',
    summary: 'Canonical decoder-only GQA architecture with RoPE, QK-Norm option, and SwiGLU 8/3 MLP.',
    mlpRatio: 8 / 3,
    defaultGqaRatio: 4,
    defaultHeadDim: 128,
    defaults: {
      vocab_size: 32000,
      max_seq_len: 8192,
      d_model: 4096,
      n_layers: 32,
      n_heads: 32,
      n_kv_heads: 8,
      head_dim: 128,
      d_ff: 11008,
      norm: 'rmsnorm',
      pos_encoding: 'rope',
      rope_theta: 500000.0,
      rope_scaling_type: 'none',
      rope_scaling_factor: 1.0,
      activation: 'swiglu',
      tie_embeddings: false,
      attention_bias: false,
      mlp_bias: false,
      dropout: 0.0,
      attention_type: 'gqa',
      attention_pattern: 'full',
      sliding_window_size: 4096,
      kv_lora_rank: 512,
      q_lora_rank: 1536,
      qk_rope_head_dim: 64,
      qk_norm: true,
      attention_sinks: 0,
      parallel_attn_mlp: false,
      n_experts: 1,
      top_k: 1,
      n_shared_experts: 0,
      expert_d_ff: 11008,
      init_strategy: 'normal_002',
      tokenizer: DEFAULT_SPM_TOKENIZER,
    },
  },
  moe_sparse: {
    key: 'moe_sparse',
    label: 'Sparse MoE (8x Experts · Top-2 · Shared Expert)',
    summary: 'Sparse Mixture-of-Experts separating total capacity from active per-token compute.',
    mlpRatio: 2.0,
    defaultGqaRatio: 4,
    defaultHeadDim: 128,
    defaults: {
      vocab_size: 65536,
      max_seq_len: 32768,
      d_model: 2048,
      n_layers: 24,
      n_heads: 16,
      n_kv_heads: 4,
      head_dim: 128,
      d_ff: 4096,
      norm: 'rmsnorm',
      pos_encoding: 'rope',
      rope_theta: 1000000.0,
      rope_scaling_type: 'yarn',
      rope_scaling_factor: 2.0,
      activation: 'swiglu',
      tie_embeddings: false,
      attention_bias: false,
      mlp_bias: false,
      dropout: 0.0,
      attention_type: 'gqa',
      attention_pattern: 'full',
      sliding_window_size: 4096,
      kv_lora_rank: 512,
      q_lora_rank: 1024,
      qk_rope_head_dim: 64,
      qk_norm: true,
      attention_sinks: 0,
      parallel_attn_mlp: false,
      n_experts: 8,
      top_k: 2,
      n_shared_experts: 1,
      expert_d_ff: 2048,
      init_strategy: 'scaled_residual',
      tokenizer: DEFAULT_SPM_TOKENIZER,
    },
  },
  mla_latent: {
    key: 'mla_latent',
    label: 'MLA Latent Attention (Low-Rank KV Compression)',
    summary: 'Multi-Head Latent Attention with compressed KV cache rank and decoupled RoPE head dim.',
    mlpRatio: 8 / 3,
    defaultGqaRatio: 1,
    defaultHeadDim: 128,
    defaults: {
      vocab_size: 128000,
      max_seq_len: 65536,
      d_model: 3072,
      n_layers: 28,
      n_heads: 24,
      n_kv_heads: 24,
      head_dim: 128,
      d_ff: 8192,
      norm: 'rmsnorm',
      pos_encoding: 'rope',
      rope_theta: 1000000.0,
      rope_scaling_type: 'yarn',
      rope_scaling_factor: 4.0,
      activation: 'swiglu',
      tie_embeddings: false,
      attention_bias: false,
      mlp_bias: false,
      dropout: 0.0,
      attention_type: 'mla',
      attention_pattern: 'full',
      sliding_window_size: 4096,
      kv_lora_rank: 512,
      q_lora_rank: 1536,
      qk_rope_head_dim: 64,
      qk_norm: true,
      attention_sinks: 0,
      parallel_attn_mlp: false,
      n_experts: 1,
      top_k: 1,
      n_shared_experts: 0,
      expert_d_ff: 8192,
      init_strategy: 'normal_002',
      tokenizer: DEFAULT_O200K_TOKENIZER,
    },
  },
  gemma3: {
    key: 'gemma3',
    label: 'Gemma-3 Hybrid (5:1 Sliding Window · QK-Norm · GeGLU)',
    summary: 'Google Gemma-3 style hybrid 5:1 local-to-global attention, 262k vocab, and tied embeddings.',
    mlpRatio: 4.0,
    defaultGqaRatio: 2,
    defaultHeadDim: 256,
    defaults: {
      vocab_size: 262144,
      max_seq_len: 32768,
      d_model: 2560,
      n_layers: 34,
      n_heads: 10,
      n_kv_heads: 5,
      head_dim: 256,
      d_ff: 10240,
      norm: 'rmsnorm',
      pos_encoding: 'rope',
      rope_theta: 1000000.0,
      rope_scaling_type: 'linear',
      rope_scaling_factor: 1.0,
      activation: 'geglu',
      tie_embeddings: true,
      attention_bias: false,
      mlp_bias: false,
      dropout: 0.0,
      attention_type: 'gqa',
      attention_pattern: 'hybrid_5_1',
      sliding_window_size: 1024,
      kv_lora_rank: 512,
      q_lora_rank: 1024,
      qk_rope_head_dim: 64,
      qk_norm: true,
      attention_sinks: 0,
      parallel_attn_mlp: false,
      n_experts: 1,
      top_k: 1,
      n_shared_experts: 0,
      expert_d_ff: 10240,
      init_strategy: 'normal_002',
      tokenizer: DEFAULT_SPM_TOKENIZER,
    },
  },
  gpt_oss: {
    key: 'gpt_oss',
    label: 'GPT-OSS Alternating SWA (Attention Sinks · SwiGLU)',
    summary: 'Alternating sliding-window/full attention with attention sinks and 201k vocabulary.',
    mlpRatio: 3.5,
    defaultGqaRatio: 4,
    defaultHeadDim: 128,
    defaults: {
      vocab_size: 201088,
      max_seq_len: 32768,
      d_model: 3072,
      n_layers: 28,
      n_heads: 24,
      n_kv_heads: 6,
      head_dim: 128,
      d_ff: 10752,
      norm: 'rmsnorm',
      pos_encoding: 'rope',
      rope_theta: 500000.0,
      rope_scaling_type: 'yarn',
      rope_scaling_factor: 2.0,
      activation: 'swiglu',
      tie_embeddings: false,
      attention_bias: false,
      mlp_bias: false,
      dropout: 0.0,
      attention_type: 'gqa',
      attention_pattern: 'hybrid_alternating',
      sliding_window_size: 2048,
      kv_lora_rank: 512,
      q_lora_rank: 1024,
      qk_rope_head_dim: 64,
      qk_norm: false,
      attention_sinks: 4,
      parallel_attn_mlp: false,
      n_experts: 1,
      top_k: 1,
      n_shared_experts: 0,
      expert_d_ff: 10752,
      init_strategy: 'scaled_residual',
      tokenizer: DEFAULT_O200K_TOKENIZER,
    },
  },
  mistral: {
    key: 'mistral',
    label: 'Mistral-Style SWA (Sliding Window · GQA-4)',
    summary: '32k-vocab GQA-4 decoder with 4096-token sliding window attention and 3.5x SwiGLU.',
    mlpRatio: 3.5,
    defaultGqaRatio: 4,
    defaultHeadDim: 128,
    defaults: {
      vocab_size: 32000,
      max_seq_len: 32768,
      d_model: 4096,
      n_layers: 32,
      n_heads: 32,
      n_kv_heads: 8,
      head_dim: 128,
      d_ff: 14336,
      norm: 'rmsnorm',
      pos_encoding: 'rope',
      rope_theta: 1000000.0,
      rope_scaling_type: 'none',
      rope_scaling_factor: 1.0,
      activation: 'swiglu',
      tie_embeddings: false,
      attention_bias: false,
      mlp_bias: false,
      dropout: 0.0,
      attention_type: 'gqa',
      attention_pattern: 'sliding_window',
      sliding_window_size: 4096,
      kv_lora_rank: 512,
      q_lora_rank: 1024,
      qk_rope_head_dim: 64,
      qk_norm: false,
      attention_sinks: 0,
      parallel_attn_mlp: false,
      n_experts: 1,
      top_k: 1,
      n_shared_experts: 0,
      expert_d_ff: 14336,
      init_strategy: 'normal_002',
      tokenizer: DEFAULT_SPM_TOKENIZER,
    },
  },
  phi: {
    key: 'phi',
    label: 'Phi Compact (Parallel Attn+MLP · ALiBi/RoPE)',
    summary: 'Compact high-efficiency decoder supporting parallel attention+MLP residual blocks.',
    mlpRatio: 2.5,
    defaultGqaRatio: 1,
    defaultHeadDim: 64,
    defaults: {
      vocab_size: 32000,
      max_seq_len: 4096,
      d_model: 2048,
      n_layers: 24,
      n_heads: 32,
      n_kv_heads: 32,
      head_dim: 64,
      d_ff: 5120,
      norm: 'rmsnorm',
      pos_encoding: 'rope',
      rope_theta: 10000.0,
      rope_scaling_type: 'ntk',
      rope_scaling_factor: 1.0,
      activation: 'swiglu',
      tie_embeddings: false,
      attention_bias: false,
      mlp_bias: false,
      dropout: 0.0,
      attention_type: 'gqa',
      attention_pattern: 'full',
      sliding_window_size: 2048,
      kv_lora_rank: 256,
      q_lora_rank: 512,
      qk_rope_head_dim: 32,
      qk_norm: false,
      attention_sinks: 0,
      parallel_attn_mlp: true,
      n_experts: 1,
      top_k: 1,
      n_shared_experts: 0,
      expert_d_ff: 5120,
      init_strategy: 'mup_width',
      tokenizer: DEFAULT_SPM_TOKENIZER,
    },
  },
  gpt2: {
    key: 'gpt2',
    label: 'GPT-2 Classic (LayerNorm · Learned Pos · Residual Init)',
    summary: 'Classic learned-position decoder with LayerNorm, GELU 4x MLP, biases, and std/sqrt(2L) init.',
    mlpRatio: 4.0,
    defaultGqaRatio: 1,
    defaultHeadDim: 64,
    defaults: {
      vocab_size: 50257,
      max_seq_len: 1024,
      d_model: 768,
      n_layers: 12,
      n_heads: 12,
      n_kv_heads: 12,
      head_dim: 64,
      d_ff: 3072,
      norm: 'layernorm',
      pos_encoding: 'learned',
      rope_theta: 10000.0,
      rope_scaling_type: 'none',
      rope_scaling_factor: 1.0,
      activation: 'gelu',
      tie_embeddings: true,
      attention_bias: true,
      mlp_bias: true,
      dropout: 0.1,
      attention_type: 'gqa',
      attention_pattern: 'full',
      sliding_window_size: 1024,
      kv_lora_rank: 256,
      q_lora_rank: 512,
      qk_rope_head_dim: 32,
      qk_norm: false,
      attention_sinks: 0,
      parallel_attn_mlp: false,
      n_experts: 1,
      top_k: 1,
      n_shared_experts: 0,
      expert_d_ff: 3072,
      init_strategy: 'scaled_residual',
      tokenizer: DEFAULT_GPT2_TOKENIZER,
    },
  },
};

export interface ArchForgeHardwareConstraints {
  tp: number; // Tensor Parallel degree (1, 2, 4, 8)
  pp: number; // Pipeline Parallel degree (1, 2, 4, 8)
  ep: number; // Expert Parallel degree (1, 2, 4, 8)
  enforceFlashHeadDim: boolean;
  enforceDff256: boolean;
}

export const DEFAULT_HW_CONSTRAINTS: ArchForgeHardwareConstraints = {
  tp: 1,
  pp: 1,
  ep: 1,
  enforceFlashHeadDim: true,
  enforceDff256: true,
};

export interface ArchForgeParamBreakdown {
  total: number;
  active: number;
  non_embedding: number;
  active_non_embedding: number;
  embeddings: number;
  pos_embeddings: number;
  per_layer: {
    attention: number;
    mlp_total: number;
    mlp_active: number;
    router: number;
    norm: number;
    total: number;
    active_total: number;
  };
  final_norm: number;
  lm_head: number;
  n_layers: number;
  is_moe: boolean;
}

export interface ArchForgeValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ArchForgeResources {
  bf16WeightGb: number;
  fp32WeightGb: number;
  fullFinetuneAdamGb: number;
  kvCacheBf16MaxCtxGb: number;
  kvCacheDenseFullBaselineGb: number;
  kvCacheSavingsPct: number;
  trainFlopsPerToken: number;
  inferFlopsPerToken: number;
}

export interface ArchForgeCandidate {
  rank: number;
  spec: ArchForgeSpec;
  exactParams: number;
  activeParams: number;
  targetParams: number;
  relErrorPct: number;
  gqaRatio: number;
  breakdown: ArchForgeParamBreakdown;
  resources: ArchForgeResources;
  validation: ArchForgeValidation;
  specHash: string;
}

export interface TargetSolveOptions {
  targetParams: number;
  preset: ArchForgePresetKey;
  maxSeqLen?: number;
  vocabSize?: number;
  headDim?: number | null;
  gqaRatio?: number | null;
  tieEmbeddings?: boolean | null;
  // Architectural feature overrides
  attentionType?: ArchForgeAttentionType;
  attentionPattern?: ArchForgeAttentionPattern;
  slidingWindowSize?: number;
  posEncoding?: ArchForgePosEncoding;
  ropeScalingType?: ArchForgeRopeScaling;
  ropeScalingFactor?: number;
  qkNorm?: boolean;
  parallelAttnMlp?: boolean;
  attentionSinks?: number;
  nExperts?: number;
  topK?: number;
  nSharedExperts?: number;
  hwConstraints?: ArchForgeHardwareConstraints;
  topKResults?: number;
}

export function parseTargetParamBudget(raw: string): number {
  const cleaned = raw.trim().toUpperCase().replace(/[,_\s]/g, '');
  if (!cleaned) return 1_000_000_000;
  const match = cleaned.match(/^(\d+(?:\.\d+)?)([KMBT]?)$/);
  if (!match) return NaN;
  const value = Number(match[1]);
  const suffix = match[2];
  const mult =
    suffix === 'T'
      ? 1e12
      : suffix === 'B'
      ? 1e9
      : suffix === 'M'
      ? 1e6
      : suffix === 'K'
      ? 1e3
      : 1;
  return Math.round(value * mult);
}

export function formatArchForgeParams(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
}

export function formatFlops(flops: number): string {
  if (flops >= 1e15) return `${(flops / 1e15).toFixed(2)} PFLOPs`;
  if (flops >= 1e12) return `${(flops / 1e12).toFixed(2)} TFLOPs`;
  if (flops >= 1e9) return `${(flops / 1e9).toFixed(2)} GFLOPs`;
  if (flops >= 1e6) return `${(flops / 1e6).toFixed(1)} MFLOPs`;
  return `${Math.round(flops)} FLOPs`;
}

export function specFromArchForgePreset(
  presetKey: ArchForgePresetKey,
  overrides: Partial<ArchForgeSpec> = {}
): ArchForgeSpec {
  const preset = ARCHFORGE_PRESETS[presetKey];
  return {
    name: `${presetKey}-custom`,
    family: presetKey,
    ...preset.defaults,
    ...overrides,
  };
}

/**
 * Canonical sorted-key JSON SHA-256 hash so two runs with identical specs are provably identical.
 */
export function computeArchSpecHash(spec: ArchForgeSpec): string {
  const canonicalKeys = Object.keys(spec).sort();
  const ordered: Record<string, unknown> = {};
  for (const k of canonicalKeys) {
    ordered[k] = spec[k as keyof ArchForgeSpec];
  }
  return sha256Hex(JSON.stringify(ordered));
}

export function resolveArchForgeGqa(
  nHeads: number,
  nKvHeads?: number | null,
  gqaRatio?: number | null
): number {
  if (nKvHeads != null && nKvHeads > 0) {
    if (nHeads % nKvHeads === 0 && nKvHeads <= nHeads) return nKvHeads;
  }
  const ratio = Math.max(1, gqaRatio ?? 1);
  if (nHeads % ratio === 0) {
    return Math.max(1, Math.floor(nHeads / ratio));
  }
  const targetKv = Math.max(1, Math.round(nHeads / ratio));
  let best = 1;
  let bestDist = Infinity;
  for (let d = 1; d <= nHeads; d++) {
    if (nHeads % d === 0) {
      const dist = Math.abs(d - targetKv);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
  }
  return best;
}

/**
 * Computes exact per-layer attention schedule (full vs sliding window) for hybrid architectures.
 */
export function getLayerAttentionSchedule(
  spec: ArchForgeSpec
): Array<'full' | 'sliding_window'> {
  return Array.from({ length: spec.n_layers }, (_, idx) => {
    if (spec.attention_pattern === 'full') return 'full';
    if (spec.attention_pattern === 'sliding_window') return 'sliding_window';
    if (spec.attention_pattern === 'hybrid_alternating') {
      return idx % 2 === 1 ? 'full' : 'sliding_window';
    }
    // hybrid_5_1 (5 local sliding-window layers per 1 global full layer)
    return (idx + 1) % 6 === 0 ? 'full' : 'sliding_window';
  });
}

/**
 * Exact parameter counter supporting Dense, Sparse MoE (active vs total), GQA, MLA, QK-Norm, and ALiBi/RoPE/Learned.
 */
export function countArchForgeParams(spec: ArchForgeSpec): ArchForgeParamBreakdown {
  const d = spec.d_model;
  const V = spec.vocab_size;
  const L = spec.n_layers;
  const hd = spec.head_dim;
  const qDim = spec.n_heads * hd;
  const kvDim = spec.n_kv_heads * hd;

  const embeddings = V * d;
  const pos_embeddings = spec.pos_encoding === 'learned' ? spec.max_seq_len * d : 0;

  // Attention parameters (GQA vs MLA)
  let attn = 0;
  if (spec.attention_type === 'mla') {
    const qRank = Math.max(64, spec.q_lora_rank);
    const kvRank = Math.max(64, spec.kv_lora_rank);
    const ropeHd = Math.max(16, spec.qk_rope_head_dim);
    // Q compressed down/up + KV compressed down/up + decoupled k_rope + output projection + latent norms
    const qParams = d * qRank + qRank * (spec.n_heads * (hd + ropeHd)) + qRank;
    const kvParams = d * (kvRank + ropeHd) + kvRank * (spec.n_heads * (hd + hd)) + kvRank;
    const oParams = qDim * d;
    attn = qParams + kvParams + oParams;
  } else {
    attn = d * qDim + 2 * d * kvDim + qDim * d;
    if (spec.attention_bias) {
      attn += qDim + 2 * kvDim + d;
    }
  }
  if (spec.qk_norm) {
    // Per-head RMSNorm on Q and K
    attn += 2 * hd;
  }

  // MLP parameters: Dense vs Sparse MoE (total vs active)
  const isGated = spec.activation === 'swiglu' || spec.activation === 'geglu';
  const singleMlp = (hiddenFfn: number) => {
    let p = isGated ? 3 * d * hiddenFfn : 2 * d * hiddenFfn;
    if (spec.mlp_bias) {
      p += isGated ? 2 * hiddenFfn + d : hiddenFfn + d;
    }
    return p;
  };

  const isMoe = spec.n_experts > 1;
  let router = 0;
  let mlpTotal = 0;
  let mlpActive = 0;

  if (isMoe) {
    const eDff = spec.expert_d_ff > 0 ? spec.expert_d_ff : spec.d_ff;
    const perExpert = singleMlp(eDff);
    router = d * spec.n_experts;
    const sharedTotal = spec.n_shared_experts * perExpert;
    mlpTotal = router + spec.n_experts * perExpert + sharedTotal;
    mlpActive = router + Math.min(spec.top_k, spec.n_experts) * perExpert + sharedTotal;
  } else {
    mlpTotal = singleMlp(spec.d_ff);
    mlpActive = mlpTotal;
  }

  // Norms: RMSNorm (d) vs LayerNorm (2d). Parallel attn+MLP uses 1 shared norm per block vs 2 sequential norms.
  const perNorm = spec.norm === 'rmsnorm' ? d : 2 * d;
  const normCount = spec.parallel_attn_mlp ? 1 : 2;
  const normPerLayer = normCount * perNorm;
  const final_norm = perNorm;

  const lm_head = spec.tie_embeddings ? 0 : V * d;
  const perLayerTotal = attn + mlpTotal + normPerLayer;
  const perLayerActive = attn + mlpActive + normPerLayer;

  const non_embedding = L * perLayerTotal + final_norm + lm_head;
  const active_non_embedding = L * perLayerActive + final_norm + lm_head;
  const total = embeddings + pos_embeddings + non_embedding;
  const active = embeddings + pos_embeddings + active_non_embedding;

  return {
    total,
    active,
    non_embedding,
    active_non_embedding,
    embeddings,
    pos_embeddings,
    per_layer: {
      attention: attn,
      mlp_total: mlpTotal,
      mlp_active: mlpActive,
      router,
      norm: normPerLayer,
      total: perLayerTotal,
      active_total: perLayerActive,
    },
    final_norm,
    lm_head,
    n_layers: L,
    is_moe: isMoe,
  };
}

export function validateArchForgeSpec(
  spec: ArchForgeSpec,
  hw: ArchForgeHardwareConstraints = DEFAULT_HW_CONSTRAINTS
): ArchForgeValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (spec.vocab_size < 16) errors.push('vocab_size must be >= 16.');
  if (spec.max_seq_len < 16) errors.push('max_seq_len must be >= 16.');
  if (spec.d_model < 32) errors.push('d_model must be >= 32.');
  if (spec.n_layers < 1) errors.push('n_layers must be >= 1.');
  if (spec.n_heads < 1) errors.push('n_heads must be >= 1.');
  if (spec.n_kv_heads < 1) errors.push('n_kv_heads must be >= 1.');
  if (spec.head_dim < 8) errors.push('head_dim must be >= 8.');
  if (spec.d_ff < 32) errors.push('d_ff must be >= 32.');
  if (spec.dropout < 0 || spec.dropout >= 1) errors.push('dropout must be in [0, 1).');

  if (spec.n_heads * spec.head_dim !== spec.d_model) {
    errors.push(
      `d_model (${spec.d_model}) must equal n_heads (${spec.n_heads}) * head_dim (${spec.head_dim}).`
    );
  }
  if (spec.n_heads % spec.n_kv_heads !== 0) {
    errors.push(`n_heads (${spec.n_heads}) must be divisible by n_kv_heads (${spec.n_kv_heads}).`);
  }
  if (spec.n_kv_heads > spec.n_heads) {
    errors.push(`n_kv_heads (${spec.n_kv_heads}) cannot exceed n_heads (${spec.n_heads}).`);
  }
  if (spec.pos_encoding === 'rope' && spec.head_dim % 2 !== 0) {
    errors.push(`RoPE requires an even head_dim (got ${spec.head_dim}).`);
  }

  // MoE invariants
  if (spec.n_experts > 1) {
    if (spec.top_k < 1 || spec.top_k > spec.n_experts) {
      errors.push(`MoE top_k (${spec.top_k}) must be between 1 and n_experts (${spec.n_experts}).`);
    }
    if (spec.expert_d_ff < 64) {
      errors.push(`MoE expert_d_ff (${spec.expert_d_ff}) must be >= 64.`);
    }
    if (hw.ep > 1 && spec.n_experts % hw.ep !== 0) {
      errors.push(
        `Expert Parallelism EP=${hw.ep} requires n_experts (${spec.n_experts}) % EP === 0.`
      );
    }
  }

  // Hardware constraints: TP & PP divisibility
  if (hw.tp > 1) {
    if (spec.n_heads % hw.tp !== 0) {
      errors.push(`Tensor Parallelism TP=${hw.tp} requires n_heads (${spec.n_heads}) % TP === 0.`);
    }
    if (spec.attention_type === 'gqa' && spec.n_kv_heads !== 1 && spec.n_kv_heads % hw.tp !== 0) {
      errors.push(
        `Tensor Parallelism TP=${hw.tp} requires n_kv_heads (${spec.n_kv_heads}) % TP === 0 (or MQA=1).`
      );
    }
    const activeDff = spec.n_experts > 1 ? spec.expert_d_ff : spec.d_ff;
    if (activeDff % hw.tp !== 0) {
      errors.push(`Tensor Parallelism TP=${hw.tp} requires d_ff (${activeDff}) % TP === 0.`);
    }
  }
  if (hw.pp > 1 && spec.n_layers % hw.pp !== 0) {
    warnings.push(
      `Pipeline Parallelism PP=${hw.pp} does not evenly divide n_layers (${spec.n_layers}); pipeline stages will be unbalanced.`
    );
  }

  // FlashAttention & TensorCore alignment checks
  const flashValid = [32, 64, 128, 256].includes(spec.head_dim);
  if (!flashValid) {
    const msg = `head_dim=${spec.head_dim} is outside FlashAttention optimal set {32, 64, 128, 256}.`;
    if (hw.enforceFlashHeadDim) errors.push(msg);
    else warnings.push(msg);
  }
  const ffnDim = spec.n_experts > 1 ? spec.expert_d_ff : spec.d_ff;
  if (ffnDim % 256 !== 0) {
    const msg = `FFN width (${ffnDim}) is not a multiple of 256 (suboptimal TensorCore / Metal tile alignment).`;
    if (hw.enforceDff256) warnings.push(msg);
  }

  if (spec.attention_type === 'mla' && spec.kv_lora_rank >= spec.d_model) {
    warnings.push(
      `MLA kv_lora_rank (${spec.kv_lora_rank}) >= d_model (${spec.d_model}) eliminates KV compression benefit.`
    );
  }
  if (spec.pos_encoding === 'rope' && spec.max_seq_len >= 16384 && spec.rope_theta < 100000 && spec.rope_scaling_type === 'none') {
    warnings.push(
      `max_seq_len=${spec.max_seq_len} with rope_theta=${spec.rope_theta} and no RoPE scaling; enable YaRN/NTK or raise rope_theta.`
    );
  }
  if (spec.attention_pattern !== 'full' && spec.sliding_window_size >= spec.max_seq_len) {
    warnings.push(
      `sliding_window_size (${spec.sliding_window_size}) >= max_seq_len (${spec.max_seq_len}); behaves identically to full attention.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Analytical memory & FLOP estimator accounting for:
 *  - Sparse MoE active FLOPs vs total weight memory
 *  - Hybrid / Sliding-Window KV cache reduction
 *  - MLA compressed KV latent cache reduction
 */
export function estimateArchForgeResources(spec: ArchForgeSpec): ArchForgeResources {
  const breakdown = countArchForgeParams(spec);
  const gib = 1024 ** 3;
  const bf16WeightBytes = breakdown.total * 2;
  const fp32WeightBytes = breakdown.total * 4;
  const fullFinetuneAdamBytes = breakdown.total * 16;

  // Dense full-attention KV cache baseline for comparison
  const denseFullKvBytes =
    2 * spec.n_layers * spec.n_kv_heads * spec.head_dim * spec.max_seq_len * 2;

  let actualKvBytes = 0;
  const schedule = getLayerAttentionSchedule(spec);
  for (const mode of schedule) {
    const effSeq =
      mode === 'sliding_window'
        ? Math.min(spec.max_seq_len, spec.sliding_window_size + spec.attention_sinks)
        : spec.max_seq_len;
    if (spec.attention_type === 'mla') {
      // MLA stores compressed latent (kv_lora_rank) + decoupled k_rope (qk_rope_head_dim) in BF16
      actualKvBytes += (spec.kv_lora_rank + spec.qk_rope_head_dim) * effSeq * 2;
    } else {
      actualKvBytes += 2 * spec.n_kv_heads * spec.head_dim * effSeq * 2;
    }
  }

  const kvSavings =
    denseFullKvBytes > 0
      ? Math.max(0, ((denseFullKvBytes - actualKvBytes) / denseFullKvBytes) * 100)
      : 0;

  return {
    bf16WeightGb: bf16WeightBytes / gib,
    fp32WeightGb: fp32WeightBytes / gib,
    fullFinetuneAdamGb: fullFinetuneAdamBytes / gib,
    kvCacheBf16MaxCtxGb: actualKvBytes / gib,
    kvCacheDenseFullBaselineGb: denseFullKvBytes / gib,
    kvCacheSavingsPct: kvSavings,
    // Active non-embedding params govern FLOPs/token for both Dense and MoE!
    trainFlopsPerToken: 6 * breakdown.active_non_embedding,
    inferFlopsPerToken: 2 * breakdown.active_non_embedding,
  };
}

function roundToMultiple(value: number, multiple: number): number {
  return Math.max(multiple, Math.round(value / multiple) * multiple);
}

/**
 * Analytic quadratic target-parameter solver supporting Dense, MoE, GQA, MLA, SWA/Hybrid,
 * QK-Norm, Parallel Attn+MLP, and Hardware TP/EP/FlashAttention constraints.
 */
export function solveForTargetParams(options: TargetSolveOptions): ArchForgeCandidate[] {
  const targetParams = Math.max(1_000_000, Math.round(options.targetParams));
  const preset = ARCHFORGE_PRESETS[options.preset];
  const baseDefaults = preset.defaults;
  const hw = options.hwConstraints ?? DEFAULT_HW_CONSTRAINTS;

  const vocabSize = options.vocabSize ?? baseDefaults.vocab_size;
  const maxSeqLen = options.maxSeqLen ?? baseDefaults.max_seq_len;
  const tieEmbeddings =
    options.tieEmbeddings !== undefined && options.tieEmbeddings !== null
      ? options.tieEmbeddings
      : baseDefaults.tie_embeddings;
  const attentionType = options.attentionType ?? baseDefaults.attention_type;
  const attentionPattern = options.attentionPattern ?? baseDefaults.attention_pattern;
  const slidingWindowSize = options.slidingWindowSize ?? baseDefaults.sliding_window_size;
  const posEncoding = options.posEncoding ?? baseDefaults.pos_encoding;
  const ropeScalingType = options.ropeScalingType ?? baseDefaults.rope_scaling_type;
  const ropeScalingFactor = options.ropeScalingFactor ?? baseDefaults.rope_scaling_factor;
  const qkNorm = options.qkNorm ?? baseDefaults.qk_norm;
  const parallelAttnMlp = options.parallelAttnMlp ?? baseDefaults.parallel_attn_mlp;
  const attentionSinks = options.attentionSinks ?? baseDefaults.attention_sinks;
  const nExperts = Math.max(1, options.nExperts ?? baseDefaults.n_experts);
  const topK = Math.min(nExperts, Math.max(1, options.topK ?? baseDefaults.top_k));
  const nSharedExperts =
    nExperts > 1 ? Math.max(0, options.nSharedExperts ?? baseDefaults.n_shared_experts) : 0;
  const topKResults = options.topKResults ?? 8;

  const isGated = baseDefaults.activation === 'swiglu' || baseDefaults.activation === 'geglu';
  const kMlp = isGated ? 3 : 2;
  const effectiveExpertMult = nExperts > 1 ? nExperts + nSharedExperts : 1;
  const mlpRatio = nExperts > 1 ? Math.min(preset.mlpRatio, 1.5) : preset.mlpRatio;
  const dFfMult = hw.enforceDff256 || isGated ? 256 : 128;

  const B =
    vocabSize * (tieEmbeddings ? 1 : 2) + (posEncoding === 'learned' ? maxSeqLen : 0);

  const headDims =
    options.headDim != null
      ? [options.headDim]
      : targetParams < 2_500_000_000
      ? [64, 128]
      : [128, 256];

  const gqaRatios =
    attentionType === 'mla'
      ? [1]
      : options.gqaRatio != null
      ? [options.gqaRatio]
      : preset.defaultGqaRatio === 1
      ? [1, 2]
      : [1, 2, 4, 8];

  const layerCandidates =
    targetParams < 250_000_000
      ? [6, 8, 10, 12, 14, 16, 18]
      : targetParams < 900_000_000
      ? [12, 16, 18, 20, 22, 24, 28]
      : targetParams < 4_500_000_000
      ? [18, 20, 22, 24, 26, 28, 30, 32, 36]
      : targetParams < 15_000_000_000
      ? [20, 24, 28, 32, 34, 36, 40, 44, 48]
      : [28, 32, 36, 40, 48, 56, 64, 72];

  const seen = new Set<string>();
  const results: ArchForgeCandidate[] = [];

  for (const hd of headDims) {
    for (const g of gqaRatios) {
      const attnCoeff = attentionType === 'mla' ? 3.0 : 2 + 2 / g;
      const A_per_layer = attnCoeff + kMlp * mlpRatio * effectiveExpertMult;
      const stepD = hd * Math.max(g, hw.tp);

      for (const L of layerCandidates) {
        const A = L * A_per_layer;
        const disc = B * B + 4 * A * targetParams;
        if (disc <= 0) continue;
        const dExact = (-B + Math.sqrt(disc)) / (2 * A);
        if (dExact < hd * g) continue;

        const baseStep = Math.max(stepD, 64);
        const candidatesD = new Set<number>([
          roundToMultiple(dExact, stepD),
          Math.max(stepD, Math.floor(dExact / stepD) * stepD),
          Math.max(stepD, Math.ceil(dExact / stepD) * stepD),
          roundToMultiple(dExact, baseStep),
        ]);

        for (const dModel of candidatesD) {
          if (dModel < 128 || dModel % hd !== 0) continue;
          const nHeads = Math.floor(dModel / hd);
          if (nHeads < 2) continue;
          const aspect = dModel / L;
          if (aspect < 24 || aspect > 280) continue;

          const nKvHeads =
            attentionType === 'mla' ? nHeads : resolveArchForgeGqa(nHeads, null, g);
          if (nHeads % nKvHeads !== 0) continue;

          const nominalDff = roundToMultiple(
            dModel * mlpRatio,
            Math.max(dFfMult, hw.tp * 64)
          );
          const dffOptions = [nominalDff];
          if (nominalDff - dFfMult >= Math.max(256, dModel / 2)) {
            dffOptions.push(nominalDff - dFfMult);
          }
          dffOptions.push(nominalDff + dFfMult);

          for (const dFf of dffOptions) {
            const key = `${dModel}|${L}|${nHeads}|${nKvHeads}|${dFf}|${nExperts}`;
            if (seen.has(key)) continue;
            seen.add(key);

            const kvLoraRank = Math.min(512, Math.max(128, Math.floor(dModel / 6 / 64) * 64));
            const qLoraRank = Math.min(1536, Math.max(256, Math.floor(dModel / 2 / 64) * 64));

            const spec: ArchForgeSpec = {
              ...baseDefaults,
              name: `${options.preset}-${formatArchForgeParams(targetParams).toLowerCase()}-L${L}-D${dModel}`,
              family: options.preset,
              vocab_size: vocabSize,
              max_seq_len: maxSeqLen,
              d_model: dModel,
              n_layers: L,
              n_heads: nHeads,
              n_kv_heads: nKvHeads,
              head_dim: hd,
              d_ff: dFf,
              expert_d_ff: dFf,
              tie_embeddings: tieEmbeddings,
              attention_type: attentionType,
              attention_pattern: attentionPattern,
              sliding_window_size: slidingWindowSize,
              pos_encoding: posEncoding,
              rope_scaling_type: ropeScalingType,
              rope_scaling_factor: ropeScalingFactor,
              qk_norm: qkNorm,
              parallel_attn_mlp: parallelAttnMlp,
              attention_sinks: attentionSinks,
              kv_lora_rank: kvLoraRank,
              q_lora_rank: qLoraRank,
              n_experts: nExperts,
              top_k: topK,
              n_shared_experts: nSharedExperts,
            };

            const validation = validateArchForgeSpec(spec, hw);
            if (!validation.valid) continue;

            const breakdown = countArchForgeParams(spec);
            const relErrorPct = (Math.abs(breakdown.total - targetParams) / targetParams) * 100;
            const resources = estimateArchForgeResources(spec);

            results.push({
              rank: 0,
              spec,
              exactParams: breakdown.total,
              activeParams: breakdown.active,
              targetParams,
              relErrorPct,
              gqaRatio: nHeads / nKvHeads,
              breakdown,
              resources,
              validation,
              specHash: computeArchSpecHash(spec),
            });
          }
        }
      }
    }
  }

  results.sort((a, b) => {
    const errDiff = a.relErrorPct - b.relErrorPct;
    if (Math.abs(errDiff) > 0.02) return errDiff;
    const prefA =
      (a.spec.head_dim === preset.defaultHeadDim ? 0 : 1) +
      (a.gqaRatio === preset.defaultGqaRatio ? 0 : 0.5);
    const prefB =
      (b.spec.head_dim === preset.defaultHeadDim ? 0 : 1) +
      (b.gqaRatio === preset.defaultGqaRatio ? 0 : 0.5);
    return prefA - prefB;
  });

  return results.slice(0, topKResults).map((c, idx) => ({ ...c, rank: idx }));
}

// ---------------------------------------------------------------------------
// Tooling: archforge sweep, archforge diff, archforge estimate, shards.json, HF export
// ---------------------------------------------------------------------------

export interface ArchForgeSweepRow {
  label: string;
  targetParams: number;
  candidate: ArchForgeCandidate | null;
}

export function runArchForgeSweep(
  targets: string[],
  baseOptions: Omit<TargetSolveOptions, 'targetParams' | 'topKResults'>
): ArchForgeSweepRow[] {
  return targets.map((label) => {
    const parsed = parseTargetParamBudget(label);
    if (!Number.isFinite(parsed) || parsed < 1_000_000) {
      return { label, targetParams: 0, candidate: null };
    }
    const solved = solveForTargetParams({
      ...baseOptions,
      targetParams: parsed,
      topKResults: 1,
    });
    return {
      label,
      targetParams: parsed,
      candidate: solved[0] ?? null,
    };
  });
}

export interface ArchForgeDiffField {
  field: string;
  aValue: string;
  bValue: string;
  changed: boolean;
}

export interface ArchForgeDiffReport {
  specAName: string;
  specBName: string;
  hashA: string;
  hashB: string;
  identical: boolean;
  totalParamsDelta: number;
  totalParamsRatio: number;
  activeParamsDelta: number;
  kvCacheDeltaGb: number;
  trainFlopsDelta: number;
  fields: ArchForgeDiffField[];
}

export function diffArchForgeSpecs(a: ArchForgeSpec, b: ArchForgeSpec): ArchForgeDiffReport {
  const bA = countArchForgeParams(a);
  const bB = countArchForgeParams(b);
  const rA = estimateArchForgeResources(a);
  const rB = estimateArchForgeResources(b);
  const hashA = computeArchSpecHash(a);
  const hashB = computeArchSpecHash(b);

  const pairs: Array<[string, string, string]> = [
    ['family', a.family, b.family],
    ['total_params', formatArchForgeParams(bA.total), formatArchForgeParams(bB.total)],
    ['active_params', formatArchForgeParams(bA.active), formatArchForgeParams(bB.active)],
    ['d_model', String(a.d_model), String(b.d_model)],
    ['n_layers', String(a.n_layers), String(b.n_layers)],
    ['n_heads / n_kv_heads', `${a.n_heads} / ${a.n_kv_heads}`, `${b.n_heads} / ${b.n_kv_heads}`],
    ['head_dim', String(a.head_dim), String(b.head_dim)],
    ['d_ff / expert_d_ff', `${a.d_ff} / ${a.expert_d_ff}`, `${b.d_ff} / ${b.expert_d_ff}`],
    ['vocab_size', a.vocab_size.toLocaleString(), b.vocab_size.toLocaleString()],
    ['max_seq_len', a.max_seq_len.toLocaleString(), b.max_seq_len.toLocaleString()],
    ['attention_type', a.attention_type, b.attention_type],
    ['attention_pattern', `${a.attention_pattern} (w=${a.sliding_window_size})`, `${b.attention_pattern} (w=${b.sliding_window_size})`],
    ['pos_encoding', `${a.pos_encoding} (${a.rope_scaling_type})`, `${b.pos_encoding} (${b.rope_scaling_type})`],
    ['activation / norm', `${a.activation} / ${a.norm}`, `${b.activation} / ${b.norm}`],
    ['qk_norm / parallel_block', `${a.qk_norm} / ${a.parallel_attn_mlp}`, `${b.qk_norm} / ${b.parallel_attn_mlp}`],
    ['moe (E / topK / shared)', `${a.n_experts} / ${a.top_k} / ${a.n_shared_experts}`, `${b.n_experts} / ${b.top_k} / ${b.n_shared_experts}`],
    ['tie_embeddings', String(a.tie_embeddings), String(b.tie_embeddings)],
    ['init_strategy', a.init_strategy, b.init_strategy],
    ['kv_cache_bf16_max_ctx', `${rA.kvCacheBf16MaxCtxGb.toFixed(2)} GiB`, `${rB.kvCacheBf16MaxCtxGb.toFixed(2)} GiB`],
  ];

  const fields: ArchForgeDiffField[] = pairs.map(([field, aValue, bValue]) => ({
    field,
    aValue,
    bValue,
    changed: aValue !== bValue,
  }));

  return {
    specAName: a.name,
    specBName: b.name,
    hashA,
    hashB,
    identical: hashA === hashB,
    totalParamsDelta: bB.total - bA.total,
    totalParamsRatio: bA.total > 0 ? bB.total / bA.total : 1,
    activeParamsDelta: bB.active - bA.active,
    kvCacheDeltaGb: rB.kvCacheBf16MaxCtxGb - rA.kvCacheBf16MaxCtxGb,
    trainFlopsDelta: rB.trainFlopsPerToken - rA.trainFlopsPerToken,
    fields,
  };
}

export interface ClusterProfile {
  id: string;
  label: string;
  gpuCount: number;
  vramPerGpuGb: number;
  bf16TflopsPerGpu: number;
  defaultMfu: number;
}

export const CLUSTER_PROFILES: ClusterProfile[] = [
  {
    id: 'm5-32gb',
    label: '1x Apple M5 32 GB Unified (Metal 4)',
    gpuCount: 1,
    vramPerGpuGb: 24,
    bf16TflopsPerGpu: 32,
    defaultMfu: 0.35,
  },
  {
    id: 'rtx-5070',
    label: '1x RTX 5070 12 GB (CUDA BF16)',
    gpuCount: 1,
    vramPerGpuGb: 12,
    bf16TflopsPerGpu: 98,
    defaultMfu: 0.38,
  },
  {
    id: '8x-a100',
    label: '8x A100 80 GB SXM4 Node',
    gpuCount: 8,
    vramPerGpuGb: 80,
    bf16TflopsPerGpu: 312,
    defaultMfu: 0.44,
  },
  {
    id: '8x-h100',
    label: '8x H100 80 GB SXM5 Node',
    gpuCount: 8,
    vramPerGpuGb: 80,
    bf16TflopsPerGpu: 989,
    defaultMfu: 0.46,
  },
  {
    id: '64x-h100',
    label: '64x H100 SXM5 Training Pod',
    gpuCount: 64,
    vramPerGpuGb: 80,
    bf16TflopsPerGpu: 989,
    defaultMfu: 0.42,
  },
];

export interface ClusterTrainingEstimate {
  totalTrainingFlops: number;
  effectiveClusterTflops: number;
  wallClockHours: number;
  wallClockDays: number;
  gpuHours: number;
  weightsAndOptPerGpuGb: number;
  activationsNoCkptPerGpuGb: number;
  activationsWithCkptPerGpuGb: number;
  peakPerGpuGb: number;
  fitsClusterVram: boolean;
  recommendedAction: string;
}

/**
 * Full training memory (weights + grads + Adam + activations B*T*d*L*c) + wall-clock time-to-train.
 */
export function estimateClusterTraining(
  spec: ArchForgeSpec,
  cluster: ClusterProfile,
  options: {
    targetTokens: number;
    microBatchSize: number;
    trainSeqLen: number;
    gradCheckpoint: boolean;
    tp: number;
    pp: number;
    zeroStage: 0 | 1 | 2 | 3;
    mfu?: number;
  }
): ClusterTrainingEstimate {
  const b = countArchForgeParams(spec);
  const gib = 1024 ** 3;
  const mfu = Math.max(0.1, Math.min(0.85, options.mfu ?? cluster.defaultMfu));
  const tp = Math.max(1, options.tp);
  const pp = Math.max(1, options.pp);
  const dp = Math.max(1, Math.floor(cluster.gpuCount / (tp * pp)));

  // Total FLOPs = 6 * active_non_embedding * targetTokens
  const totalTrainingFlops = 6 * b.active_non_embedding * options.targetTokens;
  const effectiveClusterTflops = cluster.gpuCount * cluster.bf16TflopsPerGpu * mfu;
  const seconds = totalTrainingFlops / (effectiveClusterTflops * 1e12);
  const wallClockHours = seconds / 3600;
  const wallClockDays = wallClockHours / 24;
  const gpuHours = wallClockHours * cluster.gpuCount;

  // Per-GPU static state (weights 2B + grads 2B + FP32 master+Adam 12B = 16B total) sharded across TP*PP and ZeRO-DP
  const modelShardFactor = tp * pp;
  const weightBytesPerGpu = (b.total * 2) / (modelShardFactor * (options.zeroStage === 3 ? dp : 1));
  const gradBytesPerGpu = (b.total * 2) / (modelShardFactor * (options.zeroStage >= 2 ? dp : 1));
  const optBytesPerGpu = (b.total * 12) / (modelShardFactor * (options.zeroStage >= 1 ? dp : 1));
  const weightsAndOptPerGpuGb = (weightBytesPerGpu + gradBytesPerGpu + optBytesPerGpu) / gib;

  // Activation memory: B * T * d * L * c (Korthikanti et al. ~34 bytes/token/layer without ckpt; ~2 bytes/token/layer with ckpt + 1 layer peak)
  const B = Math.max(1, options.microBatchSize);
  const T = Math.min(spec.max_seq_len, Math.max(128, options.trainSeqLen));
  const layersPerStage = Math.max(1, spec.n_layers / pp);
  const noCkptBytes = (B * T * spec.d_model * layersPerStage * 34) / tp;
  const withCkptBytes = (B * T * spec.d_model * (layersPerStage * 2 + 34)) / tp;
  const logitsBytes = (B * T * spec.vocab_size * 4) / tp;

  const activationsNoCkptPerGpuGb = (noCkptBytes + logitsBytes) / gib;
  const activationsWithCkptPerGpuGb = (withCkptBytes + logitsBytes) / gib;

  const activeActivationsGb = options.gradCheckpoint
    ? activationsWithCkptPerGpuGb
    : activationsNoCkptPerGpuGb;
  const peakPerGpuGb = weightsAndOptPerGpuGb + activeActivationsGb + 1.2;
  const fitsClusterVram = peakPerGpuGb <= cluster.vramPerGpuGb;

  const recommendedAction = fitsClusterVram
    ? `Fits ${cluster.vramPerGpuGb} GiB/GPU (${((peakPerGpuGb / cluster.vramPerGpuGb) * 100).toFixed(0)}% utilization).`
    : options.gradCheckpoint
    ? `Exceeds ${cluster.vramPerGpuGb} GiB/GPU by ${(peakPerGpuGb - cluster.vramPerGpuGb).toFixed(1)} GiB — increase TP/PP, enable ZeRO-3, or use QLoRA adapters.`
    : `Exceeds ${cluster.vramPerGpuGb} GiB/GPU — enable Gradient Checkpointing to save ${(activationsNoCkptPerGpuGb - activationsWithCkptPerGpuGb).toFixed(1)} GiB immediately.`;

  return {
    totalTrainingFlops,
    effectiveClusterTflops,
    wallClockHours,
    wallClockDays,
    gpuHours,
    weightsAndOptPerGpuGb,
    activationsNoCkptPerGpuGb,
    activationsWithCkptPerGpuGb,
    peakPerGpuGb,
    fitsClusterVram,
    recommendedAction,
  };
}

/**
 * Bridge any ArchForgeSpec into UMEP Studio's ArchitectureConfig so it can be
 * birthed with an Owner's Hash and launched on the ANE Nitro Launchpad.
 */
export function archForgeSpecToArchitectureConfig(
  spec: ArchForgeSpec,
  ownerId = 'umep-owner@local'
): ArchitectureConfig {
  const activation: ActivationType =
    spec.activation === 'swiglu'
      ? 'SwiGLU'
      : spec.activation === 'geglu'
      ? 'GeGLU'
      : spec.activation === 'gelu'
      ? 'GELU'
      : 'ReLU2';

  const normalization: NormType =
    spec.qk_norm && spec.norm === 'rmsnorm'
      ? 'QKNorm+RMSNorm'
      : spec.norm === 'rmsnorm'
      ? 'RMSNorm'
      : 'LayerNorm';

  const positionalEncoding: PositionalEncoding =
    spec.pos_encoding === 'alibi'
      ? 'ALiBi'
      : spec.pos_encoding === 'rope'
      ? spec.rope_scaling_type === 'yarn'
        ? 'YaRN-RoPE'
        : 'RoPE'
      : 'NoPE';

  const attentionMechanism: AttentionMechanism =
    spec.attention_type === 'mla'
      ? 'MLA'
      : spec.attention_pattern !== 'full'
      ? 'SlidingWindow'
      : spec.n_kv_heads === 1
      ? 'MQA'
      : spec.n_kv_heads < spec.n_heads
      ? 'GQA'
      : 'MHA';

  const breakdown = countArchForgeParams(spec);
  const largeModel = breakdown.total >= 5_000_000_000;
  const isMoe = spec.n_experts > 1;

  return {
    name: spec.name,
    ownerId,
    family: isMoe ? 'moe_transformer' : 'dense_transformer',
    numLayers: spec.n_layers,
    hiddenDim: spec.d_model,
    intermediateDim: isMoe ? spec.expert_d_ff : spec.d_ff,
    numHeads: spec.n_heads,
    numKvHeads: spec.n_kv_heads,
    vocabSize: spec.vocab_size,
    contextLength: spec.max_seq_len,
    activation,
    normalization,
    positionalEncoding,
    attentionMechanism,
    tieWordEmbeddings: spec.tie_embeddings,
    initMethod: spec.init_strategy === 'scaled_residual' ? 'Scaled-Normal' : 'He-Kaiming',
    isMoE: isMoe,
    totalExperts: spec.n_experts,
    activeExperts: spec.top_k,
    ssmRatio: 0,
    stateDim: 0,
    basePrecision: largeModel ? 'mlx_4bit' : 'bf16',
    trainingMethod: largeModel ? 'qlora_4bit' : 'lora',
    loraRank: 16,
    batchSize: 1,
    trainSeqLen: Math.min(2048, spec.max_seq_len),
    gradCheckpoint: true,
    maskPrompt: true,
    numTrainedLayers: Math.min(spec.n_layers, 16),
    grpoGroupSize: 4,
  };
}

// ---------------------------------------------------------------------------
// LLM-Forge Interactive Surgery, Layer Growth, ASCII Filter & Distillation
// ---------------------------------------------------------------------------

export interface ForgeLayerMaskState {
  layerIdx: number;
  headMask: number[];
  activeNeurons: number;
  totalNeurons: number;
  grown: boolean;
}

export interface ForgeSurgeryState {
  baseSpec: ArchForgeSpec;
  layers: ForgeLayerMaskState[];
  operationsLog: string[];
}

export interface ForgeSurgeryStats {
  currentLayers: number;
  baseLayers: number;
  grownLayers: number;
  activeHeads: number;
  totalHeads: number;
  activeHeadsPct: number;
  activeNeurons: number;
  totalNeurons: number;
  activeNeuronsPct: number;
  nominalParams: number;
  effectiveActiveParams: number;
  prunedDeltaParams: number;
}

export function initForgeSurgeryState(spec: ArchForgeSpec): ForgeSurgeryState {
  const ffnWidth = spec.n_experts > 1 ? spec.expert_d_ff : spec.d_ff;
  const layers: ForgeLayerMaskState[] = Array.from({ length: spec.n_layers }, (_, idx) => ({
    layerIdx: idx,
    headMask: Array.from({ length: spec.n_heads }, () => 1),
    activeNeurons: ffnWidth,
    totalNeurons: ffnWidth,
    grown: false,
  }));
  return {
    baseSpec: spec,
    layers,
    operationsLog: [
      `Initialized DynamicLLM masks (${spec.n_layers} layers · ${spec.n_heads} heads/layer · ${ffnWidth} MLP neurons/layer).`,
    ],
  };
}

export function pruneHeadsSimulation(
  state: ForgeSurgeryState,
  fraction: number
): ForgeSurgeryState {
  const clamped = Math.max(0.05, Math.min(0.95, fraction));
  const nextLayers = state.layers.map((layer) => {
    const activeIndices = layer.headMask
      .map((m, i) => (m === 1 ? i : -1))
      .filter((i) => i >= 0);
    const keep = Math.max(1, Math.floor(activeIndices.length * (1 - clamped)));
    const nextMask = layer.headMask.map(() => 0);
    for (let k = 0; k < keep; k++) {
      nextMask[activeIndices[k]] = 1;
    }
    return { ...layer, headMask: nextMask };
  });

  return {
    ...state,
    layers: nextLayers,
    operationsLog: [
      `prune_heads(fraction=${clamped.toFixed(2)}) — retained >= 1 head/layer.`,
      ...state.operationsLog.slice(0, 7),
    ],
  };
}

export function pruneMlpSimulation(
  state: ForgeSurgeryState,
  fraction: number
): ForgeSurgeryState {
  const clamped = Math.max(0.05, Math.min(0.95, fraction));
  const nextLayers = state.layers.map((layer) => {
    const keep = Math.max(1, Math.floor(layer.activeNeurons * (1 - clamped)));
    return { ...layer, activeNeurons: keep };
  });

  return {
    ...state,
    layers: nextLayers,
    operationsLog: [
      `prune_mlp(fraction=${clamped.toFixed(2)}) — retained >= 1 MLP neuron/layer.`,
      ...state.operationsLog.slice(0, 7),
    ],
  };
}

export function restorePrunedSimulation(state: ForgeSurgeryState): ForgeSurgeryState {
  const nextLayers = state.layers.map((layer) => ({
    ...layer,
    headMask: layer.headMask.map(() => 1),
    activeNeurons: layer.totalNeurons,
  }));
  return {
    ...state,
    layers: nextLayers,
    operationsLog: [
      'restore_pruned() — all head_mask and neuron_mask buffers reset to 1.0.',
      ...state.operationsLog.slice(0, 7),
    ],
  };
}

export function growLayersSimulation(
  state: ForgeSurgeryState,
  extraLayers = 1
): ForgeSurgeryState {
  const count = Math.max(1, Math.min(8, Math.floor(extraLayers)));
  const startIdx = state.layers.length;
  const ffnWidth =
    state.baseSpec.n_experts > 1 ? state.baseSpec.expert_d_ff : state.baseSpec.d_ff;
  const added: ForgeLayerMaskState[] = Array.from({ length: count }, (_, offset) => ({
    layerIdx: startIdx + offset,
    headMask: Array.from({ length: state.baseSpec.n_heads }, () => 1),
    activeNeurons: ffnWidth,
    totalNeurons: ffnWidth,
    grown: true,
  }));

  return {
    ...state,
    layers: [...state.layers, ...added],
    operationsLog: [
      `grow_layers(+${count}) — appended near-identity Transformer block(s); total L=${startIdx + count}.`,
      ...state.operationsLog.slice(0, 7),
    ],
  };
}

export function computeEffectiveSurgeryStats(state: ForgeSurgeryState): ForgeSurgeryStats {
  const currentSpec: ArchForgeSpec = {
    ...state.baseSpec,
    n_layers: state.layers.length,
  };
  const nominal = countArchForgeParams(currentSpec);

  let activeHeads = 0;
  let totalHeads = 0;
  let activeNeurons = 0;
  let totalNeurons = 0;
  let grownLayers = 0;

  let activeLayerParams = 0;
  for (const layer of state.layers) {
    const lActiveH = layer.headMask.reduce((acc, v) => acc + v, 0);
    const lTotalH = layer.headMask.length;
    activeHeads += lActiveH;
    totalHeads += lTotalH;
    activeNeurons += layer.activeNeurons;
    totalNeurons += layer.totalNeurons;
    if (layer.grown) grownLayers += 1;

    const headRatio = lTotalH > 0 ? lActiveH / lTotalH : 1;
    const mlpRatio = layer.totalNeurons > 0 ? layer.activeNeurons / layer.totalNeurons : 1;
    activeLayerParams +=
      nominal.per_layer.attention * headRatio +
      nominal.per_layer.mlp_active * mlpRatio +
      nominal.per_layer.norm;
  }

  const fixedParams =
    nominal.embeddings + nominal.pos_embeddings + nominal.final_norm + nominal.lm_head;
  const effectiveActiveParams = Math.round(fixedParams + activeLayerParams);

  return {
    currentLayers: state.layers.length,
    baseLayers: state.baseSpec.n_layers,
    grownLayers,
    activeHeads,
    totalHeads,
    activeHeadsPct: totalHeads > 0 ? (activeHeads / totalHeads) * 100 : 100,
    activeNeurons,
    totalNeurons,
    activeNeuronsPct: totalNeurons > 0 ? (activeNeurons / totalNeurons) * 100 : 100,
    nominalParams: nominal.active,
    effectiveActiveParams,
    prunedDeltaParams: nominal.active - effectiveActiveParams,
  };
}

export interface EnglishAsciiFilterResult {
  filtered: string;
  inputChars: number;
  keptChars: number;
  droppedChars: number;
  retentionPct: number;
}

export function filterEnglishAscii(text: string): EnglishAsciiFilterResult {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if ((code >= 32 && code <= 126) || text[i] === '\n' || text[i] === '\t') {
      out += text[i];
    }
  }
  const inputChars = text.length;
  const keptChars = out.length;
  const droppedChars = inputChars - keptChars;
  return {
    filtered: out,
    inputChars,
    keptChars,
    droppedChars,
    retentionPct: inputChars > 0 ? (keptChars / inputChars) * 100 : 100,
  };
}

export interface DistillMixPreview {
  alpha: number;
  ceWeight: number;
  kdWeight: number;
  temperature: number;
  tSquaredScale: number;
  formula: string;
}

export function computeDistillMixPreview(
  alpha: number,
  temperature: number
): DistillMixPreview {
  const clampedAlpha = Math.max(0, Math.min(1, alpha));
  const clampedTemp = Math.max(0.5, Math.min(8, temperature));
  const ceWeight = 1 - clampedAlpha;
  const tSquaredScale = clampedTemp * clampedTemp;
  return {
    alpha: clampedAlpha,
    ceWeight,
    kdWeight: clampedAlpha,
    temperature: clampedTemp,
    tSquaredScale,
    formula: `L = ${ceWeight.toFixed(2)} * CE(s, y) + ${clampedAlpha.toFixed(2)} * KL(p_T(t/${clampedTemp.toFixed(
      1
    )}), q_T(s/${clampedTemp.toFixed(1)})) * ${tSquaredScale.toFixed(2)}`,
  };
}

// ---------------------------------------------------------------------------
// Self-Contained Runnable Code & Artifact Emitters (ArchForge + HF + Shards + LLM-Forge)
// ---------------------------------------------------------------------------

export interface ForgeEmittedFile {
  id: string;
  path: string;
  suite: 'ArchForge' | 'HF & Sharding' | 'LLM-Forge';
  language: 'json' | 'python' | 'markdown' | 'text';
  description: string;
  content: string;
}

export function emitArchJson(spec: ArchForgeSpec): string {
  const breakdown = countArchForgeParams(spec);
  const resources = estimateArchForgeResources(spec);
  const specHash = computeArchSpecHash(spec);
  const layerSchedule = getLayerAttentionSchedule(spec);
  return JSON.stringify(
    {
      schema: 'archforge/v2',
      reproducibility_sha256: specHash,
      spec,
      layer_attention_schedule: layerSchedule,
      parameter_breakdown: breakdown,
      resource_estimates: {
        bf16_weight_gb: Number(resources.bf16WeightGb.toFixed(3)),
        fp32_weight_gb: Number(resources.fp32WeightGb.toFixed(3)),
        full_finetune_adam_gb: Number(resources.fullFinetuneAdamGb.toFixed(3)),
        kv_cache_bf16_max_ctx_bs1_gb: Number(resources.kvCacheBf16MaxCtxGb.toFixed(3)),
        kv_cache_savings_vs_dense_full_pct: Number(resources.kvCacheSavingsPct.toFixed(1)),
        train_flops_per_token: resources.trainFlopsPerToken,
        infer_flops_per_token: resources.inferFlopsPerToken,
      },
    },
    null,
    2
  );
}

/**
 * Emits a Hugging Face transformers / vLLM compatible `config.json`.
 */
export function emitHfConfigJson(spec: ArchForgeSpec): string {
  const isMoe = spec.n_experts > 1;
  const modelType = isMoe
    ? 'mixtral'
    : spec.family === 'gemma3'
    ? 'gemma3_text'
    : spec.family === 'gpt2'
    ? 'gpt2'
    : spec.family === 'phi'
    ? 'phi3'
    : 'mistral';

  const architectureClass = isMoe
    ? 'MixtralForCausalLM'
    : spec.family === 'gemma3'
    ? 'Gemma3ForCausalLM'
    : spec.family === 'gpt2'
    ? 'GPT2LMHeadModel'
    : spec.family === 'phi'
    ? 'Phi3ForCausalLM'
    : 'MistralForCausalLM';

  const configObj: Record<string, unknown> = {
    architectures: [architectureClass],
    model_type: modelType,
    archforge_sha256: computeArchSpecHash(spec),
    vocab_size: spec.vocab_size,
    max_position_embeddings: spec.max_seq_len,
    hidden_size: spec.d_model,
    intermediate_size: isMoe ? spec.expert_d_ff : spec.d_ff,
    num_hidden_layers: spec.n_layers,
    num_attention_heads: spec.n_heads,
    num_key_value_heads: spec.n_kv_heads,
    head_dim: spec.head_dim,
    hidden_act:
      spec.activation === 'swiglu'
        ? 'silu'
        : spec.activation === 'geglu'
        ? 'gelu_pytorch_tanh'
        : spec.activation,
    rms_norm_eps: 1e-6,
    tie_word_embeddings: spec.tie_embeddings,
    attention_bias: spec.attention_bias,
    mlp_bias: spec.mlp_bias,
    attention_dropout: spec.dropout,
    qk_layernorm: spec.qk_norm,
    use_parallel_residual: spec.parallel_attn_mlp,
    initializer_range:
      spec.init_strategy === 'scaled_residual'
        ? Number((0.02 / Math.sqrt(2 * spec.n_layers)).toFixed(6))
        : 0.02,
    torch_dtype: 'bfloat16',
    use_cache: true,
    bos_token_id: 1,
    eos_token_id: 2,
    pad_token_id: 0,
  };

  if (spec.pos_encoding === 'rope') {
    configObj.rope_theta = spec.rope_theta;
    if (spec.rope_scaling_type !== 'none') {
      configObj.rope_scaling = {
        rope_type: spec.rope_scaling_type,
        factor: spec.rope_scaling_factor,
      };
    }
  } else {
    configObj.position_embedding_type = spec.pos_encoding;
  }

  if (spec.attention_pattern !== 'full') {
    configObj.sliding_window = spec.sliding_window_size;
    configObj.layer_types = getLayerAttentionSchedule(spec);
  }
  if (spec.attention_sinks > 0) {
    configObj.attention_sink_tokens = spec.attention_sinks;
  }
  if (spec.attention_type === 'mla') {
    configObj.kv_lora_rank = spec.kv_lora_rank;
    configObj.q_lora_rank = spec.q_lora_rank;
    configObj.qk_rope_head_dim = spec.qk_rope_head_dim;
  }
  if (isMoe) {
    configObj.num_local_experts = spec.n_experts;
    configObj.num_experts_per_tok = spec.top_k;
    configObj.n_shared_experts = spec.n_shared_experts;
    configObj.router_aux_loss_coef = 0.01;
  }

  return JSON.stringify(configObj, null, 2);
}

export function emitHfTokenizerConfigJson(spec: ArchForgeSpec): string {
  return JSON.stringify(
    {
      tokenizer_class:
        spec.tokenizer.family === 'sentencepiece_bpe'
          ? 'SentencePieceTokenizer'
          : spec.tokenizer.family === 'tiktoken_o200k'
          ? 'TiktokenTokenizer'
          : 'PreTrainedTokenizerFast',
      archforge_tokenizer_family: spec.tokenizer.family,
      expected_vocab_size: spec.vocab_size,
      byte_fallback: spec.tokenizer.byte_fallback,
      bos_token: spec.tokenizer.bos_token,
      eos_token: spec.tokenizer.eos_token,
      pad_token: spec.tokenizer.pad_token,
      add_bos_token: spec.tokenizer.add_bos_token,
      model_max_length: spec.max_seq_len,
      note: 'Tokenizer contract stub — attach trained tokenizer.model / tokenizer.json artifact before inference.',
    },
    null,
    2
  );
}

/**
 * Emits a sharded safetensors weight layout (`shards.json`) with per-tensor shapes,
 * TP sharding axes, PP stage assignments, and shard file partitioning.
 */
export function emitShardsPlanJson(
  spec: ArchForgeSpec,
  hw: ArchForgeHardwareConstraints = DEFAULT_HW_CONSTRAINTS,
  maxShardGb = 4.5
): string {
  const breakdown = countArchForgeParams(spec);
  const maxShardBytes = maxShardGb * 1024 ** 3;
  const tp = Math.max(1, hw.tp);
  const pp = Math.max(1, hw.pp);
  const isGated = spec.activation === 'swiglu' || spec.activation === 'geglu';
  const isMoe = spec.n_experts > 1;
  const ffnWidth = isMoe ? spec.expert_d_ff : spec.d_ff;

  interface TensorEntry {
    name: string;
    shape: number[];
    dtype: 'BF16';
    bytes: number;
    tp_axis: 'row' | 'col' | 'replicated' | 'expert_ep';
    pp_stage: number;
  }

  const tensors: TensorEntry[] = [
    {
      name: 'model.embed_tokens.weight',
      shape: [spec.vocab_size, spec.d_model],
      dtype: 'BF16',
      bytes: spec.vocab_size * spec.d_model * 2,
      tp_axis: 'col',
      pp_stage: 0,
    },
  ];

  // Emit representative full schedule for layers 0..n_layers-1
  const layersPerStage = Math.max(1, Math.ceil(spec.n_layers / pp));
  for (let l = 0; l < spec.n_layers; l++) {
    const stage = Math.min(pp - 1, Math.floor(l / layersPerStage));
    const prefix = `model.layers.${l}`;
    if (spec.attention_type === 'mla') {
      tensors.push(
        {
          name: `${prefix}.self_attn.q_a_proj.weight`,
          shape: [spec.q_lora_rank, spec.d_model],
          dtype: 'BF16',
          bytes: spec.q_lora_rank * spec.d_model * 2,
          tp_axis: 'replicated',
          pp_stage: stage,
        },
        {
          name: `${prefix}.self_attn.kv_a_proj.weight`,
          shape: [spec.kv_lora_rank + spec.qk_rope_head_dim, spec.d_model],
          dtype: 'BF16',
          bytes: (spec.kv_lora_rank + spec.qk_rope_head_dim) * spec.d_model * 2,
          tp_axis: 'replicated',
          pp_stage: stage,
        },
        {
          name: `${prefix}.self_attn.o_proj.weight`,
          shape: [spec.d_model, spec.n_heads * spec.head_dim],
          dtype: 'BF16',
          bytes: spec.d_model * spec.n_heads * spec.head_dim * 2,
          tp_axis: 'row',
          pp_stage: stage,
        }
      );
    } else {
      tensors.push(
        {
          name: `${prefix}.self_attn.q_proj.weight`,
          shape: [spec.n_heads * spec.head_dim, spec.d_model],
          dtype: 'BF16',
          bytes: spec.n_heads * spec.head_dim * spec.d_model * 2,
          tp_axis: 'col',
          pp_stage: stage,
        },
        {
          name: `${prefix}.self_attn.k_proj.weight`,
          shape: [spec.n_kv_heads * spec.head_dim, spec.d_model],
          dtype: 'BF16',
          bytes: spec.n_kv_heads * spec.head_dim * spec.d_model * 2,
          tp_axis: 'col',
          pp_stage: stage,
        },
        {
          name: `${prefix}.self_attn.v_proj.weight`,
          shape: [spec.n_kv_heads * spec.head_dim, spec.d_model],
          dtype: 'BF16',
          bytes: spec.n_kv_heads * spec.head_dim * spec.d_model * 2,
          tp_axis: 'col',
          pp_stage: stage,
        },
        {
          name: `${prefix}.self_attn.o_proj.weight`,
          shape: [spec.d_model, spec.n_heads * spec.head_dim],
          dtype: 'BF16',
          bytes: spec.d_model * spec.n_heads * spec.head_dim * 2,
          tp_axis: 'row',
          pp_stage: stage,
        }
      );
    }

    if (isMoe) {
      tensors.push(
        {
          name: `${prefix}.mlp.router.weight`,
          shape: [spec.n_experts, spec.d_model],
          dtype: 'BF16',
          bytes: spec.n_experts * spec.d_model * 2,
          tp_axis: 'replicated',
          pp_stage: stage,
        },
        {
          name: `${prefix}.mlp.experts.w1_w3_w2`,
          shape: [spec.n_experts, isGated ? 3 : 2, ffnWidth, spec.d_model],
          dtype: 'BF16',
          bytes: spec.n_experts * (isGated ? 3 : 2) * ffnWidth * spec.d_model * 2,
          tp_axis: 'expert_ep',
          pp_stage: stage,
        }
      );
    } else {
      tensors.push({
        name: `${prefix}.mlp.weights`,
        shape: [isGated ? 3 : 2, ffnWidth, spec.d_model],
        dtype: 'BF16',
        bytes: (isGated ? 3 : 2) * ffnWidth * spec.d_model * 2,
        tp_axis: 'col',
        pp_stage: stage,
      });
    }
  }

  if (!spec.tie_embeddings) {
    tensors.push({
      name: 'lm_head.weight',
      shape: [spec.vocab_size, spec.d_model],
      dtype: 'BF16',
      bytes: spec.vocab_size * spec.d_model * 2,
      tp_axis: 'col',
      pp_stage: pp - 1,
    });
  }

  // Assign shards greedily up to maxShardBytes
  const shardFiles: Array<{ file: string; bytes: number; tensor_count: number }> = [];
  const weightMap: Record<string, { shard: string; shape: number[]; tp_axis: string; pp_stage: number }> = {};

  let currentShardIdx = 1;
  let currentBytes = 0;
  let currentCount = 0;
  const rawAssignments: Array<{ idx: number; t: TensorEntry }> = [];

  for (const t of tensors) {
    if (currentBytes + t.bytes > maxShardBytes && currentCount > 0) {
      shardFiles.push({
        file: `shard_${currentShardIdx}`,
        bytes: currentBytes,
        tensor_count: currentCount,
      });
      currentShardIdx += 1;
      currentBytes = 0;
      currentCount = 0;
    }
    rawAssignments.push({ idx: currentShardIdx, t });
    currentBytes += t.bytes;
    currentCount += 1;
  }
  if (currentCount > 0) {
    shardFiles.push({
      file: `shard_${currentShardIdx}`,
      bytes: currentBytes,
      tensor_count: currentCount,
    });
  }

  const totalShards = shardFiles.length;
  const pad5 = (n: number) => String(n).padStart(5, '0');
  const formatShardName = (idx: number) =>
    `model-${pad5(idx)}-of-${pad5(totalShards)}.safetensors`;

  for (const item of rawAssignments) {
    weightMap[item.t.name] = {
      shard: formatShardName(item.idx),
      shape: item.t.shape,
      tp_axis: item.t.tp_axis,
      pp_stage: item.t.pp_stage,
    };
  }

  return JSON.stringify(
    {
      schema: 'archforge-safetensors-plan/v1',
      archforge_sha256: computeArchSpecHash(spec),
      parallelism: { tp, pp, ep: hw.ep },
      metadata: {
        total_parameters: breakdown.total,
        total_bf16_bytes: breakdown.total * 2,
        max_shard_gb: maxShardGb,
        total_shards: totalShards,
      },
      shards: shardFiles.map((s, i) => ({
        file: formatShardName(i + 1),
        size_gb: Number((s.bytes / 1024 ** 3).toFixed(3)),
        tensor_count: s.tensor_count,
      })),
      weight_map_sample: Object.fromEntries(Object.entries(weightMap).slice(0, 24)),
      total_mapped_tensors: Object.keys(weightMap).length,
    },
    null,
    2
  );
}

export function emitArchForgeReportMd(spec: ArchForgeSpec): string {
  const b = countArchForgeParams(spec);
  const r = estimateArchForgeResources(spec);
  const v = validateArchForgeSpec(spec);
  const hash = computeArchSpecHash(spec);
  const gqaRatio = spec.n_heads / spec.n_kv_heads;

  return `# ArchForge v2 Specification Report — ${spec.name}

> **Honest Scope:** ArchForge emits validated architecture specs, HF/safetensors sharding plans, and runnable PyTorch model & training code. It does **not** supply pretrained weights, datasets, trained tokenizer vocabularies, or safety evaluation harnesses.

- **Canonical Spec SHA-256:** \`${hash}\`

## Architecture Summary

| Parameter | Value |
|---|---|
| Family Preset | \`${spec.family}\` |
| Total Parameters | **${b.total.toLocaleString()}** (${formatArchForgeParams(b.total)}) |
| Active Parameters / Token | **${b.active.toLocaleString()}** (${formatArchForgeParams(b.active)})${b.is_moe ? ` · Sparse MoE (${spec.n_experts} experts, top-${spec.top_k}, +${spec.n_shared_experts} shared)` : ' · Dense'} |
| Non-Embedding (Total / Active) | ${formatArchForgeParams(b.non_embedding)} / ${formatArchForgeParams(b.active_non_embedding)} |
| Attention Topology | \`${spec.attention_type.toUpperCase()}\` · Pattern \`${spec.attention_pattern}\`${spec.attention_pattern !== 'full' ? ` (window=${spec.sliding_window_size})` : ''}${spec.qk_norm ? ' · QK-Norm' : ''}${spec.parallel_attn_mlp ? ' · Parallel Attn+MLP' : ''} |
| Dimensions | \`d_model=${spec.d_model}\`, \`L=${spec.n_layers}\`, \`H=${spec.n_heads}\`, \`KV=${spec.n_kv_heads}\` (GQA ${gqaRatio}:1, \`hd=${spec.head_dim}\`), \`d_ff=${b.is_moe ? spec.expert_d_ff : spec.d_ff}\` |
| Positional Encoding | \`${spec.pos_encoding}\`${spec.pos_encoding === 'rope' ? ` (theta=${spec.rope_theta}, scaling=${spec.rope_scaling_type} x${spec.rope_scaling_factor})` : ''} |
| Initialization | \`${spec.init_strategy}\` |
| Tokenizer Contract | \`${spec.tokenizer.family}\` (vocab=${spec.vocab_size.toLocaleString()}, byte_fallback=${spec.tokenizer.byte_fallback}) |

## Analytical Resource Estimates

- **BF16 Weights:** ${r.bf16WeightGb.toFixed(2)} GiB
- **Full Fine-Tune (Mixed-Precision AdamW ~16 B/param):** ${r.fullFinetuneAdamGb.toFixed(2)} GiB
- **KV Cache (BF16, BS=1 @ ${spec.max_seq_len.toLocaleString()} ctx):** ${r.kvCacheBf16MaxCtxGb.toFixed(2)} GiB (saves **${r.kvCacheSavingsPct.toFixed(1)}%** vs full dense GQA baseline ${r.kvCacheDenseFullBaselineGb.toFixed(2)} GiB)
- **Training FLOPs / token (~6N_active_non_emb):** ${formatFlops(r.trainFlopsPerToken)}
- **Inference FLOPs / token (~2N_active_non_emb):** ${formatFlops(r.inferFlopsPerToken)}

## Validation Status

- **Valid:** \`${v.valid}\`
${v.warnings.length > 0 ? v.warnings.map((w) => `- **Warning:** ${w}`).join('\n') : '- No warnings.'}
`;
}

export function emitArchForgeModelPy(spec: ArchForgeSpec): string {
  const b = countArchForgeParams(spec);
  const isGated = spec.activation === 'swiglu' || spec.activation === 'geglu';
  const isMoe = spec.n_experts > 1;
  const pyTrue = (flag: boolean) => (flag ? 'True' : 'False');

  return `"""
Self-contained PyTorch TransformerLM generated by UMEP ArchForge v2.
Spec: ${spec.name} | SHA-256: ${computeArchSpecHash(spec).slice(0, 16)}
Total params: ${b.total.toLocaleString()} (${formatArchForgeParams(b.total)}) | Active params: ${b.active.toLocaleString()} (${formatArchForgeParams(b.active)})
"""
from __future__ import annotations

import json
import math
from dataclasses import dataclass
from pathlib import Path
import torch
import torch.nn as nn
import torch.nn.functional as F


@dataclass
class ArchConfig:
    name: str = "${spec.name}"
    vocab_size: int = ${spec.vocab_size}
    max_seq_len: int = ${spec.max_seq_len}
    d_model: int = ${spec.d_model}
    n_layers: int = ${spec.n_layers}
    n_heads: int = ${spec.n_heads}
    n_kv_heads: int = ${spec.n_kv_heads}
    head_dim: int = ${spec.head_dim}
    d_ff: int = ${spec.d_ff}
    norm: str = "${spec.norm}"
    pos_encoding: str = "${spec.pos_encoding}"
    rope_theta: float = ${spec.rope_theta}
    rope_scaling_type: str = "${spec.rope_scaling_type}"
    rope_scaling_factor: float = ${spec.rope_scaling_factor}
    activation: str = "${spec.activation}"
    tie_embeddings: bool = ${pyTrue(spec.tie_embeddings)}
    attention_bias: bool = ${pyTrue(spec.attention_bias)}
    mlp_bias: bool = ${pyTrue(spec.mlp_bias)}
    dropout: float = ${spec.dropout}
    attention_type: str = "${spec.attention_type}"
    attention_pattern: str = "${spec.attention_pattern}"
    sliding_window_size: int = ${spec.sliding_window_size}
    kv_lora_rank: int = ${spec.kv_lora_rank}
    q_lora_rank: int = ${spec.q_lora_rank}
    qk_rope_head_dim: int = ${spec.qk_rope_head_dim}
    qk_norm: bool = ${pyTrue(spec.qk_norm)}
    attention_sinks: int = ${spec.attention_sinks}
    parallel_attn_mlp: bool = ${pyTrue(spec.parallel_attn_mlp)}
    n_experts: int = ${spec.n_experts}
    top_k: int = ${spec.top_k}
    n_shared_experts: int = ${spec.n_shared_experts}
    expert_d_ff: int = ${spec.expert_d_ff}
    init_strategy: str = "${spec.init_strategy}"

    @classmethod
    def from_arch_json(cls, path: str | Path) -> "ArchConfig":
        raw = json.loads(Path(path).read_text())
        s = raw.get("spec", raw)
        valid = {k: v for k, v in s.items() if k in cls.__dataclass_fields__}
        return cls(**valid)


class RMSNorm(nn.Module):
    def __init__(self, dim: int, eps: float = 1e-6):
        super().__init__()
        self.eps = eps
        self.weight = nn.Parameter(torch.ones(dim))

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return x * x.pow(2).mean(dim=-1, keepdim=True).add(self.eps).rsqrt() * self.weight


def make_norm(dim: int, kind: str) -> nn.Module:
    return RMSNorm(dim) if kind == "rmsnorm" else nn.LayerNorm(dim)


def build_rope_cache(seq_len: int, head_dim: int, theta: float, scaling: str, factor: float, device):
    eff_theta = theta * (factor ** (head_dim / (head_dim - 2))) if scaling == "ntk" else theta
    inv_freq = 1.0 / (eff_theta ** (torch.arange(0, head_dim, 2, device=device).float() / head_dim))
    t = torch.arange(seq_len, device=device).float()
    if scaling == "linear" and factor > 1.0:
        t = t / factor
    freqs = torch.outer(t, inv_freq)
    return torch.cos(freqs), torch.sin(freqs)


def apply_rope(x: torch.Tensor, cos: torch.Tensor, sin: torch.Tensor) -> torch.Tensor:
    half = x.shape[-1] // 2
    x1, x2 = x[..., :half], x[..., half:]
    c = cos[: x.shape[2]].unsqueeze(0).unsqueeze(0)
    s = sin[: x.shape[2]].unsqueeze(0).unsqueeze(0)
    return torch.cat([x1 * c - x2 * s, x2 * c + x1 * s], dim=-1)


def build_alibi_bias(n_heads: int, seq_len: int, device) -> torch.Tensor:
    slopes = torch.tensor([2.0 ** (-8.0 * (i + 1) / n_heads) for i in range(n_heads)], device=device)
    pos = torch.arange(seq_len, device=device)
    rel = pos.unsqueeze(0) - pos.unsqueeze(1)
    bias = slopes.view(1, n_heads, 1, 1) * rel.clamp(max=0).float()
    return bias.masked_fill(rel > 0, float("-inf"))


class AttentionBlock(nn.Module):
    def __init__(self, cfg: ArchConfig, use_sliding_window: bool):
        super().__init__()
        self.cfg = cfg
        self.use_sliding_window = use_sliding_window
        self.n_heads = cfg.n_heads
        self.n_kv_heads = cfg.n_kv_heads
        self.head_dim = cfg.head_dim
        self.n_rep = cfg.n_heads // cfg.n_kv_heads
        self.qk_norm_q = RMSNorm(cfg.head_dim) if cfg.qk_norm else None
        self.qk_norm_k = RMSNorm(cfg.head_dim) if cfg.qk_norm else None

        if cfg.attention_type == "mla":
            self.q_a_proj = nn.Linear(cfg.d_model, cfg.q_lora_rank, bias=False)
            self.q_a_norm = RMSNorm(cfg.q_lora_rank)
            self.q_b_proj = nn.Linear(cfg.q_lora_rank, cfg.n_heads * (cfg.head_dim + cfg.qk_rope_head_dim), bias=False)
            self.kv_a_proj = nn.Linear(cfg.d_model, cfg.kv_lora_rank + cfg.qk_rope_head_dim, bias=False)
            self.kv_a_norm = RMSNorm(cfg.kv_lora_rank)
            self.kv_b_proj = nn.Linear(cfg.kv_lora_rank, cfg.n_heads * (2 * cfg.head_dim), bias=False)
            self.o_proj = nn.Linear(cfg.n_heads * cfg.head_dim, cfg.d_model, bias=False)
        else:
            self.q_proj = nn.Linear(cfg.d_model, cfg.n_heads * cfg.head_dim, bias=cfg.attention_bias)
            self.k_proj = nn.Linear(cfg.d_model, cfg.n_kv_heads * cfg.head_dim, bias=cfg.attention_bias)
            self.v_proj = nn.Linear(cfg.d_model, cfg.n_kv_heads * cfg.head_dim, bias=cfg.attention_bias)
            self.o_proj = nn.Linear(cfg.n_heads * cfg.head_dim, cfg.d_model, bias=cfg.attention_bias)

    def forward(self, x: torch.Tensor, cos=None, sin=None, alibi=None) -> torch.Tensor:
        B, T, _ = x.shape
        if self.cfg.attention_type == "mla":
            q_full = self.q_b_proj(self.q_a_norm(self.q_a_proj(x))).view(B, T, self.n_heads, -1).transpose(1, 2)
            q = q_full[..., : self.head_dim]
            kv_compressed = self.kv_a_proj(x)
            kv_latent = self.kv_a_norm(kv_compressed[..., : self.cfg.kv_lora_rank])
            kv = self.kv_b_proj(kv_latent).view(B, T, self.n_heads, 2, self.head_dim)
            k, v = kv[:, :, :, 0].transpose(1, 2), kv[:, :, :, 1].transpose(1, 2)
        else:
            q = self.q_proj(x).view(B, T, self.n_heads, self.head_dim).transpose(1, 2)
            k = self.k_proj(x).view(B, T, self.n_kv_heads, self.head_dim).transpose(1, 2)
            v = self.v_proj(x).view(B, T, self.n_kv_heads, self.head_dim).transpose(1, 2)
            if self.qk_norm_q is not None:
                q, k = self.qk_norm_q(q), self.qk_norm_k(k)
            if self.cfg.pos_encoding == "rope" and cos is not None:
                q, k = apply_rope(q, cos, sin), apply_rope(k, cos, sin)
            if self.n_rep > 1:
                k = k.repeat_interleave(self.n_rep, dim=1)
                v = v.repeat_interleave(self.n_rep, dim=1)

        attn_mask = alibi
        if self.use_sliding_window and T > self.cfg.sliding_window_size:
            idx = torch.arange(T, device=x.device)
            dist = idx.unsqueeze(1) - idx.unsqueeze(0)
            sw = (dist >= 0) & ((dist < self.cfg.sliding_window_size) | (idx.unsqueeze(0) < self.cfg.attention_sinks))
            sw_bias = torch.zeros(T, T, device=x.device, dtype=q.dtype).masked_fill(~sw, float("-inf"))
            attn_mask = sw_bias if attn_mask is None else attn_mask + sw_bias

        out = F.scaled_dot_product_attention(
            q, k, v,
            attn_mask=attn_mask,
            dropout_p=self.cfg.dropout if self.training else 0.0,
            is_causal=(attn_mask is None),
        )
        return self.o_proj(out.transpose(1, 2).contiguous().view(B, T, self.n_heads * self.head_dim))


class DenseMLP(nn.Module):
    def __init__(self, cfg: ArchConfig, hidden_dim: int):
        super().__init__()
        self.act = cfg.activation
        self.gated = cfg.activation in ("swiglu", "geglu")
        if self.gated:
            self.gate_proj = nn.Linear(cfg.d_model, hidden_dim, bias=cfg.mlp_bias)
        self.up_proj = nn.Linear(cfg.d_model, hidden_dim, bias=cfg.mlp_bias)
        self.down_proj = nn.Linear(hidden_dim, cfg.d_model, bias=cfg.mlp_bias)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        if self.act == "swiglu":
            return self.down_proj(F.silu(self.gate_proj(x)) * self.up_proj(x))
        if self.act == "geglu":
            return self.down_proj(F.gelu(self.gate_proj(x)) * self.up_proj(x))
        if self.act == "gelu":
            return self.down_proj(F.gelu(self.up_proj(x)))
        return self.down_proj(F.relu(self.up_proj(x)))


class SparseMoE(nn.Module):
    def __init__(self, cfg: ArchConfig):
        super().__init__()
        self.top_k = cfg.top_k
        self.router = nn.Linear(cfg.d_model, cfg.n_experts, bias=False)
        self.experts = nn.ModuleList([DenseMLP(cfg, cfg.expert_d_ff) for _ in range(cfg.n_experts)])
        self.shared = nn.ModuleList([DenseMLP(cfg, cfg.expert_d_ff) for _ in range(cfg.n_shared_experts)])

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        B, T, D = x.shape
        flat = x.view(-1, D)
        scores = F.softmax(self.router(flat), dim=-1)
        weights, indices = torch.topk(scores, self.top_k, dim=-1)
        weights = weights / weights.sum(dim=-1, keepdim=True).clamp(min=1e-6)
        out = torch.zeros_like(flat)
        for k in range(self.top_k):
            exp_idx = indices[:, k]
            w = weights[:, k].unsqueeze(-1)
            for e_id, expert in enumerate(self.experts):
                sel = exp_idx == e_id
                if sel.any():
                    out[sel] += w[sel] * expert(flat[sel])
        for shared_exp in self.shared:
            out = out + shared_exp(flat)
        return out.view(B, T, D)


class TransformerBlock(nn.Module):
    def __init__(self, cfg: ArchConfig, layer_idx: int):
        super().__init__()
        self.parallel = cfg.parallel_attn_mlp
        use_sw = (
            cfg.attention_pattern == "sliding_window"
            or (cfg.attention_pattern == "hybrid_alternating" and layer_idx % 2 == 0)
            or (cfg.attention_pattern == "hybrid_5_1" and (layer_idx + 1) % 6 != 0)
        )
        self.norm1 = make_norm(cfg.d_model, cfg.norm)
        self.attn = AttentionBlock(cfg, use_sliding_window=use_sw)
        self.norm2 = None if self.parallel else make_norm(cfg.d_model, cfg.norm)
        self.mlp = SparseMoE(cfg) if cfg.n_experts > 1 else DenseMLP(cfg, cfg.d_ff)
        self.drop = nn.Dropout(cfg.dropout)

    def forward(self, x: torch.Tensor, cos=None, sin=None, alibi=None) -> torch.Tensor:
        if self.parallel:
            h = self.norm1(x)
            return x + self.drop(self.attn(h, cos=cos, sin=sin, alibi=alibi)) + self.drop(self.mlp(h))
        x = x + self.drop(self.attn(self.norm1(x), cos=cos, sin=sin, alibi=alibi))
        x = x + self.drop(self.mlp(self.norm2(x)))
        return x


class TransformerLM(nn.Module):
    def __init__(self, cfg: ArchConfig):
        super().__init__()
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab_size, cfg.d_model)
        self.pos_emb = nn.Embedding(cfg.max_seq_len, cfg.d_model) if cfg.pos_encoding == "learned" else None
        self.layers = nn.ModuleList([TransformerBlock(cfg, i) for i in range(cfg.n_layers)])
        self.norm_f = make_norm(cfg.d_model, cfg.norm)
        self.lm_head = nn.Linear(cfg.d_model, cfg.vocab_size, bias=False)
        if cfg.tie_embeddings:
            self.lm_head.weight = self.tok_emb.weight
        self.apply(self._init_weights)

    def _init_weights(self, module: nn.Module):
        if isinstance(module, (nn.Linear, nn.Embedding)):
            std = 0.02
            if self.cfg.init_strategy == "mup_width":
                std = 1.0 / math.sqrt(self.cfg.d_model)
            nn.init.normal_(module.weight, mean=0.0, std=std)
            if isinstance(module, nn.Linear) and module.bias is not None:
                nn.init.zeros_(module.bias)
        if self.cfg.init_strategy == "scaled_residual":
            res_std = 0.02 / math.sqrt(2.0 * self.cfg.n_layers)
            for name, param in module.named_parameters(recurse=False):
                if name == "weight" and any(k in str(type(module)).lower() for k in ("o_proj", "down_proj")):
                    nn.init.normal_(param, mean=0.0, std=res_std)

    def forward(self, input_ids: torch.Tensor) -> torch.Tensor:
        B, T = input_ids.shape
        x = self.tok_emb(input_ids)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(T, device=input_ids.device).unsqueeze(0))
        cos = sin = alibi = None
        if self.cfg.pos_encoding == "rope":
            cos, sin = build_rope_cache(
                T, self.cfg.head_dim, self.cfg.rope_theta,
                self.cfg.rope_scaling_type, self.cfg.rope_scaling_factor, input_ids.device
            )
        elif self.cfg.pos_encoding == "alibi":
            alibi = build_alibi_bias(self.cfg.n_heads, T, input_ids.device)
        for layer in self.layers:
            x = layer(x, cos=cos, sin=sin, alibi=alibi)
        return self.lm_head(self.norm_f(x))


if __name__ == "__main__":
    cfg = ArchConfig()
    with torch.device("meta"):
        model = TransformerLM(cfg)
    counted = sum(p.numel() for p in model.parameters())
    print(f"[{cfg.name}] Mode: ${isMoe ? 'SparseMoE' : 'Dense'} | PyTorch total params: {counted:,} (expected: ${b.total.toLocaleString()})")
    assert counted == ${b.total}, f"Param count mismatch: {counted} != ${b.total}"
`;
}

/**
 * Composed train.py that directly consumes `arch.json` from ArchForge and supports
 * gradient checkpointing, cosine schedule, teacher distillation, and checkpoint saving.
 */
export function emitComposedTrainPy(
  spec: ArchForgeSpec,
  distillAlpha = 0.5,
  distillTemp = 2.0
): string {
  return `"""
Composed ArchForge + LLM-Forge Trainer: directly consumes arch.json to instantiate TransformerLM.
Usage:
  python train.py --arch arch.json --data corpus.txt --steps 1000 --grad-checkpoint
"""
from __future__ import annotations

import argparse
import math
from pathlib import Path
import torch
import torch.nn.functional as F
from torch.utils.checkpoint import checkpoint

from model import ArchConfig, TransformerLM
from llmforge.tokenizer import CharTokenizer
from llmforge.distill import distill_step


def cosine_lr(step: int, total_steps: int, base_lr: float, warmup: int = 50) -> float:
    if step < warmup:
        return base_lr * (step + 1) / max(1, warmup)
    progress = (step - warmup) / max(1, total_steps - warmup)
    return base_lr * (0.1 + 0.45 * (1.0 + math.cos(math.pi * progress)))


def main():
    p = argparse.ArgumentParser(description="Train TransformerLM directly from ArchForge arch.json")
    p.add_argument("--arch", type=str, default="arch.json", help="Path to ArchForge arch.json")
    p.add_argument("--data", type=str, required=True, help="Plain-text UTF-8/ASCII training file")
    p.add_argument("--steps", type=int, default=500)
    p.add_argument("--batch-size", type=int, default=4)
    p.add_argument("--seq-len", type=int, default=${Math.min(512, spec.max_seq_len)})
    p.add_argument("--lr", type=float, default=3e-4)
    p.add_argument("--grad-checkpoint", action="store_true")
    p.add_argument("--teacher-ckpt", type=str, default="", help="Optional teacher checkpoint for KD")
    p.add_argument("--alpha", type=float, default=${distillAlpha.toFixed(2)})
    p.add_argument("--temperature", type=float, default=${distillTemp.toFixed(2)})
    p.add_argument("--out", type=str, default="checkpoint.pt")
    args = p.parse_args()

    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    cfg = ArchConfig.from_arch_json(args.arch)
    model = TransformerLM(cfg).to(device)
    print(f"Loaded {cfg.name} from {args.arch} on {device} | params={sum(p.numel() for p in model.parameters()):,}")

    teacher = None
    if args.teacher_ckpt:
        t_ckpt = torch.load(args.teacher_ckpt, map_location=device)
        teacher = TransformerLM(ArchConfig(**t_ckpt["config"])).to(device)
        teacher.load_state_dict(t_ckpt["state_dict"])
        teacher.eval()

    tok = CharTokenizer(vocab_size=cfg.vocab_size)
    ids = torch.tensor(tok.encode(Path(args.data).read_text(encoding="utf-8"), english_only=True), dtype=torch.long)
    assert len(ids) > args.seq_len + 1, "Dataset shorter than seq_len + 1"

    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.1, betas=(0.9, 0.95))
    model.train()

    for step in range(args.steps):
        lr = cosine_lr(step, args.steps, args.lr)
        for pg in opt.param_groups:
            pg["lr"] = lr

        starts = torch.randint(0, len(ids) - args.seq_len - 1, (args.batch_size,))
        x = torch.stack([ids[i : i + args.seq_len] for i in starts]).to(device)
        y = torch.stack([ids[i + 1 : i + 1 + args.seq_len] for i in starts]).to(device)

        opt.zero_grad(set_to_none=True)
        if teacher is not None:
            loss = distill_step(model, teacher, x, y, alpha=args.alpha, temperature=args.temperature)
        else:
            logits = checkpoint(model, x, use_reentrant=False) if args.grad_checkpoint else model(x)
            loss = F.cross_entropy(logits.view(-1, cfg.vocab_size), y.view(-1))
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()

        if step % 25 == 0 or step == args.steps - 1:
            print(f"step={step:04d} lr={lr:.2e} loss={loss.item():.4f}")

    torch.save({"config": cfg.__dict__, "state_dict": model.state_dict()}, args.out)
    print(f"Saved checkpoint -> {args.out}")


if __name__ == "__main__":
    main()
`;
}

export function emitLlmForgeBundle(
  spec: ArchForgeSpec,
  distillAlpha = 0.5,
  distillTemp = 2.0,
  hw: ArchForgeHardwareConstraints = DEFAULT_HW_CONSTRAINTS
): ForgeEmittedFile[] {
  const tokenizerPy = `class CharTokenizer:
    """Byte/ASCII character tokenizer with heuristic English ASCII filter."""

    def __init__(self, vocab_size: int = 256):
        self.vocab_size = vocab_size

    @staticmethod
    def filter_english(text: str) -> str:
        # Simple heuristic: keep printable ASCII + newline/tab.
        # Not a true language detector; replace with fastText/lingua for production.
        return "".join(c for c in text if (32 <= ord(c) <= 126) or c in "\\n\\t")

    def encode(self, text: str, english_only: bool = True) -> list[int]:
        if english_only:
            text = self.filter_english(text)
        return [min(ord(c), self.vocab_size - 1) for c in text]

    def decode(self, ids: list[int]) -> str:
        return "".join(chr(i) for i in ids if 0 <= i < 256)
`;

  const opsPy = `import torch
import torch.nn as nn


@torch.no_grad()
def prune_heads(model: nn.Module, fraction: float = 0.25) -> None:
    """Zero out the lowest-L2-norm fraction of attention heads per layer (keeps >= 1 head)."""
    for blk in model.blocks:
        n_heads = blk.attn.n_heads
        head_dim = blk.attn.head_dim
        w = blk.attn.proj.weight.view(model.cfg.d_model, n_heads, head_dim)
        scores = w.norm(dim=(0, 2))
        keep = max(1, int(n_heads * (1.0 - fraction)))
        topk = torch.topk(scores, k=keep).indices
        mask = torch.zeros(n_heads, device=w.device)
        mask[topk] = 1.0
        blk.attn.head_mask.copy_(mask)


@torch.no_grad()
def prune_mlp(model: nn.Module, fraction: float = 0.25) -> None:
    """Zero out the lowest-L2-norm fraction of MLP neurons per layer (keeps >= 1 neuron)."""
    for blk in model.blocks:
        scores = blk.mlp.fc1.weight.norm(dim=1) * blk.mlp.fc2.weight.norm(dim=0)
        d_ff = scores.numel()
        keep = max(1, int(d_ff * (1.0 - fraction)))
        topk = torch.topk(scores, k=keep).indices
        mask = torch.zeros(d_ff, device=scores.device)
        mask[topk] = 1.0
        blk.mlp.neuron_mask.copy_(mask)


@torch.no_grad()
def restore_pruned(model: nn.Module) -> None:
    """Restore all structured head and neuron masks to 1.0."""
    for blk in model.blocks:
        blk.attn.head_mask.fill_(1.0)
        blk.mlp.neuron_mask.fill_(1.0)


@torch.no_grad()
def grow_layers(model: nn.Module, block_cls, extra_layers: int = 1) -> None:
    """Append near-identity Transformer blocks to grow depth without breaking existing weights."""
    device = next(model.parameters()).device
    for _ in range(extra_layers):
        blk = block_cls(model.cfg).to(device)
        blk.attn.proj.weight.zero_()
        blk.mlp.fc2.weight.zero_()
        model.blocks.append(blk)
    model.cfg.n_layers = len(model.blocks)
`;

  const distillPy = `import torch
import torch.nn.functional as F


def distill_step(
    student,
    teacher,
    x: torch.Tensor,
    y: torch.Tensor,
    alpha: float = ${distillAlpha.toFixed(2)},
    temperature: float = ${distillTemp.toFixed(2)},
) -> torch.Tensor:
    """Teacher -> student logit distillation combining CE with T^2-scaled KL divergence."""
    s_logits = student(x)
    ce = F.cross_entropy(s_logits.view(-1, s_logits.size(-1)), y.view(-1))
    with torch.no_grad():
        t_logits = teacher(x)
    t_probs = F.softmax(t_logits / temperature, dim=-1)
    s_log_probs = F.log_softmax(s_logits / temperature, dim=-1)
    kl = F.kl_div(s_log_probs, t_probs, reduction="batchmean") * (temperature ** 2)
    return (1.0 - alpha) * ce + alpha * kl
`;

  const appPy = `from fastapi import FastAPI
from pydantic import BaseModel
import torch
from model import ArchConfig, TransformerLM
from llmforge.tokenizer import CharTokenizer

app = FastAPI(title="ArchForge + LLM-Forge Local Inference Scaffold")
tokenizer = CharTokenizer()
ckpt = torch.load("checkpoint.pt", map_location="cpu")
cfg = ArchConfig(**ckpt["config"])
model = TransformerLM(cfg)
model.load_state_dict(ckpt["state_dict"])
model.eval()


class GenerateRequest(BaseModel):
    prompt: str
    max_new_tokens: int = 64
    temperature: float = 0.8


@app.get("/health")
def health():
    return {
        "status": "ok",
        "name": cfg.name,
        "layers": cfg.n_layers,
        "d_model": cfg.d_model,
        "n_experts": cfg.n_experts,
    }


@app.post("/generate")
@torch.no_grad()
def generate(req: GenerateRequest):
    ids = tokenizer.encode(req.prompt, english_only=True) or [32]
    x = torch.tensor([ids[-cfg.max_seq_len :]], dtype=torch.long)
    for _ in range(req.max_new_tokens):
        logits = model(x[:, -cfg.max_seq_len :])[:, -1, :] / max(req.temperature, 1e-5)
        probs = torch.softmax(logits, dim=-1)
        nxt = torch.multinomial(probs, num_samples=1)
        x = torch.cat([x, nxt], dim=1)
    return {"text": tokenizer.decode(x[0].tolist())}
`;

  return [
    {
      id: 'arch-json',
      path: 'arch.json',
      suite: 'ArchForge',
      language: 'json',
      description: 'Canonical ArchForge v2 spec with reproducibility SHA-256, MoE/MLA breakdown, and layer schedule.',
      content: emitArchJson(spec),
    },
    {
      id: 'arch-model-py',
      path: 'model.py',
      suite: 'ArchForge',
      language: 'python',
      description: 'Standalone PyTorch TransformerLM supporting GQA, MLA, Sliding-Window, ALiBi, RoPE scaling, QK-Norm, Parallel blocks & Sparse MoE.',
      content: emitArchForgeModelPy(spec),
    },
    {
      id: 'composed-train-py',
      path: 'train.py',
      suite: 'ArchForge',
      language: 'python',
      description: 'Composed trainer that directly loads arch.json, instantiates TransformerLM, and supports grad-checkpointing & KD.',
      content: emitComposedTrainPy(spec, distillAlpha, distillTemp),
    },
    {
      id: 'arch-report-md',
      path: 'report.md',
      suite: 'ArchForge',
      language: 'markdown',
      description: 'Full engineering dossier with canonical SHA-256, active/total param accounting, and KV savings.',
      content: emitArchForgeReportMd(spec),
    },
    {
      id: 'hf-config-json',
      path: 'hf/config.json',
      suite: 'HF & Sharding',
      language: 'json',
      description: 'Hugging Face transformers / vLLM compatible config.json for zero-translation loading.',
      content: emitHfConfigJson(spec),
    },
    {
      id: 'hf-tokenizer-json',
      path: 'hf/tokenizer_config.json',
      suite: 'HF & Sharding',
      language: 'json',
      description: 'Tokenizer contract stub declaring expected family, vocab size, byte fallback, and special tokens.',
      content: emitHfTokenizerConfigJson(spec),
    },
    {
      id: 'shards-plan-json',
      path: 'shards.json',
      suite: 'HF & Sharding',
      language: 'json',
      description: 'Sharded safetensors weight layout with per-tensor shapes, TP/EP axes, and PP stage assignments.',
      content: emitShardsPlanJson(spec, hw),
    },
    {
      id: 'forge-ops-py',
      path: 'llmforge/ops.py',
      suite: 'LLM-Forge',
      language: 'python',
      description: 'Structured head pruning, MLP neuron pruning, mask restoration, and near-identity layer growth.',
      content: opsPy,
    },
    {
      id: 'forge-distill-py',
      path: 'llmforge/distill.py',
      suite: 'LLM-Forge',
      language: 'python',
      description: 'Teacher-to-student KL + CE distillation step pre-configured with your alpha and temperature.',
      content: distillPy,
    },
    {
      id: 'forge-tokenizer-py',
      path: 'llmforge/tokenizer.py',
      suite: 'LLM-Forge',
      language: 'python',
      description: 'CharTokenizer with printable ASCII English-only filter heuristic.',
      content: tokenizerPy,
    },
    {
      id: 'forge-app-py',
      path: 'app.py',
      suite: 'LLM-Forge',
      language: 'python',
      description: 'FastAPI local inference scaffold (/health and /generate) loading composed TransformerLM checkpoints.',
      content: appPy,
    },
  ];
}
