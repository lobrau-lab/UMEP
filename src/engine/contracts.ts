// Canonical UMEP Data Contracts (Contract Freeze 001 + Foundation Amendments)
// Covers SEC-001, COMP-001, TOK-001, ISO-001, ENV-001, IPC-001, BND-001, REP-001, CAS-001, PRO-001, LIN-001

export type OperatingLevel = 'standard' | 'advanced' | 'research';

export type TrustTier = 'core' | 'extensions' | 'research_laboratory';

export type ComputeBackend = 'cuda' | 'metal_mlx' | 'cpu' | 'external';

export type SubjectKind =
  | 'neural_network'
  | 'state_space'
  | 'diffusion'
  | 'hybrid_graph'
  | 'custom_subject';

export type ArtifactMaturity =
  | 'CREATED'
  | 'TRAINING'
  | 'TRAINED'
  | 'EVALUATED'
  | 'OPTIMIZED'
  | 'VALIDATED'
  | 'APPROVED'
  | 'RELEASED'
  | 'DEPRECATED'
  | 'EXPERIMENTAL'
  | 'REJECTED';

export type JobOutcome =
  | 'QUEUED'
  | 'LEASED'
  | 'PROCESSING'
  | 'AWAITING_REVIEW'
  | 'SUCCEEDED'
  | 'DONE_DEGRADED'
  | 'FAILED'
  | 'BLOCKED'
  | 'CANCELLED';

export interface EngineeringSubject {
  id: string;
  subjectKind: SubjectKind;
  schemaVersion: string;
  maturity: ArtifactMaturity;
  trustTier: 'extensions' | 'research_laboratory';
  identity: {
    name: string;
    version: string;
    architectureId: string;
    architectureVersion: string;
    family: string;
  };
  artifacts: Array<{
    role: 'weights' | 'tokenizer' | 'config' | 'adapter' | 'state_graph' | 'custom';
    relativePath: string;
    sha256: string;
    sizeBytes: number;
    format: string;
  }>;
  resourceProfile: {
    parameterCount?: number;
    staticFootprintBytes: number;
    minimumVramBytes?: number;
    minimumRamBytes: number;
    supportedBackends: ComputeBackend[];
  };
  declaredCapabilities: string[];
  extensions: Record<
    string,
    {
      schemaUri: string;
      payload: Record<string, unknown>;
    }
  >;
  tokenizerSha256?: string;
  createdAt: string;
  lineage: ArtifactProductionLineage;
}

export interface ArtifactProductionLineage {
  artifactSha256: string;
  producingCapabilityId: string;
  producingCapabilityVersion: string;
  operatorBundleSha256: string;
  runtimeEnvironmentHash: string;
  sourceArtifactHashes: string[];
  jobId: string;
  leaseId: string;
  fencingToken: number;
  producedAt: string;
}

export interface ExecutionEnvironmentFingerprint {
  invalidationKeys: {
    hardwareArchitecture: string;
    acceleratorBackend: ComputeBackend;
    deviceMemoryBytes: number;
    runtimeName: string;
    runtimeVersion: string;
    kernelBackend: string;
    weightDtype: string;
    kvCacheDtype: string;
    quantizationMethod?: string;
    quantizationConfigHash?: string;
  };
  conditionalKeys: {
    osBuild: string;
    driverOrSdkVersion: string;
  };
  auditMetadata: {
    deviceId: string;
    hostNode: string;
    osName: string;
    osVersion: string;
    osPatch: string;
  };
}

export interface CompatibilityEvidence {
  evidenceId: string;
  subjectArtifactSha256: string;
  subjectName: string;
  capabilityId: string;
  operation:
    | 'inspect'
    | 'train'
    | 'finetune'
    | 'quantize'
    | 'convert'
    | 'infer'
    | 'speculative_draft';
  environment: ExecutionEnvironmentFingerprint;
  environmentFingerprint: string;
  workloadFingerprint: string;
  outcome: 'passed' | 'partial' | 'failed';
  lifecycleStatus: 'active' | 'stale' | 'revoked';
  invalidation?: {
    reason: string;
    invalidatedAt: string;
    policyVersion: string;
  };
  dimensions: {
    structural: 'passed' | 'failed' | 'unknown';
    behavioral: 'passed' | 'degraded' | 'failed' | 'unknown';
    operational: 'passed' | 'failed' | 'unknown';
  };
  applicability: {
    maxContextLength: number;
    maxBatchSize: number;
    supportedDtypes: string[];
    supportedAttentionBackends: string[];
    supportedCacheDtypes: string[];
    resourceEnvelope: {
      maxRamBytes: number;
      maxVramBytes?: number;
    };
  };
  measurements: {
    peakVramBytes?: number;
    peakRamBytes?: number;
    prefillTokensPerSec?: number;
    decodeTokensPerSec?: number;
    numericalError?: number;
    perplexityDeltaPct?: number;
  };
  limitations: string[];
  verifiedAt: string;
}

export interface TokenizerSemantics {
  modelId: string;
  modelName: string;
  modelArtifactSha256: string;
  rawTokenizerFileSha256: string;
  canonicalSemanticsSha256: string;
  algorithm: 'BPE' | 'Unigram' | 'WordPiece' | 'SentencePiece';
  logicalVocabSize: number;
  physicalEmbeddingRows: number;
  paddingPolicy: 'none' | 'physical_only' | 'masked_reserved_tokens';
  componentDigests: {
    vocabMappingSha256: string;
    addedTokensSha256: string;
    specialTokensSha256: string;
    normalizerSha256: string;
    preTokenizerSha256: string;
    mergeOrScoreRulesSha256: string;
    postProcessorSha256: string;
    decoderSha256: string;
  };
}

export interface SpeculativePairValidation {
  draftModelSha256: string;
  targetModelSha256: string;
  status: 'compatible' | 'incompatible' | 'unknown';
  mismatchReasons: string[];
  verifiedAt: string;
}

export interface TierPromotionRecord {
  promotionId: string;
  capabilityId: string;
  capabilityName: string;
  capabilityVersion: string;
  sourceTier: 'research_laboratory';
  targetTier: 'extensions';
  status:
    | 'EXPERIMENTAL'
    | 'CONTRACT_AUDIT'
    | 'ISOLATED_BENCHMARK'
    | 'SECURITY_REVIEW'
    | 'PROMOTION_REVIEW'
    | 'PROMOTED'
    | 'REJECTED'
    | 'REVOKED';
  replayClass: 'bitwise_deterministic' | 'numerically_deterministic' | 'statistically_reproducible';
  candidate: {
    packageSha256: string;
    engineContractVersion: string;
    dependencyLockSha256: string;
    artifactManifestSha256: string;
  };
  evidence: Array<{
    evidenceId: string;
    category:
      | 'schema'
      | 'contract'
      | 'determinism'
      | 'checkpoint'
      | 'resource'
      | 'security'
      | 'behavior'
      | 'compatibility';
    result: 'passed' | 'partial' | 'failed';
    evidenceArtifactSha256: string;
    environmentFingerprint: string;
    testSuiteVersion: string;
    verifiedAt: string;
  }>;
  targetEnvironments: string[];
  policyVersion: string;
  approval?: {
    approvedBy: string;
    approvalRecordId: string;
    approvedAt: string;
  };
}

export interface OperatorCapabilityBundle {
  bundleId: string;
  capabilityId: string;
  version: string;
  engineContractVersion: string;
  installStage: 'BUILT' | 'VERIFIED' | 'PROMOTED' | 'INSTALLED' | 'HEALTH_CHECKED';
  customOps: Array<{ opName: string; opVersion: string; inputShapesSchema: string }>;
  runtimeTargets: Array<{
    platformKey: 'linux-x86_64-cuda' | 'macos-arm64-mlx' | 'linux-x86_64-cpu';
    dependencyLockSha256: string;
    entrypointModule: string;
    abiTag: string;
    warmupRequired: boolean;
    warmupTimeoutMs: number;
    available: boolean;
  }>;
  linkedWeightArtifacts: Array<{
    artifactSha256: string;
    modelName: string;
    sizeGb: number;
    format: string;
  }>;
}

export interface ArtifactCommitRecord {
  commitId: string;
  artifactSha256: string;
  modelName: string;
  sizeBytes: number;
  commitState: 'PENDING_COMMIT' | 'STAGED_VERIFIED' | 'RENAMED_CAS' | 'COMMITTED' | 'GC_ELIGIBLE';
  stagingDirPath: string;
  casTargetPath: string;
  sameFilesystemMount: boolean;
  leaseId: string;
  fencingToken: number;
  committedAt?: string;
}

export interface HardwareNodeProfile {
  id: string;
  name: string;
  role: string;
  platform: 'linux' | 'macos';
  architecture: 'x86_64' | 'arm64';
  backend: ComputeBackend;
  osVersion: string;
  memoryLabel: string;
  totalMemoryGb: number;
  effectiveGpuCeilingGb: number;
  bandwidthGbPerSec: number;
  thermalProfile: string;
  sandboxDriver: 'linux_bwrap_landlock_seccomp' | 'macos_seatbelt';
  filesystemCloneMode: 'apfs_clone' | 'btrfs_reflink' | 'copy';
  deviceNodes: string[];
  baseRuntimeHash: string;
  startupHooksAuditPassed: boolean;
  activeLeases: number;
  maxConcurrentLeases: number;
  notes: string;
}

export interface UnknownCapabilityEntry {
  id: string;
  subjectName: string;
  detectedFormat: string;
  sha256: string;
  stage:
    | 'UNKNOWN'
    | 'PRESERVED'
    | 'INSPECTED'
    | 'RESEARCHED'
    | 'EXPERIMENTAL'
    | 'VALIDATED'
    | 'APPROVED'
    | 'AVAILABLE';
  preservedFields: string[];
  unrecognizedKeys: string[];
  integrationNote: string;
}

export interface DatasetRecord {
  id: string;
  name: string;
  format: 'JSONL' | 'Parquet' | 'Multimodal-Tar';
  modality: 'Text / Instruction' | 'Code / Unit-Test' | 'Preference (DPO/ORPO)' | 'Vision-Language';
  samples: number;
  estimatedTokensM: number;
  duplicatePct: number;
  piiFlags: number;
  contaminationRisk: 'Low' | 'Audited Clean' | 'Flagged (1.4%)';
  qualityScore: number;
  preferredNode: string;
  sha256: string;
  singleLineJsonlVerified: boolean;
}

export interface JobLeaseRecord {
  jobId: string;
  title: string;
  domain: string;
  method: string;
  modelName: string;
  trustTier: 'extensions' | 'research_laboratory';
  nodeId: string;
  leaseId: string;
  fencingToken: number;
  outcome: JobOutcome;
  currentStep: number;
  totalSteps: number;
  loss: number;
  tokensPerSec: number;
  peakMemoryGb: number;
  telemetryFile: string;
  checkpointStatus: 'none' | 'requested_safe_point' | 'verified_staged' | 'checkpoint_unavailable';
}

export interface PipelineNode {
  id: string;
  domainId: string;
  label: string;
  category:
    | 'input'
    | 'dataset'
    | 'tokenizer'
    | 'training'
    | 'evaluation'
    | 'optimization'
    | 'conversion'
    | 'approval'
    | 'deployment';
  status: 'idle' | 'running' | 'passed' | 'awaiting_approval' | 'blocked';
  engineId: string;
  summary: string;
}

export interface DomainMapping {
  number: string;
  id: string;
  name: string;
  shortName: string;
  group: 'control' | 'core' | 'evolution' | 'runtime';
  subEngines: string[];
  ecosystemBoundary: string;
  minLevel: OperatingLevel;
}

export const DOMAIN_MAPPINGS: DomainMapping[] = [
  {
    number: '00',
    id: 'overview',
    name: 'Control Plane Overview',
    shortName: 'Overview',
    group: 'control',
    subEngines: ['Three-Tier Authority Matrix', 'P0 Foundation Gates', 'Fenced Lease Ledger'],
    ecosystemBoundary: 'UMEP Core single-host Tauri/Rust control plane; metadata & authorization only',
    minLevel: 'standard',
  },
  {
    number: '01',
    id: 'architecture',
    name: 'Architecture Laboratory',
    shortName: '01. Architecture Lab',
    group: 'core',
    subEngines: ['01 Model Architecture', '02 Model Creation'],
    ecosystemBoundary: 'Distinguishes visual/JSON specs from verified executable implementations',
    minLevel: 'standard',
  },
  {
    number: '02',
    id: 'tokenizer',
    name: 'Tokenizer Laboratory',
    shortName: '02. Tokenizer Lab',
    group: 'core',
    subEngines: ['03 Tokenizer Engineering', 'TOK-001 Vocabulary Pruning & Semantics'],
    ecosystemBoundary: 'Optional capability; enforces canonical semantic hash & speculative pairing',
    minLevel: 'standard',
  },
  {
    number: '03',
    id: 'dataset',
    name: 'Dataset Engineering',
    shortName: '03. Dataset Engineering',
    group: 'core',
    subEngines: ['04 Dataset Engineering'],
    ecosystemBoundary: 'CPU-bound ingestion/dedup/PII jobs routed preferentially to HP Slim (32 GB RAM)',
    minLevel: 'standard',
  },
  {
    number: '04',
    id: 'training',
    name: 'Training Laboratory',
    shortName: '04. Training Lab',
    group: 'core',
    subEngines: ['05 Training Lab', '06 Fine-Tuning Lab'],
    ecosystemBoundary: 'Task-level routing (MLX on M5 32 GB; CUDA/PEFT on RTX 5070 12 GB); no cross-LAN tensor sharding',
    minLevel: 'standard',
  },
  {
    number: '05',
    id: 'surgery',
    name: 'Model Surgery',
    shortName: '05. Model Surgery',
    group: 'evolution',
    subEngines: ['08 Model Surgery', '16 Model Merging'],
    ecosystemBoundary: 'Isolated staging only; enforces tied-embedding & tensor-shape invariants',
    minLevel: 'advanced',
  },
  {
    number: '06',
    id: 'transfer',
    name: 'Knowledge Transfer',
    shortName: '06. Knowledge Transfer',
    group: 'evolution',
    subEngines: ['07 Knowledge Transfer'],
    ecosystemBoundary: 'Supports text-level teacher outputs to decouple teacher/student tokenizers',
    minLevel: 'advanced',
  },
  {
    number: '07',
    id: 'optimization',
    name: 'Optimization Laboratory',
    shortName: '07. Optimization Lab',
    group: 'evolution',
    subEngines: ['09 Model Optimization', '10 Quantization'],
    ecosystemBoundary: 'Gated by 3-stage elimination funnel before full Pareto sweeps',
    minLevel: 'standard',
  },
  {
    number: '08',
    id: 'evaluation',
    name: 'Evaluation & Capability Graph',
    shortName: '08. Evaluation & Graph',
    group: 'evolution',
    subEngines: ['12 Model Introspection', '13 Evaluation', 'COMP-001 Capability Graph'],
    ecosystemBoundary: 'Independent verification worker; controls VERIFYING -> AWAITING_REVIEW gate',
    minLevel: 'standard',
  },
  {
    number: '09',
    id: 'multimodal',
    name: 'Multimodal & Inference',
    shortName: '09. Multimodal & Inference',
    group: 'runtime',
    subEngines: ['11 Multimodal Engineering', '14 Inference Engineering'],
    ecosystemBoundary: 'Multi-encoder/projector manifests; verification harness delegating serving to EVR-universe (evrd)',
    minLevel: 'advanced',
  },
  {
    number: '10',
    id: 'compute',
    name: 'Compute & Isolation',
    shortName: '10. Compute & Isolation',
    group: 'runtime',
    subEngines: ['17 Distributed Compute', '23 Monitoring', 'ISO-001 / ENV-001'],
    ecosystemBoundary: 'Local OS sandboxing (bwrap/Landlock/Seatbelt) + immutable uv COW layers; delegates multi-node to SovereignGrid',
    minLevel: 'standard',
  },
  {
    number: '11',
    id: 'security',
    name: 'Security & Promotion',
    shortName: '11. Security & Promotion',
    group: 'runtime',
    subEngines: ['22 Security & Governance', '24 Developer SDK', 'SEC-001 / BND-001 / OMEM'],
    ecosystemBoundary: 'Bounded Draft 2020-12 intake worker, Unknown Capability Protocol, and Research->Extensions promotion gates',
    minLevel: 'research',
  },
  {
    number: '12',
    id: 'registry',
    name: 'Registry & Pipelines',
    shortName: '12. Registry & Pipelines',
    group: 'runtime',
    subEngines: ['15 Model Conversion', '18 Automated Research', '19 Pipeline Engineering', '20 Registry', '21 Deployment'],
    ecosystemBoundary: 'SQLite WAL ledger + same-mount staging-to-CAS atomic commit recovery (CAS-001) + versioned workflow DAG',
    minLevel: 'standard',
  },
];

export const HARDWARE_NODES: HardwareNodeProfile[] = [
  {
    id: 'macos_m5_air',
    name: 'Apple M5 MacBook (32 GB Unified)',
    role: 'Primary MLX LoRA / QLoRA / DoRA & 4-bit 14B–24B Local Training',
    platform: 'macos',
    architecture: 'arm64',
    backend: 'metal_mlx',
    osVersion: 'macOS 26.2 (Tahoe) · Metal 4 TensorOps NAX',
    memoryLabel: '32 GB Unified (~24 GB default wired cap, 26 GB sysctl max)',
    totalMemoryGb: 32,
    effectiveGpuCeilingGb: 24,
    bandwidthGbPerSec: 153,
    thermalProfile: 'Passive Air (~68% sustained after 5m, 35W->20W) / Active Pro fan option',
    sandboxDriver: 'macos_seatbelt',
    filesystemCloneMode: 'apfs_clone',
    deviceNodes: ['AGXAccelerator', 'AppleEmbeddedGPU', 'IOSurfaceRootUserClient', 'MetalLeaseUDS'],
    baseRuntimeHash: 'sha256:9f41c8e2b7a0d19e3c4b71a20e8d44f0',
    startupHooksAuditPassed: true,
    activeLeases: 1,
    maxConcurrentLeases: 1,
    notes: 'Uses M5 GPU Neural Accelerators via MLX (requires macOS 26.2+). ANE (16-core, ~32 MB SRAM) is ignored for LLM backprop.',
  },
  {
    id: 'arch_rtx5070',
    name: 'Arch Workstation (RTX 5070 12 GB)',
    role: 'CUDA BF16 / QLoRA / Unsloth / FlashAttention-2 & Fast Eval',
    platform: 'linux',
    architecture: 'x86_64',
    backend: 'cuda',
    osVersion: 'Arch Linux 6.13 · CUDA 12.8 (sm_120 Blackwell)',
    memoryLabel: '12 GB GDDR7 VRAM + 64 GB System RAM',
    totalMemoryGb: 12,
    effectiveGpuCeilingGb: 11.4,
    bandwidthGbPerSec: 672,
    thermalProfile: 'Active dual-fan desktop cooling (sustained 250W TDP)',
    sandboxDriver: 'linux_bwrap_landlock_seccomp',
    filesystemCloneMode: 'btrfs_reflink',
    deviceNodes: ['/dev/nvidia0', '/dev/nvidiactl', '/dev/nvidia-uvm', '/dev/nvidia-uvm-tools', '/dev/dri/renderD128'],
    baseRuntimeHash: 'sha256:4d19a0f8c31b22e77a1c08d59b12e4f1',
    startupHooksAuditPassed: true,
    activeLeases: 1,
    maxConcurrentLeases: 2,
    notes: 'Device access scoped via bwrap + Landlock; seccomp blocks high-risk kernel syscalls only. Requires preflight UVM check.',
  },
  {
    id: 'hp_slim_cpu',
    name: 'HP Slim Utility Node (32 GB RAM)',
    role: 'CPU Dataset Ingestion, MinHash Deduplication, PII Audit & Tokenizer Builds',
    platform: 'linux',
    architecture: 'x86_64',
    backend: 'cpu',
    osVersion: 'Linux 6.12 · Polars / PyArrow / HF Tokenizers',
    memoryLabel: '32 GB DDR5 System RAM (CPU-only)',
    totalMemoryGb: 32,
    effectiveGpuCeilingGb: 0,
    bandwidthGbPerSec: 64,
    thermalProfile: 'Continuous background CPU batch worker',
    sandboxDriver: 'linux_bwrap_landlock_seccomp',
    filesystemCloneMode: 'copy',
    deviceNodes: ['/dev/null', '/dev/urandom'],
    baseRuntimeHash: 'sha256:7b22c1e904d8fa11c309b5e812d0a7c3',
    startupHooksAuditPassed: true,
    activeLeases: 1,
    maxConcurrentLeases: 4,
    notes: 'Preferred target for CPU-bound Dataset Engineering & TOK-001 canonicalization without contending with GPU VRAM.',
  },
];

export const INITIAL_SUBJECTS: EngineeringSubject[] = [
  {
    id: 'subj-qwen3-8b-bf16',
    subjectKind: 'neural_network',
    schemaVersion: '1.0.0',
    maturity: 'VALIDATED',
    trustTier: 'extensions',
    identity: {
      name: 'Qwen3-8B-Instruct-Base',
      version: '1.0.0',
      architectureId: 'dense_transformer_gqa',
      architectureVersion: '2.1.0',
      family: 'Dense Transformer (GQA + RoPE + SwiGLU)',
    },
    artifacts: [
      {
        role: 'weights',
        relativePath: 'cas/8b/model.safetensors',
        sha256: 'a81e7f42c90b11d4e21a09c5f83e7b21d6409a81f2c3e4d5b6a79801c2d3e4f5',
        sizeBytes: 16_040_000_000,
        format: 'safetensors',
      },
      {
        role: 'tokenizer',
        relativePath: 'cas/8b/tokenizer.json',
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        sizeBytes: 11_420_000,
        format: 'hf_tokenizers_bpe',
      },
    ],
    resourceProfile: {
      parameterCount: 8_030_000_000,
      staticFootprintBytes: 16_051_420_000,
      minimumVramBytes: 17_460_000_000,
      minimumRamBytes: 20_000_000_000,
      supportedBackends: ['cuda', 'metal_mlx'],
    },
    declaredCapabilities: ['inspect', 'finetune', 'quantize', 'convert', 'infer', 'vocab_prune'],
    extensions: {
      'umep.transformer': {
        schemaUri: 'cas://schemas/dense-transformer-2.1.schema.json',
        payload: { numLayers: 36, hiddenDim: 4096, numHeads: 32, numKvHeads: 8, vocabSize: 151936 },
      },
    },
    tokenizerSha256: 'e3b0c44298fc1c149afbf4c8996fb924',
    createdAt: '2026-12-10T14:22:00Z',
    lineage: {
      artifactSha256: 'a81e7f42c90b11d4e21a09c5f83e7b21d6409a81f2c3e4d5b6a79801c2d3e4f5',
      producingCapabilityId: 'umep.import.hf_safetensors',
      producingCapabilityVersion: '1.2.0',
      operatorBundleSha256: 'b120e4a98f7c3312',
      runtimeEnvironmentHash: 'sha256:4d19a0f8c31b22e7',
      sourceArtifactHashes: ['hf://Qwen/Qwen3-8B@main'],
      jobId: 'job-001',
      leaseId: 'lease-001',
      fencingToken: 12,
      producedAt: '2026-12-10T14:22:00Z',
    },
  },
  {
    id: 'subj-qwen3-14b-mlx4',
    subjectKind: 'neural_network',
    schemaVersion: '1.0.0',
    maturity: 'APPROVED',
    trustTier: 'extensions',
    identity: {
      name: 'Qwen3-14B-MLX-4bit',
      version: '1.1.0',
      architectureId: 'dense_transformer_gqa',
      architectureVersion: '2.1.0',
      family: 'Dense Transformer (MLX Affine 4-bit g64)',
    },
    artifacts: [
      {
        role: 'weights',
        relativePath: 'cas/14b-mlx4/weights.safetensors',
        sha256: 'c42d9a18e55b77c3d10f92a6b84c2e11a7203f91e4b5c6d7a8b90123d4e5f6a7',
        sizeBytes: 8_420_000_000,
        format: 'mlx_safetensors',
      },
    ],
    resourceProfile: {
      parameterCount: 14_770_000_000,
      staticFootprintBytes: 8_420_000_000,
      minimumVramBytes: 9_160_000_000,
      minimumRamBytes: 14_500_000_000,
      supportedBackends: ['metal_mlx'],
    },
    declaredCapabilities: ['inspect', 'finetune', 'infer', 'speculative_target'],
    extensions: {
      'umep.mlx_quant': {
        schemaUri: 'cas://schemas/mlx-affine-quant-1.0.schema.json',
        payload: { bits: 4, groupSize: 64, unquantizedEmbeddings: true },
      },
    },
    tokenizerSha256: 'e3b0c44298fc1c149afbf4c8996fb924',
    createdAt: '2026-12-12T09:10:00Z',
    lineage: {
      artifactSha256: 'c42d9a18e55b77c3d10f92a6b84c2e11a7203f91e4b5c6d7a8b90123d4e5f6a7',
      producingCapabilityId: 'umep.quant.mlx_affine',
      producingCapabilityVersion: '0.24.2',
      operatorBundleSha256: 'c908f1b24a6e7741',
      runtimeEnvironmentHash: 'sha256:9f41c8e2b7a0d19e',
      sourceArtifactHashes: ['a81e7f42c90b11d4e21a09c5f83e7b21'],
      jobId: 'job-004',
      leaseId: 'lease-019',
      fencingToken: 28,
      producedAt: '2026-12-12T09:10:00Z',
    },
  },
  {
    id: 'subj-delta-22b-q4',
    subjectKind: 'neural_network',
    schemaVersion: '1.0.0',
    maturity: 'OPTIMIZED',
    trustTier: 'extensions',
    identity: {
      name: 'Codestral-22B-MLX-4bit',
      version: '1.0.2',
      architectureId: 'dense_transformer_gqa',
      architectureVersion: '2.1.0',
      family: 'Dense Code Transformer (13.2 GB 4-bit)',
    },
    artifacts: [
      {
        role: 'weights',
        relativePath: 'cas/22b-mlx4/model.safetensors',
        sha256: 'f19a8c33d72e44b1a60c89e2f51d3a77c8901e23f4a5b6c7d8e9f012a3b4c5d6',
        sizeBytes: 13_220_000_000,
        format: 'mlx_safetensors',
      },
    ],
    resourceProfile: {
      parameterCount: 22_250_000_000,
      staticFootprintBytes: 13_220_000_000,
      minimumVramBytes: 17_970_000_000,
      minimumRamBytes: 20_340_000_000,
      supportedBackends: ['metal_mlx', 'cuda'],
    },
    declaredCapabilities: ['inspect', 'finetune', 'infer', 'vocab_prune'],
    extensions: {
      'umep.mlx_quant': {
        schemaUri: 'cas://schemas/mlx-affine-quant-1.0.schema.json',
        payload: { bits: 4, groupSize: 64, gradCheckpointRecommended: true },
      },
    },
    createdAt: '2026-12-14T16:45:00Z',
    lineage: {
      artifactSha256: 'f19a8c33d72e44b1a60c89e2f51d3a77c8901e23f4a5b6c7d8e9f012a3b4c5d6',
      producingCapabilityId: 'umep.quant.mlx_affine',
      producingCapabilityVersion: '0.24.2',
      operatorBundleSha256: 'c908f1b24a6e7741',
      runtimeEnvironmentHash: 'sha256:9f41c8e2b7a0d19e',
      sourceArtifactHashes: ['hf://mistralai/Codestral-22B-v0.1'],
      jobId: 'job-011',
      leaseId: 'lease-041',
      fencingToken: 44,
      producedAt: '2026-12-14T16:45:00Z',
    },
  },
  {
    id: 'subj-evrbin-deltanet',
    subjectKind: 'state_space',
    schemaVersion: '1.0.0',
    maturity: 'EXPERIMENTAL',
    trustTier: 'research_laboratory',
    identity: {
      name: 'Gated-DeltaNet-3B-Recurrent',
      version: '0.3.0-exp',
      architectureId: 'custom.gated_deltanet_ssm',
      architectureVersion: '0.3.0',
      family: 'State-Space Hybrid (.evrbin Recurrent Prototype)',
    },
    artifacts: [
      {
        role: 'state_graph',
        relativePath: 'cas/exp/deltanet-3b.evrbin',
        sha256: '7712fe90a43c88b2e51d60a9c34f7b18e9204c51a6b7d8e9f0a1b2c3d4e5f607',
        sizeBytes: 6_140_000_000,
        format: 'evrbin_v2',
      },
    ],
    resourceProfile: {
      parameterCount: 3_100_000_000,
      staticFootprintBytes: 6_140_000_000,
      minimumVramBytes: 7_800_000_000,
      minimumRamBytes: 10_000_000_000,
      supportedBackends: ['metal_mlx', 'cuda'],
    },
    declaredCapabilities: ['inspect', 'train_experimental', 'forward_pass'],
    extensions: {
      'research.deltanet': {
        schemaUri: 'cas://schemas/deltanet-recurrent-0.3.schema.json',
        payload: { stateDim: 128, chunkSize: 64, hybridAttentionEveryN: 4, customMetalKernel: true },
      },
    },
    createdAt: '2026-12-15T20:15:00Z',
    lineage: {
      artifactSha256: '7712fe90a43c88b2e51d60a9c34f7b18e9204c51a6b7d8e9f0a1b2c3d4e5f607',
      producingCapabilityId: 'research.deltanet_trainer',
      producingCapabilityVersion: '0.3.0-exp',
      operatorBundleSha256: 'e014d9a72c8b5519',
      runtimeEnvironmentHash: 'sha256:9f41c8e2b7a0d19e',
      sourceArtifactHashes: ['scratch://seed-42'],
      jobId: 'job-018',
      leaseId: 'lease-062',
      fencingToken: 71,
      producedAt: '2026-12-15T20:15:00Z',
    },
  },
];

export const INITIAL_DATASETS: DatasetRecord[] = [
  {
    id: 'ds-code-sft-v3',
    name: 'Rust-TS-Systems-SFT-v3',
    format: 'JSONL',
    modality: 'Code / Unit-Test',
    samples: 4_280,
    estimatedTokensM: 6.4,
    duplicatePct: 0.4,
    piiFlags: 0,
    contaminationRisk: 'Audited Clean',
    qualityScore: 94.2,
    preferredNode: 'hp_slim_cpu',
    sha256: 'd4a1e908f32b7c15',
    singleLineJsonlVerified: true,
  },
  {
    id: 'ds-reasoning-orpo',
    name: 'Local-Preference-ORPO-Pairs',
    format: 'JSONL',
    modality: 'Preference (DPO/ORPO)',
    samples: 2_650,
    estimatedTokensM: 4.1,
    duplicatePct: 0.9,
    piiFlags: 0,
    contaminationRisk: 'Low',
    qualityScore: 91.8,
    preferredNode: 'hp_slim_cpu',
    sha256: '91c8f402a71d3e64',
    singleLineJsonlVerified: true,
  },
  {
    id: 'ds-multimodal-docs',
    name: 'Technical-Diagrams-VLM-Mix',
    format: 'Parquet',
    modality: 'Vision-Language',
    samples: 18_500,
    estimatedTokensM: 22.8,
    duplicatePct: 2.1,
    piiFlags: 3,
    contaminationRisk: 'Flagged (1.4%)',
    qualityScore: 86.5,
    preferredNode: 'hp_slim_cpu',
    sha256: '55b2a719c04e8f21',
    singleLineJsonlVerified: false,
  },
];

export const INITIAL_PROMOTIONS: TierPromotionRecord[] = [
  {
    promotionId: 'promo-deltanet-030',
    capabilityId: 'custom.gated_deltanet_ssm',
    capabilityName: 'Gated DeltaNet Recurrent Operator (.evrbin)',
    capabilityVersion: '0.3.0',
    sourceTier: 'research_laboratory',
    targetTier: 'extensions',
    status: 'ISOLATED_BENCHMARK',
    replayClass: 'numerically_deterministic',
    candidate: {
      packageSha256: 'e014d9a72c8b5519a031f2e4',
      engineContractVersion: '1.2.0',
      dependencyLockSha256: '71ab90c2f3d8e110',
      artifactManifestSha256: '7712fe90a43c88b2',
    },
    evidence: [
      {
        evidenceId: 'ev-schema-01',
        category: 'schema',
        result: 'passed',
        evidenceArtifactSha256: '11a2b3c4d5e6',
        environmentFingerprint: 'sec001-draft2020-12-v1',
        testSuiteVersion: '1.0.4',
        verifiedAt: '2026-12-15T21:00:00Z',
      },
      {
        evidenceId: 'ev-contract-02',
        category: 'contract',
        result: 'passed',
        evidenceArtifactSha256: '22b3c4d5e6f7',
        environmentFingerprint: 'umep-engine-rpc-1.2',
        testSuiteVersion: '1.0.4',
        verifiedAt: '2026-12-15T21:04:00Z',
      },
      {
        evidenceId: 'ev-ckpt-03',
        category: 'checkpoint',
        result: 'passed',
        evidenceArtifactSha256: '33c4d5e6f708',
        environmentFingerprint: 'macos-arm64-mlx-0.24',
        testSuiteVersion: '1.0.4',
        verifiedAt: '2026-12-15T21:18:00Z',
      },
      {
        evidenceId: 'ev-sec-04',
        category: 'security',
        result: 'partial',
        evidenceArtifactSha256: '44d5e6f70819',
        environmentFingerprint: 'seatbelt-tahoe-v2',
        testSuiteVersion: '1.0.4',
        verifiedAt: '2026-12-15T21:25:00Z',
      },
    ],
    targetEnvironments: ['macos-arm64-mlx (M5 32 GB)', 'linux-x86_64-cuda (RTX 5070)'],
    policyVersion: 'umep-promo-policy-1.1.0',
  },
];

export const INITIAL_OPERATOR_BUNDLES: OperatorCapabilityBundle[] = [
  {
    bundleId: 'bnd-dense-gqa-210',
    capabilityId: 'dense_transformer_gqa',
    version: '2.1.0',
    engineContractVersion: '1.2.0',
    installStage: 'HEALTH_CHECKED',
    customOps: [
      { opName: 'fused_rope_qk', opVersion: '2.1.0', inputShapesSchema: '[B, H, T, D]' },
      { opName: 'sdpa_gqa_kv_cache', opVersion: '2.1.0', inputShapesSchema: '[B, H_kv, T, D]' },
    ],
    runtimeTargets: [
      {
        platformKey: 'linux-x86_64-cuda',
        dependencyLockSha256: '4d19a0f8c31b22e7',
        entrypointModule: 'umep_cuda.dense_gqa',
        abiTag: 'cp312-linux_x86_64-cuda128-sm120',
        warmupRequired: true,
        warmupTimeoutMs: 120_000,
        available: true,
      },
      {
        platformKey: 'macos-arm64-mlx',
        dependencyLockSha256: '9f41c8e2b7a0d19e',
        entrypointModule: 'umep_mlx.dense_gqa',
        abiTag: 'cp312-macos_26_arm64-metal4',
        warmupRequired: false,
        warmupTimeoutMs: 30_000,
        available: true,
      },
    ],
    linkedWeightArtifacts: [
      { artifactSha256: 'a81e7f42c90b11d4', modelName: 'Qwen3-8B-Instruct-Base', sizeGb: 16.04, format: 'safetensors' },
      { artifactSha256: 'c42d9a18e55b77c3', modelName: 'Qwen3-14B-MLX-4bit', sizeGb: 8.42, format: 'mlx_safetensors' },
      { artifactSha256: 'f19a8c33d72e44b1', modelName: 'Codestral-22B-MLX-4bit', sizeGb: 13.22, format: 'mlx_safetensors' },
    ],
  },
  {
    bundleId: 'bnd-deltanet-030',
    capabilityId: 'custom.gated_deltanet_ssm',
    version: '0.3.0-exp',
    engineContractVersion: '1.2.0',
    installStage: 'VERIFIED',
    customOps: [
      { opName: 'chunked_delta_recurrence', opVersion: '0.3.0', inputShapesSchema: '[B, T, H, D_state]' },
    ],
    runtimeTargets: [
      {
        platformKey: 'macos-arm64-mlx',
        dependencyLockSha256: 'e014d9a72c8b5519',
        entrypointModule: 'research_deltanet.mlx_op',
        abiTag: 'cp312-macos_26_arm64-metal4',
        warmupRequired: true,
        warmupTimeoutMs: 90_000,
        available: true,
      },
      {
        platformKey: 'linux-x86_64-cuda',
        dependencyLockSha256: 'pending_sm120_cubin',
        entrypointModule: 'research_deltanet.triton_op',
        abiTag: 'cp312-linux_x86_64-sm120',
        warmupRequired: true,
        warmupTimeoutMs: 180_000,
        available: false,
      },
    ],
    linkedWeightArtifacts: [
      { artifactSha256: '7712fe90a43c88b2', modelName: 'Gated-DeltaNet-3B-Recurrent', sizeGb: 6.14, format: 'evrbin_v2' },
    ],
  },
];

export const INITIAL_UNKNOWN_CAPABILITIES: UnknownCapabilityEntry[] = [
  {
    id: 'unk-titans-mem-01',
    subjectName: 'Titans-Neural-Memory-1.8B',
    detectedFormat: 'custom_safetensors + memory_graph.json',
    sha256: '99a1e442c01f8b73',
    stage: 'INSPECTED',
    preservedFields: ['manifestVersion', 'tensor_index', 'sha256_tree', 'test_time_memory_mlp'],
    unrecognizedKeys: ['memory_surprise_decay', 'persistent_kv_slots', 'online_weight_update_rule'],
    integrationNote: 'Original files preserved read-only. Forward-pass adapter scoped for Research Laboratory isolation.',
  },
  {
    id: 'unk-bitnet-b158',
    subjectName: 'BitNet-b1.58-Ternary-2B',
    detectedFormat: 'packed_ternary_2bit.bin',
    sha256: '38c4b119d72a6e04',
    stage: 'EXPERIMENTAL',
    preservedFields: ['ternary_pack_stride', 'activation_scale_quant'],
    unrecognizedKeys: ['lut_kernel_sm120_hint'],
    integrationNote: 'Running isolated forward-pass benchmarks; blocked from Extensions until REP-001 replay evidence passes.',
  },
];

export const INITIAL_COMMITS: ArtifactCommitRecord[] = [
  {
    commitId: 'cmt-104',
    artifactSha256: 'c42d9a18e55b77c3d10f92a6b84c2e11',
    modelName: 'Qwen3-14B-MLX-4bit',
    sizeBytes: 8_420_000_000,
    commitState: 'COMMITTED',
    stagingDirPath: '~/umep/cas/.staging/lease-019',
    casTargetPath: '~/umep/cas/objects/c4/2d9a18e55b77c3',
    sameFilesystemMount: true,
    leaseId: 'lease-019',
    fencingToken: 28,
    committedAt: '2026-12-12T09:10:12Z',
  },
  {
    commitId: 'cmt-105',
    artifactSha256: 'f19a8c33d72e44b1a60c89e2f51d3a77',
    modelName: 'Codestral-22B-MLX-4bit-DoRA-ckpt400',
    sizeBytes: 184_000_000,
    commitState: 'PENDING_COMMIT',
    stagingDirPath: '~/umep/cas/.staging/lease-068',
    casTargetPath: '~/umep/cas/objects/f1/9a8c33d72e44b1',
    sameFilesystemMount: true,
    leaseId: 'lease-068',
    fencingToken: 74,
  },
];

export const INITIAL_JOBS: JobLeaseRecord[] = [
  {
    jobId: 'job-209',
    title: 'Codestral-22B-MLX-4bit DoRA SFT (r=16, --grad-checkpoint)',
    domain: '04. Training Lab',
    method: 'DoRA (MLX 4-bit QLoRA)',
    modelName: 'Codestral-22B-MLX-4bit',
    trustTier: 'extensions',
    nodeId: 'macos_m5_air',
    leaseId: 'lease-068',
    fencingToken: 74,
    outcome: 'PROCESSING',
    currentStep: 380,
    totalSteps: 600,
    loss: 0.842,
    tokensPerSec: 194,
    peakMemoryGb: 17.97,
    telemetryFile: 'runs/job-209/step_metrics.jsonl',
    checkpointStatus: 'verified_staged',
  },
  {
    jobId: 'job-210',
    title: 'Qwen3-8B CUDA 4K->32K Context Envelope Verification',
    domain: '08. Evaluation & Graph',
    method: 'COMP-001 Verification Suite',
    modelName: 'Qwen3-8B-Instruct-Base',
    trustTier: 'extensions',
    nodeId: 'arch_rtx5070',
    leaseId: 'lease-069',
    fencingToken: 75,
    outcome: 'AWAITING_REVIEW',
    currentStep: 256,
    totalSteps: 256,
    loss: 0,
    tokensPerSec: 112,
    peakMemoryGb: 11.2,
    telemetryFile: 'runs/job-210/eval_metrics.jsonl',
    checkpointStatus: 'none',
  },
  {
    jobId: 'job-211',
    title: 'Gated-DeltaNet-3B Recurrent Kernel Sandbox Benchmark',
    domain: '11. Security & Promotion',
    method: 'ISOLATED_BENCHMARK',
    modelName: 'Gated-DeltaNet-3B-Recurrent',
    trustTier: 'research_laboratory',
    nodeId: 'macos_m5_air',
    leaseId: 'lease-070',
    fencingToken: 76,
    outcome: 'QUEUED',
    currentStep: 0,
    totalSteps: 128,
    loss: 0,
    tokensPerSec: 0,
    peakMemoryGb: 7.8,
    telemetryFile: 'runs/job-211/sandbox_probe.jsonl',
    checkpointStatus: 'none',
  },
];

export const INITIAL_PIPELINE_NODES: PipelineNode[] = [
  {
    id: 'pn-1',
    domainId: '01',
    label: 'Import Model Artifact',
    category: 'input',
    status: 'passed',
    engineId: 'umep.import.safetensors',
    summary: 'Codestral-22B-MLX-4bit · SHA-256 verified',
  },
  {
    id: 'pn-2',
    domainId: '03',
    label: 'Dataset Clean & Dedup',
    category: 'dataset',
    status: 'passed',
    engineId: 'umep.dataset.polars_cpu',
    summary: 'HP Slim CPU · 4,280 single-line JSONL rows',
  },
  {
    id: 'pn-3',
    domainId: '02',
    label: 'TOK-001 Semantics Audit',
    category: 'tokenizer',
    status: 'passed',
    engineId: 'umep.tokenizer.canonicalizer',
    summary: '8 component digests verified · Byte fallback intact',
  },
  {
    id: 'pn-4',
    domainId: '04',
    label: 'MLX DoRA Training',
    category: 'training',
    status: 'running',
    engineId: 'umep.train.mlx_lm_lora',
    summary: 'M5 32 GB · --grad-checkpoint · Peak 17.97 GB',
  },
  {
    id: 'pn-5',
    domainId: '08',
    label: 'Independent Eval Worker',
    category: 'evaluation',
    status: 'idle',
    engineId: 'umep.eval.frozen_suite',
    summary: 'REP-001 policy · Perplexity + Unit-test pass rate',
  },
  {
    id: 'pn-6',
    domainId: '07',
    label: '3-Stage Pareto Funnel',
    category: 'optimization',
    status: 'idle',
    engineId: 'umep.opt.pareto_funnel',
    summary: 'Target <= 16 GB · Max PPL regression 15%',
  },
  {
    id: 'pn-7',
    domainId: '11',
    label: 'Human Release Gate',
    category: 'approval',
    status: 'awaiting_approval',
    engineId: 'umep.core.approval_gate',
    summary: 'Blocks automatic release · Requires human sign-off',
  },
  {
    id: 'pn-8',
    domainId: '09',
    label: 'EVR-Universe Verification',
    category: 'deployment',
    status: 'idle',
    engineId: 'evrd.verify_adapter',
    summary: 'Hands off validated artifact to evrd serving plane',
  },
];
