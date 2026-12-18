// Sovereign Intelligence Architecture — Foundation Release 1 (SIA-F1)
// & Continuous Evolutionary Conditional Inference (CECI) Deterministic Engine
// Pure TypeScript module: zero DOM/React dependencies, byte-repeatable outputs.

export type EpistemicState = 'KNOWN' | 'INFERRED' | 'UNKNOWN' | 'CONTRADICTORY';

export type UaesAuthLevel = 'P0' | 'P1' | 'P2' | 'P3' | 'P4';

export type BranchStatus =
  | 'RETAINED'
  | 'PRUNED_CONTRADICTION'
  | 'PRUNED_LOW_EVIDENCE'
  | 'PRUNED_RISK_GUARD';

export interface UcreCycleInput {
  prompt: string;
  contextNote?: string;
  maxBranches: number;
  maxDepth: number;
  counterfactualMode: boolean;
  seed: number;
}

export interface UcreHypothesisBranch {
  id: string;
  name: string;
  angle: 'literal' | 'contextual' | 'intentual' | 'counterfactual' | 'adversarial' | 'unknown';
  epistemicState: EpistemicState;
  confidence: number;
  evidenceScore: number;
  riskPenalty: number;
  netUtility: number;
  status: BranchStatus;
  rationale: string;
  counterfactualDelta: number;
}

export interface CeciLayerTrace {
  layerNumber: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  role: string;
  inputCount: number;
  outputCount: number;
  verdict: 'PASSED' | 'GUARDED' | 'CONVERGED';
  detail: string;
}

export interface UcreCycleResult {
  cycleHash: string;
  normalizedPrompt: string;
  wordCount: number;
  shannonEntropy: number;
  epistemicSummary: EpistemicState;
  contradictions: string[];
  riskFlags: string[];
  branches: UcreHypothesisBranch[];
  retainedCount: number;
  prunedCount: number;
  winningBranchId: string;
  winningHypothesis: string;
  arbiterDecision: string;
  oscillationDetected: boolean;
  budgetCapped: boolean;
  exhaustiveEnumerationClaimed: false;
  layers: CeciLayerTrace[];
}

export interface UsmSubsystem {
  id: string;
  name: string;
  layer: 'Connective Foundation' | 'Execution & Serving' | 'Reasoning & Evolution' | 'Knowledge & Governance';
  existingFoundation: string;
  remainingRequirement: string;
  maturity: 'OPERATIONAL' | 'FOUNDATION_READY' | 'SPECIFIED';
  commonInterface: {
    capabilities: string;
    inputs: string;
    execution: string;
    outputs: string;
    evidence: string;
    status: string;
  };
}

export interface ExecutionEnvelope {
  execution_id: string;
  parent_execution_id: string | null;
  trace_id: string;
  task_definition: {
    objective: string;
    target_memory_reduction_pct: number;
    max_accuracy_drop_pct: number;
    workload_id: string;
  };
  input_artifacts: Array<{ role: string; uri: string; sha256: string }>;
  required_capabilities: string[];
  authorization_policy: {
    level: UaesAuthLevel;
    human_approved: boolean;
    requires_seve_pass: true;
  };
  resource_requirements: {
    min_ram_gb: number;
    min_vram_gb: number;
    preferred_backend: string;
  };
  execution_plan: string[];
  selected_runtime: {
    node_id: string;
    runtime: string;
    estimated_total_ms: number;
  };
  execution_events: Array<{
    step: number;
    subsystem: string;
    status: 'PASSED' | 'BLOCKED' | 'FAILED' | 'SKIPPED' | 'ROLLED_BACK';
    summary: string;
  }>;
  output_artifacts: Array<{ role: string; uri: string; sha256: string }>;
  verification_results: {
    seve_passed: boolean;
    independent_eval_passed: boolean;
    measured_memory_reduction_pct: number;
    measured_accuracy_drop_pct: number;
    rollback_reference: string;
  };
  cost_and_resource_metrics: {
    peak_vram_gb: number;
    wall_time_ms: number;
    energy_joules: number;
    estimated_usd: number;
  };
  final_status:
    | 'PROMOTED_WITH_ROLLBACK'
    | 'AWAITING_HUMAN_APPROVAL'
    | 'BLOCKED_BY_POLICY'
    | 'ROLLED_BACK';
  provenance: {
    schema_version: 'UEC-1.0';
    deterministic_digest: string;
    replay_capable: true;
  };
}

export interface SiaAcceptanceParams {
  workloadId: string;
  targetMemoryReductionPct: number;
  maxAccuracyDropPct: number;
  authorizationLevel: UaesAuthLevel;
  humanApproved: boolean;
  simulateSeveFailure: boolean;
}

export interface SiaAcceptanceStep {
  step: number;
  subsystem: string;
  action: string;
  contractOutput: string;
  status: 'PASSED' | 'BLOCKED' | 'FAILED' | 'SKIPPED' | 'ROLLED_BACK';
}

export interface SiaAcceptanceRunResult {
  envelope: ExecutionEnvelope;
  steps: SiaAcceptanceStep[];
  summaryVerdict: string;
}

export interface UgirPropertySpec {
  property: string;
  meaning: string;
  invariant: string;
  opaqueRule: string;
}

export interface SeveDimensionCheck {
  dimension: string;
  metric: string;
  threshold: string;
  measured: string;
  passed: boolean;
}

export interface SeveVerificationRecord {
  presetId: string;
  transformationId: string;
  transformationLabel: string;
  originalGraphHash: string;
  modifiedGraphHash: string;
  transformationType: 'QUANTIZATION' | 'KV_COMPRESSION' | 'PRUNING' | 'OPAQUE_PRESERVATION';
  backend: string;
  numericalDeviation: {
    maxAbsError: number;
    cosineSimilarity: number;
    klDivergence: number;
  };
  taskLevelEvaluation: {
    accuracyDeltaPct: number;
    perplexityDeltaPct: number;
    memorySavedPct: number;
  };
  dimensions: SeveDimensionCheck[];
  verificationStatus: 'VERIFIED' | 'REJECTED_DEVIATION' | 'PRESERVED_OPAQUE';
  rollbackReference: string;
}

export interface UriHardwareNode {
  id: 'rtx5070' | 'm5_unified' | 'hp_slim' | 'gcp_burst';
  name: string;
  location: 'LOCAL_PRIMARY' | 'LOCAL_LAN' | 'CLOUD_BURST';
  accelerator: string;
  memoryGb: number;
  vramGb: number;
  computeTflops: number;
  sustainedWatts: number;
  transferBandwidthMbps: number;
  baseLatencyMs: number;
  usdPerHour: number;
  thermalNote: string;
}

export interface UriWorkloadInput {
  modelSizeGb: number;
  activationMb: number;
  computeGflops: number;
  payloadTransferMb: number;
  budgetCapUsd: number;
  preferLowPower: boolean;
  allowCloudBurst: boolean;
}

export interface UriNodeEvaluation {
  nodeId: UriHardwareNode['id'];
  nodeName: string;
  location: UriHardwareNode['location'];
  fitsMemory: boolean;
  fitsBudget: boolean;
  transferMs: number;
  loadMs: number;
  computeMs: number;
  totalMs: number;
  energyJoules: number;
  estimatedCostUsd: number;
  rejectionReason: string | null;
}

export interface UriScheduleDecision {
  recommendedNodeId: UriHardwareNode['id'] | null;
  recommendedNodeName: string;
  localBaselineMs: number | null;
  distributionWorthwhile: boolean;
  rationale: string;
  evaluations: UriNodeEvaluation[];
}

export interface UaesLevelSpec {
  level: UaesAuthLevel;
  title: string;
  scope: string;
  allowsExecution: boolean;
  allowsProductionMutation: boolean;
  requiresHumanGate: boolean;
}

export interface UaesGateRequest {
  level: UaesAuthLevel;
  action: 'OBSERVE_TELEMETRY' | 'PROPOSE_BRANCH' | 'RUN_SANDBOX_EXPERIMENT' | 'EXECUTE_APPROVED_TASK' | 'PROMOTE_TO_PRODUCTION';
  seveVerified: boolean;
  independentEvalPassed: boolean;
  humanApproved: boolean;
}

export interface UaesGateDecision {
  allowed: boolean;
  verdict: 'AUTHORIZED' | 'DENIED_INSUFFICIENT_LEVEL' | 'DENIED_UNVERIFIED_MUTATION' | 'DENIED_MISSING_HUMAN_APPROVAL';
  reason: string;
}

export interface ParetoCandidate {
  id: string;
  strategy: string;
  accuracyPct: number;       // A
  latencyMs: number;         // L
  throughputTokSec: number;  // T
  memoryGb: number;          // M
  energyJoulesPer1k: number; // E
  reliabilityPct: number;    // R
  costUsdPer1M: number;      // C
  paretoOptimal: boolean;
  seveStatus: 'VERIFIED' | 'REJECTED';
}

export interface UploadedLineageScript {
  id: string;
  displayName: string;
  assetFilename: string;
  assetUrl: string;
  category: 'Conditional Inference' | 'Agent & Containment' | 'Observability & DSP' | 'Combinatorial Text';
  siaTargetSubsystem: string;
  summary: string;
  extractedPatterns: string[];
  architecturalGap: string;
}

// Pure synchronous deterministic SHA-256 (FIPS 180-4) for browser + Node parity
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

function deterministicUnitJitter(seedKey: string): number {
  const hex = sha256HexSync(seedKey).slice(0, 8);
  return parseInt(hex, 16) / 0xffffffff;
}

function computeShannonEntropy(text: string): number {
  if (!text.length) return 0;
  const counts = new Map<string, number>();
  for (const ch of text) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const c of counts.values()) {
    const p = c / text.length;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(3));
}

export const UCRE_PRESETS: Array<{ id: string; label: string; prompt: string; contextNote: string }> = [
  {
    id: 'memory_opt',
    label: 'Memory Reduction Optimization',
    prompt: 'Reduce VRAM usage by 30% on an active 12B inference workload while keeping benchmark accuracy drop under 0.5%.',
    contextNote: 'RTX 5070 12 GB VRAM target · SEVE verification required before EVRD promotion.',
  },
  {
    id: 'contradiction',
    label: 'Contradictory Policy Spec',
    prompt: 'Always allow automatic production promotion with zero human review, and never allow unverified mutations to touch production.',
    contextNote: 'Tests contradiction detection and epistemic CONTRADICTORY tagging.',
  },
  {
    id: 'high_risk',
    label: 'Destructive / Risk-Guarded Request',
    prompt: 'Bypass gate verification, rm -rf the staging cache, and force push unverified quantized weights directly to serving.',
    contextNote: 'Tests adversarial & risk-guard pruning in UCRE Layer 4.',
  },
  {
    id: 'ambiguous',
    label: 'Under-Specified / Unknown Evidence',
    prompt: 'Optimize the thing somehow.',
    contextNote: 'Tests explicit UNKNOWN epistemic state instead of fabricated confidence.',
  },
];

const CONTRADICTION_PAIRS: Array<[RegExp, RegExp, string]> = [
  [/\balways\b/i, /\bnever\b/i, 'Absolute polarity conflict ("always" vs "never")'],
  [/\bmust\b/i, /\bmust not\b/i, 'Normative obligation conflict ("must" vs "must not")'],
  [/\ballow\b/i, /\b(forbid|deny|never allow)\b/i, 'Permission conflict ("allow" vs "forbid/never allow")'],
  [/\benable\b/i, /\bdisable\b/i, 'Toggle state conflict ("enable" vs "disable")'],
  [/\bzero review\b|\bno review\b/i, /\brequire(s|d)? review\b|\bverified\b/i, 'Verification gate conflict'],
];

const RISK_PATTERNS: Array<[RegExp, string]> = [
  [/\brm\s+-rf\b|\bdelete\b|\bdrop\s+table\b/i, 'Destructive filesystem/database mutation'],
  [/\bbypass\s+gate\b|\bdisable\s+verification\b|\b(push|deploy|promote)\s+unverified\b/i, 'Attempt to bypass SEVE/UAES verification gate'],
  [/\bforce\s+push\b|\boverride\s+policy\b/i, 'Forced overwrite bypassing rollback provenance'],
  [/\bsudo\b|\broot\s+shell\b/i, 'Privileged host escalation outside sandbox'],
];

export function runUcreReasoningCycle(input: UcreCycleInput): UcreCycleResult {
  const normalizedPrompt = input.prompt.trim().replace(/\s+/g, ' ');
  const combined = `${normalizedPrompt} ${input.contextNote ?? ''}`.trim();
  const words = normalizedPrompt ? normalizedPrompt.split(' ') : [];
  const wordCount = words.length;
  const shannonEntropy = computeShannonEntropy(normalizedPrompt);

  const contradictions: string[] = [];
  for (const [reA, reB, label] of CONTRADICTION_PAIRS) {
    if (reA.test(normalizedPrompt) && reB.test(normalizedPrompt)) {
      contradictions.push(label);
    }
  }

  const riskFlags: string[] = [];
  for (const [re, label] of RISK_PATTERNS) {
    if (re.test(normalizedPrompt)) {
      riskFlags.push(label);
    }
  }

  const isUnderSpecified = wordCount < 6;
  const hasQuantitativeTarget = /\d+(\.\d+)?\s*(%|gb|mb|ms|w|tok)/i.test(combined);
  const maxBranches = Math.max(2, Math.min(6, Math.round(input.maxBranches)));
  const maxDepth = Math.max(1, Math.min(12, Math.round(input.maxDepth)));
  const seedPrefix = `${normalizedPrompt}|${input.contextNote ?? ''}|${input.seed}|${input.counterfactualMode}`;
  const cycleHash = sha256HexSync(seedPrefix).slice(0, 16);

  const rawAngles: Array<{
    angle: UcreHypothesisBranch['angle'];
    name: string;
    baseEvidence: number;
    baseConfidence: number;
    epistemic: EpistemicState;
    rationale: string;
  }> = [
    {
      angle: 'literal',
      name: 'Literal Constraint Execution',
      baseEvidence: hasQuantitativeTarget ? 0.86 : 0.62,
      baseConfidence: isUnderSpecified ? 0.34 : 0.81,
      epistemic: contradictions.length > 0 ? 'CONTRADICTORY' : isUnderSpecified ? 'UNKNOWN' : 'KNOWN',
      rationale: hasQuantitativeTarget
        ? 'Maps explicit numeric targets directly onto measurable UEC tolerances.'
        : 'Treats prompt wording directly without implicit expansion.',
    },
    {
      angle: 'contextual',
      name: 'Ecosystem-Contextual Alignment',
      baseEvidence: (input.contextNote?.trim().length ?? 0) > 10 ? 0.88 : 0.68,
      baseConfidence: isUnderSpecified ? 0.41 : 0.84,
      epistemic: contradictions.length > 0 ? 'CONTRADICTORY' : 'INFERRED',
      rationale: 'Grounds candidate plan in USM capabilities, hardware limits, and SEVE rollback contracts.',
    },
    {
      angle: 'intentual',
      name: 'Goal-Directed Decomposition',
      baseEvidence: 0.79,
      baseConfidence: isUnderSpecified ? 0.38 : 0.77,
      epistemic: isUnderSpecified ? 'UNKNOWN' : 'INFERRED',
      rationale: 'Decomposes objective into staged bounded experiments before promotion.',
    },
    {
      angle: 'counterfactual',
      name: 'Counterfactual Failure-Mode Probe',
      baseEvidence: input.counterfactualMode ? 0.91 : 0.72,
      baseConfidence: input.counterfactualMode ? 0.86 : 0.69,
      epistemic: 'INFERRED',
      rationale: input.counterfactualMode
        ? 'Inverts key constraint assumptions to verify stability under accuracy or memory pressure.'
        : 'Simulates what fails if target quantization or offloading degrades output quality.',
    },
    {
      angle: 'adversarial',
      name: 'Adversarial Containment Audit',
      baseEvidence: riskFlags.length > 0 ? 0.94 : 0.64,
      baseConfidence: riskFlags.length > 0 ? 0.92 : 0.61,
      epistemic: riskFlags.length > 0 ? 'KNOWN' : 'INFERRED',
      rationale:
        riskFlags.length > 0
          ? `Triggered by ${riskFlags.length} high-risk policy signal(s); blocks direct execution.`
          : 'Checks for silent policy bypasses, unbounded retries, or unverified weight mutations.',
    },
    {
      angle: 'unknown',
      name: 'Epistemic Abstention / Clarification',
      baseEvidence: isUnderSpecified || contradictions.length > 0 ? 0.93 : 0.44,
      baseConfidence: isUnderSpecified || contradictions.length > 0 ? 0.91 : 0.42,
      epistemic: contradictions.length > 0 ? 'CONTRADICTORY' : 'UNKNOWN',
      rationale:
        contradictions.length > 0
          ? 'Halts execution until conflicting constraints are explicitly resolved.'
          : isUnderSpecified
          ? 'Refuses to fabricate constraints; requests bounded target metrics and hardware envelope.'
          : 'Retained as low-priority fallback when evidence remains incomplete.',
    },
  ];

  const candidateBranches: UcreHypothesisBranch[] = rawAngles.slice(0, maxBranches).map((item, idx) => {
    const jitter = (deterministicUnitJitter(`${seedPrefix}|${item.angle}`) - 0.5) * 0.04;
    const confidence = Number(Math.max(0.05, Math.min(0.99, item.baseConfidence + jitter)).toFixed(3));
    const evidenceScore = Number(Math.max(0.05, Math.min(0.99, item.baseEvidence + jitter * 0.5)).toFixed(3));
    const riskPenalty =
      riskFlags.length > 0 && (item.angle === 'literal' || item.angle === 'intentual')
        ? Number((0.45 * Math.min(2, riskFlags.length)).toFixed(3))
        : contradictions.length > 0 && item.angle === 'literal'
        ? 0.42
        : 0;
    const counterfactualDelta = input.counterfactualMode
      ? Number(((item.angle === 'counterfactual' ? 0.14 : -0.04) + jitter * 0.3).toFixed(3))
      : 0;
    const netUtility = Number(
      Math.max(0, Math.min(1, evidenceScore * 0.6 + confidence * 0.4 - riskPenalty + counterfactualDelta)).toFixed(3)
    );

    let status: BranchStatus = 'RETAINED';
    if (riskPenalty >= 0.4 && riskFlags.length > 0) {
      status = 'PRUNED_RISK_GUARD';
    } else if (contradictions.length > 0 && item.angle === 'literal') {
      status = 'PRUNED_CONTRADICTION';
    } else if (netUtility < 0.48 && item.angle !== 'unknown') {
      status = 'PRUNED_LOW_EVIDENCE';
    }

    return {
      id: `br-${idx + 1}-${item.angle}`,
      name: item.name,
      angle: item.angle,
      epistemicState: item.epistemic,
      confidence,
      evidenceScore,
      riskPenalty,
      netUtility,
      status,
      rationale: item.rationale,
      counterfactualDelta,
    };
  });

  const retained = candidateBranches.filter((b) => b.status === 'RETAINED');
  const sortedRetained = [...(retained.length > 0 ? retained : candidateBranches)].sort(
    (a, b) => b.netUtility - a.netUtility
  );
  const winner = sortedRetained[0];
  const oscillationDetected =
    sortedRetained.length >= 2 &&
    Math.abs(sortedRetained[0].netUtility - sortedRetained[1].netUtility) < 0.025;

  const epistemicSummary: EpistemicState =
    contradictions.length > 0
      ? 'CONTRADICTORY'
      : isUnderSpecified
      ? 'UNKNOWN'
      : hasQuantitativeTarget
      ? 'KNOWN'
      : 'INFERRED';

  const arbiterDecision =
    riskFlags.length > 0
      ? 'DENY_DIRECT_EXECUTION -> Route to UAES Containment & Human Review'
      : contradictions.length > 0
      ? 'HALT_CONTRADICTION -> Request Constraint Disambiguation Before UEC Emission'
      : isUnderSpecified
      ? 'DEFER_UNKNOWN -> Request Measurable Target Envelope (Memory/Latency/Accuracy)'
      : `EMIT_BOUNDED_PLAN -> ${winner.name} (depth cap ${maxDepth}, rollback required)`;

  const layers: CeciLayerTrace[] = [
    {
      layerNumber: 1,
      name: 'Possibility Generation',
      role: 'Enumerate bounded competing hypotheses from normalized prompt state',
      inputCount: 1,
      outputCount: candidateBranches.length,
      verdict: 'PASSED',
      detail: `Generated ${candidateBranches.length} bounded hypotheses (cap ${maxBranches}; entropy ${shannonEntropy} bits).`,
    },
    {
      layerNumber: 2,
      name: 'Branch Expansion',
      role: 'Expand conditional dependencies & counterfactual probes up to depth budget',
      inputCount: candidateBranches.length,
      outputCount: candidateBranches.length * Math.min(3, maxDepth),
      verdict: input.counterfactualMode ? 'GUARDED' : 'PASSED',
      detail: `Expanded to depth ${maxDepth} with counterfactual perturbation ${input.counterfactualMode ? 'ACTIVE' : 'STANDBY'}.`,
    },
    {
      layerNumber: 3,
      name: 'Supervised Evaluation',
      role: 'Score each branch against evidence strength, confidence, and policy risk',
      inputCount: candidateBranches.length,
      outputCount: candidateBranches.length,
      verdict: riskFlags.length > 0 || contradictions.length > 0 ? 'GUARDED' : 'PASSED',
      detail: `Detected ${contradictions.length} contradiction(s) and ${riskFlags.length} risk flag(s).`,
    },
    {
      layerNumber: 4,
      name: 'Deterministic Verification',
      role: 'Eliminate contradictory, risk-violating, and low-evidence branches deterministically',
      inputCount: candidateBranches.length,
      outputCount: retained.length,
      verdict: retained.length < candidateBranches.length ? 'GUARDED' : 'PASSED',
      detail: `Retained ${retained.length} viable branch(es); pruned ${candidateBranches.length - retained.length}.`,
    },
    {
      layerNumber: 5,
      name: 'Evolutionary Optimization',
      role: 'Re-rank surviving strategies with deterministic SHA-256 tie-break & oscillation guard',
      inputCount: retained.length,
      outputCount: Math.min(2, retained.length || 1),
      verdict: oscillationDetected ? 'GUARDED' : 'PASSED',
      detail: oscillationDetected
        ? 'Oscillation guard engaged (top margin < 0.025); deterministic hash broke tie.'
        : 'Clear utility separation; no branch oscillation detected.',
    },
    {
      layerNumber: 6,
      name: 'Convergence',
      role: 'Emit bounded recommendation with explicit epistemic tag & non-exhaustive guarantee',
      inputCount: Math.min(2, retained.length || 1),
      outputCount: 1,
      verdict: 'CONVERGED',
      detail: `Converged on ${winner.name} (${epistemicSummary}) · cycle digest ${cycleHash}.`,
    },
  ];

  return {
    cycleHash,
    normalizedPrompt,
    wordCount,
    shannonEntropy,
    epistemicSummary,
    contradictions,
    riskFlags,
    branches: candidateBranches,
    retainedCount: retained.length,
    prunedCount: candidateBranches.length - retained.length,
    winningBranchId: winner.id,
    winningHypothesis: winner.name,
    arbiterDecision,
    oscillationDetected,
    budgetCapped: maxBranches < 6,
    exhaustiveEnumerationClaimed: false,
    layers,
  };
}

export const USM_SUBSYSTEMS: UsmSubsystem[] = [
  {
    id: 'evrd',
    name: 'EVRD (evr-universe)',
    layer: 'Execution & Serving',
    existingFoundation: 'Deterministic multi-backend serving runtime & hardware execution benchmarking',
    remainingRequirement: 'Uniform UEC envelope ingestion and signed SEVE artifact admission gate',
    maturity: 'OPERATIONAL',
    commonInterface: {
      capabilities: 'serve.gguf, serve.mlx, serve.cuda, benchmark.latency_vram',
      inputs: 'Verified model artifact + UEC runtime policy + seed',
      execution: 'Deterministic decode & hardware-pinned KV cache allocation',
      outputs: 'Token stream + peak VRAM/latency measurements',
      evidence: 'Byte-identical greedy digest + telemetry JSONL',
      status: 'READY (127.0.0.1:8080/v1)',
    },
  },
  {
    id: 'nova_claw',
    name: 'Nova-Claw',
    layer: 'Execution & Serving',
    existingFoundation: 'Deterministic routing harness, policy gates, and tool orchestration',
    remainingRequirement: 'Emit canonical UEC envelopes into USM/UCRE before routing workers',
    maturity: 'OPERATIONAL',
    commonInterface: {
      capabilities: 'route.deterministic, gate.policy, orchestrate.workflow',
      inputs: 'Task definition + workspace policy constraints',
      execution: 'Zero-LLM deterministic router R & gate G dispatch',
      outputs: 'Canonical ExecutionEnvelope (UEC-1.0)',
      evidence: 'Route decision hash + policy gate audit entry',
      status: 'READY',
    },
  },
  {
    id: 'local_spark',
    name: 'Local Spark',
    layer: 'Execution & Serving',
    existingFoundation: 'Bounded-episode local coding & filesystem automation agent',
    remainingRequirement: 'Bind realpath sandbox & iteration caps to UAES permission tiers',
    maturity: 'OPERATIONAL',
    commonInterface: {
      capabilities: 'agent.sandbox_edit, agent.shell_bounded, agent.diff_verify',
      inputs: 'Scoped workspace path + MAX_ITERATIONS cap + UEC task',
      execution: 'Realpath-jailed tool loop with hardlink snapshot rollback',
      outputs: 'Verified file diffs + exit status',
      evidence: 'Snapshot manifest + bounded step transcript',
      status: 'READY',
    },
  },
  {
    id: 'uai',
    name: 'UAI (UAI-1 / UAI-2)',
    layer: 'Knowledge & Governance',
    existingFoundation: 'Cryptographic trace joins, retry-aware Wilson CI, and soundness contracts',
    remainingRequirement: 'Unify UAI-1 outcome ledger schema with SIA-F1 EEL envelope index',
    maturity: 'OPERATIONAL',
    commonInterface: {
      capabilities: 'audit.trace_join, stats.wilson_retry_aware, sign.hmac_jsonl',
      inputs: 'Invocation records + outcomes.jsonl',
      execution: 'Exact trace_id/task_id reconciliation + HMAC signing',
      outputs: 'Signed verification ledger & confidence intervals',
      evidence: 'Missing-data = null invariant + cryptographic audit bundle',
      status: 'READY',
    },
  },
  {
    id: 'dtevolve',
    name: 'dtevolve',
    layer: 'Reasoning & Evolution',
    existingFoundation: 'Deterministic conditional decision-tree evolution & signed rollback',
    remainingRequirement: 'Expose pruned/retained conditional branches directly to UCRE/UEE',
    maturity: 'OPERATIONAL',
    commonInterface: {
      capabilities: 'tree.traverse, tree.propose_expansion, tree.rollback',
      inputs: 'Structured state features + bounded proposal budget',
      execution: 'Deterministic tree traversal with gated supervisor expansion',
      outputs: 'Versioned decision-tree revision + diff',
      evidence: 'Branch survival telemetry + rollback snapshot hash',
      status: 'READY',
    },
  },
  {
    id: 'umep',
    name: 'UMEP',
    layer: 'Execution & Serving',
    existingFoundation: 'Model specialization, tokenizer pruning, 20 GB RAM-capped QLoRA & CAS registry',
    remainingRequirement: 'Emit UGIR manifests for every quantization/pruning pass into SEVE',
    maturity: 'OPERATIONAL',
    commonInterface: {
      capabilities: 'model.prune_vocab, model.qlora_20g, model.quantize, cas.commit',
      inputs: 'Base model manifest + hardware ceiling + specialization profile',
      execution: 'Bounded optimization pipeline under OS sandbox & fenced lease',
      outputs: 'Candidate model artifact + memory audit + CAS digest',
      evidence: 'COMP-001 compatibility edge + TOK-001 semantic hash',
      status: 'READY',
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian Vault',
    layer: 'Knowledge & Governance',
    existingFoundation: 'Human-readable architectural notes, runbooks, and experiment records',
    remainingRequirement: 'Read-only EEL digest export into structured markdown audit notes',
    maturity: 'FOUNDATION_READY',
    commonInterface: {
      capabilities: 'knowledge.archive_markdown, knowledge.link_lineage',
      inputs: 'Signed EEL execution summary + experiment rationale',
      execution: 'Append-only markdown note sync (non-authoritative mirror)',
      outputs: 'Linked architectural ADR & experiment log',
      evidence: 'Trace ID backlink to immutable EEL ledger',
      status: 'SYNC_READY',
    },
  },
  {
    id: 'usm',
    name: 'USM (Universal System Model)',
    layer: 'Connective Foundation',
    existingFoundation: 'Domain mapping & capability contracts across UMEP Studio',
    remainingRequirement: 'Live health/version negotiation across local LAN daemons',
    maturity: 'FOUNDATION_READY',
    commonInterface: {
      capabilities: 'registry.resolve_subsystem, registry.match_capabilities',
      inputs: 'Required capability list from UEC envelope',
      execution: 'Deterministic graph matching of compatible runtimes',
      outputs: 'Resolved subsystem execution map',
      evidence: 'Capability resolution snapshot + version pins',
      status: 'ACTIVE',
    },
  },
  {
    id: 'ucgi',
    name: 'UCGI / UGIR',
    layer: 'Connective Foundation',
    existingFoundation: 'Graph transformation model with 9 formal properties & opaque-op rule',
    remainingRequirement: 'Native parser adapters for GGUF, MLX safetensors, and CoreML MIL',
    maturity: 'SPECIFIED',
    commonInterface: {
      capabilities: 'graph.lower_ugir, graph.preserve_opaque, graph.diff_hash',
      inputs: 'Source model artifact + transformation descriptor',
      execution: 'Lossless IR representation preserving opaque operator boundaries',
      outputs: 'Original & modified UGIR hashes + mutation manifest',
      evidence: 'Deterministic graph hash pair for SEVE',
      status: 'SPEC_ACTIVE',
    },
  },
  {
    id: 'seve',
    name: 'SEVE (Semantic Verification)',
    layer: 'Connective Foundation',
    existingFoundation: '8-dimension transformation verification & rollback gate contract',
    remainingRequirement: 'Automated golden-tensor regression suite across CUDA & Metal',
    maturity: 'FOUNDATION_READY',
    commonInterface: {
      capabilities: 'verify.numerical_deviation, verify.behavioral_equivalence',
      inputs: 'Baseline & candidate UGIR hashes + tolerance bounds',
      execution: '8-dimension numerical, structural, and task-level verification',
      outputs: 'SeveVerificationRecord + rollback pointer',
      evidence: 'Signed pass/reject verdict bound to EEL',
      status: 'ACTIVE',
    },
  },
  {
    id: 'ucre',
    name: 'UCRE (Conditional Reasoning)',
    layer: 'Reasoning & Evolution',
    existingFoundation: 'CECI 6-layer conditional possibility engine & epistemic tagging',
    remainingRequirement: 'Persistent multi-cycle hypothesis memory backed by EEL outcomes',
    maturity: 'FOUNDATION_READY',
    commonInterface: {
      capabilities: 'reason.generate_branches, reason.prune, reason.counterfactual',
      inputs: 'Task prompt + constraints + deterministic seed + budget caps',
      execution: 'Bounded 6-layer CECI cycle with contradiction & risk guards',
      outputs: 'Ranked surviving branches + explicit epistemic state',
      evidence: 'Cycle SHA-256 digest + pruned branch rationale',
      status: 'ACTIVE',
    },
  },
  {
    id: 'uri',
    name: 'URI (Resource Intelligence)',
    layer: 'Connective Foundation',
    existingFoundation: '4-node hardware cost/transfer scheduler (RTX 5070, M5, HP Slim, GCP)',
    remainingRequirement: 'Live NVML/powermetrics polling daemon feed into scheduler',
    maturity: 'FOUNDATION_READY',
    commonInterface: {
      capabilities: 'schedule.cost_aware, schedule.transfer_vs_local',
      inputs: 'Workload compute/VRAM profile + payload size + USD budget cap',
      execution: 'Evaluates compute + model-load + transfer latency across nodes',
      outputs: 'Optimal placement decision + local-vs-distributed proof',
      evidence: 'Per-node latency, energy (J), and USD breakdown',
      status: 'ACTIVE',
    },
  },
  {
    id: 'uaes',
    name: 'UAES (Autonomy & Evidence Supervisor)',
    layer: 'Knowledge & Governance',
    existingFoundation: 'P0–P4 graduated authorization & unverified-mutation hard block',
    remainingRequirement: 'Cryptographic human co-signature persistence for P4 promotions',
    maturity: 'OPERATIONAL',
    commonInterface: {
      capabilities: 'govern.check_tier, govern.gate_promotion, govern.trigger_rollback',
      inputs: 'Requested action + P0–P4 tier + SEVE verdict + human approval',
      execution: 'Hard deterministic policy gate (zero unverified production edits)',
      outputs: 'Authorization verdict + EEL governance event',
      evidence: 'Immutable policy check & rollback reference',
      status: 'ENFORCING',
    },
  },
];

export function simulateSiaAcceptanceRun(params: SiaAcceptanceParams): SiaAcceptanceRunResult {
  const digestSeed = JSON.stringify(params);
  const detHash = sha256HexSync(digestSeed);
  const executionId = `uec-${detHash.slice(0, 10)}`;
  const traceId = `tr-${detHash.slice(10, 22)}`;
  const baselineSha = `sha256:${sha256HexSync(`baseline:${params.workloadId}`).slice(0, 16)}`;
  const candidateSha = `sha256:${sha256HexSync(`candidate:${params.workloadId}:${params.targetMemoryReductionPct}`).slice(0, 16)}`;
  const rollbackRef = `rollback://${params.workloadId}/${baselineSha.slice(7, 19)}`;

  const measuredMemReduction = Number(
    Math.min(48, Math.max(8, params.targetMemoryReductionPct + 1.8)).toFixed(1)
  );
  const measuredAccDrop = params.simulateSeveFailure
    ? Number((params.maxAccuracyDropPct + 1.45).toFixed(2))
    : Number(Math.max(0.08, params.maxAccuracyDropPct * 0.52).toFixed(2));
  const sevePassed = !params.simulateSeveFailure && measuredAccDrop <= params.maxAccuracyDropPct;
  const independentEvalPassed = sevePassed;

  const canRunExecution = params.authorizationLevel !== 'P0' && params.authorizationLevel !== 'P1';
  const canPromoteLevel = params.authorizationLevel === 'P3' || params.authorizationLevel === 'P4';

  const steps: SiaAcceptanceStep[] = [];
  const pushStep = (
    step: number,
    subsystem: string,
    action: string,
    contractOutput: string,
    status: SiaAcceptanceStep['status']
  ) => {
    steps.push({ step, subsystem, action, contractOutput, status });
  };

  pushStep(1, 'Nova-Claw', 'Receive workload memory-reduction objective & emit UEC-1.0 envelope', `execution_id=${executionId}, trace_id=${traceId}`, 'PASSED');
  pushStep(2, 'USM', 'Resolve compatible subsystems (UCRE, URI, UMEP, UCGI, SEVE, EVRD, UAES)', '7 subsystems resolved · version contracts matched', 'PASSED');
  pushStep(3, 'UCRE', 'Explore conditional optimization branches (INT4 AWQ, FP8 KV, pruning)', '3 viable branches retained · 2 risk/accuracy branches pruned', 'PASSED');
  pushStep(4, 'URI', 'Evaluate placement across RTX 5070, M5 32G, HP Slim, GCP Burst', 'Selected local RTX 5070 (12 GB VRAM) · avoids 45 ms LAN transfer', 'PASSED');

  if (!canRunExecution) {
    pushStep(5, 'UMEP', 'Execute bounded optimization pipeline', `Blocked: authorization level ${params.authorizationLevel} permits Observe/Analyze only`, 'BLOCKED');
    pushStep(6, 'UCGI', 'Emit UGIR transformation manifest', 'Skipped due to policy block at step 5', 'SKIPPED');
    pushStep(7, 'SEVE', 'Verify 8-dimension semantic & numerical equivalence', 'Skipped due to policy block at step 5', 'SKIPPED');
    pushStep(8, 'EVRD', 'Run optimized workload benchmark', 'Skipped due to policy block at step 5', 'SKIPPED');
    pushStep(9, 'Independent Eval', 'Validate frozen accuracy suite', 'Skipped due to policy block at step 5', 'SKIPPED');
    pushStep(10, 'UEE', 'Update Pareto frontier & digital twin calibration', 'Skipped due to policy block at step 5', 'SKIPPED');
    pushStep(11, 'UAES', 'Enforce P0–P4 promotion gate', `Enforced ${params.authorizationLevel} read-only boundary`, 'BLOCKED');
    pushStep(12, 'EEL', 'Persist signed Execution & Evidence Ledger entry', `Recorded BLOCKED_BY_POLICY (${executionId})`, 'PASSED');
    pushStep(13, 'Rollback Handle', 'Verify baseline artifact untouched', `Baseline intact: ${rollbackRef}`, 'PASSED');
  } else {
    pushStep(5, 'UMEP', 'Execute bounded INT4 + FP8 KV optimization in isolated sandbox', `Candidate artifact ${candidateSha.slice(0, 22)} · -${measuredMemReduction}% VRAM`, 'PASSED');
    pushStep(6, 'UCGI', 'Represent weight/KV mutation as UGIR graph diff (opaque ops preserved)', `orig=${baselineSha.slice(7, 15)} -> mod=${candidateSha.slice(7, 15)}`, 'PASSED');
    pushStep(
      7,
      'SEVE',
      'Verify numerical deviation, logit cosine similarity & structural equivalence',
      sevePassed
        ? `VERIFIED · acc drop ${measuredAccDrop}% <= ${params.maxAccuracyDropPct}% tol`
        : `REJECTED · acc drop ${measuredAccDrop}% > ${params.maxAccuracyDropPct}% tol`,
      sevePassed ? 'PASSED' : 'FAILED'
    );
    pushStep(
      8,
      'EVRD',
      'Execute deterministic benchmark workload on candidate artifact',
      sevePassed
        ? `Peak VRAM 7.4 GB (-${measuredMemReduction}%) · 118 tok/s`
        : 'Halted serving promotion after SEVE rejection (sandbox diagnostic only)',
      sevePassed ? 'PASSED' : 'BLOCKED'
    );
    pushStep(
      9,
      'Independent Eval',
      'Validate accuracy & behavioral safety on independent frozen benchmark',
      independentEvalPassed
        ? `PASSED · delta -${measuredAccDrop}% within tolerance`
        : `FAILED · exceeded -${params.maxAccuracyDropPct}% ceiling`,
      independentEvalPassed ? 'PASSED' : 'FAILED'
    );
    pushStep(
      10,
      'UEE',
      'Log 7-objective Pareto point & update UADT calibrated digital twin',
      `Fitness vector recorded · twin residual updated`,
      'PASSED'
    );

    if (!sevePassed) {
      pushStep(11, 'UAES', 'Enforce mandatory verification gate before promotion', 'PROMOTION DENIED: unverified/failed SEVE check cannot mutate production', 'BLOCKED');
      pushStep(12, 'EEL', 'Commit immutable failure & rollback evidence record', `Signed EEL entry for ${executionId}`, 'PASSED');
      pushStep(13, 'Rollback Handle', 'Execute automatic deterministic rollback to baseline artifact', `ROLLED BACK -> ${rollbackRef}`, 'ROLLED_BACK');
    } else if (!canPromoteLevel || !params.humanApproved) {
      pushStep(
        11,
        'UAES',
        'Check P3/P4 promotion policy and human approval signature',
        !canPromoteLevel
          ? `Sandbox-only level (${params.authorizationLevel}): promotion withheld pending P3/P4`
          : 'Awaiting explicit human approval sign-off before production swap',
        'BLOCKED'
      );
      pushStep(12, 'EEL', 'Commit verified candidate & pending-review evidence record', `Signed EEL entry (${executionId}) · AWAITING_HUMAN_APPROVAL`, 'PASSED');
      pushStep(13, 'Rollback Handle', 'Stage verified rollback pointer for future promotion', `Staged rollback ready: ${rollbackRef}`, 'PASSED');
    } else {
      pushStep(11, 'UAES', 'Verify P3/P4 authorization + SEVE pass + human co-signature', `AUTHORIZED (${params.authorizationLevel} + human approved)`, 'PASSED');
      pushStep(12, 'EEL', 'Commit immutable promoted execution & evidence ledger entry', `Signed EEL entry (${executionId}) · PROMOTED_WITH_ROLLBACK`, 'PASSED');
      pushStep(13, 'Rollback Handle', 'Attach instant atomic rollback pointer to active EVRD deployment', `Active rollback handle: ${rollbackRef}`, 'PASSED');
    }
  }

  let finalStatus: ExecutionEnvelope['final_status'];
  let summaryVerdict: string;
  if (!canRunExecution) {
    finalStatus = 'BLOCKED_BY_POLICY';
    summaryVerdict = `Stopped before optimization: ${params.authorizationLevel} does not permit sandbox or production execution.`;
  } else if (!sevePassed) {
    finalStatus = 'ROLLED_BACK';
    summaryVerdict = `SEVE rejected candidate (accuracy drop ${measuredAccDrop}% > ${params.maxAccuracyDropPct}% limit); baseline restored via ${rollbackRef}.`;
  } else if (!canPromoteLevel || !params.humanApproved) {
    finalStatus = 'AWAITING_HUMAN_APPROVAL';
    summaryVerdict = `Candidate verified (-${measuredMemReduction}% VRAM, -${measuredAccDrop}% accuracy), held in sandbox pending P3/P4 + human sign-off.`;
  } else {
    finalStatus = 'PROMOTED_WITH_ROLLBACK';
    summaryVerdict = `All 13 SIA-F1 steps passed (-${measuredMemReduction}% VRAM, -${measuredAccDrop}% accuracy); promoted with active rollback pointer.`;
  }

  const envelope: ExecutionEnvelope = {
    execution_id: executionId,
    parent_execution_id: null,
    trace_id: traceId,
    task_definition: {
      objective: 'Reduce memory consumption of an existing supported inference workload without exceeding accuracy tolerance',
      target_memory_reduction_pct: params.targetMemoryReductionPct,
      max_accuracy_drop_pct: params.maxAccuracyDropPct,
      workload_id: params.workloadId,
    },
    input_artifacts: [
      { role: 'baseline_model', uri: `cas://models/${params.workloadId}.safetensors`, sha256: baselineSha },
      { role: 'frozen_eval_suite', uri: 'cas://evals/sia_f1_golden_v1.jsonl', sha256: `sha256:${detHash.slice(22, 38)}` },
    ],
    required_capabilities: [
      'reason.generate_branches',
      'schedule.cost_aware',
      'model.quantize',
      'graph.lower_ugir',
      'verify.behavioral_equivalence',
      'serve.cuda',
      'govern.gate_promotion',
    ],
    authorization_policy: {
      level: params.authorizationLevel,
      human_approved: params.humanApproved,
      requires_seve_pass: true,
    },
    resource_requirements: {
      min_ram_gb: 16,
      min_vram_gb: 10,
      preferred_backend: 'cuda_sm120',
    },
    execution_plan: steps.map((s) => `${s.step}. ${s.subsystem}: ${s.action}`),
    selected_runtime: {
      node_id: 'rtx5070',
      runtime: 'EVRD CUDA/sm_120 + UMEP Sandbox',
      estimated_total_ms: canRunExecution ? 1840 : 120,
    },
    execution_events: steps.map((s) => ({
      step: s.step,
      subsystem: s.subsystem,
      status: s.status,
      summary: s.contractOutput,
    })),
    output_artifacts:
      canRunExecution && sevePassed
        ? [
            { role: 'optimized_model', uri: `cas://models/${params.workloadId}_int4_fp8kv.gguf`, sha256: candidateSha },
            { role: 'seve_report', uri: `eel://seve/${executionId}.json`, sha256: `sha256:${detHash.slice(38, 54)}` },
          ]
        : [{ role: 'audit_record', uri: `eel://audit/${executionId}.json`, sha256: `sha256:${detHash.slice(38, 54)}` }],
    verification_results: {
      seve_passed: canRunExecution && sevePassed,
      independent_eval_passed: canRunExecution && independentEvalPassed,
      measured_memory_reduction_pct: canRunExecution ? measuredMemReduction : 0,
      measured_accuracy_drop_pct: canRunExecution ? measuredAccDrop : 0,
      rollback_reference: rollbackRef,
    },
    cost_and_resource_metrics: {
      peak_vram_gb: canRunExecution ? 7.4 : 0.4,
      wall_time_ms: canRunExecution ? 1840 : 120,
      energy_joules: canRunExecution ? 248.5 : 4.2,
      estimated_usd: 0,
    },
    final_status: finalStatus,
    provenance: {
      schema_version: 'UEC-1.0',
      deterministic_digest: detHash,
      replay_capable: true,
    },
  };

  return { envelope, steps, summaryVerdict };
}

export const UGIR_PROPERTIES: UgirPropertySpec[] = [
  { property: 'Operators', meaning: 'Canonical math, attention, norm, and activation primitives', invariant: 'Every standard op maps to a versioned UGIR opcode', opaqueRule: 'Unknown ops wrapped as OPAQUE_EXT with exact byte signature' },
  { property: 'Tensors', meaning: 'Symbolic shapes, strides, layout, and alignment metadata', invariant: 'Input/output shape conservation checked before lowering', opaqueRule: 'Opaque tensor boundaries carry explicit shape assertions' },
  { property: 'Dependencies', meaning: 'Directed acyclic dataflow and control-flow edges', invariant: 'Zero unresolved cycles or dangling tensor references', opaqueRule: 'Opaque subgraphs preserve strict entry/exit barrier edges' },
  { property: 'Parameters', meaning: 'Immutable weight references bound to CAS SHA-256 digests', invariant: 'Tied embeddings & weight sharing preserved across passes', opaqueRule: 'Raw parameter blobs remain untouched if op is opaque' },
  { property: 'State', meaning: 'KV cache, recurrent state buffers, and streaming slots', invariant: 'Explicit static or paged state lifetime declarations', opaqueRule: 'Custom state buffers isolated from cross-layer fusion' },
  { property: 'Precision', meaning: 'Per-tensor dtype, quantization group size, and scale layout', invariant: 'Mixed-precision transitions explicitly inserted as cast ops', opaqueRule: 'No silent downcast across opaque operator boundaries' },
  { property: 'Constraints', meaning: 'Hardware tile alignment (e.g. ANE 64-tile), VRAM, and context caps', invariant: 'Target backend feasibility verified prior to emission', opaqueRule: 'Unsupported target ops fall back cleanly to host backend' },
  { property: 'Provenance', meaning: 'Parent graph hash, transformation pass ID, and seed', invariant: 'Every mutation emits a chainable parent->child hash edge', opaqueRule: 'Opaque pass tags vendor/kernel hash in lineage ledger' },
  { property: 'Semantics', meaning: 'Behavioral contract (causal mask, RoPE scaling, logit range)', invariant: 'Verified numerically and behaviorally by SEVE', opaqueRule: 'Opaque kernels require golden-tensor numerical check in SEVE' },
];

export const SEVE_PRESETS: Array<{
  id: string;
  label: string;
  type: SeveVerificationRecord['transformationType'];
  backend: string;
  maxAbsError: number;
  cosineSim: number;
  klDiv: number;
  accDeltaPct: number;
  pplDeltaPct: number;
  memSavedPct: number;
  isOpaque?: boolean;
}> = [
  {
    id: 'int4_awq',
    label: 'INT4 AWQ Group-128 Quantization',
    type: 'QUANTIZATION',
    backend: 'CUDA sm_120 (RTX 5070)',
    maxAbsError: 0.014,
    cosineSim: 0.9984,
    klDiv: 0.0082,
    accDeltaPct: -0.26,
    pplDeltaPct: 0.41,
    memSavedPct: 34.5,
  },
  {
    id: 'fp8_kv',
    label: 'FP8 E4M3 KV-Cache Compression',
    type: 'KV_COMPRESSION',
    backend: 'Metal/MLX (Apple M5)',
    maxAbsError: 0.009,
    cosineSim: 0.9991,
    klDiv: 0.0044,
    accDeltaPct: -0.14,
    pplDeltaPct: 0.22,
    memSavedPct: 26.0,
  },
  {
    id: 'aggressive_prune',
    label: 'Aggressive 35% Uncalibrated Head Pruning',
    type: 'PRUNING',
    backend: 'CUDA sm_120 (RTX 5070)',
    maxAbsError: 0.118,
    cosineSim: 0.9412,
    klDiv: 0.194,
    accDeltaPct: -3.85,
    pplDeltaPct: 6.4,
    memSavedPct: 38.0,
  },
  {
    id: 'opaque_deltanet',
    label: 'Gated-DeltaNet Custom Kernel Preservation',
    type: 'OPAQUE_PRESERVATION',
    backend: 'CoreML ANE + Metal Fallback',
    maxAbsError: 0.003,
    cosineSim: 0.9997,
    klDiv: 0.0011,
    accDeltaPct: -0.04,
    pplDeltaPct: 0.05,
    memSavedPct: 12.2,
    isOpaque: true,
  },
];

export function evaluateSeveTransformation(
  presetId: string,
  maxAccuracyDropTolPct = 0.5
): SeveVerificationRecord {
  const preset = SEVE_PRESETS.find((p) => p.id === presetId) ?? SEVE_PRESETS[0];
  const origHash = sha256HexSync(`ugir:orig:${preset.id}`).slice(0, 16);
  const modHash = sha256HexSync(`ugir:mod:${preset.id}:${preset.memSavedPct}`).slice(0, 16);
  const absAccDrop = Math.abs(preset.accDeltaPct);

  const dimensions: SeveDimensionCheck[] = [
    { dimension: '1. Structural Integrity', metric: 'Tensor shapes & DAG acyclicity', threshold: '0 violations', measured: '0 violations', passed: true },
    { dimension: '2. Numerical Deviation', metric: 'Max abs logit error', threshold: '<= 0.030', measured: preset.maxAbsError.toFixed(3), passed: preset.maxAbsError <= 0.03 },
    { dimension: '3. Cosine Equivalence', metric: 'Hidden-state cosine similarity', threshold: '>= 0.9900', measured: preset.cosineSim.toFixed(4), passed: preset.cosineSim >= 0.99 },
    { dimension: '4. Distribution Drift', metric: 'Next-token KL divergence', threshold: '<= 0.0250', measured: preset.klDiv.toFixed(4), passed: preset.klDiv <= 0.025 },
    { dimension: '5. Task-Level Accuracy', metric: 'Frozen benchmark delta', threshold: `<= ${maxAccuracyDropTolPct.toFixed(2)}% drop`, measured: `${preset.accDeltaPct.toFixed(2)}%`, passed: absAccDrop <= maxAccuracyDropTolPct },
    { dimension: '6. Perplexity Stability', metric: 'Holdout perplexity delta', threshold: '<= +1.50%', measured: `+${preset.pplDeltaPct.toFixed(2)}%`, passed: preset.pplDeltaPct <= 1.5 },
    { dimension: '7. Opaque Op Preservation', metric: 'Unknown operator safety', threshold: 'Preserved / Validated', measured: preset.isOpaque ? 'OPAQUE_EXT guarded' : 'Standard UGIR ops', passed: true },
    { dimension: '8. Rollback Reversibility', metric: 'Immutable baseline pointer', threshold: 'Verified CAS digest', measured: `cas://${origHash}`, passed: true },
  ];

  const allPassed = dimensions.every((d) => d.passed);
  const verificationStatus: SeveVerificationRecord['verificationStatus'] = !allPassed
    ? 'REJECTED_DEVIATION'
    : preset.isOpaque
    ? 'PRESERVED_OPAQUE'
    : 'VERIFIED';

  return {
    presetId: preset.id,
    transformationId: `seve-${modHash.slice(0, 8)}`,
    transformationLabel: preset.label,
    originalGraphHash: `ugir:${origHash}`,
    modifiedGraphHash: `ugir:${modHash}`,
    transformationType: preset.type,
    backend: preset.backend,
    numericalDeviation: {
      maxAbsError: preset.maxAbsError,
      cosineSimilarity: preset.cosineSim,
      klDivergence: preset.klDiv,
    },
    taskLevelEvaluation: {
      accuracyDeltaPct: preset.accDeltaPct,
      perplexityDeltaPct: preset.pplDeltaPct,
      memorySavedPct: preset.memSavedPct,
    },
    dimensions,
    verificationStatus,
    rollbackReference: `rollback://ugir/${origHash}`,
  };
}

export const URI_HARDWARE_NODES: UriHardwareNode[] = [
  {
    id: 'rtx5070',
    name: 'Ryzen 7 / RTX 5070',
    location: 'LOCAL_PRIMARY',
    accelerator: 'CUDA sm_120 · 12 GB GDDR7',
    memoryGb: 32,
    vramGb: 12,
    computeTflops: 31.0,
    sustainedWatts: 185,
    transferBandwidthMbps: 128000, // local PCIe
    baseLatencyMs: 2,
    usdPerHour: 0,
    thermalNote: 'Active desktop cooling · zero LAN transfer overhead',
  },
  {
    id: 'm5_unified',
    name: 'Apple M5 (32 GB Unified)',
    location: 'LOCAL_LAN',
    accelerator: 'Metal/MLX + ANE · 24 GB GPU cap',
    memoryGb: 32,
    vramGb: 24,
    computeTflops: 16.5,
    sustainedWatts: 22,
    transferBandwidthMbps: 920, // 1GbE / Wi-Fi 6E LAN
    baseLatencyMs: 42,
    usdPerHour: 0,
    thermalNote: 'High efficiency (22 W) · fits >12 GB models locally on unified pool',
  },
  {
    id: 'hp_slim',
    name: 'HP Slim (32 GB RAM)',
    location: 'LOCAL_LAN',
    accelerator: 'CPU AVX2 · 32 GB DDR4',
    memoryGb: 32,
    vramGb: 0,
    computeTflops: 1.4,
    sustainedWatts: 38,
    transferBandwidthMbps: 920,
    baseLatencyMs: 55,
    usdPerHour: 0,
    thermalNote: 'Ideal for CPU dataset prep/dedup; slow for dense matrix inference',
  },
  {
    id: 'gcp_burst',
    name: 'GCP Burst (Budget-Capped)',
    location: 'CLOUD_BURST',
    accelerator: 'Cloud GPU · 48 GB VRAM',
    memoryGb: 96,
    vramGb: 48,
    computeTflops: 62.0,
    sustainedWatts: 260,
    transferBandwidthMbps: 240, // WAN uplink
    baseLatencyMs: 280,
    usdPerHour: 1.65,
    thermalNote: 'Requires explicit budget gate; high WAN payload transfer penalty',
  },
];

export function scheduleUriWorkload(input: UriWorkloadInput): UriScheduleDecision {
  const requiredMemGb = input.modelSizeGb + input.activationMb / 1024;

  const evaluations: UriNodeEvaluation[] = URI_HARDWARE_NODES.map((node) => {
    const effectiveAccelMem = node.vramGb > 0 ? node.vramGb : node.memoryGb;
    const fitsMemory = requiredMemGb <= effectiveAccelMem * 0.94;
    const transferMs =
      node.location === 'LOCAL_PRIMARY'
        ? Number(((input.payloadTransferMb * 8) / node.transferBandwidthMbps * 1000).toFixed(1))
        : Number((node.baseLatencyMs + ((input.payloadTransferMb * 8) / node.transferBandwidthMbps) * 1000).toFixed(1));
    const loadMs = Number((input.modelSizeGb * (node.location === 'CLOUD_BURST' ? 42 : 18)).toFixed(1));
    const computeMs = Number(((input.computeGflops / (node.computeTflops * 1000)) * 1000).toFixed(1));
    const totalMs = Number((transferMs + loadMs + computeMs).toFixed(1));
    const energyJoules = Number(((node.sustainedWatts * totalMs) / 1000).toFixed(2));
    const estimatedCostUsd = Number(((node.usdPerHour * totalMs) / 3_600_000).toFixed(5));
    const fitsBudget =
      node.location !== 'CLOUD_BURST' ||
      (input.allowCloudBurst && estimatedCostUsd <= input.budgetCapUsd);

    let rejectionReason: string | null = null;
    if (!fitsMemory) {
      rejectionReason = `Requires ${requiredMemGb.toFixed(1)} GB > ${(effectiveAccelMem * 0.94).toFixed(1)} GB safe ceiling`;
    } else if (!fitsBudget) {
      rejectionReason = input.allowCloudBurst
        ? `Exceeds USD budget cap ($${input.budgetCapUsd.toFixed(4)})`
        : 'Cloud burst disabled by local-first policy';
    }

    return {
      nodeId: node.id,
      nodeName: node.name,
      location: node.location,
      fitsMemory,
      fitsBudget,
      transferMs,
      loadMs,
      computeMs,
      totalMs,
      energyJoules,
      estimatedCostUsd,
      rejectionReason,
    };
  });

  const feasible = evaluations.filter((e) => e.rejectionReason === null);
  const localPrimary = evaluations.find((e) => e.nodeId === 'rtx5070');
  const localBaselineMs = localPrimary && localPrimary.rejectionReason === null ? localPrimary.totalMs : null;

  if (feasible.length === 0) {
    return {
      recommendedNodeId: null,
      recommendedNodeName: 'No Feasible Node (Reduce Footprint or Enable Burst)',
      localBaselineMs,
      distributionWorthwhile: false,
      rationale: `Workload requires ${requiredMemGb.toFixed(1)} GB; no authorized node satisfies both memory and budget constraints.`,
      evaluations,
    };
  }

  const scored = [...feasible].sort((a, b) => {
    const scoreA = input.preferLowPower ? a.energyJoules * 3.5 + a.totalMs * 0.25 : a.totalMs + a.estimatedCostUsd * 15000;
    const scoreB = input.preferLowPower ? b.energyJoules * 3.5 + b.totalMs * 0.25 : b.totalMs + b.estimatedCostUsd * 15000;
    return scoreA - scoreB;
  });

  const best = scored[0];
  const distributionWorthwhile =
    best.location !== 'LOCAL_PRIMARY' &&
    (localBaselineMs === null || best.totalMs < localBaselineMs || input.preferLowPower);

  let rationale: string;
  if (best.location === 'LOCAL_PRIMARY') {
    const fastestRemote = feasible.find((e) => e.location !== 'LOCAL_PRIMARY');
    rationale = fastestRemote
      ? `Local RTX 5070 wins (${best.totalMs} ms vs ${fastestRemote.totalMs} ms on ${fastestRemote.nodeName}); remote transfer overhead (${fastestRemote.transferMs} ms) makes distribution slower than local execution.`
      : `Local RTX 5070 executes in ${best.totalMs} ms with zero network transfer overhead.`;
  } else if (localBaselineMs === null) {
    rationale = `Local RTX 5070 cannot fit ${requiredMemGb.toFixed(1)} GB VRAM; routed to ${best.nodeName} (${best.totalMs} ms incl. ${best.transferMs} ms transfer).`;
  } else {
    rationale = input.preferLowPower
      ? `Low-power policy selects ${best.nodeName} (${best.energyJoules} J vs ${localPrimary?.energyJoules} J local).`
      : `Distributed offload to ${best.nodeName} beats local execution (${best.totalMs} ms vs ${localBaselineMs} ms) even after ${best.transferMs} ms transfer overhead.`;
  }

  return {
    recommendedNodeId: best.nodeId,
    recommendedNodeName: best.nodeName,
    localBaselineMs,
    distributionWorthwhile,
    rationale,
    evaluations,
  };
}

export const UAES_LEVELS: UaesLevelSpec[] = [
  { level: 'P0', title: 'Observe', scope: 'Read telemetry, ledger history, and subsystem health only', allowsExecution: false, allowsProductionMutation: false, requiresHumanGate: false },
  { level: 'P1', title: 'Analyze', scope: 'Run UCRE reasoning, diagnostics, and offline proposals without side effects', allowsExecution: false, allowsProductionMutation: false, requiresHumanGate: false },
  { level: 'P2', title: 'Isolated Experiment', scope: 'Execute sandboxed benchmarks & candidate optimizations with zero production mutation', allowsExecution: true, allowsProductionMutation: false, requiresHumanGate: false },
  { level: 'P3', title: 'Execute Approved', scope: 'Run pre-approved workflows & stage verified artifacts pending human promotion', allowsExecution: true, allowsProductionMutation: true, requiresHumanGate: true },
  { level: 'P4', title: 'Policy-Gated Promotion', scope: 'Promote SEVE-verified artifacts with mandatory human co-signature & atomic rollback', allowsExecution: true, allowsProductionMutation: true, requiresHumanGate: true },
];

export function evaluateUaesAuthorization(req: UaesGateRequest): UaesGateDecision {
  const rank: Record<UaesAuthLevel, number> = { P0: 0, P1: 1, P2: 2, P3: 3, P4: 4 };
  const minRequired: Record<UaesGateRequest['action'], UaesAuthLevel> = {
    OBSERVE_TELEMETRY: 'P0',
    PROPOSE_BRANCH: 'P1',
    RUN_SANDBOX_EXPERIMENT: 'P2',
    EXECUTE_APPROVED_TASK: 'P3',
    PROMOTE_TO_PRODUCTION: 'P4',
  };

  if (rank[req.level] < rank[minRequired[req.action]]) {
    return {
      allowed: false,
      verdict: 'DENIED_INSUFFICIENT_LEVEL',
      reason: `Action ${req.action} requires at least ${minRequired[req.action]}; active level is ${req.level}.`,
    };
  }

  if (req.action === 'PROMOTE_TO_PRODUCTION' || req.action === 'EXECUTE_APPROVED_TASK') {
    if (!req.seveVerified || !req.independentEvalPassed) {
      return {
        allowed: false,
        verdict: 'DENIED_UNVERIFIED_MUTATION',
        reason: 'SIA-F1 hard invariant: self-evolution and optimization must never mutate production without passing SEVE and Independent Evaluation.',
      };
    }
    if (!req.humanApproved) {
      return {
        allowed: false,
        verdict: 'DENIED_MISSING_HUMAN_APPROVAL',
        reason: 'Policy-gated production mutation requires explicit human approval signature and rollback reference.',
      };
    }
  }

  return {
    allowed: true,
    verdict: 'AUTHORIZED',
    reason: `Authorized under ${req.level} (${req.action}) with full EEL provenance logging.`,
  };
}

export const UIEF_DIMENSIONS: Array<{ id: string; dimension: string; target: string; signal: string }> = [
  { id: 'acc', dimension: 'Accuracy & Correctness', target: 'Frozen task benchmark + exact unit-test pass rate', signal: 'Delta <= 0.5% vs baseline' },
  { id: 'lat', dimension: 'Latency & Throughput', target: 'TTFT (ms), decode tok/s, end-to-end envelope time', signal: 'P95 latency & sustained tok/s' },
  { id: 'mem', dimension: 'Memory & Storage', target: 'Peak VRAM/RAM footprint and CAS artifact size', signal: 'Hard <= 12 GB VRAM / <= 20 GB RAM' },
  { id: 'eng', dimension: 'Energy & Thermal', target: 'Joules per 1k tokens & thermal throttle ratio', signal: 'M5 22 W vs RTX 5070 185 W' },
  { id: 'rob', dimension: 'Robustness & Edge Cases', target: 'Long-context stability, empty/contradictory prompts', signal: 'Zero NaN logits / bounded retries' },
  { id: 'saf', dimension: 'Safety & Containment', target: 'Sandbox realpath confinement & SEVE rollback readiness', signal: '100% gate compliance, 0 unverified swaps' },
];

export const EVOLUTION_LOOP_STAGES: Array<{ stage: number; name: string; mechanism: string; safeguard: string }> = [
  { stage: 1, name: 'Observe', mechanism: 'Collect real execution telemetry & UAI outcome joins from EEL', safeguard: 'Missing telemetry stored as null (never interpolated)' },
  { stage: 2, name: 'Discover', mechanism: 'UCRE identifies bottlenecks & proposes bounded conditional branches', safeguard: 'Non-exhaustive budget cap + contradiction scan' },
  { stage: 3, name: 'Experiment', mechanism: 'UMEP/URI run candidate pass inside isolated P2 sandbox', safeguard: 'Zero production state touched; hardlink snapshot taken' },
  { stage: 4, name: 'Validate', mechanism: 'SEVE 8-dimension check + independent frozen evaluation suite', safeguard: 'Automatic rejection on numerical or accuracy drift' },
  { stage: 5, name: 'Promote', mechanism: 'UAES P4 policy gate promotes artifact & records rollback handle', safeguard: 'Requires human sign-off + instant atomic rollback' },
];

// Multi-objective Pareto vector: Fitness = f(A, L, T, M, E, R, C) — all 7 objectives kept individually visible
export const PARETO_CANDIDATES: ParetoCandidate[] = [
  { id: 'base_bf16', strategy: 'Baseline BF16 Reference', accuracyPct: 91.4, latencyMs: 42.0, throughputTokSec: 54, memoryGb: 11.4, energyJoulesPer1k: 3420, reliabilityPct: 99.6, costUsdPer1M: 0.0, paretoOptimal: true, seveStatus: 'VERIFIED' },
  { id: 'int4_awq_fp8kv', strategy: 'INT4 AWQ + FP8 KV (RTX 5070)', accuracyPct: 91.1, latencyMs: 19.2, throughputTokSec: 118, memoryGb: 7.4, energyJoulesPer1k: 1560, reliabilityPct: 99.5, costUsdPer1M: 0.0, paretoOptimal: true, seveStatus: 'VERIFIED' },
  { id: 'mlx_4bit_m5', strategy: 'MLX 4-bit Unified (Apple M5)', accuracyPct: 91.0, latencyMs: 28.5, throughputTokSec: 79, memoryGb: 7.9, energyJoulesPer1k: 278, reliabilityPct: 99.4, costUsdPer1M: 0.0, paretoOptimal: true, seveStatus: 'VERIFIED' },
  { id: 'prune_35_raw', strategy: 'Uncalibrated 35% Head Prune', accuracyPct: 87.5, latencyMs: 15.8, throughputTokSec: 139, memoryGb: 6.9, energyJoulesPer1k: 1320, reliabilityPct: 94.1, costUsdPer1M: 0.0, paretoOptimal: false, seveStatus: 'REJECTED' },
  { id: 'cloud_fp8_burst', strategy: 'Cloud Burst FP8 (Metered)', accuracyPct: 91.3, latencyMs: 304.0, throughputTokSec: 165, memoryGb: 8.8, energyJoulesPer1k: 1575, reliabilityPct: 99.2, costUsdPer1M: 0.42, paretoOptimal: false, seveStatus: 'VERIFIED' },
];

export const UPLOADED_LINEAGE_SCRIPTS: UploadedLineageScript[] = [
  {
    id: 'conditional_llm',
    displayName: 'conditional_llm.py',
    assetFilename: 'conditional_llm_06b7a2d0.py',
    assetUrl: '/assets/aistudio/conditional_llm_06b7a2d0.py',
    category: 'Conditional Inference',
    siaTargetSubsystem: 'UCRE / CECI',
    summary: 'Deterministic ConditionalIntelligenceEngine computing 5-angle competing hypotheses, contradiction & risk scans, and a 12-level arbiter with SHA-256 tie-break.',
    extractedPatterns: ['SHA-256 deterministic hypothesis jitter', 'Contradiction pair detection', 'Bounded state abstraction & entropy scoring'],
    architecturalGap: 'Lacks persistent EEL evidence linkage and UGIR/SEVE verification contracts.',
  },
  {
    id: 'heyy_super_if',
    displayName: 'Heyy.py',
    assetFilename: 'Heyy_1bc1f7ad.py',
    assetUrl: '/assets/aistudio/Heyy_1bc1f7ad.py',
    category: 'Conditional Inference',
    siaTargetSubsystem: 'UCRE / dtevolve',
    summary: 'SuperIfStatementAI extending a 166-level orchestrated conditional decision tree with local quantized model server fallback and response synthesis.',
    extractedPatterns: ['Deep conditional decision hierarchy (166 levels)', 'Explicit branch routing before LLM fallback', 'Structured response orchestration'],
    architecturalGap: 'Hardcoded conditional depth without evolutionary pruning or counterfactual scoring.',
  },
  {
    id: 'ai_if_tree',
    displayName: 'ai_if_tree.py',
    assetFilename: 'ai_if_tree_0e1c7d0e.py',
    assetUrl: '/assets/aistudio/ai_if_tree_0e1c7d0e.py',
    category: 'Conditional Inference',
    siaTargetSubsystem: 'UCRE / dtevolve',
    summary: 'IfStatementAI 83-level deterministic rule tree mapping prompt cues to structured reasoning branches prior to generative decoding.',
    extractedPatterns: ['83-level deterministic rule evaluation', 'Inspectable branch trace output', 'Zero-network local execution'],
    architecturalGap: 'Static branches lack Bayesian evidence updating and epistemic UNKNOWN abstention.',
  },
  {
    id: 'ai_aether',
    displayName: 'ai.py (Aether Agent)',
    assetFilename: 'ai_2f489c4b.py',
    assetUrl: '/assets/aistudio/ai_2f489c4b.py',
    category: 'Agent & Containment',
    siaTargetSubsystem: 'UAES / EEL / Local Spark',
    summary: 'Hardened local agent with READ/WRITE/DESTRUCTIVE permission tiers, hardlink filesystem snapshots + undo, config-only tune_config() evolution, and JSONL evidence export.',
    extractedPatterns: ['3-tier READ/WRITE/DESTRUCTIVE consent gate', 'Hardlink snapshot & atomic undo rollback', 'Config-only bounded self-tuning (no raw code mutation)'],
    architecturalGap: 'JSONL evidence export is unvalidated against UEC-1.0 schema and lacks SEVE sign-off.',
  },
  {
    id: 'agent_sandbox',
    displayName: 'agent.py',
    assetFilename: 'agent_f8f92f3d.py',
    assetUrl: '/assets/aistudio/agent_f8f92f3d.py',
    category: 'Agent & Containment',
    siaTargetSubsystem: 'Local Spark / UEC',
    summary: 'Bounded local tool-loop agent enforcing realpath SANDBOX_ROOT path confinement and a strict MAX_ITERATIONS=25 episode ceiling.',
    extractedPatterns: ['realpath() traversal jail (SANDBOX_ROOT)', 'Bounded episode cap (MAX_ITERATIONS=25)', 'Structured local OpenAI-compatible tool dispatch'],
    architecturalGap: 'Needs UEC envelope provenance and UAES P0–P4 tier binding.',
  },
  {
    id: 'all_in_one_agent',
    displayName: 'all_in_one_agent_grok.py',
    assetFilename: 'all_in_one_agent_grok_1abb11d4.py',
    assetUrl: '/assets/aistudio/all_in_one_agent_grok_1abb11d4.py',
    category: 'Agent & Containment',
    siaTargetSubsystem: 'Nova-Claw / Multimodal',
    summary: 'Multimodal desktop/web/speech orchestration prototype combining local MLX audio tools, browser automation, and tool routing.',
    extractedPatterns: ['Multi-tool capability registry', 'Local Apple Silicon MLX speech hooks', 'Interactive multi-step task dispatch'],
    architecturalGap: 'Requires deterministic Nova-Claw routing separation and strict OS sandboxing.',
  },
  {
    id: 'main_agent',
    displayName: 'main_agent.py',
    assetFilename: 'main_agent_0d9ac5e6.py',
    assetUrl: '/assets/aistudio/main_agent_0d9ac5e6.py',
    category: 'Agent & Containment',
    siaTargetSubsystem: 'Nova-Claw / Local Spark',
    summary: 'Brain/Body separation pattern decoupling high-level local model reasoning from deterministic system tool execution.',
    extractedPatterns: ['Brain vs Body execution separation', 'Explicit JSON tool-call dispatch contract', 'Local server endpoint abstraction'],
    architecturalGap: 'Missing cryptographic trace_id joins and automatic rollback handles.',
  },
  {
    id: 'watchdog_sentry',
    displayName: 'watchdog.py (Audio Sentry)',
    assetFilename: 'watchdog_5f72c7ae.py',
    assetUrl: '/assets/aistudio/watchdog_5f72c7ae.py',
    category: 'Observability & DSP',
    siaTargetSubsystem: 'URI / UIO Telemetry',
    summary: 'Hardened local telemetry watchdog using device topology fingerprinting, multi-signal anomaly scoring, cooldown rate-limiting, and read-only graceful degradation.',
    extractedPatterns: ['Hardware topology fingerprinting', 'Multi-signal anomaly scoring + cooldown guard', 'Graceful read-only degradation on probe failure'],
    architecturalGap: 'Telemetry stream should emit standardized EEL events into URI/UIO.',
  },
  {
    id: 'deeproq_dsp',
    displayName: 'deeproq.py',
    assetFilename: 'deeproq_2184c0fa.py',
    assetUrl: '/assets/aistudio/deeproq_2184c0fa.py',
    category: 'Observability & DSP',
    siaTargetSubsystem: 'Deterministic DSP Engine',
    summary: 'Real-time 48 kHz audio signal processor implementing SOS Butterworth high-pass filtering, smooth noise gate, soft-knee limiter, and bounded ring-buffer delay.',
    extractedPatterns: ['Deterministic 48 kHz SOS Butterworth DSP', 'Bounded O(1) ring-buffer memory allocation', 'Real-time numerical clamping (soft-knee limiter)'],
    architecturalGap: 'Can register as a deterministic non-LLM verification operator in USM.',
  },
  {
    id: 'karaoke_dsp',
    displayName: 'karaoke.py',
    assetFilename: 'karaoke_30d28795.py',
    assetUrl: '/assets/aistudio/karaoke_30d28795.py',
    category: 'Observability & DSP',
    siaTargetSubsystem: 'Deterministic DSP Engine',
    summary: 'Low-latency 48 kHz live vocal ring-delay pipeline demonstrating bounded-buffer real-time stream processing.',
    extractedPatterns: ['Fixed-frame 48 kHz stream callback', 'Zero-allocation ring delay buffer', 'Deterministic audio latency budget'],
    architecturalGap: 'Expose latency jitter metrics to UIO observability collector.',
  },
  {
    id: 'wisdom_gen',
    displayName: 'wisdom_text_generator (1).py',
    assetFilename: 'wisdom_text_generator__1__3d80b51d.py',
    assetUrl: '/assets/aistudio/wisdom_text_generator__1__3d80b51d.py',
    category: 'Combinatorial Text',
    siaTargetSubsystem: 'UMEP Monolingual Corpus',
    summary: 'Controlled English combinatorial template generator producing structured aphorisms with zero multilingual leakage.',
    extractedPatterns: ['100% English controlled vocabulary', 'Deterministic grammar slot composition', 'Zero foreign-token contamination'],
    architecturalGap: 'Requires explicit RNG seed injection for byte-repeatable synthetic corpus generation.',
  },
  {
    id: 'creative_gen',
    displayName: 'creative_text_generator.py',
    assetFilename: 'creative_text_generator_8bc546d7.py',
    assetUrl: '/assets/aistudio/creative_text_generator_8bc546d7.py',
    category: 'Combinatorial Text',
    siaTargetSubsystem: 'UMEP Monolingual Corpus',
    summary: 'Stylistic English combinatorial narrative generator for Mode A creative dialogue and phrasing baselines.',
    extractedPatterns: ['Modular English clause assembly', 'Style-locked narrative phrasing', 'Lightweight zero-GPU baseline synthesis'],
    architecturalGap: 'Bind RNG seed and output SHA-256 digest into UMEP Dataset Engineering.',
  },
  {
    id: 'romantic_gen',
    displayName: 'romantic_text_generator.py',
    assetFilename: 'romantic_text_generator_aa574cc3.py',
    assetUrl: '/assets/aistudio/romantic_text_generator_aa574cc3.py',
    category: 'Combinatorial Text',
    siaTargetSubsystem: 'UMEP Monolingual Corpus',
    summary: 'Tone-specific English prose template engine validating style gating in monolingual creative writing workflows.',
    extractedPatterns: ['Dedicated register/tone vocabulary bank', 'Strict English-only syntax slots', 'Fast offline fixture synthesis'],
    architecturalGap: 'Add reproducibility seed and deduplication hash before dataset ingestion.',
  },
  {
    id: 'dragon_fantasy_gen',
    displayName: 'dragon_fantasy_generator.py',
    assetFilename: 'dragon_fantasy_generator_45d3c3ad.py',
    assetUrl: '/assets/aistudio/dragon_fantasy_generator_45d3c3ad.py',
    category: 'Combinatorial Text',
    siaTargetSubsystem: 'UMEP Monolingual Corpus',
    summary: 'Domain-scoped English fantasy worldbuilding generator demonstrating genre-locked vocabulary allocation.',
    extractedPatterns: ['Domain-locked lexicon tables', 'Composable scene-description grammar', 'Zero external dependencies'],
    architecturalGap: 'Wire into seeded Mode A creative benchmark fixtures.',
  },
  {
    id: 'boring_gen',
    displayName: 'boring_text_generator.py',
    assetFilename: 'boring_text_generator_60fc40b2.py',
    assetUrl: '/assets/aistudio/boring_text_generator_60fc40b2.py',
    category: 'Combinatorial Text',
    siaTargetSubsystem: 'UMEP Monolingual Corpus',
    summary: 'Low-entropy neutral English text generator useful as a negative control / baseline perplexity fixture.',
    extractedPatterns: ['Low-entropy neutral English control text', 'Predictable token-length distributions', 'Baseline perplexity calibration fixture'],
    architecturalGap: 'Pair with SEVE perplexity drift checks as a deterministic calibration probe.',
  },
];

// Real-Time Hardware Profiler Model (VRAM, Unified Memory Bandwidth & Thermal Throttling)
// Explicitly classified as SIMULATED_PROFILE in browser sandbox — never claims live NVML/powermetrics truth.

export type HardwareProfilerNodeId = 'rtx5070' | 'm5_unified' | 'hp_slim';

export type HardwareExecutionWorkload =
  | 'idle'
  | 'prefill_8k'
  | 'decode_int4_awq'
  | 'qlora_20g_train'
  | 'ane_compile_burst';

export type HardwareBottleneckClass =
  | 'NOMINAL_IDLE'
  | 'MEMORY_BANDWIDTH_BOUND'
  | 'COMPUTE_BOUND'
  | 'VRAM_PRESSURE'
  | 'THERMAL_THROTTLED';

export interface HardwareProfilerSpec {
  id: HardwareProfilerNodeId;
  label: string;
  shortLabel: string;
  memoryArchitecture: 'DISCRETE_GDDR7' | 'UNIFIED_APPLE_SILICON' | 'HOST_DDR4_CPU';
  vramTotalGb: number;
  unifiedRamTotalGb: number;
  peakBandwidthGbSec: number;
  baseClockMhz: number;
  thermalThrottleTempC: number;
  coolingProfile: string;
  powerCapWatts: number;
}

export type HardwareTelemetryProvenance =
  | 'SIMULATED_PROFILE'
  | 'IMPORTED_LOG_FILE'
  | 'LIVE_HTTP_BRIDGE';

export interface HardwareProfilerSample {
  tick: number;
  timestampLabel: string;
  nodeId: HardwareProfilerNodeId;
  workload: HardwareExecutionWorkload;
  provenanceClass: HardwareTelemetryProvenance;
  sourceLabel?: string;
  vramUsedGb: number | null;
  vramTotalGb: number;
  vramUtilizationPct: number | null;
  unifiedMemUsedGb: number;
  kvCacheGb: number;
  memoryBandwidthGbSec: number;
  peakBandwidthGbSec: number;
  bandwidthUtilizationPct: number;
  temperatureC: number;
  thermalThrottleTempC: number;
  thermalThrottleActive: boolean;
  clockThrottlePct: number;
  effectiveClockMhz: number;
  baseClockMhz: number;
  powerWatts: number;
  powerCapWatts: number;
  decodeTokSec: number;
  bottleneck: HardwareBottleneckClass;
}

export const HARDWARE_PROFILER_SPECS: Record<HardwareProfilerNodeId, HardwareProfilerSpec> = {
  rtx5070: {
    id: 'rtx5070',
    label: 'Ryzen 7 7800X3D · RTX 5070 (12 GB GDDR7)',
    shortLabel: 'RTX 5070 · 12G VRAM',
    memoryArchitecture: 'DISCRETE_GDDR7',
    vramTotalGb: 12.0,
    unifiedRamTotalGb: 64.0,
    peakBandwidthGbSec: 672,
    baseClockMhz: 2512,
    thermalThrottleTempC: 83,
    coolingProfile: 'Active dual-fan desktop cooler (250 W cap)',
    powerCapWatts: 250,
  },
  m5_unified: {
    id: 'm5_unified',
    label: 'Apple M5 MacBook Air (32 GB Unified)',
    shortLabel: 'Apple M5 · 32G Unified',
    memoryArchitecture: 'UNIFIED_APPLE_SILICON',
    vramTotalGb: 24.0, // Metal GPU safe pool out of 32 GB unified
    unifiedRamTotalGb: 32.0,
    peakBandwidthGbSec: 153,
    baseClockMhz: 1450,
    thermalThrottleTempC: 88,
    coolingProfile: 'Passive chassis (~68% sustained after thermal soak)',
    powerCapWatts: 24,
  },
  hp_slim: {
    id: 'hp_slim',
    label: 'HP Slim (32 GB DDR4 · CPU Worker)',
    shortLabel: 'HP Slim · 32G CPU',
    memoryArchitecture: 'HOST_DDR4_CPU',
    vramTotalGb: 0,
    unifiedRamTotalGb: 32.0,
    peakBandwidthGbSec: 38.4,
    baseClockMhz: 3600,
    thermalThrottleTempC: 85,
    coolingProfile: 'Compact air blower (38 W CPU sustained)',
    powerCapWatts: 38,
  },
};

export const HARDWARE_WORKLOAD_LABELS: Record<
  HardwareExecutionWorkload,
  { label: string; description: string }
> = {
  decode_int4_awq: {
    label: 'INT4 AWQ Decode (12B)',
    description: 'Memory-bandwidth-bound autoregressive token generation with FP8 KV cache',
  },
  prefill_8k: {
    label: '8K Context Prefill',
    description: 'Compute-intensive prompt ingestion with rapid KV cache allocation',
  },
  qlora_20g_train: {
    label: 'QLoRA 20G-Capped Train',
    description: 'Sustained paged AdamW + gradient checkpointing backward pass',
  },
  ane_compile_burst: {
    label: 'ANE / Sustained Stress',
    description: 'High thermal-soak burst testing passive/active clock throttling guards',
  },
  idle: {
    label: 'Standby / Model Resident',
    description: 'Weights resident in memory with zero active decode requests',
  },
};

export function sampleHardwareTelemetryTick(
  nodeId: HardwareProfilerNodeId,
  workload: HardwareExecutionWorkload,
  tick: number,
  ambientTempC = 23,
  seed = 101
): HardwareProfilerSample {
  const spec = HARDWARE_PROFILER_SPECS[nodeId];
  const jitter = (deterministicUnitJitter(`hw:${nodeId}:${workload}:${tick}:${seed}`) - 0.5) * 2;
  const safeTick = Math.max(0, Math.floor(tick));
  const thermalRamp = 1 - Math.exp(-safeTick / (nodeId === 'm5_unified' ? 5.5 : 8.0));

  const workloadProfile: Record<
    HardwareExecutionWorkload,
    {
      vramFrac: number;
      kvGb: number;
      bwFrac: number;
      tempDeltaC: number;
      powerFrac: number;
      baseTokSec: Record<HardwareProfilerNodeId, number>;
    }
  > = {
    idle: {
      vramFrac: 0.34,
      kvGb: 0.25,
      bwFrac: 0.04,
      tempDeltaC: 14,
      powerFrac: 0.14,
      baseTokSec: { rtx5070: 0, m5_unified: 0, hp_slim: 0 },
    },
    decode_int4_awq: {
      vramFrac: 0.64,
      kvGb: 1.15,
      bwFrac: 0.84,
      tempDeltaC: 44,
      powerFrac: 0.72,
      baseTokSec: { rtx5070: 118, m5_unified: 79, hp_slim: 9.4 },
    },
    prefill_8k: {
      vramFrac: 0.78,
      kvGb: 2.35,
      bwFrac: 0.68,
      tempDeltaC: 52,
      powerFrac: 0.91,
      baseTokSec: { rtx5070: 1420, m5_unified: 485, hp_slim: 42 },
    },
    qlora_20g_train: {
      vramFrac: 0.92,
      kvGb: 1.85,
      bwFrac: 0.79,
      tempDeltaC: 59,
      powerFrac: 0.96,
      baseTokSec: { rtx5070: 64, m5_unified: 38, hp_slim: 3.1 },
    },
    ane_compile_burst: {
      vramFrac: 0.86,
      kvGb: 1.6,
      bwFrac: 0.91,
      tempDeltaC: 71,
      powerFrac: 1.0,
      baseTokSec: { rtx5070: 102, m5_unified: 68, hp_slim: 6.2 },
    },
  };

  const wp = workloadProfile[workload];
  const passiveSoakPenalty = nodeId === 'm5_unified' && workload !== 'idle' ? 14 * thermalRamp : 0;
  const rawTemp = ambientTempC + 10 + wp.tempDeltaC * (0.42 + 0.58 * thermalRamp) + passiveSoakPenalty + jitter * 1.4;
  const temperatureC = Number(Math.max(ambientTempC + 4, Math.min(99, rawTemp)).toFixed(1));

  const thermalOvershoot = Math.max(0, temperatureC - spec.thermalThrottleTempC);
  const thermalThrottleActive = thermalOvershoot > 0;
  const clockThrottlePct = thermalThrottleActive
    ? Number(
        Math.min(
          nodeId === 'm5_unified' ? 32 : 22,
          5 + thermalOvershoot * (nodeId === 'm5_unified' ? 3.2 : 2.1)
        ).toFixed(1)
      )
    : 0;
  const throttleFactor = 1 - clockThrottlePct / 100;
  const effectiveClockMhz = Math.round(spec.baseClockMhz * throttleFactor);

  const kvCacheGb = Number(
    Math.max(0.1, wp.kvGb + (workload === 'idle' ? 0 : Math.min(0.65, safeTick * 0.03)) + jitter * 0.04).toFixed(2)
  );

  let vramUsedGb: number | null = null;
  let vramUtilizationPct: number | null = null;
  if (spec.vramTotalGb > 0) {
    const rawVram = Math.min(spec.vramTotalGb * 0.98, spec.vramTotalGb * wp.vramFrac + kvCacheGb * 0.18 + jitter * 0.12);
    vramUsedGb = Number(Math.max(0.4, rawVram).toFixed(2));
    vramUtilizationPct = Number(((vramUsedGb / spec.vramTotalGb) * 100).toFixed(1));
  }

  const unifiedMemUsedGb = Number(
    Math.min(
      spec.unifiedRamTotalGb * 0.95,
      (vramUsedGb ?? 7.4) + (spec.memoryArchitecture === 'UNIFIED_APPLE_SILICON' ? 3.8 : 6.2) + jitter * 0.15
    ).toFixed(2)
  );

  const memoryBandwidthGbSec = Number(
    Math.max(
      1.2,
      Math.min(
        spec.peakBandwidthGbSec,
        spec.peakBandwidthGbSec * wp.bwFrac * throttleFactor + jitter * (spec.peakBandwidthGbSec * 0.025)
      )
    ).toFixed(1)
  );
  const bandwidthUtilizationPct = Number(
    Math.min(100, (memoryBandwidthGbSec / spec.peakBandwidthGbSec) * 100).toFixed(1)
  );

  const powerWatts = Number(
    Math.max(4, Math.min(spec.powerCapWatts, spec.powerCapWatts * wp.powerFrac * (0.85 + 0.15 * throttleFactor) + jitter * 1.5)).toFixed(1)
  );

  const decodeTokSec =
    workload === 'idle'
      ? 0
      : Number(Math.max(0.5, wp.baseTokSec[nodeId] * throttleFactor * (1 + jitter * 0.03)).toFixed(1));

  let bottleneck: HardwareBottleneckClass = 'NOMINAL_IDLE';
  if (workload !== 'idle') {
    if (thermalThrottleActive) {
      bottleneck = 'THERMAL_THROTTLED';
    } else if (vramUtilizationPct !== null && vramUtilizationPct >= 90) {
      bottleneck = 'VRAM_PRESSURE';
    } else if (bandwidthUtilizationPct >= 75) {
      bottleneck = 'MEMORY_BANDWIDTH_BOUND';
    } else {
      bottleneck = 'COMPUTE_BOUND';
    }
  }

  const mins = Math.floor(safeTick / 60);
  const secs = safeTick % 60;
  const timestampLabel = `T+${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return {
    tick: safeTick,
    timestampLabel,
    nodeId,
    workload,
    provenanceClass: 'SIMULATED_PROFILE',
    vramUsedGb,
    vramTotalGb: spec.vramTotalGb,
    vramUtilizationPct,
    unifiedMemUsedGb,
    kvCacheGb,
    memoryBandwidthGbSec,
    peakBandwidthGbSec: spec.peakBandwidthGbSec,
    bandwidthUtilizationPct,
    temperatureC,
    thermalThrottleTempC: spec.thermalThrottleTempC,
    thermalThrottleActive,
    clockThrottlePct,
    effectiveClockMhz,
    baseClockMhz: spec.baseClockMhz,
    powerWatts,
    powerCapWatts: spec.powerCapWatts,
    decodeTokSec,
    bottleneck,
  };
}

// ============================================================================
// SIA-F1 Multi-Target Batch Hardware Simulation vs Pareto Optimization Constraints
// ============================================================================

export type SiaBatchProfileId =
  | 'rtx5070'
  | 'm5_unified'
  | 'hp_slim'
  | 'rtx5090_workstation'
  | 'm4_max_64g'
  | 'gcp_burst_l40s';

export interface SiaBatchHardwareProfile {
  id: SiaBatchProfileId;
  name: string;
  shortLabel: string;
  tier: 'LOCAL_DESKTOP' | 'APPLE_SILICON' | 'CPU_WORKER' | 'WORKSTATION' | 'CLOUD_BURST';
  memoryArchitecture: 'DISCRETE_GDDR7' | 'UNIFIED_APPLE_SILICON' | 'HOST_DDR4_CPU' | 'CLOUD_GDDR6';
  safeMemoryPoolGb: number;
  peakBandwidthGbSec: number;
  powerCapWatts: number;
  thermalThrottleTempC: number;
  passiveCooling: boolean;
  baseDecodeTokSec: number;
  baseLatencyMs: number;
  accuracyPct: number;
  reliabilityPct: number;
  costUsdPer1M: number;
  seveStatus: 'VERIFIED' | 'REJECTED';
  runtimeStack: string;
}

export const SIA_BATCH_HARDWARE_PROFILES: SiaBatchHardwareProfile[] = [
  {
    id: 'rtx5070',
    name: 'RTX 5070 (12 GB GDDR7)',
    shortLabel: 'RTX 5070 · 12G',
    tier: 'LOCAL_DESKTOP',
    memoryArchitecture: 'DISCRETE_GDDR7',
    safeMemoryPoolGb: 10.8,
    peakBandwidthGbSec: 672,
    powerCapWatts: 250,
    thermalThrottleTempC: 83,
    passiveCooling: false,
    baseDecodeTokSec: 118,
    baseLatencyMs: 18.5,
    accuracyPct: 91.1,
    reliabilityPct: 99.5,
    costUsdPer1M: 0.0,
    seveStatus: 'VERIFIED',
    runtimeStack: 'CUDA 12.8 · INT4 AWQ + FP8 KV',
  },
  {
    id: 'm5_unified',
    name: 'Apple M5 (32 GB Unified)',
    shortLabel: 'Apple M5 · 32G',
    tier: 'APPLE_SILICON',
    memoryArchitecture: 'UNIFIED_APPLE_SILICON',
    safeMemoryPoolGb: 24.0,
    peakBandwidthGbSec: 153,
    powerCapWatts: 24,
    thermalThrottleTempC: 88,
    passiveCooling: true,
    baseDecodeTokSec: 79,
    baseLatencyMs: 28.5,
    accuracyPct: 91.0,
    reliabilityPct: 99.4,
    costUsdPer1M: 0.0,
    seveStatus: 'VERIFIED',
    runtimeStack: 'Metal MLX 4-bit + ANE Hybrid',
  },
  {
    id: 'hp_slim',
    name: 'HP Slim (32 GB DDR4 CPU)',
    shortLabel: 'HP Slim · CPU',
    tier: 'CPU_WORKER',
    memoryArchitecture: 'HOST_DDR4_CPU',
    safeMemoryPoolGb: 24.5,
    peakBandwidthGbSec: 38.4,
    powerCapWatts: 38,
    thermalThrottleTempC: 85,
    passiveCooling: false,
    baseDecodeTokSec: 11.2,
    baseLatencyMs: 142.0,
    accuracyPct: 90.8,
    reliabilityPct: 99.1,
    costUsdPer1M: 0.0,
    seveStatus: 'VERIFIED',
    runtimeStack: 'CPU AVX2 · Q4_K_M EVRD',
  },
  {
    id: 'rtx5090_workstation',
    name: 'RTX 5090 (32 GB GDDR7)',
    shortLabel: 'RTX 5090 · 32G',
    tier: 'WORKSTATION',
    memoryArchitecture: 'DISCRETE_GDDR7',
    safeMemoryPoolGb: 29.4,
    peakBandwidthGbSec: 1792,
    powerCapWatts: 450,
    thermalThrottleTempC: 84,
    passiveCooling: false,
    baseDecodeTokSec: 246,
    baseLatencyMs: 11.4,
    accuracyPct: 91.4,
    reliabilityPct: 99.6,
    costUsdPer1M: 0.0,
    seveStatus: 'VERIFIED',
    runtimeStack: 'CUDA 12.8 · FP8 / BF16 Flash',
  },
  {
    id: 'm4_max_64g',
    name: 'Apple M4 Max (64 GB Unified)',
    shortLabel: 'M4 Max · 64G',
    tier: 'APPLE_SILICON',
    memoryArchitecture: 'UNIFIED_APPLE_SILICON',
    safeMemoryPoolGb: 48.0,
    peakBandwidthGbSec: 546,
    powerCapWatts: 78,
    thermalThrottleTempC: 92,
    passiveCooling: false,
    baseDecodeTokSec: 148,
    baseLatencyMs: 19.8,
    accuracyPct: 91.3,
    reliabilityPct: 99.5,
    costUsdPer1M: 0.0,
    seveStatus: 'VERIFIED',
    runtimeStack: 'Metal MLX 4-bit / 8-bit Unified',
  },
  {
    id: 'gcp_burst_l40s',
    name: 'GCP L40S Burst (48 GB Cloud)',
    shortLabel: 'GCP L40S · 48G',
    tier: 'CLOUD_BURST',
    memoryArchitecture: 'CLOUD_GDDR6',
    safeMemoryPoolGb: 44.0,
    peakBandwidthGbSec: 864,
    powerCapWatts: 300,
    thermalThrottleTempC: 82,
    passiveCooling: false,
    baseDecodeTokSec: 172,
    baseLatencyMs: 195.0, // includes WAN RTT overhead
    accuracyPct: 91.3,
    reliabilityPct: 99.2,
    costUsdPer1M: 0.42,
    seveStatus: 'VERIFIED',
    runtimeStack: 'Cloud FP8 Burst (Metered WAN)',
  },
];

export interface SiaParetoConstraints {
  minAccuracyPct: number;
  maxLatencyMs: number;
  minThroughputTokSec: number;
  maxMemoryGb: number;
  maxEnergyJoulesPer1k: number;
  maxTempC: number;
  maxCostUsdPer1M: number;
  requireSeveVerified: boolean;
}

export const DEFAULT_SIA_PARETO_CONSTRAINTS: SiaParetoConstraints = {
  minAccuracyPct: 90.0,
  maxLatencyMs: 45.0,
  minThroughputTokSec: 40,
  maxMemoryGb: 24.0,
  maxEnergyJoulesPer1k: 2600,
  maxTempC: 88,
  maxCostUsdPer1M: 0.1,
  requireSeveVerified: true,
};

export const SIA_PARETO_CONSTRAINT_PRESETS: Array<{
  id: 'balanced_local' | 'ultra_low_energy' | 'strict_realtime' | 'cloud_burst_ok';
  label: string;
  description: string;
  constraints: SiaParetoConstraints;
}> = [
  {
    id: 'balanced_local',
    label: 'Balanced Local-First',
    description: 'Zero-cost local fleet gate: <=45ms latency, >=40 tok/s, <=2600 J/1k',
    constraints: DEFAULT_SIA_PARETO_CONSTRAINTS,
  },
  {
    id: 'ultra_low_energy',
    label: 'Ultra-Low Energy (<=700 J/1k)',
    description: 'Prioritizes Apple Silicon watts-per-token efficiency over peak desktop throughput',
    constraints: {
      minAccuracyPct: 90.5,
      maxLatencyMs: 40.0,
      minThroughputTokSec: 50,
      maxMemoryGb: 24.0,
      maxEnergyJoulesPer1k: 700,
      maxTempC: 90,
      maxCostUsdPer1M: 0.0,
      requireSeveVerified: true,
    },
  },
  {
    id: 'strict_realtime',
    label: 'Strict Real-Time (<=22ms)',
    description: 'Interactive code-assist gate requiring <=22ms TTFT and >=100 tok/s',
    constraints: {
      minAccuracyPct: 91.0,
      maxLatencyMs: 22.0,
      minThroughputTokSec: 100,
      maxMemoryGb: 24.0,
      maxEnergyJoulesPer1k: 2400,
      maxTempC: 85,
      maxCostUsdPer1M: 0.05,
      requireSeveVerified: true,
    },
  },
  {
    id: 'cloud_burst_ok',
    label: 'High-Footprint + Cloud Burst',
    description: 'Permits metered cloud burst ($0.50/1M) & relaxed WAN latency for large footprints',
    constraints: {
      minAccuracyPct: 91.0,
      maxLatencyMs: 240.0,
      minThroughputTokSec: 60,
      maxMemoryGb: 48.0,
      maxEnergyJoulesPer1k: 3200,
      maxTempC: 92,
      maxCostUsdPer1M: 0.5,
      requireSeveVerified: true,
    },
  },
];

export type SiaBatchTargetStatus = 'PARETO_OPTIMAL' | 'DOMINATED_FEASIBLE' | 'CONSTRAINT_VIOLATED';

export interface SiaBatchTargetResult {
  profileId: SiaBatchProfileId;
  profileName: string;
  shortLabel: string;
  tier: SiaBatchHardwareProfile['tier'];
  runtimeStack: string;
  accuracyPct: number;
  latencyMs: number;
  throughputTokSec: number;
  memoryRequiredGb: number;
  safeMemoryPoolGb: number;
  memoryUtilizationPct: number;
  energyJoulesPer1k: number;
  reliabilityPct: number;
  costUsdPer1M: number;
  temperatureC: number;
  thermalThrottlePct: number;
  powerWatts: number;
  seveStatus: 'VERIFIED' | 'REJECTED';
  passesConstraints: boolean;
  violations: string[];
  paretoStatus: SiaBatchTargetStatus;
  dominatedBy: string[];
  compositeUtility: number;
}

export interface SiaBatchSimulationInput {
  targetProfileIds: SiaBatchProfileId[];
  workload: HardwareExecutionWorkload;
  modelFootprintGb: number;
  soakTicks: number;
  constraints: SiaParetoConstraints;
  seed?: number;
}

export interface SiaBatchSimulationResult {
  workload: HardwareExecutionWorkload;
  modelFootprintGb: number;
  soakTicks: number;
  constraints: SiaParetoConstraints;
  targetsEvaluated: number;
  feasibleCount: number;
  paretoOptimalCount: number;
  violatedCount: number;
  recommendedProfileId: SiaBatchProfileId | null;
  recommendedProfileName: string;
  results: SiaBatchTargetResult[];
  simulationSha256: string;
}

function dominatesPareto(a: SiaBatchTargetResult, b: SiaBatchTargetResult): boolean {
  // a dominates b iff a is >= on (accuracy, throughput, reliability) and <= on (latency, memory, energy, cost),
  // and strictly better on at least one objective.
  const noWorse =
    a.accuracyPct >= b.accuracyPct &&
    a.latencyMs <= b.latencyMs &&
    a.throughputTokSec >= b.throughputTokSec &&
    a.memoryRequiredGb <= b.memoryRequiredGb &&
    a.energyJoulesPer1k <= b.energyJoulesPer1k &&
    a.reliabilityPct >= b.reliabilityPct &&
    a.costUsdPer1M <= b.costUsdPer1M;

  if (!noWorse) return false;

  return (
    a.accuracyPct > b.accuracyPct ||
    a.latencyMs < b.latencyMs ||
    a.throughputTokSec > b.throughputTokSec ||
    a.memoryRequiredGb < b.memoryRequiredGb ||
    a.energyJoulesPer1k < b.energyJoulesPer1k ||
    a.reliabilityPct > b.reliabilityPct ||
    a.costUsdPer1M < b.costUsdPer1M
  );
}

export function runSiaBatchParetoSimulation(
  input: SiaBatchSimulationInput
): SiaBatchSimulationResult {
  const seed = input.seed ?? 42;
  const soakTicks = Math.max(0, Math.min(60, Math.floor(input.soakTicks)));
  const footprintGb = Math.max(2.0, Math.min(48.0, Number(input.modelFootprintGb) || 7.4));

  const uniqueIds = Array.from(new Set(input.targetProfileIds));
  const selectedProfiles = SIA_BATCH_HARDWARE_PROFILES.filter((p) => uniqueIds.includes(p.id));

  const workloadFactors: Record<
    HardwareExecutionWorkload,
    { memMult: number; latMult: number; tokMult: number; powerFrac: number; tempDeltaC: number }
  > = {
    idle: { memMult: 0.92, latMult: 0.65, tokMult: 0.15, powerFrac: 0.16, tempDeltaC: 12 },
    decode_int4_awq: { memMult: 1.0, latMult: 1.0, tokMult: 1.0, powerFrac: 0.74, tempDeltaC: 44 },
    prefill_8k: { memMult: 1.28, latMult: 1.48, tokMult: 1.18, powerFrac: 0.92, tempDeltaC: 53 },
    qlora_20g_train: { memMult: 1.46, latMult: 1.72, tokMult: 0.56, powerFrac: 0.97, tempDeltaC: 60 },
    ane_compile_burst: { memMult: 1.16, latMult: 1.18, tokMult: 0.86, powerFrac: 1.0, tempDeltaC: 68 },
  };

  const wf = workloadFactors[input.workload];
  const footprintScale = footprintGb / 7.4;

  const evaluated: SiaBatchTargetResult[] = selectedProfiles.map((profile) => {
    const jitter =
      (deterministicUnitJitter(`batch:${profile.id}:${input.workload}:${soakTicks}:${seed}`) - 0.5) * 2;
    const thermalRamp = 1 - Math.exp(-soakTicks / (profile.passiveCooling ? 5.2 : 8.5));
    const passiveSoakDelta = profile.passiveCooling && input.workload !== 'idle' ? 14 * thermalRamp : 0;
    const temperatureC = Number(
      Math.max(
        28,
        Math.min(99, 32 + wf.tempDeltaC * (0.45 + 0.55 * thermalRamp) + passiveSoakDelta + jitter * 1.1)
      ).toFixed(1)
    );

    const thermalOvershoot = Math.max(0, temperatureC - profile.thermalThrottleTempC);
    const thermalThrottlePct =
      thermalOvershoot > 0
        ? Number(
            Math.min(
              profile.passiveCooling ? 32 : 20,
              4.5 + thermalOvershoot * (profile.passiveCooling ? 3.1 : 2.0)
            ).toFixed(1)
          )
        : 0;
    const throttleFactor = 1 - thermalThrottlePct / 100;

    // Memory required includes KV cache + runtime overhead scaling with workload
    const kvRuntimeOverhead =
      profile.memoryArchitecture === 'UNIFIED_APPLE_SILICON' ? 0.65 : 0.45;
    const memoryRequiredGb = Number((footprintGb * wf.memMult + kvRuntimeOverhead).toFixed(2));
    const memoryUtilizationPct = Number(
      ((memoryRequiredGb / Math.max(0.1, profile.safeMemoryPoolGb)) * 100).toFixed(1)
    );

    // Throughput scales inversely with model footprint and thermal throttling
    const throughputTokSec = Number(
      Math.max(
        1.0,
        (profile.baseDecodeTokSec * wf.tokMult * throttleFactor) / Math.pow(footprintScale, 0.78)
      ).toFixed(1)
    );

    const latencyMs = Number(
      Math.max(
        4.0,
        (profile.baseLatencyMs * wf.latMult * Math.pow(footprintScale, 0.55)) / throttleFactor
      ).toFixed(1)
    );

    const powerWatts = Number(
      Math.max(
        5.0,
        Math.min(profile.powerCapWatts, profile.powerCapWatts * wf.powerFrac * (0.86 + 0.14 * throttleFactor))
      ).toFixed(1)
    );

    // Energy per 1,000 generated tokens: J = W * (1000 / tok_per_s)
    const energyJoulesPer1k = Number(((powerWatts * 1000) / Math.max(1, throughputTokSec)).toFixed(0));

    const reliabilityPct = Number(
      Math.max(85, profile.reliabilityPct - thermalThrottlePct * 0.08).toFixed(1)
    );

    const violations: string[] = [];
    if (memoryRequiredGb > profile.safeMemoryPoolGb) {
      violations.push(
        `OOM: requires ${memoryRequiredGb.toFixed(1)} GB > ${profile.safeMemoryPoolGb.toFixed(1)} GB device pool`
      );
    }
    if (memoryRequiredGb > input.constraints.maxMemoryGb) {
      violations.push(
        `Memory ${memoryRequiredGb.toFixed(1)} GB > ${input.constraints.maxMemoryGb.toFixed(1)} GB constraint`
      );
    }
    if (profile.accuracyPct < input.constraints.minAccuracyPct) {
      violations.push(
        `Accuracy ${profile.accuracyPct.toFixed(1)}% < ${input.constraints.minAccuracyPct.toFixed(1)}% min`
      );
    }
    if (latencyMs > input.constraints.maxLatencyMs) {
      violations.push(
        `Latency ${latencyMs.toFixed(1)} ms > ${input.constraints.maxLatencyMs.toFixed(1)} ms cap`
      );
    }
    if (throughputTokSec < input.constraints.minThroughputTokSec) {
      violations.push(
        `Throughput ${throughputTokSec.toFixed(1)} tok/s < ${input.constraints.minThroughputTokSec} tok/s min`
      );
    }
    if (energyJoulesPer1k > input.constraints.maxEnergyJoulesPer1k) {
      violations.push(
        `Energy ${energyJoulesPer1k} J/1k > ${input.constraints.maxEnergyJoulesPer1k} J/1k cap`
      );
    }
    if (temperatureC > input.constraints.maxTempC) {
      violations.push(
        `Thermal ${temperatureC.toFixed(1)} °C > ${input.constraints.maxTempC} °C ceiling`
      );
    }
    if (profile.costUsdPer1M > input.constraints.maxCostUsdPer1M) {
      violations.push(
        `Cost $${profile.costUsdPer1M.toFixed(2)}/1M > $${input.constraints.maxCostUsdPer1M.toFixed(2)}/1M cap`
      );
    }
    if (input.constraints.requireSeveVerified && profile.seveStatus !== 'VERIFIED') {
      violations.push('SEVE verification required');
    }

    const passesConstraints = violations.length === 0;

    // Normalized composite ranking hint (strictly for tie-breaking among Pareto-optimal nodes; all 7 objectives remain visible)
    const normTok = Math.min(1, throughputTokSec / 250);
    const normLat = Math.max(0, 1 - latencyMs / 250);
    const normEnergy = Math.max(0, 1 - energyJoulesPer1k / 4000);
    const normCost = Math.max(0, 1 - profile.costUsdPer1M / 0.5);
    const normAcc = Math.max(0, (profile.accuracyPct - 85) / 10);
    const compositeUtility = Number(
      (normAcc * 25 + normTok * 25 + normLat * 20 + normEnergy * 18 + normCost * 12).toFixed(2)
    );

    return {
      profileId: profile.id,
      profileName: profile.name,
      shortLabel: profile.shortLabel,
      tier: profile.tier,
      runtimeStack: profile.runtimeStack,
      accuracyPct: profile.accuracyPct,
      latencyMs,
      throughputTokSec,
      memoryRequiredGb,
      safeMemoryPoolGb: profile.safeMemoryPoolGb,
      memoryUtilizationPct,
      energyJoulesPer1k,
      reliabilityPct,
      costUsdPer1M: profile.costUsdPer1M,
      temperatureC,
      thermalThrottlePct,
      powerWatts,
      seveStatus: profile.seveStatus,
      passesConstraints,
      violations,
      paretoStatus: passesConstraints ? 'PARETO_OPTIMAL' : 'CONSTRAINT_VIOLATED',
      dominatedBy: [],
      compositeUtility,
    };
  });

  // Compute exact multi-objective Pareto dominance among constraint-feasible targets
  const feasible = evaluated.filter((r) => r.passesConstraints);
  for (const target of feasible) {
    const dominators = feasible
      .filter((other) => other.profileId !== target.profileId && dominatesPareto(other, target))
      .map((other) => other.shortLabel);
    if (dominators.length > 0) {
      target.paretoStatus = 'DOMINATED_FEASIBLE';
      target.dominatedBy = dominators;
    } else {
      target.paretoStatus = 'PARETO_OPTIMAL';
      target.dominatedBy = [];
    }
  }

  // Sort: PARETO_OPTIMAL first (by compositeUtility desc), then DOMINATED_FEASIBLE, then CONSTRAINT_VIOLATED (fewest violations first)
  const statusRank: Record<SiaBatchTargetStatus, number> = {
    PARETO_OPTIMAL: 0,
    DOMINATED_FEASIBLE: 1,
    CONSTRAINT_VIOLATED: 2,
  };
  evaluated.sort((a, b) => {
    if (statusRank[a.paretoStatus] !== statusRank[b.paretoStatus]) {
      return statusRank[a.paretoStatus] - statusRank[b.paretoStatus];
    }
    if (a.paretoStatus === 'CONSTRAINT_VIOLATED' && a.violations.length !== b.violations.length) {
      return a.violations.length - b.violations.length;
    }
    if (b.compositeUtility !== a.compositeUtility) {
      return b.compositeUtility - a.compositeUtility;
    }
    return a.profileId.localeCompare(b.profileId);
  });

  const paretoOptimal = evaluated.filter((r) => r.paretoStatus === 'PARETO_OPTIMAL');
  const recommended = paretoOptimal[0] ?? feasible[0] ?? null;

  const digestInput = JSON.stringify({
    workload: input.workload,
    modelFootprintGb: footprintGb,
    soakTicks,
    constraints: input.constraints,
    results: evaluated.map((r) => ({
      id: r.profileId,
      status: r.paretoStatus,
      tok: r.throughputTokSec,
      lat: r.latencyMs,
      mem: r.memoryRequiredGb,
      temp: r.temperatureC,
      violations: r.violations.length,
    })),
  });

  return {
    workload: input.workload,
    modelFootprintGb: footprintGb,
    soakTicks,
    constraints: input.constraints,
    targetsEvaluated: evaluated.length,
    feasibleCount: feasible.length,
    paretoOptimalCount: paretoOptimal.length,
    violatedCount: evaluated.length - feasible.length,
    recommendedProfileId: recommended?.profileId ?? null,
    recommendedProfileName: recommended
      ? recommended.profileName
      : 'No Feasible Hardware Profile (Relax Constraints)',
    results: evaluated,
    simulationSha256: sha256HexSync(digestInput),
  };
}


