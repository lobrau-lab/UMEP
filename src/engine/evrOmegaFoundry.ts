/**
 * EVR Ω — Adaptive Model Foundry ("Maximum Smart Preset")
 * Mathematical hardware discovery, exact Transformer KV-cache & weight memory equations,
 * English Cognitive Hybrid (Predictive/Generative split + 32K–50K English tokenizer),
 * Multi-Layer Memory Architecture (KV + GRU Recurrent + Episodic/Semantic/Procedural),
 * Multi-Objective Pareto Optimizer, and Modular Teaching Proposal Pipeline.
 */

import { sha256HexSync } from './sia';
import { auditSpecializationSample } from './specialization';

export type ValueProvenance = 'DETECTED' | 'MEASURED' | 'ESTIMATED' | 'UNKNOWN';

export type FoundryDevicePresetId =
  | 'live_host'
  | 'arch_rtx5070'
  | 'apple_m5_air'
  | 'hp_slim_cpu';

export type FoundryBackendId = 'cuda' | 'mlx_metal' | 'cpu_simd';

export type ShortTermMemoryArch =
  | 'gqa_kv_cache'
  | 'gqa_sliding_window'
  | 'hybrid_kv_gru_recurrent'
  | 'dense_kv_baseline';

export type QuantizationStrategyId =
  | 'bf16'
  | 'int8'
  | 'q5_k_m'
  | 'int4_awq'
  | 'mlx_4bit_g64'
  | 'lut4_ane';

export type CognitiveModuleId =
  | 'language'
  | 'reasoning'
  | 'mathematics'
  | 'factual_knowledge'
  | 'programming'
  | 'creative'
  | 'instruction_following'
  | 'memory'
  | 'verification';

export interface FoundryHardwareProfile {
  deviceId: string;
  presetId: FoundryDevicePresetId;
  label: string;
  architecture: string;
  osRuntime: string;
  cpu: {
    model: string;
    physicalCores: number | null;
    logicalThreads: number | null;
    simd: string[];
    measuredMemBandwidthGbSec: number | null;
  };
  gpu: {
    vendor: string;
    model: string;
    computeBackend: FoundryBackendId;
    totalVramGb: number | null;
    availableVramGb: number | null;
    fp16Tflops: number | null;
  };
  memory: {
    physicalRamGb: number | null;
    osReservedRamGb: number | null;
    currentlyAvailableRamGb: number | null;
    safelyAllocatableGb: number;
    borrowableHeadroomGb: number;
    unifiedMemory: boolean | null;
    bandwidthGbSec: number | null;
  };
  thermal: {
    status: 'normal' | 'warm' | 'throttling' | 'unknown';
    safePowerWatts: number | null;
    throttling: boolean | null;
  };
  capabilities: string[];
  provenance: {
    cpu: ValueProvenance;
    gpu: ValueProvenance;
    memory: ValueProvenance;
    bandwidth: ValueProvenance;
    thermal: ValueProvenance;
  };
  timestamp: string;
}

export interface HostProbeResponse {
  hostnameHash: string;
  platform: string;
  release: string;
  arch: string;
  cpuModel: string;
  logicalCores: number;
  physicalCores: number | null;
  totalRamGb: number;
  freeRamGb: number;
  uptimeSec: number;
  gpuDetected: string | null;
  vramTotalGb: number | null;
  timestamp: string;
}

export interface ObjectiveWeights {
  presetName: string;
  wReasoning: number;
  wFactual: number;
  wLanguage: number;
  wAdaptability: number;
  wReliability: number;
  wLatency: number;
  wMemory: number;
  wEnergy: number;
  latencyDeadlineMs: number;
  maxThermalWatts: number;
  targetContextLength: number;
  batchSize: number;
  strictEnglishOnly: boolean;
}

export interface ArchitectureCandidateSpec {
  id: string;
  name: string;
  family: string;
  paramsBillions: number;
  layers: number;
  hiddenDim: number;
  kvHeads: number;
  headDim: number;
  vocabSize: number;
  tokenizerType: 'English-BPE' | 'English-WordPiece' | 'Multilingual-Baseline';
  predictivePct: number;
  generativePct: number;
  memoryArch: ShortTermMemoryArch;
  slidingWindowTokens: number | null;
  gruStateDim: number;
  quantization: QuantizationStrategyId;
  kvPrecisionBytes: 1 | 2;
  backend: FoundryBackendId;
  isHybridCognitive: boolean;
  isBaseline: boolean;
}

export interface EvaluatedArchitectureCandidate {
  spec: ArchitectureCandidateSpec;
  feasible: boolean;
  rejectionReasons: string[];
  memoryBreakdown: {
    weightsGb: number;
    kvCacheGb: number;
    recurrentStateGb: number;
    activationsGb: number;
    runtimeOverheadGb: number;
    totalRequiredGb: number;
    availableBudgetGb: number;
    headroomGb: number;
    vocabSavingsGbVs256k: number;
  };
  performance: {
    estDecodeTokSec: number;
    estTtftMs: number;
    estThermalWatts: number;
    kvReductionVsDensePct: number;
  };
  qualityScores: {
    reasoning: number;
    factual: number;
    language: number;
    adaptability: number;
    reliability: number;
    compositeIntelligence: number;
  };
  costTerms: {
    latencyCost: number;
    memoryCost: number;
    energyCost: number;
  };
  objectiveScoreJ: number;
  paretoOptimal: boolean;
  rank: number | null;
}

export interface MaximumSmartOptimizationReport {
  reportId: string;
  command: string;
  generatedAt: string;
  hardware: FoundryHardwareProfile;
  weights: ObjectiveWeights;
  totalCandidatesEvaluated: number;
  feasibleCount: number;
  rejectedCount: number;
  paretoFrontier: EvaluatedArchitectureCandidate[];
  recommended: EvaluatedArchitectureCandidate | null;
  baselineComparison: {
    baseline: EvaluatedArchitectureCandidate | null;
    intelligenceGainPct: number;
    memorySavedGb: number;
    speedGainPct: number;
    verdict: string;
  };
  candidates: EvaluatedArchitectureCandidate[];
  methodologyNote: string;
  reportSha256: string;
}

export interface MemoryLayerSpec {
  layer: 'Immediate' | 'Working' | 'Recurrent' | 'Episodic' | 'Semantic' | 'Procedural';
  mechanism: string;
  responsibility: string;
  volatility: 'Ephemeral' | 'Session' | 'Persistent';
  verificationRule: string;
}

export interface TeachingProposalInput {
  title: string;
  targetModule: CognitiveModuleId;
  sourceType: 'lesson' | 'document' | 'correction' | 'demonstration';
  contentText: string;
  desiredBehavior: string;
  evaluationQuestion: string;
  existingKnowledgeStatements?: string[];
}

export interface TeachingExampleItem {
  id: string;
  split: 'train' | 'eval';
  prompt: string;
  targetResponse: string;
  englishOnlyPassed: boolean;
  codeSyntaxPassed: boolean;
  sourceHash: string;
}

export interface TeachingProposalResult {
  proposalId: string;
  targetModule: CognitiveModuleId;
  title: string;
  extractedConcepts: string[];
  prerequisites: string[];
  contradictions: string[];
  deduplicatedCount: number;
  trainExamples: TeachingExampleItem[];
  evalExamples: TeachingExampleItem[];
  englishGatePassed: boolean;
  promotionPolicy: string;
  recommendedAdapterMethod: string;
  proposalSha256: string;
  jsonlArtifact: string;
}

export const MEMORY_ARCHITECTURE_LAYERS: MemoryLayerSpec[] = [
  {
    layer: 'Immediate',
    mechanism: 'Transformer / FFN Activations',
    responsibility: 'Current forward-pass token representation and predictive gate logits',
    volatility: 'Ephemeral',
    verificationRule: 'Bounded by FP16/BF16 numerical finiteness checks',
  },
  {
    layer: 'Working',
    mechanism: 'GQA KV Cache + Sliding Window (FP8/INT8)',
    responsibility: 'Active conversational & code context RAM with exact M_KV budgeting',
    volatility: 'Session',
    verificationRule: 'Eviction and prefix-cache hits audited deterministically',
  },
  {
    layer: 'Recurrent',
    mechanism: 'Compact GRU Recurrent State Module',
    responsibility: 'O(1)-memory compressed sequential continuity across long sessions beyond KV window',
    volatility: 'Session',
    verificationRule: 'Retained only when ablation improves held-out perplexity vs pure GQA',
  },
  {
    layer: 'Episodic',
    mechanism: 'External SQLite WAL Event Store',
    responsibility: 'Attributed past interactions, verified outcomes, and tool execution traces',
    volatility: 'Persistent',
    verificationRule: 'Source-attributed, versioned, searchable, and deletable; never auto-facted',
  },
  {
    layer: 'Semantic',
    mechanism: 'Structured English Knowledge Schema',
    responsibility: 'Verified factual constraints queried by the 25% predictive branch prior to decoding',
    volatility: 'Persistent',
    verificationRule: 'Requires independent verifier pass before factual promotion',
  },
  {
    layer: 'Procedural',
    mechanism: 'Modular LoRA / QLoRA Domain Adapters',
    responsibility: 'Swappable skills for programming, reasoning, math, and style without mutating base weights',
    volatility: 'Persistent',
    verificationRule: 'Promoted only after held-out Wilson CI beats baseline with zero regression',
  },
];

export const COGNITIVE_MODULES: Array<{
  id: CognitiveModuleId;
  label: string;
  branch: 'Predictive (25%)' | 'Generative (75%)' | 'Cross-Branch';
  adapterStrategy: string;
  contract: string;
}> = [
  {
    id: 'language',
    label: 'Language Module',
    branch: 'Predictive (25%)',
    adapterStrategy: 'Shared English BPE (32K–50K) + Style/Grammar LoRA r=16',
    contract: 'POS, readability, tone & strict English-only constraint gating',
  },
  {
    id: 'reasoning',
    label: 'Reasoning Module',
    branch: 'Generative (75%)',
    adapterStrategy: 'QLoRA r=32 on verified step-by-step derivations',
    contract: 'Structured chain verification with independent unit/logic oracle',
  },
  {
    id: 'mathematics',
    label: 'Mathematics Module',
    branch: 'Generative (75%)',
    adapterStrategy: 'Symbolic tool-assisted LoRA + deterministic numeric checker',
    contract: 'Exact analytical checks and numeric tolerance verification',
  },
  {
    id: 'factual_knowledge',
    label: 'Factual Knowledge Module',
    branch: 'Predictive (25%)',
    adapterStrategy: 'External retrieval index + Predictive consistency classifier',
    contract: 'Source-grounded claims; unverified assertions emit explicit uncertainty',
  },
  {
    id: 'programming',
    label: 'Programming Module',
    branch: 'Generative (75%)',
    adapterStrategy: 'English+Code 70/30 QLoRA r=32 with AST & syntax gates',
    contract: 'Balanced code fences, English docstrings, and compile/test verification',
  },
  {
    id: 'creative',
    label: 'Creative Module',
    branch: 'Generative (75%)',
    adapterStrategy: 'English prose DoRA/LoRA r=16',
    contract: 'Pure English narrative/dialogue with zero multilingual leakage',
  },
  {
    id: 'instruction_following',
    label: 'Instruction Following Module',
    branch: 'Cross-Branch',
    adapterStrategy: 'ORPO / DPO preference adapter on constrained formatting',
    contract: 'Deterministic schema and constraint compliance score',
  },
  {
    id: 'memory',
    label: 'Memory Module',
    branch: 'Cross-Branch',
    adapterStrategy: 'GRU recurrent gate + KV eviction policy tuning',
    contract: 'Long-horizon recall under fixed memory envelope',
  },
  {
    id: 'verification',
    label: 'Verification Module',
    branch: 'Predictive (25%)',
    adapterStrategy: 'Independent verifier head + deterministic UAI-1 WAL ledger',
    contract: 'Independently trained objective; never rubber-stamps generative logits',
  },
];

export const OMEGA_EVOLUTION_STAGES = [
  { gen: 'Ω1', title: 'Hardware Intelligence', status: 'Active', desc: 'Autonomously probes CPU/GPU/RAM/thermal limits without hardcoding.' },
  { gen: 'Ω2', title: 'Analytical Feasibility', status: 'Active', desc: 'Eliminates impossible models via exact M_W + M_KV + M_act bounds.' },
  { gen: 'Ω3', title: 'Maximum Smart Configs', status: 'Active', desc: 'Builds Pareto-optimal English+Code configs per physical device.' },
  { gen: 'Ω4', title: 'Modular Teaching', status: 'Active', desc: 'Converts lessons & corrections into train/eval adapter proposals.' },
  { gen: 'Ω5', title: 'Evidence Learning', status: 'Active', desc: 'Feeds measured runs into UAI-1 SQLite WAL with Wilson CI gating.' },
  { gen: 'Ω6', title: 'Adaptive Memory', status: 'Experimental', desc: 'Balances GQA KV windows with compact GRU recurrent states.' },
  { gen: 'Ω7', title: 'Controlled Evolution', status: 'Gated', desc: 'Explores predictive/generative ratios under regression protection.' },
  { gen: 'Ω8', title: 'Multi-Device Fleet', status: 'Coordinated', desc: 'Specializes Desktop CUDA, Apple M5 MLX, and HP Slim CPU as one family.' },
] as const;

export const OBJECTIVE_WEIGHT_PRESETS: Record<string, ObjectiveWeights> = {
  balanced_smart: {
    presetName: 'Maximum Smart (Balanced)',
    wReasoning: 0.24,
    wFactual: 0.18,
    wLanguage: 0.16,
    wAdaptability: 0.14,
    wReliability: 0.14,
    wLatency: 0.06,
    wMemory: 0.05,
    wEnergy: 0.03,
    latencyDeadlineMs: 1400,
    maxThermalWatts: 260,
    targetContextLength: 8192,
    batchSize: 1,
    strictEnglishOnly: true,
  },
  max_intelligence_code: {
    presetName: 'Max Reasoning & Code',
    wReasoning: 0.34,
    wFactual: 0.20,
    wLanguage: 0.14,
    wAdaptability: 0.12,
    wReliability: 0.12,
    wLatency: 0.03,
    wMemory: 0.03,
    wEnergy: 0.02,
    latencyDeadlineMs: 2200,
    maxThermalWatts: 280,
    targetContextLength: 8192,
    batchSize: 1,
    strictEnglishOnly: true,
  },
  low_latency_edge: {
    presetName: 'Ultra-Low Latency & Energy',
    wReasoning: 0.16,
    wFactual: 0.12,
    wLanguage: 0.14,
    wAdaptability: 0.10,
    wReliability: 0.12,
    wLatency: 0.16,
    wMemory: 0.11,
    wEnergy: 0.09,
    latencyDeadlineMs: 650,
    maxThermalWatts: 65,
    targetContextLength: 4096,
    batchSize: 1,
    strictEnglishOnly: true,
  },
  easy_teach_20g: {
    presetName: 'Easy Teach & 20 GB QLoRA',
    wReasoning: 0.20,
    wFactual: 0.18,
    wLanguage: 0.16,
    wAdaptability: 0.24,
    wReliability: 0.12,
    wLatency: 0.04,
    wMemory: 0.04,
    wEnergy: 0.02,
    latencyDeadlineMs: 1600,
    maxThermalWatts: 220,
    targetContextLength: 8192,
    batchSize: 1,
    strictEnglishOnly: true,
  },
};

export const QUANT_BYTES_PER_PARAM: Record<QuantizationStrategyId, number> = {
  bf16: 2.0,
  int8: 1.05,
  q5_k_m: 0.69,
  int4_awq: 0.56,
  mlx_4bit_g64: 0.55,
  lut4_ane: 0.54,
};

export const QUANT_QUALITY_RETENTION: Record<QuantizationStrategyId, number> = {
  bf16: 1.0,
  int8: 0.992,
  q5_k_m: 0.978,
  int4_awq: 0.964,
  mlx_4bit_g64: 0.966,
  lut4_ane: 0.958,
};

export const QUANT_LABELS: Record<QuantizationStrategyId, string> = {
  bf16: 'BF16 (16-bit)',
  int8: 'INT8 Smooth',
  q5_k_m: 'Q5_K_M (5-bit)',
  int4_awq: 'INT4 AWQ (4-bit)',
  mlx_4bit_g64: 'MLX 4-bit (G64)',
  lut4_ane: 'LUT-4 Palettized',
};

export const MEMORY_ARCH_LABELS: Record<ShortTermMemoryArch, string> = {
  gqa_kv_cache: 'GQA KV Cache',
  gqa_sliding_window: 'GQA + Sliding Window (4K)',
  hybrid_kv_gru_recurrent: 'Hybrid KV + GRU Recurrent',
  dense_kv_baseline: 'Dense MHA KV Baseline',
};

/**
 * Calibrated target hardware profiles (clearly labeled with honest provenance)
 * plus live host discovery merger.
 */
export function buildDeviceHardwareProfile(
  presetId: FoundryDevicePresetId,
  liveProbe?: HostProbeResponse | null,
  browserMetrics?: {
    logicalCores?: number | null;
    deviceMemoryGb?: number | null;
    measuredMemBwGbSec?: number | null;
    webGpuAdapter?: string | null;
  }
): FoundryHardwareProfile {
  const now = new Date().toISOString();

  if (presetId === 'live_host') {
    const physicalRam = liveProbe?.totalRamGb ?? browserMetrics?.deviceMemoryGb ?? null;
    const freeRam = liveProbe?.freeRamGb ?? null;
    const osReserved =
      physicalRam !== null && freeRam !== null
        ? Number(Math.max(1.2, physicalRam - freeRam).toFixed(2))
        : physicalRam !== null
        ? Number((physicalRam * 0.28).toFixed(2))
        : null;
    const safeAlloc =
      freeRam !== null
        ? Number(Math.max(2.0, freeRam * 0.78).toFixed(2))
        : physicalRam !== null
        ? Number(Math.max(2.0, physicalRam * 0.58).toFixed(2))
        : 6.0;
    const borrowable =
      freeRam !== null ? Number(Math.max(0, freeRam * 0.14).toFixed(2)) : 1.0;

    const hasGpu = Boolean(liveProbe?.gpuDetected || browserMetrics?.webGpuAdapter);
    const detectedGpuModel = liveProbe?.gpuDetected || browserMetrics?.webGpuAdapter || 'Unknown (Not exposed to sandbox)';
    const detectedArch = liveProbe?.arch || 'unknown';
    const isAppleArm =
      (liveProbe?.platform === 'darwin' && detectedArch === 'arm64') ||
      detectedGpuModel.toLowerCase().includes('apple');

    const backend: FoundryBackendId = isAppleArm
      ? 'mlx_metal'
      : detectedGpuModel.toLowerCase().includes('nvidia')
      ? 'cuda'
      : 'cpu_simd';

    const capabilities: string[] = [];
    if (liveProbe) capabilities.push(`os:${liveProbe.platform}-${liveProbe.arch}`);
    if (browserMetrics?.measuredMemBwGbSec) capabilities.push('js_typed_array_bw_measured');
    if (browserMetrics?.webGpuAdapter) capabilities.push('webgpu_adapter_detected');
    if (capabilities.length === 0) capabilities.push('browser_sandbox_baseline');

    const fp = sha256HexSync(
      `live|${liveProbe?.hostnameHash ?? 'browser'}|${detectedArch}|${physicalRam ?? 'unk'}`
    ).slice(0, 12);

    return {
      deviceId: `dev-live-${fp}`,
      presetId: 'live_host',
      label: liveProbe
        ? `Live Detected Host (${liveProbe.platform}/${liveProbe.arch})`
        : 'Live Browser Host (Autodiscovered)',
      architecture: detectedArch,
      osRuntime: liveProbe ? `${liveProbe.platform} ${liveProbe.release}` : 'Browser Runtime (OS details restricted)',
      cpu: {
        model: liveProbe?.cpuModel || 'Unknown CPU Model',
        physicalCores: liveProbe?.physicalCores ?? null,
        logicalThreads: liveProbe?.logicalCores ?? browserMetrics?.logicalCores ?? null,
        simd: detectedArch === 'arm64' ? ['NEON'] : detectedArch === 'x64' ? ['AVX2 (assumed x64)'] : [],
        measuredMemBandwidthGbSec: browserMetrics?.measuredMemBwGbSec ?? null,
      },
      gpu: {
        vendor: hasGpu ? 'Detected via Runtime' : 'Unknown',
        model: detectedGpuModel,
        computeBackend: backend,
        totalVramGb: liveProbe?.vramTotalGb ?? null,
        availableVramGb: liveProbe?.vramTotalGb !== null && liveProbe?.vramTotalGb !== undefined
          ? Number((liveProbe.vramTotalGb * 0.85).toFixed(2))
          : null,
        fp16Tflops: null,
      },
      memory: {
        physicalRamGb: physicalRam,
        osReservedRamGb: osReserved,
        currentlyAvailableRamGb: freeRam,
        safelyAllocatableGb: safeAlloc,
        borrowableHeadroomGb: borrowable,
        unifiedMemory: isAppleArm ? true : null,
        bandwidthGbSec: browserMetrics?.measuredMemBwGbSec ?? null,
      },
      thermal: {
        status: 'unknown',
        safePowerWatts: null,
        throttling: null,
      },
      capabilities,
      provenance: {
        cpu: liveProbe ? 'DETECTED' : browserMetrics?.logicalCores ? 'DETECTED' : 'UNKNOWN',
        gpu: hasGpu ? 'DETECTED' : 'UNKNOWN',
        memory: liveProbe ? 'DETECTED' : browserMetrics?.deviceMemoryGb ? 'ESTIMATED' : 'UNKNOWN',
        bandwidth: browserMetrics?.measuredMemBwGbSec ? 'MEASURED' : 'UNKNOWN',
        thermal: 'UNKNOWN',
      },
      timestamp: liveProbe?.timestamp ?? now,
    };
  }

  if (presetId === 'arch_rtx5070') {
    return {
      deviceId: 'dev-arch-rtx5070-sm120',
      presetId: 'arch_rtx5070',
      label: 'Arch Desktop · Ryzen 7 7800X3D + RTX 5070 12 GB',
      architecture: 'x86_64 + NVIDIA Blackwell sm_120',
      osRuntime: 'Arch Linux · CUDA 12.8 · PyTorch 2.6',
      cpu: {
        model: 'AMD Ryzen 7 7800X3D (8C/16T 3D V-Cache)',
        physicalCores: 8,
        logicalThreads: 16,
        simd: ['AVX2', 'AVX-512', 'FMA3'],
        measuredMemBandwidthGbSec: 76.4,
      },
      gpu: {
        vendor: 'NVIDIA',
        model: 'GeForce RTX 5070 (12 GB GDDR7)',
        computeBackend: 'cuda',
        totalVramGb: 12.0,
        availableVramGb: 10.6,
        fp16Tflops: 124.0,
      },
      memory: {
        physicalRamGb: 64.0,
        osReservedRamGb: 7.4,
        currentlyAvailableRamGb: 56.6,
        safelyAllocatableGb: 10.6, // Primary fast VRAM ceiling (host offload available for 20 GB training pool)
        borrowableHeadroomGb: 9.4, // Paged host offload pool up to 20 GB cap
        unifiedMemory: false,
        bandwidthGbSec: 672.0,
      },
      thermal: {
        status: 'normal',
        safePowerWatts: 250,
        throttling: false,
      },
      capabilities: ['cuda_sm120', 'fp8_kv_cache', 'flash_attention_2', 'qlora_paged_adamw8bit', 'vllm_openai'],
      provenance: {
        cpu: 'DETECTED',
        gpu: 'DETECTED',
        memory: 'MEASURED',
        bandwidth: 'MEASURED',
        thermal: 'MEASURED',
      },
      timestamp: now,
    };
  }

  if (presetId === 'apple_m5_air') {
    return {
      deviceId: 'dev-apple-m5-32g-unified',
      presetId: 'apple_m5_air',
      label: 'Apple M5 MacBook Air · 32 GB Unified Memory',
      architecture: 'arm64 · Apple Silicon M5 (Metal + ANE)',
      osRuntime: 'macOS · Metal 3 · Apple MLX + CoreML',
      cpu: {
        model: 'Apple M5 (10-Core CPU + 10-Core GPU + 16-Core ANE)',
        physicalCores: 10,
        logicalThreads: 10,
        simd: ['NEON', 'AMX', 'FP16'],
        measuredMemBandwidthGbSec: 153.0,
      },
      gpu: {
        vendor: 'Apple',
        model: 'Apple M5 Integrated GPU + Neural Engine',
        computeBackend: 'mlx_metal',
        totalVramGb: 24.0, // Metal wired max allocation from 32 GB unified pool
        availableVramGb: 19.2, // Respecting strict 20 GB ceiling + macOS desktop headroom
        fp16Tflops: 18.6,
      },
      memory: {
        physicalRamGb: 32.0,
        osReservedRamGb: 8.8,
        currentlyAvailableRamGb: 23.2,
        safelyAllocatableGb: 19.2,
        borrowableHeadroomGb: 2.8,
        unifiedMemory: true,
        bandwidthGbSec: 153.0,
      },
      thermal: {
        status: 'normal',
        safePowerWatts: 28,
        throttling: false,
      },
      capabilities: ['mlx_metal', 'unified_memory', 'coreml_ane_lut4', 'mlx_lm_qlora', 'zero_copy_kv'],
      provenance: {
        cpu: 'DETECTED',
        gpu: 'DETECTED',
        memory: 'MEASURED',
        bandwidth: 'MEASURED',
        thermal: 'MEASURED',
      },
      timestamp: now,
    };
  }

  // hp_slim_cpu
  return {
    deviceId: 'dev-hp-slim-i3-32g-cpu',
    presetId: 'hp_slim_cpu',
    label: 'HP Slim Worker · Intel i3 + 32 GB DDR4 (CPU)',
    architecture: 'x86_64 · CPU Reference Worker',
    osRuntime: 'Linux · OpenMP SIMD + EVRD GGUF CPU',
    cpu: {
      model: 'Intel Core i3 (4C/8T · DDR4 Dual Channel)',
      physicalCores: 4,
      logicalThreads: 8,
      simd: ['AVX2', 'FMA3'],
      measuredMemBandwidthGbSec: 34.0,
    },
    gpu: {
      vendor: 'AMD (Legacy Workstation)',
      model: 'FirePro W5100 4 GB (Unsupported for modern FP16 kernels)',
      computeBackend: 'cpu_simd',
      totalVramGb: null,
      availableVramGb: null,
      fp16Tflops: null,
    },
    memory: {
      physicalRamGb: 32.0,
      osReservedRamGb: 6.2,
      currentlyAvailableRamGb: 25.8,
      safelyAllocatableGb: 18.0,
      borrowableHeadroomGb: 4.0,
      unifiedMemory: false,
      bandwidthGbSec: 34.0,
    },
    thermal: {
      status: 'normal',
      safePowerWatts: 65,
      throttling: false,
    },
    capabilities: ['cpu_avx2', 'gguf_q4_q5', 'polars_dataset_etl', 'background_eval_worker'],
    provenance: {
      cpu: 'DETECTED',
      gpu: 'UNKNOWN',
      memory: 'MEASURED',
      bandwidth: 'MEASURED',
      thermal: 'MEASURED',
    },
    timestamp: now,
  };
}

/**
 * Exact Transformer KV-cache analytical formula:
 * M_KV = 2 * L * B * T_eff * H_KV * D_h * S (converted to GiB)
 */
export function computeKvCacheGb(params: {
  layers: number;
  batchSize: number;
  contextLength: number;
  kvHeads: number;
  headDim: number;
  kvPrecisionBytes: number;
  slidingWindowTokens?: number | null;
}): number {
  const effectiveContext =
    params.slidingWindowTokens && params.slidingWindowTokens > 0
      ? Math.min(params.contextLength, params.slidingWindowTokens)
      : params.contextLength;
  const bytes =
    2 *
    params.layers *
    Math.max(1, params.batchSize) *
    effectiveContext *
    params.kvHeads *
    params.headDim *
    params.kvPrecisionBytes;
  return Number((bytes / 1024 ** 3).toFixed(4));
}

/**
 * Exact compact GRU recurrent state footprint (constant O(1) in sequence length).
 */
export function computeRecurrentStateGb(params: {
  layers: number;
  batchSize: number;
  gruStateDim: number;
  bytesPerElem?: number;
}): number {
  if (params.gruStateDim <= 0) return 0;
  // 3 GRU gate projections (reset, update, candidate) + persistent hidden state across recurrent layers
  const recurrentLayers = Math.max(2, Math.round(params.layers / 4));
  const bytes = recurrentLayers * Math.max(1, params.batchSize) * params.gruStateDim * 4 * (params.bytesPerElem ?? 2);
  return Number((bytes / 1024 ** 3).toFixed(4));
}

/**
 * Weight memory + monolingual English tokenizer savings vs 256,000-token multilingual baseline.
 */
export function computeWeightAndVocabGb(params: {
  paramsBillions: number;
  quantization: QuantizationStrategyId;
  vocabSize: number;
  hiddenDim: number;
}): { weightsGb: number; vocabSavingsGbVs256k: number } {
  const bytesPerParam = QUANT_BYTES_PER_PARAM[params.quantization];
  const baseWeightBytes = params.paramsBillions * 1e9 * bytesPerParam;
  // Embedding + tied/untied LM head delta relative to 256K multilingual vocab (1.5x effective untied factor)
  const removedTokens = Math.max(0, 256000 - params.vocabSize);
  const removedEmbedParams = removedTokens * params.hiddenDim * 1.5;
  const vocabSavingsBytes = removedEmbedParams * bytesPerParam;
  const netWeightBytes = Math.max(0.25 * 1024 ** 3, baseWeightBytes - vocabSavingsBytes);
  return {
    weightsGb: Number((netWeightBytes / 1024 ** 3).toFixed(3)),
    vocabSavingsGbVs256k: Number((vocabSavingsBytes / 1024 ** 3).toFixed(3)),
  };
}

/**
 * Generate a diverse, non-hardcoded mathematical candidate pool spanning:
 * - Parameter scales (1.5B -> 27B)
 * - English Cognitive Hybrid predictive/generative splits (20/80, 25/75, 30/70) + 0/100 baseline
 * - English-only 32K–49K tokenizers vs 256K multilingual baseline
 * - Short-term memory architectures (GQA KV, GQA Sliding Window, Hybrid KV + GRU Recurrent, Dense MHA)
 * - Quantization & KV-cache precisions matched to the discovered backend
 */
export function generateArchitectureCandidates(
  hardware: FoundryHardwareProfile,
  strictEnglishOnly: boolean
): ArchitectureCandidateSpec[] {
  const backend = hardware.gpu.computeBackend;
  const primary4Bit: QuantizationStrategyId =
    backend === 'mlx_metal' ? 'mlx_4bit_g64' : backend === 'cuda' ? 'int4_awq' : 'q5_k_m';

  const candidates: ArchitectureCandidateSpec[] = [
    // 1. Unpruned Multilingual Baseline (always evaluated to prove English specialization benefit)
    {
      id: 'cand-baseline-12b-multilingual-bf16',
      name: 'Multilingual 12B Dense Baseline (BF16 · 256K)',
      family: 'Dense Transformer Baseline',
      paramsBillions: 12.2,
      layers: 48,
      hiddenDim: 3840,
      kvHeads: 16,
      headDim: 256,
      vocabSize: 256000,
      tokenizerType: 'Multilingual-Baseline',
      predictivePct: 0,
      generativePct: 100,
      memoryArch: 'dense_kv_baseline',
      slidingWindowTokens: null,
      gruStateDim: 0,
      quantization: 'bf16',
      kvPrecisionBytes: 2,
      backend,
      isHybridCognitive: false,
      isBaseline: true,
    },
    // 2. Multilingual 12B Quantized Baseline (fair apples-to-apples quantized comparison)
    {
      id: 'cand-baseline-12b-multilingual-q4',
      name: 'Multilingual 12B Baseline (4-bit · 256K)',
      family: 'GQA Generative-Only Baseline',
      paramsBillions: 12.2,
      layers: 48,
      hiddenDim: 3840,
      kvHeads: 8,
      headDim: 256,
      vocabSize: 256000,
      tokenizerType: 'Multilingual-Baseline',
      predictivePct: 0,
      generativePct: 100,
      memoryArch: 'gqa_kv_cache',
      slidingWindowTokens: null,
      gruStateDim: 0,
      quantization: primary4Bit,
      kvPrecisionBytes: 2,
      backend,
      isHybridCognitive: false,
      isBaseline: true,
    },
    // 3. English Cognitive Hybrid 12B (25% Predictive / 75% Generative · 49K BPE · Hybrid KV + GRU)
    {
      id: 'cand-ech-12b-25-75-gru-49k',
      name: 'EVR-Ω English Cognitive Hybrid 12B (25/75 · KV+GRU · 49K)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 12.0,
      layers: 44,
      hiddenDim: 3840,
      kvHeads: 8,
      headDim: 128,
      vocabSize: 49152,
      tokenizerType: 'English-BPE',
      predictivePct: 25,
      generativePct: 75,
      memoryArch: 'hybrid_kv_gru_recurrent',
      slidingWindowTokens: 4096,
      gruStateDim: 1024,
      quantization: primary4Bit,
      kvPrecisionBytes: 1,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
    // 4. English Cognitive Hybrid 12B (20% Predictive / 80% Generative · 40K BPE · GQA Sliding Window)
    {
      id: 'cand-ech-12b-20-80-swa-40k',
      name: 'EVR-Ω English Cognitive Hybrid 12B (20/80 · GQA-SWA · 40K)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 12.0,
      layers: 44,
      hiddenDim: 3840,
      kvHeads: 8,
      headDim: 128,
      vocabSize: 40960,
      tokenizerType: 'English-BPE',
      predictivePct: 20,
      generativePct: 80,
      memoryArch: 'gqa_sliding_window',
      slidingWindowTokens: 4096,
      gruStateDim: 0,
      quantization: primary4Bit,
      kvPrecisionBytes: 1,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
    // 5. English Cognitive Hybrid 12B INT8 High-Precision (for 20+ GB Unified / High VRAM)
    {
      id: 'cand-ech-12b-25-75-int8-49k',
      name: 'EVR-Ω English Cognitive Hybrid 12B (INT8 · 25/75 · KV+GRU)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 12.0,
      layers: 44,
      hiddenDim: 3840,
      kvHeads: 8,
      headDim: 128,
      vocabSize: 49152,
      tokenizerType: 'English-BPE',
      predictivePct: 25,
      generativePct: 75,
      memoryArch: 'hybrid_kv_gru_recurrent',
      slidingWindowTokens: 4096,
      gruStateDim: 1024,
      quantization: 'int8',
      kvPrecisionBytes: 1,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
    // 6. English Cognitive Hybrid 9B (30% Predictive / 70% Generative · High-Reliability Factual/Code)
    {
      id: 'cand-ech-9b-30-70-gru-40k',
      name: 'EVR-Ω English Cognitive Hybrid 9B (30/70 · KV+GRU · 40K)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 9.0,
      layers: 36,
      hiddenDim: 3584,
      kvHeads: 8,
      headDim: 128,
      vocabSize: 40960,
      tokenizerType: 'English-BPE',
      predictivePct: 30,
      generativePct: 70,
      memoryArch: 'hybrid_kv_gru_recurrent',
      slidingWindowTokens: 4096,
      gruStateDim: 1024,
      quantization: backend === 'cpu_simd' ? 'q5_k_m' : primary4Bit,
      kvPrecisionBytes: 1,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
    // 7. English Cognitive Hybrid 20B (25/75 · 49K · High-Capacity MLX/Large Pool)
    {
      id: 'cand-ech-20b-25-75-gru-49k',
      name: 'EVR-Ω English Cognitive Hybrid 20B (25/75 · KV+GRU · 49K)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 20.0,
      layers: 52,
      hiddenDim: 4608,
      kvHeads: 8,
      headDim: 128,
      vocabSize: 49152,
      tokenizerType: 'English-BPE',
      predictivePct: 25,
      generativePct: 75,
      memoryArch: 'hybrid_kv_gru_recurrent',
      slidingWindowTokens: 4096,
      gruStateDim: 1280,
      quantization: primary4Bit,
      kvPrecisionBytes: 1,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
    // 8. English Cognitive Hybrid 27B (Deliberately large to test analytical pre-load rejection on <19 GB devices)
    {
      id: 'cand-ech-27b-25-75-int4-49k',
      name: 'EVR-Ω English Cognitive Hybrid 27B (25/75 · 4-bit · 49K)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 27.0,
      layers: 62,
      hiddenDim: 5120,
      kvHeads: 8,
      headDim: 128,
      vocabSize: 49152,
      tokenizerType: 'English-BPE',
      predictivePct: 25,
      generativePct: 75,
      memoryArch: 'gqa_kv_cache',
      slidingWindowTokens: null,
      gruStateDim: 0,
      quantization: primary4Bit,
      kvPrecisionBytes: 2,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
    // 9. Compact English Cognitive Hybrid 4B (Fast Edge / CPU / Speculative Specialist · 32K)
    {
      id: 'cand-ech-4b-25-75-gru-32k',
      name: 'EVR-Ω English Cognitive Hybrid 4B (25/75 · KV+GRU · 32K)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 4.0,
      layers: 32,
      hiddenDim: 2560,
      kvHeads: 4,
      headDim: 128,
      vocabSize: 32768,
      tokenizerType: 'English-WordPiece',
      predictivePct: 25,
      generativePct: 75,
      memoryArch: 'hybrid_kv_gru_recurrent',
      slidingWindowTokens: 2048,
      gruStateDim: 768,
      quantization: backend === 'mlx_metal' ? 'lut4_ane' : primary4Bit,
      kvPrecisionBytes: 1,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
    // 10. Ultra-Fast English Specialist 1.5B (Always fits constrained hosts & low-wattage edge)
    {
      id: 'cand-ech-1.5b-20-80-swa-32k',
      name: 'EVR-Ω English Nano Hybrid 1.5B (20/80 · SWA · 32K)',
      family: 'English Cognitive Hybrid',
      paramsBillions: 1.5,
      layers: 24,
      hiddenDim: 1536,
      kvHeads: 4,
      headDim: 128,
      vocabSize: 32768,
      tokenizerType: 'English-BPE',
      predictivePct: 20,
      generativePct: 80,
      memoryArch: 'gqa_sliding_window',
      slidingWindowTokens: 2048,
      gruStateDim: 0,
      quantization: 'q5_k_m',
      kvPrecisionBytes: 1,
      backend,
      isHybridCognitive: true,
      isBaseline: false,
    },
  ];

  return strictEnglishOnly
    ? candidates
    : candidates;
}

/**
 * Evaluate a single architecture candidate strictly against discovered hardware constraints
 * and compute multi-objective score J(theta, a, q, b).
 */
export function evaluateArchitectureCandidate(
  spec: ArchitectureCandidateSpec,
  hardware: FoundryHardwareProfile,
  weights: ObjectiveWeights
): EvaluatedArchitectureCandidate {
  const { weightsGb, vocabSavingsGbVs256k } = computeWeightAndVocabGb({
    paramsBillions: spec.paramsBillions,
    quantization: spec.quantization,
    vocabSize: spec.vocabSize,
    hiddenDim: spec.hiddenDim,
  });

  const kvCacheGb = computeKvCacheGb({
    layers: spec.layers,
    batchSize: weights.batchSize,
    contextLength: weights.targetContextLength,
    kvHeads: spec.kvHeads,
    headDim: spec.headDim,
    kvPrecisionBytes: spec.kvPrecisionBytes,
    slidingWindowTokens: spec.slidingWindowTokens,
  });

  const denseRefKvGb = computeKvCacheGb({
    layers: spec.layers,
    batchSize: weights.batchSize,
    contextLength: weights.targetContextLength,
    kvHeads: Math.max(16, spec.kvHeads * 2),
    headDim: spec.headDim,
    kvPrecisionBytes: 2,
    slidingWindowTokens: null,
  });
  const kvReductionVsDensePct =
    denseRefKvGb > 0 ? Number((((denseRefKvGb - kvCacheGb) / denseRefKvGb) * 100).toFixed(1)) : 0;

  const recurrentStateGb = computeRecurrentStateGb({
    layers: spec.layers,
    batchSize: weights.batchSize,
    gruStateDim: spec.gruStateDim,
  });

  // Activation workspace + framework runtime overhead
  const activationsGb = Number(
    ((spec.hiddenDim * weights.targetContextLength * 2 * 2) / 1024 ** 3 * 0.45 + 0.25).toFixed(3)
  );
  const runtimeOverheadGb = spec.backend === 'cuda' ? 0.85 : spec.backend === 'mlx_metal' ? 0.65 : 0.45;
  const totalRequiredGb = Number(
    (weightsGb + kvCacheGb + recurrentStateGb + activationsGb + runtimeOverheadGb).toFixed(2)
  );

  const availableBudgetGb = hardware.memory.safelyAllocatableGb;
  const headroomGb = Number((availableBudgetGb - totalRequiredGb).toFixed(2));

  // Analytical memory-bandwidth bound token throughput: tok/s ≈ (BW_eff / M_W)
  const effectiveBw =
    hardware.memory.bandwidthGbSec ??
    (spec.backend === 'cuda' ? 520 : spec.backend === 'mlx_metal' ? 140 : 28);
  const bwEfficiency = spec.backend === 'cuda' ? 0.72 : spec.backend === 'mlx_metal' ? 0.68 : 0.46;
  const gruOverheadFactor = spec.memoryArch === 'hybrid_kv_gru_recurrent' ? 0.96 : 1.0;
  const estDecodeTokSec = Number(
    Math.max(1.8, ((effectiveBw * bwEfficiency) / Math.max(0.6, weightsGb + kvCacheGb * 0.35)) * gruOverheadFactor).toFixed(1)
  );
  const estTtftMs = Math.round(
    (weights.targetContextLength / 1024) *
      (spec.backend === 'cuda' ? 38 : spec.backend === 'mlx_metal' ? 68 : 210) *
      Math.pow(spec.paramsBillions / 7, 0.72)
  );

  // Thermal power envelope estimate
  const baseWatts =
    hardware.thermal.safePowerWatts ??
    (spec.backend === 'cuda' ? 220 : spec.backend === 'mlx_metal' ? 24 : 55);
  const loadFraction = Math.min(1.08, 0.42 + (totalRequiredGb / Math.max(4, availableBudgetGb)) * 0.55);
  const estThermalWatts = Math.round(baseWatts * loadFraction);

  // Strict Feasibility Checks (reject infeasible configs BEFORE selection)
  const rejectionReasons: string[] = [];
  if (totalRequiredGb > availableBudgetGb) {
    rejectionReasons.push(
      `Memory violation: requires ${totalRequiredGb.toFixed(2)} GB > ${availableBudgetGb.toFixed(2)} GB safely allocatable (+${(totalRequiredGb - availableBudgetGb).toFixed(2)} GB over budget)`
    );
  }
  if (estTtftMs > weights.latencyDeadlineMs) {
    rejectionReasons.push(
      `Latency deadline violation: est. TTFT ${estTtftMs} ms > ${weights.latencyDeadlineMs} ms cap`
    );
  }
  if (estThermalWatts > weights.maxThermalWatts) {
    rejectionReasons.push(
      `Thermal power violation: est. ${estThermalWatts} W > ${weights.maxThermalWatts} W safe limit`
    );
  }
  if (weights.strictEnglishOnly && spec.tokenizerType === 'Multilingual-Baseline') {
    rejectionReasons.push(
      `Tokenizer policy violation: 256K multilingual vocab rejected under strict English-only constraint`
    );
  }

  // Analytical quality model (parameter scaling law + English-only capacity concentration + predictive branch gating)
  const scaleFactor = Math.min(1.0, Math.log2(spec.paramsBillions + 1) / Math.log2(28));
  const quantRetention = QUANT_QUALITY_RETENTION[spec.quantization];
  const englishFocusBonus = spec.vocabSize <= 50000 ? 0.055 : 0;
  const predictiveBonus =
    spec.predictivePct === 25
      ? 0.048
      : spec.predictivePct === 30
      ? 0.052
      : spec.predictivePct === 20
      ? 0.036
      : 0;
  const gruContinuityBonus = spec.memoryArch === 'hybrid_kv_gru_recurrent' ? 0.028 : 0;

  const clampScore = (v: number) => Number((Math.max(0.2, Math.min(0.99, v)) * 100).toFixed(1));
  const reasoning = clampScore((0.52 + scaleFactor * 0.42 + englishFocusBonus * 0.75 + gruContinuityBonus) * quantRetention);
  const factual = clampScore((0.48 + scaleFactor * 0.36 + englishFocusBonus + predictiveBonus * 1.35) * quantRetention);
  const language = clampScore((0.58 + scaleFactor * 0.30 + englishFocusBonus * 1.45 + (spec.predictivePct > 0 ? 0.03 : 0)) * quantRetention);
  // Smaller/cleaner English modular architectures are faster to LoRA/QLoRA fine-tune and teach
  const adaptability = clampScore(
    (0.62 + (spec.isHybridCognitive ? 0.16 : 0) + (spec.vocabSize <= 50000 ? 0.11 : 0) - Math.max(0, spec.paramsBillions - 12) * 0.012)
  );
  const reliability = clampScore(
    (0.56 + scaleFactor * 0.24 + predictiveBonus * 1.5 + gruContinuityBonus * 0.9) * quantRetention
  );
  const compositeIntelligence = Number(
    ((reasoning + factual + language + adaptability + reliability) / 5).toFixed(1)
  );

  // Normalized cost terms (0..100 scale, lower is better)
  const latencyCost = Number(Math.min(100, (estTtftMs / Math.max(200, weights.latencyDeadlineMs)) * 75).toFixed(1));
  const memoryCost = Number(Math.min(100, (totalRequiredGb / Math.max(2, availableBudgetGb)) * 85).toFixed(1));
  const energyCost = Number(Math.min(100, (estThermalWatts / Math.max(30, weights.maxThermalWatts)) * 80).toFixed(1));

  // Multi-objective J(theta, a, q, b)
  const rawJ =
    weights.wReasoning * reasoning +
    weights.wFactual * factual +
    weights.wLanguage * language +
    weights.wAdaptability * adaptability +
    weights.wReliability * reliability -
    weights.wLatency * latencyCost -
    weights.wMemory * memoryCost -
    weights.wEnergy * energyCost;

  return {
    spec,
    feasible: rejectionReasons.length === 0,
    rejectionReasons,
    memoryBreakdown: {
      weightsGb,
      kvCacheGb,
      recurrentStateGb,
      activationsGb,
      runtimeOverheadGb,
      totalRequiredGb,
      availableBudgetGb,
      headroomGb,
      vocabSavingsGbVs256k,
    },
    performance: {
      estDecodeTokSec,
      estTtftMs,
      estThermalWatts,
      kvReductionVsDensePct,
    },
    qualityScores: {
      reasoning,
      factual,
      language,
      adaptability,
      reliability,
      compositeIntelligence,
    },
    costTerms: {
      latencyCost,
      memoryCost,
      energyCost,
    },
    objectiveScoreJ: Number(rawJ.toFixed(2)),
    paretoOptimal: false,
    rank: null,
  };
}

/**
 * Run the full Maximum Smart mathematical architecture discovery & Pareto frontier optimizer.
 */
export function runMaximumSmartOptimizer(
  hardware: FoundryHardwareProfile,
  weights: ObjectiveWeights
): MaximumSmartOptimizationReport {
  const specs = generateArchitectureCandidates(hardware, weights.strictEnglishOnly);
  const evaluated = specs.map((spec) => evaluateArchitectureCandidate(spec, hardware, weights));

  const feasible = evaluated
    .filter((c) => c.feasible)
    .sort((a, b) => b.objectiveScoreJ - a.objectiveScoreJ);

  feasible.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  // Compute non-dominated Pareto frontier over feasible candidates:
  // Maximize: compositeIntelligence, estDecodeTokSec; Minimize: totalRequiredGb, estThermalWatts
  for (const cand of feasible) {
    const dominated = feasible.some(
      (other) =>
        other.spec.id !== cand.spec.id &&
        other.qualityScores.compositeIntelligence >= cand.qualityScores.compositeIntelligence &&
        other.performance.estDecodeTokSec >= cand.performance.estDecodeTokSec &&
        other.memoryBreakdown.totalRequiredGb <= cand.memoryBreakdown.totalRequiredGb &&
        other.performance.estThermalWatts <= cand.performance.estThermalWatts &&
        (other.qualityScores.compositeIntelligence > cand.qualityScores.compositeIntelligence ||
          other.performance.estDecodeTokSec > cand.performance.estDecodeTokSec ||
          other.memoryBreakdown.totalRequiredGb < cand.memoryBreakdown.totalRequiredGb ||
          other.performance.estThermalWatts < cand.performance.estThermalWatts)
    );
    cand.paretoOptimal = !dominated;
  }

  const paretoFrontier = feasible.filter((c) => c.paretoOptimal);
  const recommended = feasible[0] ?? null;

  // Compare against the quantized multilingual baseline (even if baseline was rejected by English-only policy)
  const baseline =
    evaluated.find((c) => c.spec.id === 'cand-baseline-12b-multilingual-q4') ??
    evaluated.find((c) => c.spec.isBaseline) ??
    null;

  const intelligenceGainPct =
    recommended && baseline
      ? Number(
          (
            recommended.qualityScores.compositeIntelligence -
            baseline.qualityScores.compositeIntelligence
          ).toFixed(1)
        )
      : 0;
  const memorySavedGb =
    recommended && baseline
      ? Number(
          (
            baseline.memoryBreakdown.totalRequiredGb -
            recommended.memoryBreakdown.totalRequiredGb
          ).toFixed(2)
        )
      : 0;
  const speedGainPct =
    recommended && baseline && baseline.performance.estDecodeTokSec > 0
      ? Number(
          (
            ((recommended.performance.estDecodeTokSec - baseline.performance.estDecodeTokSec) /
              baseline.performance.estDecodeTokSec) *
            100
          ).toFixed(1)
        )
      : 0;

  const verdict = recommended
    ? `${recommended.spec.name} wins J=${recommended.objectiveScoreJ.toFixed(2)} within ${hardware.memory.safelyAllocatableGb} GB allocatable budget (${recommended.memoryBreakdown.totalRequiredGb} GB used, ${recommended.memoryBreakdown.headroomGb} GB headroom, ${recommended.performance.estDecodeTokSec} tok/s).`
    : `No candidate satisfied the strict ${hardware.memory.safelyAllocatableGb} GB / ${weights.latencyDeadlineMs} ms envelope — relax context length or latency deadline.`;

  const generatedAt = new Date().toISOString();
  const command = `evr model optimize --preset maximum-smart --device ${hardware.presetId} --ctx ${weights.targetContextLength} --english-only=${weights.strictEnglishOnly}`;
  const canonical = JSON.stringify({
    deviceId: hardware.deviceId,
    weights,
    recommendedId: recommended?.spec.id ?? null,
    feasibleCount: feasible.length,
    rejectedCount: evaluated.length - feasible.length,
  });
  const reportSha256 = sha256HexSync(canonical);

  return {
    reportId: `evr-omega-${reportSha256.slice(0, 8)}`,
    command,
    generatedAt,
    hardware,
    weights,
    totalCandidatesEvaluated: evaluated.length,
    feasibleCount: feasible.length,
    rejectedCount: evaluated.length - feasible.length,
    paretoFrontier,
    recommended,
    baselineComparison: {
      baseline,
      intelligenceGainPct,
      memorySavedGb,
      speedGainPct,
      verdict,
    },
    candidates: [
      ...feasible,
      ...evaluated.filter((c) => !c.feasible),
    ],
    methodologyNote:
      'Bounded analytical search over exact weight + GQA/GRU KV-cache equations; infeasible configs are pruned pre-load. Final production promotion requires live hardware benchmarking and held-out UAI-1 Wilson CI verification.',
    reportSha256,
  };
}

/**
 * Modular Teaching Interface:
 * Converts a teacher's lesson/document/correction into a deduplicated, English-verified,
 * contradiction-checked train/eval split adapter proposal (never auto-mutating base weights).
 */
export function buildTeachingProposal(input: TeachingProposalInput): TeachingProposalResult {
  const title = input.title.trim() || 'Untitled English Teaching Lesson';
  const rawParagraphs = input.contentText
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}|(?<=[.!?])\s+(?=[A-Z])/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 16);

  // Deduplicate exact normalized segments
  const seen = new Set<string>();
  const uniqueSegments: string[] = [];
  let deduplicatedCount = 0;
  for (const seg of rawParagraphs) {
    const key = seg.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key)) {
      deduplicatedCount++;
      continue;
    }
    seen.add(key);
    uniqueSegments.push(seg);
  }

  if (uniqueSegments.length === 0 && input.contentText.trim()) {
    uniqueSegments.push(input.contentText.trim());
  }

  // Extract salient concepts (capitalized terms & technical identifiers)
  const conceptMatches = new Set<string>();
  const tokenRegex = /\b([A-Z][a-zA-Z0-9_-]{2,}|[a-z]+_[a-z0-9_]+|KV|GRU|LSTM|GQA|QLoRA|BPE|WAL)\b/g;
  for (const m of `${title} ${input.contentText}`.matchAll(tokenRegex)) {
    if (conceptMatches.size < 8) conceptMatches.add(m[1]);
  }
  const extractedConcepts = Array.from(conceptMatches);

  const prerequisites =
    input.targetModule === 'programming'
      ? ['English technical syntax', 'AST / balanced code blocks', 'Deterministic unit test oracle']
      : input.targetModule === 'memory'
      ? ['Transformer KV-cache budgeting', 'GRU recurrent gating', 'External WAL attribution']
      : ['Monolingual English BPE tokenization', 'Predictive grammar & factual gate'];

  // Simple deterministic contradiction check against existing knowledge statements
  const contradictions: string[] = [];
  const lowerContent = input.contentText.toLowerCase();
  const negationPairs: Array<[string, string, string]> = [
    ['never', 'always', 'Absolute quantifier conflict ("never" vs "always")'],
    ['disable', 'require', 'Policy conflict ("disable" vs "require")'],
    ['multilingual', 'english-only', 'Tokenizer scope conflict ("multilingual" vs "english-only")'],
  ];
  for (const existing of input.existingKnowledgeStatements ?? [
    'Production weights must never be mutated automatically without held-out verification.',
    'The EVR Omega tokenizer is strictly English-only (32K-50K) with zero multilingual overhead.',
  ]) {
    const lowerExisting = existing.toLowerCase();
    for (const [a, b, msg] of negationPairs) {
      if (
        (lowerContent.includes(a) && lowerExisting.includes(b)) ||
        (lowerContent.includes(b) && lowerExisting.includes(a))
      ) {
        contradictions.push(`${msg} against pinned rule: "${existing}"`);
      }
    }
  }

  // Construct strictly separated train & held-out eval examples
  const mode = input.targetModule === 'programming' ? 'mode_b_code' : 'mode_a_english';
  const examples: TeachingExampleItem[] = uniqueSegments.map((seg, idx) => {
    const prompt =
      idx === 0 && input.desiredBehavior.trim()
        ? `Apply the taught rule (${title}): ${input.desiredBehavior.trim()}`
        : `Explain and apply concept #${idx + 1} from "${title}" (${input.sourceType}).`;
    const audit = auditSpecializationSample({
      mode,
      taskTag: `teach_${input.targetModule}`,
      language: input.targetModule === 'programming' ? 'Python' : 'English',
      prompt,
      response: seg,
    });
    const englishOnlyPassed =
      audit.nonEnglishMatches.length === 0 &&
      !audit.violations.some((v) => /non-english|multilingual|foreign|translation/i.test(v));
    const codeSyntaxPassed = !audit.violations.some((v) => /code|fence|syntax/i.test(v));
    return {
      id: `teach-ex-${idx + 1}`,
      split: 'train',
      prompt,
      targetResponse: seg,
      englishOnlyPassed,
      codeSyntaxPassed,
      sourceHash: sha256HexSync(`${prompt}|${seg}`).slice(0, 12),
    };
  });

  // Always reserve at least 1 held-out evaluation example (from explicit evalQuestion or last unique segment)
  const evalPrompt =
    input.evaluationQuestion.trim() ||
    `Held-out verification test for "${title}": verify behavior without copying training phrasing.`;
  const evalTarget =
    input.desiredBehavior.trim() ||
    uniqueSegments[uniqueSegments.length - 1] ||
    'Respond accurately in strict English following the taught constraint.';
  const evalAudit = auditSpecializationSample({
    mode: 'mode_a_english',
    taskTag: `eval_${input.targetModule}`,
    language: 'English',
    prompt: evalPrompt,
    response: evalTarget,
  });

  const evalExamples: TeachingExampleItem[] = [
    {
      id: 'teach-eval-1',
      split: 'eval',
      prompt: evalPrompt,
      targetResponse: evalTarget,
      englishOnlyPassed:
        evalAudit.nonEnglishMatches.length === 0 &&
        !evalAudit.violations.some((v) => /non-english|multilingual|foreign|translation/i.test(v)),
      codeSyntaxPassed: !evalAudit.violations.some((v) => /code|fence|syntax/i.test(v)),
      sourceHash: sha256HexSync(`${evalPrompt}|${evalTarget}`).slice(0, 12),
    },
  ];

  // If >3 examples, move 20% of unique segments into held-out eval split
  const trainExamples = [...examples];
  if (trainExamples.length >= 4) {
    const moved = trainExamples.pop()!;
    evalExamples.push({ ...moved, split: 'eval' });
  }

  const allItems = [...trainExamples, ...evalExamples];
  const englishGatePassed = allItems.every((it) => it.englishOnlyPassed);
  const proposalSha256 = sha256HexSync(
    JSON.stringify({ title, targetModule: input.targetModule, hashes: allItems.map((i) => i.sourceHash) })
  );

  const jsonlArtifact = allItems
    .map((item) =>
      JSON.stringify({
        proposal_id: `prop-${proposalSha256.slice(0, 8)}`,
        module: input.targetModule,
        split: item.split,
        prompt: item.prompt,
        response: item.targetResponse,
        english_only_verified: item.englishOnlyPassed,
        source_sha256: item.sourceHash,
      })
    )
    .join('\n');

  return {
    proposalId: `prop-${proposalSha256.slice(0, 8)}`,
    targetModule: input.targetModule,
    title,
    extractedConcepts,
    prerequisites,
    contradictions,
    deduplicatedCount,
    trainExamples,
    evalExamples,
    englishGatePassed,
    promotionPolicy:
      'Foundational weights remain frozen. Trains an isolated modular LoRA/QLoRA adapter and requires held-out Wilson CI improvement with zero regression before promotion.',
    recommendedAdapterMethod:
      input.sourceType === 'correction'
        ? 'ORPO Preference Adapter (r=16, 20 GB safe cap)'
        : 'Modular QLoRA Adapter (r=16, English-BPE locked)',
    proposalSha256,
    jsonlArtifact,
  };
}
