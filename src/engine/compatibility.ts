import type { CompatibilityEvidence, ComputeBackend } from './contracts';
import { sha256Hex } from './tokenizer';

export interface CompatibilityQuery {
  subjectArtifactSha256: string;
  operation: CompatibilityEvidence['operation'];
  acceleratorBackend: ComputeBackend;
  weightDtype: string;
  requestedContextLength: number;
  requestedBatchSize: number;
}

export interface CompatibilityResolution {
  status: 'authorized' | 'not_applicable' | 'out_of_envelope' | 'stale_only' | 'unknown';
  matchedEvidenceId?: string;
  explanation: string;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
}

/**
 * COMP-001: 6-step Environment-Bound Compatibility Resolver.
 * Guarantees CUDA evidence cannot authorize MLX, 4K context cannot authorize 32K,
 * and stale/revoked evidence never authorizes active scheduling.
 */
export function resolveCompatibilityEvidence(
  records: CompatibilityEvidence[],
  query: CompatibilityQuery
): CompatibilityResolution {
  const sameArtifactAndOp = records.filter(
    (r) =>
      r.subjectArtifactSha256 === query.subjectArtifactSha256 &&
      r.operation === query.operation
  );

  if (sameArtifactAndOp.length === 0) {
    return {
      status: 'unknown',
      explanation: 'No compatibility evidence exists for this artifact and operation.',
      checks: [
        { label: '1. Artifact & Operation Match', passed: false, detail: 'No matching records found.' },
      ],
    };
  }

  const sameBackendAndDtype = sameArtifactAndOp.filter(
    (r) =>
      r.environment.invalidationKeys.acceleratorBackend === query.acceleratorBackend &&
      r.environment.invalidationKeys.weightDtype === query.weightDtype
  );

  if (sameBackendAndDtype.length === 0) {
    return {
      status: 'not_applicable',
      explanation: `Cross-backend drift prevented: existing evidence does not cover backend "${query.acceleratorBackend}" with dtype "${query.weightDtype}".`,
      checks: [
        { label: '1. Artifact & Operation Match', passed: true, detail: `${sameArtifactAndOp.length} record(s) found` },
        {
          label: '2. Hard Environment Identity',
          passed: false,
          detail: `Requested ${query.acceleratorBackend}/${query.weightDtype} has no certified edge.`,
        },
      ],
    };
  }

  const activeRecords = sameBackendAndDtype.filter((r) => r.lifecycleStatus === 'active');
  if (activeRecords.length === 0) {
    return {
      status: 'stale_only',
      explanation:
        'Matching evidence records exist for auditing, but all are marked stale or revoked after runtime/kernel changes.',
      checks: [
        { label: '1. Artifact & Operation Match', passed: true, detail: 'Matched' },
        { label: '2. Hard Environment Identity', passed: true, detail: `${query.acceleratorBackend}/${query.weightDtype}` },
        { label: '3. Active Lifecycle Status', passed: false, detail: 'Only stale/revoked records exist.' },
      ],
    };
  }

  const inEnvelope = activeRecords.find(
    (r) =>
      query.requestedContextLength <= r.applicability.maxContextLength &&
      query.requestedBatchSize <= r.applicability.maxBatchSize &&
      r.outcome === 'passed' &&
      r.dimensions.structural === 'passed' &&
      r.dimensions.behavioral === 'passed' &&
      r.dimensions.operational === 'passed'
  );

  if (!inEnvelope) {
    const maxTestedCtx = Math.max(...activeRecords.map((r) => r.applicability.maxContextLength));
    return {
      status: 'out_of_envelope',
      explanation: `Requested workload (context ${query.requestedContextLength.toLocaleString()}, batch ${query.requestedBatchSize}) exceeds active tested applicability envelope (max tested context: ${maxTestedCtx.toLocaleString()}).`,
      checks: [
        { label: '1. Artifact & Operation Match', passed: true, detail: 'Matched' },
        { label: '2. Hard Environment Identity', passed: true, detail: `${query.acceleratorBackend}/${query.weightDtype}` },
        { label: '3. Active Lifecycle Status', passed: true, detail: `${activeRecords.length} active record(s)` },
        {
          label: '4. Workload Applicability Envelope',
          passed: false,
          detail: `Requested ${query.requestedContextLength} > tested ceiling ${maxTestedCtx}.`,
        },
      ],
    };
  }

  return {
    status: 'authorized',
    matchedEvidenceId: inEnvelope.evidenceId,
    explanation: `Authorized by active evidence ${inEnvelope.evidenceId} (structural, behavioral, and operational dimensions all passed within tested envelope).`,
    checks: [
      { label: '1. Artifact & Operation Match', passed: true, detail: inEnvelope.operation },
      {
        label: '2. Hard Environment Identity',
        passed: true,
        detail: `${inEnvelope.environment.invalidationKeys.acceleratorBackend} · ${inEnvelope.environment.invalidationKeys.weightDtype}`,
      },
      { label: '3. Active Lifecycle Status', passed: true, detail: 'active (unrevoked)' },
      {
        label: '4. Workload Applicability Envelope',
        passed: true,
        detail: `Context ${query.requestedContextLength} <= ${inEnvelope.applicability.maxContextLength}`,
      },
      {
        label: '5. Independent 3D Compatibility',
        passed: true,
        detail: 'Structural: passed · Behavioral: passed · Operational: passed',
      },
    ],
  };
}

/**
 * COMP-001: Dependency-aware invalidation without destroying historical test outcomes.
 * - OS patch updates (auditMetadata) DO NOT invalidate active records.
 * - Runtime / kernel / quantization changes mark matching active records `stale` while preserving `outcome`.
 */
export function applyEnvironmentChangeInvalidation(
  records: CompatibilityEvidence[],
  change: {
    type: 'os_patch_update' | 'runtime_upgrade' | 'kernel_backend_change';
    targetBackend: ComputeBackend;
    description: string;
  }
): { updated: CompatibilityEvidence[]; invalidatedCount: number } {
  if (change.type === 'os_patch_update') {
    // Audit metadata change only: zero cache thrash!
    return {
      updated: records.map((r) =>
        r.environment.invalidationKeys.acceleratorBackend === change.targetBackend
          ? {
              ...r,
              environment: {
                ...r.environment,
                auditMetadata: {
                  ...r.environment.auditMetadata,
                  osPatch: `${r.environment.auditMetadata.osPatch}+patch`,
                },
              },
            }
          : r
      ),
      invalidatedCount: 0,
    };
  }

  let invalidatedCount = 0;
  const now = new Date().toISOString();
  const updated = records.map((r) => {
    if (
      r.lifecycleStatus === 'active' &&
      r.environment.invalidationKeys.acceleratorBackend === change.targetBackend
    ) {
      invalidatedCount++;
      return {
        ...r,
        lifecycleStatus: 'stale' as const,
        invalidation: {
          reason: change.description,
          invalidatedAt: now,
          policyVersion: 'comp001-policy-1.2',
        },
      };
    }
    return r;
  });

  return { updated, invalidatedCount };
}

export function createSeedCompatibilityEvidence(): CompatibilityEvidence[] {
  return [
    {
      evidenceId: 'ev-cuda-gemma12b-4k',
      subjectArtifactSha256: 'a81e7f42c90b11d4e21a09c5f83e7b21d6409a81f2c3e4d5b6a79801c2d3e4f5',
      subjectName: 'Gemma-3-12B-IT-BF16',
      capabilityId: 'dense_transformer_gqa',
      operation: 'infer',
      environment: {
        invalidationKeys: {
          hardwareArchitecture: 'x86_64',
          acceleratorBackend: 'cuda',
          deviceMemoryBytes: 12_884_901_888,
          runtimeName: 'pytorch',
          runtimeVersion: '2.6.0',
          kernelBackend: 'flash_attention_2',
          weightDtype: 'int4',
          kvCacheDtype: 'bf16',
          quantizationMethod: 'awq',
          quantizationConfigHash: 'awq-g128-sym',
        },
        conditionalKeys: {
          osBuild: 'arch-6.13.4',
          driverOrSdkVersion: 'nvidia-570.86',
        },
        auditMetadata: {
          deviceId: 'RTX-5070-0',
          hostNode: 'arch_rtx5070',
          osName: 'Arch Linux',
          osVersion: 'rolling',
          osPatch: '2026.12.10',
        },
      },
      environmentFingerprint: sha256Hex('x86_64:cuda:pytorch-2.6.0:fa2:int4:bf16').slice(0, 16),
      workloadFingerprint: 'ctx4096-b1-cal256',
      outcome: 'passed',
      lifecycleStatus: 'active',
      dimensions: {
        structural: 'passed',
        behavioral: 'passed',
        operational: 'passed',
      },
      applicability: {
        maxContextLength: 4096,
        maxBatchSize: 2,
        supportedDtypes: ['int4'],
        supportedAttentionBackends: ['flash_attention_2', 'sdpa'],
        supportedCacheDtypes: ['bf16', 'q8_0'],
        resourceEnvelope: { maxRamBytes: 16_000_000_000, maxVramBytes: 9_800_000_000 },
      },
      measurements: {
        peakVramBytes: 7_400_000_000,
        prefillTokensPerSec: 1840,
        decodeTokensPerSec: 94,
        numericalError: 0.00008,
        perplexityDeltaPct: 0.6,
      },
      limitations: ['Verified up to 4,096 context only; 32,768 context untested on 12 GB VRAM.'],
      verifiedAt: '2026-12-14T11:30:00Z',
    },
    {
      evidenceId: 'ev-ane-gemma4b-2k',
      subjectArtifactSha256: 'c42d9a18e55b77c3d10f92a6b84c2e11a7203f91e4b5c6d7a8b90123d4e5f6a7',
      subjectName: 'Gemma-3-4B-IT-ANE-Pal4',
      capabilityId: 'coreml_ane_palettized',
      operation: 'infer',
      environment: {
        invalidationKeys: {
          hardwareArchitecture: 'arm64',
          acceleratorBackend: 'apple_ane',
          deviceMemoryBytes: 34_359_738_368,
          runtimeName: 'coremltools',
          runtimeVersion: '8.2.0',
          kernelBackend: 'coreml_mil_ane_mlstate',
          weightDtype: 'palettized_4bit_fp16',
          kvCacheDtype: 'fp16_mlstate',
          quantizationMethod: 'coreml_lut_palettization',
          quantizationConfigHash: 'ane-pal4-fp16clamp-b128_2048',
        },
        conditionalKeys: {
          osBuild: 'macos-tahoe-26.2',
          driverOrSdkVersion: 'aned-tahoe',
        },
        auditMetadata: {
          deviceId: 'Apple-M5-16C-ANE',
          hostNode: 'macos_m5_air',
          osName: 'macOS Tahoe',
          osVersion: '26.2',
          osPatch: '26.2.0',
        },
      },
      environmentFingerprint: sha256Hex('arm64:apple_ane:coreml-8.2:mlstate:pal4_fp16').slice(0, 16),
      workloadFingerprint: 'buckets128_2048-b1-fp16clamped',
      outcome: 'passed',
      lifecycleStatus: 'active',
      dimensions: {
        structural: 'passed',
        behavioral: 'passed',
        operational: 'passed',
      },
      applicability: {
        maxContextLength: 2048,
        maxBatchSize: 1,
        supportedDtypes: ['palettized_4bit_fp16'],
        supportedAttentionBackends: ['coreml_mil_ane_mlstate'],
        supportedCacheDtypes: ['fp16_mlstate'],
        resourceEnvelope: { maxRamBytes: 8_000_000_000 },
      },
      measurements: {
        peakRamBytes: 3_420_000_000,
        prefillTokensPerSec: 610,
        decodeTokensPerSec: 44.2,
        numericalError: 0.00019,
        perplexityDeltaPct: 1.1,
        aneDispatchRatio: 0.964,
        fallbackOpCount: 3,
      },
      limitations: ['Static buckets [128, 512, 1024, 2048] only; FP16 clamping mandatory to avoid ±65,504 saturation.'],
      verifiedAt: '2026-12-15T08:15:00Z',
    },
    {
      evidenceId: 'ev-mlx-gptoss20b-train',
      subjectArtifactSha256: 'f19a8c33d72e44b1a60c89e2f51d3a77c8901e23f4a5b6c7d8e9f012a3b4c5d6',
      subjectName: 'gpt-oss:20b-MLX-4bit',
      capabilityId: 'moe_transformer_gqa',
      operation: 'finetune',
      environment: {
        invalidationKeys: {
          hardwareArchitecture: 'arm64',
          acceleratorBackend: 'metal_mlx',
          deviceMemoryBytes: 34_359_738_368,
          runtimeName: 'mlx-lm',
          runtimeVersion: '0.24.2',
          kernelBackend: 'metal4_nax_sdpa',
          weightDtype: 'affine_4bit',
          kvCacheDtype: 'bf16',
          quantizationMethod: 'mlx_affine',
          quantizationConfigHash: 'mlx-4bit-g64-dora-ckpt',
        },
        conditionalKeys: {
          osBuild: 'macos-26.2-25C56',
          driverOrSdkVersion: 'metal-4.0',
        },
        auditMetadata: {
          deviceId: 'Apple-M5-10C-GPU',
          hostNode: 'macos_m5_air',
          osName: 'macOS Tahoe',
          osVersion: '26.2',
          osPatch: '26.2.0',
        },
      },
      environmentFingerprint: sha256Hex('arm64:metal_mlx:mlx-0.24.2:dora:gradckpt').slice(0, 16),
      workloadFingerprint: 'train-ctx2048-b1-ckpt',
      outcome: 'passed',
      lifecycleStatus: 'active',
      dimensions: {
        structural: 'passed',
        behavioral: 'passed',
        operational: 'passed',
      },
      applicability: {
        maxContextLength: 2048,
        maxBatchSize: 1,
        supportedDtypes: ['affine_4bit'],
        supportedAttentionBackends: ['metal4_nax_sdpa'],
        supportedCacheDtypes: ['bf16'],
        resourceEnvelope: { maxRamBytes: 24_000_000_000 },
      },
      measurements: {
        peakRamBytes: 17_970_000_000,
        prefillTokensPerSec: 194,
        decodeTokensPerSec: 0,
        perplexityDeltaPct: -4.2,
      },
      limitations: ['Requires --grad-checkpoint; Air thermal envelope slows ~32% after 5 min sustained load.'],
      verifiedAt: '2026-12-15T19:40:00Z',
    },
    {
      evidenceId: 'ev-cuda-deltanet-oom',
      subjectArtifactSha256: '7712fe90a43c88b2e51d60a9c34f7b18e9204c51a6b7d8e9f0a1b2c3d4e5f607',
      subjectName: 'Gated-DeltaNet-3B-Recurrent',
      capabilityId: 'custom.gated_deltanet_ssm',
      operation: 'train',
      environment: {
        invalidationKeys: {
          hardwareArchitecture: 'x86_64',
          acceleratorBackend: 'cuda',
          deviceMemoryBytes: 12_884_901_888,
          runtimeName: 'pytorch',
          runtimeVersion: '2.6.0',
          kernelBackend: 'triton_custom',
          weightDtype: 'bf16',
          kvCacheDtype: 'bf16',
        },
        conditionalKeys: {
          osBuild: 'arch-6.13.4',
          driverOrSdkVersion: 'nvidia-570.86',
        },
        auditMetadata: {
          deviceId: 'RTX-5070-0',
          hostNode: 'arch_rtx5070',
          osName: 'Arch Linux',
          osVersion: 'rolling',
          osPatch: '2026.12.10',
        },
      },
      environmentFingerprint: sha256Hex('x86_64:cuda:triton:bf16:deltanet').slice(0, 16),
      workloadFingerprint: 'train-ctx16384-b4',
      outcome: 'failed',
      lifecycleStatus: 'active',
      dimensions: {
        structural: 'passed',
        behavioral: 'unknown',
        operational: 'failed',
      },
      applicability: {
        maxContextLength: 16384,
        maxBatchSize: 4,
        supportedDtypes: ['bf16'],
        supportedAttentionBackends: ['triton_custom'],
        supportedCacheDtypes: ['bf16'],
        resourceEnvelope: { maxRamBytes: 24_000_000_000, maxVramBytes: 11_400_000_000 },
      },
      measurements: {
        peakVramBytes: 12_400_000_000,
      },
      limitations: ['Passed structural load, failed operational VRAM ceiling on 12 GB RTX 5070 at batch 4.'],
      verifiedAt: '2026-12-15T22:10:00Z',
    },
  ];
}

// Automated Optimization 3-Stage Elimination Funnel
export interface OptimizationTarget {
  maxMemoryGb: number;
  minBenchmarkScore: number;
  maxLatencyMs: number;
  maxPplRegressionPct: number;
  preferredBackend: ComputeBackend;
  maxTrials: number;
  maxWallClockMinutes: number;
  maxThermalThrottleSeconds: number;
}

export interface OptimizationCandidate {
  id: string;
  label: string;
  transforms: string[];
  supportedBackends: ComputeBackend[];
  memoryGb: number;
  latencyMs: number;
  throughputTokSec: number;
  proxyPplRegressionPct: number;
  jsonValidityPct: number;
  benchmarkScore: number;
}

export interface FunnelCandidateResult extends OptimizationCandidate {
  stageOutcome:
    | 'ELIMINATED_STAGE_1_ANALYTICAL'
    | 'ELIMINATED_STAGE_2_PROXY_GATE'
    | 'DOMINATED_STAGE_3'
    | 'PARETO_OPTIMAL';
  reason: string;
}

export const SEED_OPTIMIZATION_CANDIDATES: OptimizationCandidate[] = [
  {
    id: 'opt-baseline-bf16',
    label: 'Baseline Gemma-3-12B BF16',
    transforms: ['Unmodified BF16 Baseline (Kaggle)'],
    supportedBackends: ['cuda', 'metal_mlx'],
    memoryGb: 24.36,
    latencyMs: 38,
    throughputTokSec: 26,
    proxyPplRegressionPct: 0.0,
    jsonValidityPct: 99.2,
    benchmarkScore: 78.4,
  },
  {
    id: 'opt-ane-pal4-mlstate',
    label: 'CoreML ANE 4-bit Palettized + MLState KV',
    transforms: ['4-bit LUT Palettization', 'FP16 Range Clamped', 'Static Buckets [128..2048]'],
    supportedBackends: ['apple_ane', 'metal_mlx'],
    memoryGb: 3.4,
    latencyMs: 14,
    throughputTokSec: 71,
    proxyPplRegressionPct: 1.1,
    jsonValidityPct: 98.9,
    benchmarkScore: 77.4,
  },
  {
    id: 'opt-int8-smooth',
    label: 'INT8 SmoothQuant',
    transforms: ['INT8 Weight+Act Quantization'],
    supportedBackends: ['cuda', 'metal_mlx'],
    memoryGb: 9.1,
    latencyMs: 24,
    throughputTokSec: 42,
    proxyPplRegressionPct: 0.8,
    jsonValidityPct: 99.0,
    benchmarkScore: 77.9,
  },
  {
    id: 'opt-awq-int4',
    label: 'AWQ INT4 (g=128)',
    transforms: ['AWQ INT4 Weight-Only'],
    supportedBackends: ['cuda'],
    memoryGb: 5.4,
    latencyMs: 11,
    throughputTokSec: 94,
    proxyPplRegressionPct: 1.4,
    jsonValidityPct: 98.4,
    benchmarkScore: 77.1,
  },
  {
    id: 'opt-mlx-4bit-g64',
    label: 'MLX Affine 4-bit (g=64)',
    transforms: ['MLX Affine 4-bit', 'Unquantized Embed/Head'],
    supportedBackends: ['metal_mlx'],
    memoryGb: 5.2,
    latencyMs: 19,
    throughputTokSec: 53,
    proxyPplRegressionPct: 1.2,
    jsonValidityPct: 98.7,
    benchmarkScore: 77.3,
  },
  {
    id: 'opt-mlx-4bit-vocab',
    label: 'MLX 4-bit + Conservative Vocab Prune (-18%)',
    transforms: ['MLX Affine 4-bit', 'TOK-001 Conservative Prune'],
    supportedBackends: ['metal_mlx', 'cuda'],
    memoryGb: 4.7,
    latencyMs: 14,
    throughputTokSec: 71,
    proxyPplRegressionPct: 1.7,
    jsonValidityPct: 98.5,
    benchmarkScore: 76.9,
  },
  {
    id: 'opt-gguf-q4km',
    label: 'GGUF Q4_K_M + Speculative Draft',
    transforms: ['GGUF Q4_K_M', 'Aligned Draft Pair'],
    supportedBackends: ['cuda', 'metal_mlx', 'cpu'],
    memoryGb: 5.6,
    latencyMs: 9,
    throughputTokSec: 112,
    proxyPplRegressionPct: 2.1,
    jsonValidityPct: 98.1,
    benchmarkScore: 76.6,
  },
  {
    id: 'opt-int3-prune-aggressive',
    label: 'INT3 + 25% Layer Drop (Unrecovered)',
    transforms: ['INT3 Quant', 'Structured Layer Removal (8 layers)'],
    supportedBackends: ['cuda', 'metal_mlx'],
    memoryGb: 3.1,
    latencyMs: 8,
    throughputTokSec: 128,
    proxyPplRegressionPct: 22.4,
    jsonValidityPct: 79.0,
    benchmarkScore: 61.2,
  },
  {
    id: 'opt-int2-extreme',
    label: 'INT2 Group-32 Extreme Compression',
    transforms: ['INT2 Quant', 'Aggressive Vocab Prune'],
    supportedBackends: ['cuda', 'metal_mlx'],
    memoryGb: 2.4,
    latencyMs: 12,
    throughputTokSec: 83,
    proxyPplRegressionPct: 38.6,
    jsonValidityPct: 54.0,
    benchmarkScore: 48.5,
  },
  {
    id: 'opt-awq-4bit-distilled',
    label: 'INT4 + Targeted Logit Distillation',
    transforms: ['INT4 Quant', '20% Head Prune', 'Logit Distillation Recovery'],
    supportedBackends: ['cuda', 'metal_mlx'],
    memoryGb: 4.9,
    latencyMs: 10,
    throughputTokSec: 102,
    proxyPplRegressionPct: 1.1,
    jsonValidityPct: 99.1,
    benchmarkScore: 77.6,
  },
];

export function runThreeStageOptimizationFunnel(
  candidates: OptimizationCandidate[],
  target: OptimizationTarget
): FunnelCandidateResult[] {
  const stage2Survivors: OptimizationCandidate[] = [];
  const results: FunnelCandidateResult[] = [];

  for (const c of candidates) {
    // Stage 1: Analytical Pre-Filter (0 seconds)
    if (c.memoryGb > target.maxMemoryGb) {
      results.push({
        ...c,
        stageOutcome: 'ELIMINATED_STAGE_1_ANALYTICAL',
        reason: `Memory ${c.memoryGb.toFixed(1)} GB exceeds target ceiling (${target.maxMemoryGb} GB).`,
      });
      continue;
    }
    if (!c.supportedBackends.includes(target.preferredBackend)) {
      results.push({
        ...c,
        stageOutcome: 'ELIMINATED_STAGE_1_ANALYTICAL',
        reason: `No certified kernel support for backend "${target.preferredBackend}".`,
      });
      continue;
    }

    // Stage 2: Fast Proxy Gate (128-sample perplexity, JSON validity, latency)
    if (c.proxyPplRegressionPct > target.maxPplRegressionPct) {
      results.push({
        ...c,
        stageOutcome: 'ELIMINATED_STAGE_2_PROXY_GATE',
        reason: `Proxy perplexity degraded +${c.proxyPplRegressionPct.toFixed(1)}% (exceeds hard ${target.maxPplRegressionPct}% cutoff).`,
      });
      continue;
    }
    if (c.latencyMs > target.maxLatencyMs) {
      results.push({
        ...c,
        stageOutcome: 'ELIMINATED_STAGE_2_PROXY_GATE',
        reason: `Measured latency ${c.latencyMs} ms exceeds target ceiling (${target.maxLatencyMs} ms).`,
      });
      continue;
    }
    if (c.benchmarkScore < target.minBenchmarkScore) {
      results.push({
        ...c,
        stageOutcome: 'ELIMINATED_STAGE_2_PROXY_GATE',
        reason: `Benchmark score ${c.benchmarkScore.toFixed(1)} below minimum acceptable floor (${target.minBenchmarkScore}).`,
      });
      continue;
    }

    stage2Survivors.push(c);
  }

  // Stage 3: Select Pareto-Optimal frontier (maximize benchmarkScore, minimize memoryGb & latencyMs)
  for (const c of stage2Survivors) {
    const dominatedBy = stage2Survivors.find(
      (other) =>
        other.id !== c.id &&
        other.benchmarkScore >= c.benchmarkScore &&
        other.memoryGb <= c.memoryGb &&
        other.latencyMs <= c.latencyMs &&
        (other.benchmarkScore > c.benchmarkScore ||
          other.memoryGb < c.memoryGb ||
          other.latencyMs < c.latencyMs)
    );

    if (dominatedBy) {
      results.push({
        ...c,
        stageOutcome: 'DOMINATED_STAGE_3',
        reason: `Dominated by ${dominatedBy.label} (better or equal quality, memory, and latency).`,
      });
    } else {
      results.push({
        ...c,
        stageOutcome: 'PARETO_OPTIMAL',
        reason: 'Retained on Pareto-optimal quality/memory/latency frontier.',
      });
    }
  }

  return results;
}
