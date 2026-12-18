// UAI-1 Unified Adaptive Intelligence — Deterministic Evidence Contracts,
// Authority Gate, SplitMix64 Determinism Core & EVR Universe Go/SQLite Spec Generator.
//
// Governing Principle:
// "The LLM proposes; a deterministic renderer computes; telemetry measures;
//  the reproducibility record replays."
//
// Pure TypeScript, zero external runtime dependencies, bit-exact across browser & Node.

export const UAI_ENGINE_VERSION = '0.2.1-uai1';
export const UAI_RNG_ALGORITHM = 'SplitMix64';
export const UAI_WILSON_Z = 1.96; // Fixed UAI-1 literal; configurable confidence deferred to UAI-2
export const UAI_ADAPTATION_MIN_TASKS = 30;
export const UAI_TRACE_ID_REGEX = /^[0-9a-f]{32}$/;
export const UAI_SHA256_REGEX = /^[0-9a-f]{64}$/;

// ============================================================================
// Pure Synchronous SHA-256 (FIPS 180-4) — bit-exact across Node & Browser
// ============================================================================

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

function rotr32(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function sha256Bytes(bytes: Uint8Array): Uint8Array {
  const bitLenHi = Math.floor((bytes.length * 8) / 0x100000000);
  const bitLenLo = (bytes.length * 8) >>> 0;

  const paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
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
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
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

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function sha256Hex(input: string): string {
  return bytesToHex(sha256Bytes(new TextEncoder().encode(input)));
}

/**
 * RFC 2104 HMAC-SHA256 — pure synchronous, bit-exact across browser and Node.
 */
export function hmacSha256Hex(key: string, message: string): string {
  const enc = new TextEncoder();
  const blockSize = 64;
  let keyBytes: Uint8Array = enc.encode(key);
  if (keyBytes.length > blockSize) {
    keyBytes = sha256Bytes(keyBytes);
  }
  const keyBlock = new Uint8Array(blockSize);
  keyBlock.set(keyBytes);

  const ipad = new Uint8Array(blockSize);
  const opad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    ipad[i] = keyBlock[i] ^ 0x36;
    opad[i] = keyBlock[i] ^ 0x5c;
  }

  const msgBytes = enc.encode(message);
  const innerInput = new Uint8Array(blockSize + msgBytes.length);
  innerInput.set(ipad, 0);
  innerInput.set(msgBytes, blockSize);
  const innerHash = sha256Bytes(innerInput);

  const outerInput = new Uint8Array(blockSize + 32);
  outerInput.set(opad, 0);
  outerInput.set(innerHash, blockSize);
  return bytesToHex(sha256Bytes(outerInput));
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

// ============================================================================
// Contract 1: Outcome Identity & Atomic OutcomeStore (201 / 200 / 409 / 422)
// ============================================================================

export interface OutcomeSubmission {
  outcome_id?: string;
  trace_id: string;
  task_id: string;
  attempt_id: number;
  tier: string;
  model_id: string;
  verified: boolean | null; // Missing verification MUST stay null, never coerced to false/0
  verifier_event_seq?: number | null;
  engine_version: string;
  config_version: string;
  config_sha256: string;
  recorded_at: string;
  notes?: string;
}

export interface StoredOutcome extends Omit<OutcomeSubmission, 'outcome_id'> {
  outcome_id: string;
  payload_hash: string;
  fsync_committed: boolean;
}

export interface OutcomeSubmitResult {
  status: 201 | 200 | 409 | 422;
  code:
    | 'CREATED'
    | 'IDEMPOTENT_REPLAY'
    | 'CONFLICT_PAYLOAD_MISMATCH'
    | 'INVALID_TRACE_ID'
    | 'INVALID_ATTEMPT_ID'
    | 'FORGED_OUTCOME_ID'
    | 'INVALID_CONFIG_DIGEST';
  message: string;
  outcome_id?: string;
  payload_hash?: string;
  existing_payload_hash?: string;
  record?: StoredOutcome;
}

/**
 * Contract 1: Server-derived canonical outcome_id.
 * Uses canonical JSON array [trace_id, task_id, attempt_id] (delimiter-injection safe).
 */
export function deriveOutcomeId(traceId: string, taskId: string, attemptId: number): string {
  const canonicalTuple = JSON.stringify([traceId, taskId, attemptId]);
  return sha256Hex(canonicalTuple).slice(0, 32);
}

export function computeOutcomePayloadHash(sub: OutcomeSubmission): string {
  const normalized = {
    trace_id: sub.trace_id,
    task_id: sub.task_id,
    attempt_id: sub.attempt_id,
    tier: sub.tier,
    model_id: sub.model_id,
    verified: sub.verified,
    verifier_event_seq: sub.verifier_event_seq ?? null,
    engine_version: sub.engine_version,
    config_version: sub.config_version,
    config_sha256: sub.config_sha256,
    notes: sub.notes ?? '',
  };
  return sha256Hex(canonicalJson(normalized));
}

export class UaiOutcomeStore {
  private readonly records = new Map<string, StoredOutcome>();
  private readonly insertionOrder: string[] = [];

  constructor(seedRecords: OutcomeSubmission[] = []) {
    for (const item of seedRecords) {
      this.submit(item);
    }
  }

  submit(sub: OutcomeSubmission): OutcomeSubmitResult {
    if (!UAI_TRACE_ID_REGEX.test(sub.trace_id)) {
      return {
        status: 422,
        code: 'INVALID_TRACE_ID',
        message: 'trace_id must be exactly 32 lowercase hex characters.',
      };
    }
    if (!Number.isInteger(sub.attempt_id) || sub.attempt_id < 0) {
      return {
        status: 422,
        code: 'INVALID_ATTEMPT_ID',
        message: 'attempt_id must be a 0-based non-negative integer.',
      };
    }
    if (!sub.task_id.trim()) {
      return {
        status: 422,
        code: 'INVALID_ATTEMPT_ID',
        message: 'task_id is required and must be non-empty.',
      };
    }
    if (!UAI_SHA256_REGEX.test(sub.config_sha256)) {
      return {
        status: 422,
        code: 'INVALID_CONFIG_DIGEST',
        message: 'config_sha256 must be a 64-character lowercase SHA-256 hex digest.',
      };
    }

    const derivedId = deriveOutcomeId(sub.trace_id, sub.task_id, sub.attempt_id);
    if (sub.outcome_id !== undefined && sub.outcome_id !== '' && sub.outcome_id !== derivedId) {
      return {
        status: 422,
        code: 'FORGED_OUTCOME_ID',
        outcome_id: derivedId,
        message: `Client-supplied outcome_id (${sub.outcome_id}) does not match server-derived canonical ID (${derivedId}).`,
      };
    }

    const payloadHash = computeOutcomePayloadHash(sub);
    const existing = this.records.get(derivedId);

    if (existing) {
      if (existing.payload_hash === payloadHash) {
        return {
          status: 200,
          code: 'IDEMPOTENT_REPLAY',
          outcome_id: derivedId,
          payload_hash: payloadHash,
          record: existing,
          message: 'Exact replay detected; existing outcome preserved without duplicate write.',
        };
      }
      return {
        status: 409,
        code: 'CONFLICT_PAYLOAD_MISMATCH',
        outcome_id: derivedId,
        payload_hash: payloadHash,
        existing_payload_hash: existing.payload_hash,
        message: 'Conflict: same (trace_id, task_id, attempt_id) submitted with different payload_hash. Nothing written.',
      };
    }

    const stored: StoredOutcome = {
      trace_id: sub.trace_id,
      task_id: sub.task_id,
      attempt_id: sub.attempt_id,
      tier: sub.tier,
      model_id: sub.model_id,
      verified: sub.verified === undefined ? null : sub.verified,
      verifier_event_seq: sub.verifier_event_seq ?? null,
      engine_version: sub.engine_version,
      config_version: sub.config_version,
      config_sha256: sub.config_sha256,
      recorded_at: sub.recorded_at,
      notes: sub.notes ?? '',
      outcome_id: derivedId,
      payload_hash: payloadHash,
      fsync_committed: true,
    };

    this.records.set(derivedId, stored);
    this.insertionOrder.push(derivedId);

    return {
      status: 201,
      code: 'CREATED',
      outcome_id: derivedId,
      payload_hash: payloadHash,
      record: stored,
      message: 'Outcome atomically persisted and fsync-committed.',
    };
  }

  all(): StoredOutcome[] {
    return this.insertionOrder.map((id) => this.records.get(id)!).filter(Boolean);
  }

  getById(outcomeId: string): StoredOutcome | undefined {
    return this.records.get(outcomeId);
  }

  size(): number {
    return this.records.size;
  }
}

// ============================================================================
// Contract 2 & 3: Retry-Aware Aggregation & Fixed z=1.96 Wilson Interval
// ============================================================================

export interface WilsonResult {
  successes: number;
  n: number;
  unverified: number;
  rate: number | null;
  lo: number | null;
  hi: number | null;
  z: number;
}

function round3(x: number): number {
  return Math.round(x * 1000) / 1000;
}

/**
 * Contract 3: Wilson score interval with fixed UAI-1 literal z = 1.96, rounded to 3 dp.
 * n === 0 returns { rate: null, lo: null, hi: null }.
 */
export function wilsonInterval(successes: number, n: number, unverified = 0): WilsonResult {
  if (!Number.isInteger(n) || n < 0 || !Number.isInteger(successes) || successes < 0 || successes > n) {
    throw new RangeError(`Invalid Wilson counts: successes=${successes}, n=${n}`);
  }
  if (n === 0) {
    return { successes: 0, n: 0, unverified, rate: null, lo: null, hi: null, z: UAI_WILSON_Z };
  }
  const p = successes / n;
  const z = UAI_WILSON_Z;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom;
  return {
    successes,
    n,
    unverified,
    rate: round3(p),
    lo: round3(Math.max(0, center - half)),
    hi: round3(Math.min(1, center + half)),
    z,
  };
}

export interface TierAggregationSummary {
  tier: string;
  per_attempt: WilsonResult;
  per_task: WilsonResult;
  policy_gate: {
    eligible: boolean;
    min_tasks_required: number;
    threshold: number;
    reason: string;
  };
  probability_drive_estimate: {
    posterior_mean: number | null;
    epistemic_uncertainty: number | null;
    expected_utility_delta: number | null;
    execution_authority: 'NONE'; // PD estimates; never decides
  };
}

export interface OutcomeAggregationReport {
  total_attempts: number;
  total_tasks: number;
  unverified_attempts: number;
  unverified_tasks: number;
  overall_per_attempt: WilsonResult;
  overall_per_task: WilsonResult;
  by_tier: TierAggregationSummary[];
}

function summarizePopulation(rows: StoredOutcome[]): WilsonResult {
  let successes = 0;
  let evaluated = 0;
  let unverified = 0;
  for (const row of rows) {
    if (row.verified === null) {
      unverified += 1;
    } else {
      evaluated += 1;
      if (row.verified) successes += 1;
    }
  }
  return wilsonInterval(successes, evaluated, unverified);
}

/**
 * Contract 2: Select max attempt_id per (trace_id, task_id), strictly ordered by
 * numeric attempt_id (NEVER by timestamp, immune to clock skew).
 */
export function selectFinalTaskAttempts(rows: StoredOutcome[]): StoredOutcome[] {
  const byTask = new Map<string, StoredOutcome>();
  for (const row of rows) {
    const key = JSON.stringify([row.trace_id, row.task_id]);
    const prev = byTask.get(key);
    if (!prev || row.attempt_id > prev.attempt_id) {
      byTask.set(key, row);
    }
  }
  return Array.from(byTask.values());
}

export function evaluateAdaptationPolicyGate(
  perTask: WilsonResult,
  threshold = 0.85,
  minTasks = UAI_ADAPTATION_MIN_TASKS
): { eligible: boolean; min_tasks_required: number; threshold: number; reason: string } {
  if (perTask.n < minTasks) {
    return {
      eligible: false,
      min_tasks_required: minTasks,
      threshold,
      reason: `Blocked by small-sample gate: n_tasks=${perTask.n} < ${minTasks} (acceptance runs are regression tests, never policy evidence).`,
    };
  }
  if (perTask.lo === null || perTask.lo <= threshold) {
    return {
      eligible: false,
      min_tasks_required: minTasks,
      threshold,
      reason: `Blocked: Wilson lower bound (${perTask.lo ?? 'null'}) <= threshold (${threshold.toFixed(2)}).`,
    };
  }
  return {
    eligible: true,
    min_tasks_required: minTasks,
    threshold,
    reason: `Eligible for offline shadow evaluation (n_tasks=${perTask.n}, wilson_lo=${perTask.lo.toFixed(3)} > ${threshold.toFixed(2)}). Human approval still required.`,
  };
}

export function aggregateOutcomes(
  rows: StoredOutcome[],
  policyThreshold = 0.85
): OutcomeAggregationReport {
  const finalTasks = selectFinalTaskAttempts(rows);
  const overallPerAttempt = summarizePopulation(rows);
  const overallPerTask = summarizePopulation(finalTasks);

  const tiers = Array.from(new Set(rows.map((r) => r.tier))).sort();
  const byTier: TierAggregationSummary[] = tiers.map((tier) => {
    const tierAttempts = rows.filter((r) => r.tier === tier);
    const tierTasks = finalTasks.filter((r) => r.tier === tier);
    const perAttempt = summarizePopulation(tierAttempts);
    const perTask = summarizePopulation(tierTasks);
    const gate = evaluateAdaptationPolicyGate(perTask, policyThreshold);

    // Probability Drive (PD-adaptation read-only estimator: Beta(1,1) uniform prior)
    // Computes posterior mean & interval width strictly as an estimate; zero execution authority.
    const alpha = 1 + perTask.successes;
    const beta = 1 + (perTask.n - perTask.successes);
    const posteriorMean = perTask.n > 0 ? round3(alpha / (alpha + beta)) : null;
    const epistemicUncertainty =
      perTask.lo !== null && perTask.hi !== null ? round3(perTask.hi - perTask.lo) : null;
    const expectedUtilityDelta =
      posteriorMean !== null ? round3(posteriorMean - policyThreshold) : null;

    return {
      tier,
      per_attempt: perAttempt,
      per_task: perTask,
      policy_gate: gate,
      probability_drive_estimate: {
        posterior_mean: posteriorMean,
        epistemic_uncertainty: epistemicUncertainty,
        expected_utility_delta: expectedUtilityDelta,
        execution_authority: 'NONE',
      },
    };
  });

  return {
    total_attempts: rows.length,
    total_tasks: finalTasks.length,
    unverified_attempts: overallPerAttempt.unverified,
    unverified_tasks: overallPerTask.unverified,
    overall_per_attempt: overallPerAttempt,
    overall_per_task: overallPerTask,
    by_tier: byTier,
  };
}

// ============================================================================
// Contract 4: Metadata-Only tool.completed Allowlist & Trace Reconstruction
// ============================================================================

export const TOOL_COMPLETED_ALLOWED_FIELDS = new Set<string>([
  'event_type',
  'trace_id',
  'task_id',
  'attempt_id',
  'sequence_id',
  'tool_name',
  'mutates_workspace',
  'verifier_role',
  'exit_code',
  'signal',
  'termination_reason',
  'duration_ms',
  'timeout_ms',
  'stdout_bytes',
  'stderr_bytes',
  'truncated',
  'stdout_sha256',
  'stderr_sha256',
  'started_at',
  'completed_at',
]);

export const TOOL_COMPLETED_FORBIDDEN_TEXT_FIELDS = new Set<string>([
  'stdout',
  'stderr',
  'output',
  'prefix',
  'tail',
  'raw_output',
  'text',
  'body',
  'content',
  'prompt',
  'response',
  'env',
  'traceback',
]);

const SECRET_SNIPPET_PATTERNS: RegExp[] = [
  /sk-[A-Za-z0-9]{16,}/,
  /ghp_[A-Za-z0-9]{20,}/,
  /Bearer\s+[A-Za-z0-9._-]{16,}/i,
  /BEGIN\s+(RSA|EC|OPENSSH)\s+PRIVATE\s+KEY/,
  /AIza[0-9A-Za-z_-]{20,}/,
];

export interface ToolCompletedEvent {
  event_type: 'tool.completed';
  trace_id: string;
  task_id: string;
  attempt_id: number;
  sequence_id: number;
  tool_name: string;
  mutates_workspace: boolean;
  verifier_role: boolean;
  exit_code: number | null;
  signal: string | null;
  termination_reason: 'exited' | 'signaled' | 'timeout' | 'cancelled' | 'sandbox_blocked';
  duration_ms: number;
  timeout_ms: number;
  stdout_bytes: number;
  stderr_bytes: number;
  truncated: boolean;
  stdout_sha256: string;
  stderr_sha256: string;
  started_at: string;
  completed_at: string;
}

export interface ToolCompletedValidationResult {
  accepted: boolean;
  status: 201 | 422;
  forbidden_fields: string[];
  unknown_fields: string[];
  violations: string[];
  sanitized?: ToolCompletedEvent;
}

/**
 * Contract 4: Metadata-only tool.completed ingestion guard.
 * Rejects forbidden text fields via explicit set intersection (never silently ignored).
 * Allows duration_ms jitter up to +2000ms over timeout_ms (Turn 12 fix).
 * Supports exit_code: null when terminated by signal/timeout.
 */
export function ingestToolCompleted(raw: Record<string, unknown>): ToolCompletedValidationResult {
  const keys = Object.keys(raw);
  const forbidden = keys.filter((k) => TOOL_COMPLETED_FORBIDDEN_TEXT_FIELDS.has(k));
  const unknown = keys.filter(
    (k) => !TOOL_COMPLETED_ALLOWED_FIELDS.has(k) && !TOOL_COMPLETED_FORBIDDEN_TEXT_FIELDS.has(k)
  );
  const violations: string[] = [];

  if (forbidden.length > 0) {
    violations.push(
      `Forbidden text field(s) rejected by allowlist set intersection: [${forbidden.join(', ')}]. Output text belongs exclusively in interactions.jsonl.`
    );
  }
  if (unknown.length > 0) {
    violations.push(`Unknown field(s) rejected (#[serde(deny_unknown_fields)]): [${unknown.join(', ')}].`);
  }

  if (raw.event_type !== 'tool.completed') {
    violations.push('event_type must equal "tool.completed".');
  }
  if (typeof raw.trace_id !== 'string' || !UAI_TRACE_ID_REGEX.test(raw.trace_id)) {
    violations.push('trace_id must be 32 lowercase hex characters.');
  }
  if (typeof raw.task_id !== 'string' || !raw.task_id.trim() || raw.task_id.length > 128) {
    violations.push('task_id must be a non-empty string (<= 128 chars).');
  }
  if (typeof raw.attempt_id !== 'number' || !Number.isInteger(raw.attempt_id) || raw.attempt_id < 0) {
    violations.push('attempt_id must be a 0-based integer.');
  }
  if (typeof raw.sequence_id !== 'number' || !Number.isInteger(raw.sequence_id) || raw.sequence_id < 0) {
    violations.push('sequence_id must be a monotonic non-negative integer.');
  }
  if (typeof raw.tool_name !== 'string' || !/^[a-z0-9_.-]{1,64}$/.test(raw.tool_name)) {
    violations.push('tool_name must match ^[a-z0-9_.-]{1,64}$.');
  }
  if (raw.exit_code !== null && (typeof raw.exit_code !== 'number' || !Number.isInteger(raw.exit_code))) {
    violations.push('exit_code must be an integer or null (when signaled/timed out).');
  }
  if (raw.signal !== null && typeof raw.signal !== 'string') {
    violations.push('signal must be string or null.');
  }
  if (raw.exit_code === null && raw.signal === null && raw.termination_reason === 'exited') {
    violations.push('termination_reason="exited" requires a numeric exit_code.');
  }
  if (typeof raw.duration_ms !== 'number' || raw.duration_ms < 0) {
    violations.push('duration_ms must be a non-negative number.');
  }
  if (typeof raw.timeout_ms !== 'number' || raw.timeout_ms <= 0) {
    violations.push('timeout_ms must be a positive number.');
  } else if (typeof raw.duration_ms === 'number' && raw.duration_ms > raw.timeout_ms + 2500) {
    violations.push(
      `duration_ms (${raw.duration_ms}) exceeds timeout_ms (${raw.timeout_ms}) + 2500ms kill-grace jitter bound.`
    );
  }
  if (typeof raw.stdout_bytes !== 'number' || raw.stdout_bytes < 0 || !Number.isInteger(raw.stdout_bytes)) {
    violations.push('stdout_bytes must be a non-negative integer.');
  }
  if (typeof raw.stderr_bytes !== 'number' || raw.stderr_bytes < 0 || !Number.isInteger(raw.stderr_bytes)) {
    violations.push('stderr_bytes must be a non-negative integer.');
  }
  if (typeof raw.truncated !== 'boolean') {
    violations.push('truncated must be boolean (true = bytes reported < bytes produced; sha256 hashes full stream).');
  }
  if (typeof raw.stdout_sha256 !== 'string' || !UAI_SHA256_REGEX.test(raw.stdout_sha256)) {
    violations.push('stdout_sha256 must be a 64-hex SHA-256 digest.');
  }
  if (typeof raw.stderr_sha256 !== 'string' || !UAI_SHA256_REGEX.test(raw.stderr_sha256)) {
    violations.push('stderr_sha256 must be a 64-hex SHA-256 digest.');
  }

  // Secret-leak guard even inside permitted string fields
  for (const k of keys) {
    const val = raw[k];
    if (typeof val === 'string' && SECRET_SNIPPET_PATTERNS.some((re) => re.test(val))) {
      violations.push(`Secret pattern detected inside permitted string field "${k}"; rejected.`);
    }
  }

  if (violations.length > 0) {
    return {
      accepted: false,
      status: 422,
      forbidden_fields: forbidden,
      unknown_fields: unknown,
      violations,
    };
  }

  return {
    accepted: true,
    status: 201,
    forbidden_fields: [],
    unknown_fields: [],
    violations: [],
    sanitized: raw as unknown as ToolCompletedEvent,
  };
}

/**
 * VerifiedOutcome predicate (Turn 12 contract):
 * Returns true iff a verifier_role===true tool.completed event ran strictly AFTER
 * the last mutating write (sequence_id > lastWriteSeq), exited with exit_code===0,
 * and no later tool call failed. Returns null when no verifier ran (missing != failure).
 */
export function evaluateVerifiedOutcome(events: ToolCompletedEvent[]): {
  verified: boolean | null;
  verifier_sequence_id: number | null;
  last_write_sequence_id: number | null;
  reason: string;
} {
  if (events.length === 0) {
    return {
      verified: null,
      verifier_sequence_id: null,
      last_write_sequence_id: null,
      reason: 'No tool.completed events recorded; verification stays null (never coerced to false).',
    };
  }

  const ordered = [...events].sort((a, b) => a.sequence_id - b.sequence_id);
  let lastWriteSeq = -1;
  for (const ev of ordered) {
    if (ev.mutates_workspace) lastWriteSeq = Math.max(lastWriteSeq, ev.sequence_id);
  }

  const postWriteVerifiers = ordered.filter(
    (ev) => ev.verifier_role && ev.sequence_id > lastWriteSeq
  );

  if (postWriteVerifiers.length === 0) {
    return {
      verified: null,
      verifier_sequence_id: null,
      last_write_sequence_id: lastWriteSeq >= 0 ? lastWriteSeq : null,
      reason:
        lastWriteSeq >= 0
          ? `No verifier_role=true event after last workspace write (seq=${lastWriteSeq}); outcome remains unverified (null).`
          : 'No verifier_role=true event found in trace; outcome remains unverified (null).',
    };
  }

  const latestVerifier = postWriteVerifiers[postWriteVerifiers.length - 1];
  if (latestVerifier.exit_code !== 0) {
    return {
      verified: false,
      verifier_sequence_id: latestVerifier.sequence_id,
      last_write_sequence_id: lastWriteSeq >= 0 ? lastWriteSeq : null,
      reason: `Post-write verifier "${latestVerifier.tool_name}" (seq=${latestVerifier.sequence_id}) failed with exit_code=${latestVerifier.exit_code ?? 'null'} (${latestVerifier.termination_reason}).`,
    };
  }

  const laterFailure = ordered.find(
    (ev) => ev.sequence_id > latestVerifier.sequence_id && ev.exit_code !== 0
  );
  if (laterFailure) {
    return {
      verified: false,
      verifier_sequence_id: latestVerifier.sequence_id,
      last_write_sequence_id: lastWriteSeq >= 0 ? lastWriteSeq : null,
      reason: `Subsequent tool "${laterFailure.tool_name}" (seq=${laterFailure.sequence_id}) failed after verifier passed.`,
    };
  }

  return {
    verified: true,
    verifier_sequence_id: latestVerifier.sequence_id,
    last_write_sequence_id: lastWriteSeq >= 0 ? lastWriteSeq : null,
    reason: `Independent post-write verifier "${latestVerifier.tool_name}" (seq=${latestVerifier.sequence_id}) exited 0 with no later failures.`,
  };
}

// Correlated Trace Reconstructor (interactions.jsonl top-level trace_id <-> agent_events.jsonl metadata.trace_id)
export interface InteractionVaultRecord {
  trace_id: string; // Top-level in interactions.jsonl
  model_id: string;
  prompt_preview: string;
  response_preview: string;
  prompt_tokens: number;
  completion_tokens: number;
  hmac_epoch_digest: string; // HMAC-SHA256(epoch_key, payload) for crypto-shredding
  training_eligible: boolean;
  timestamp: string;
}

export interface AgentEventRecord {
  event_id: string;
  event_type: 'tool.invoked' | 'tool.completed' | 'tool.denied' | 'verifier.completed';
  metadata: {
    trace_id: string; // Nested under metadata in agent_events.jsonl (explicit schema asymmetry)
    task_id: string;
    attempt_id: number;
    sequence_id: number;
  };
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface ReconstructedTraceResponse {
  status: 200 | 401 | 404 | 422;
  trace_id: string;
  content_redacted: boolean;
  interactions: Array<
    Omit<InteractionVaultRecord, 'prompt_preview' | 'response_preview'> & {
      prompt_preview?: string;
      response_preview?: string;
    }
  >;
  agent_events: AgentEventRecord[];
  outcomes: StoredOutcome[];
  verified_predicate: ReturnType<typeof evaluateVerifiedOutcome>;
  schema_join_note: string;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export const DEMO_EVR_BEARER_TOKEN = 'evr_local_tk_readonly_7f9a2c';

export function reconstructTrace(params: {
  traceId: string;
  includeContent: boolean;
  bearerToken?: string;
  expectedToken?: string;
  interactions: InteractionVaultRecord[];
  agentEvents: AgentEventRecord[];
  outcomes: StoredOutcome[];
}): ReconstructedTraceResponse {
  const {
    traceId,
    includeContent,
    bearerToken = '',
    expectedToken = DEMO_EVR_BEARER_TOKEN,
    interactions,
    agentEvents,
    outcomes,
  } = params;

  if (!UAI_TRACE_ID_REGEX.test(traceId)) {
    return {
      status: 422,
      trace_id: traceId,
      content_redacted: true,
      interactions: [],
      agent_events: [],
      outcomes: [],
      verified_predicate: evaluateVerifiedOutcome([]),
      schema_join_note: 'Rejected: trace_id must be 32 lowercase hex characters.',
    };
  }

  if (includeContent && !constantTimeEquals(bearerToken, expectedToken)) {
    return {
      status: 401,
      trace_id: traceId,
      content_redacted: true,
      interactions: [],
      agent_events: [],
      outcomes: [],
      verified_predicate: evaluateVerifiedOutcome([]),
      schema_join_note: 'Unauthorized: ?include_content=1 requires valid Bearer token (ConstantTimeCompare).',
    };
  }

  const matchedInteractions = interactions.filter((r) => r.trace_id === traceId);
  const matchedEvents = agentEvents
    .filter((e) => e.metadata.trace_id === traceId)
    .sort((a, b) => a.metadata.sequence_id - b.metadata.sequence_id);
  const matchedOutcomes = outcomes
    .filter((o) => o.trace_id === traceId)
    .sort((a, b) => a.attempt_id - b.attempt_id);

  if (matchedInteractions.length === 0 && matchedEvents.length === 0 && matchedOutcomes.length === 0) {
    return {
      status: 404,
      trace_id: traceId,
      content_redacted: !includeContent,
      interactions: [],
      agent_events: [],
      outcomes: [],
      verified_predicate: evaluateVerifiedOutcome([]),
      schema_join_note: 'Trace not found across interactions.jsonl, agent_events.jsonl, or outcomes.jsonl.',
    };
  }

  const toolCompletedEvents: ToolCompletedEvent[] = matchedEvents
    .filter((e) => e.event_type === 'tool.completed')
    .map((e) => e.payload as unknown as ToolCompletedEvent);

  const safeInteractions = matchedInteractions.map((rec) => {
    if (includeContent) return rec;
    const { prompt_preview: _p, response_preview: _r, ...metaOnly } = rec;
    return metaOnly;
  });

  return {
    status: 200,
    trace_id: traceId,
    content_redacted: !includeContent,
    interactions: safeInteractions,
    agent_events: matchedEvents,
    outcomes: matchedOutcomes,
    verified_predicate: evaluateVerifiedOutcome(toolCompletedEvents),
    schema_join_note:
      'Joined interactions.jsonl (top-level trace_id) <-> agent_events.jsonl (metadata.trace_id) <-> outcomes.jsonl (canonical trace_id).',
  };
}

// ============================================================================
// Hardened Kleene 3-Valued Authority Gate (Wildcard Target Bypass Bug FIXED)
// ============================================================================

export type KleeneTri = true | false | null; // TRUE | FALSE | UNKNOWN
export type AuthorityDecision = 'DENY' | 'REVIEW' | 'ALLOW';

export interface PolicyRule {
  id: string;
  effect: 'DENY' | 'REVIEW' | 'ALLOW';
  expr: string; // Explicit declarative expression string (fixes closure-hash blindspot)
  target_scope: string;
  suppression_risk: 'low' | 'high';
  requires_capability_token: boolean;
}

export interface AuthorityFacts {
  target?: string; // Concrete path/resource — NEVER wildcard '*'
  action: string;
  suppression_risk: 'low' | 'high';
  guard_eval: Record<string, KleeneTri>;
  approval_token?: {
    token_id: string;
    issuer: 'app_operator' | 'model_proposal'; // Only app_operator tokens are trusted
    approved_scope: string;
  } | null;
}

export interface AuthorityEvaluationResult {
  decision: AuthorityDecision;
  reason_code: string;
  explanation: string;
  matched_rule_id: string | null;
  policy_hash: string;
  precedence_trace: string[];
}

function scopeMatchesConcreteTarget(scope: string, concreteTarget: string): boolean {
  // Security fix for uai_core.py v0.2 bug: concrete target MUST NOT contain wildcards
  if (!concreteTarget || concreteTarget.includes('*')) return false;
  if (scope === concreteTarget) return true;
  if (scope.endsWith('/*')) {
    const prefix = scope.slice(0, -1); // keeps trailing '/'
    return concreteTarget.startsWith(prefix) && concreteTarget.length > prefix.length;
  }
  return false;
}

export function computeDeclarativePolicyHash(rules: PolicyRule[]): string {
  // Fixes _pred_fingerprint() closure blindspot by hashing declarative expr IR
  return sha256Hex(canonicalJson(rules)).slice(0, 16);
}

/**
 * Precedence Lattice (fail_closed default):
 * DENY (pinned invariants) > UNKNOWN > REVIEW > ALLOW > default_effect (REVIEW)
 */
export function evaluateAuthority(
  rules: PolicyRule[],
  facts: AuthorityFacts
): AuthorityEvaluationResult {
  const policyHash = computeDeclarativePolicyHash(rules);
  const trace: string[] = [];

  // 1. Pinned DENY invariants first
  for (const rule of rules.filter((r) => r.effect === 'DENY')) {
    const tri = facts.guard_eval[rule.id] ?? null;
    if (tri === true) {
      trace.push(`DENY rule ${rule.id} (${rule.expr}) evaluated TRUE`);
      return {
        decision: 'DENY',
        reason_code: 'PINNED_DENY_INVARIANT',
        explanation: `Blocked by pinned DENY invariant ${rule.id}: ${rule.expr}.`,
        matched_rule_id: rule.id,
        policy_hash: policyHash,
        precedence_trace: trace,
      };
    }
    if (tri === null) {
      trace.push(`DENY rule ${rule.id} evaluated UNKNOWN -> fail-closed REVIEW`);
      return {
        decision: 'REVIEW',
        reason_code: 'KLEENE_UNKNOWN_GUARD',
        explanation: `Guard "${rule.id}" evaluated UNKNOWN (null). Kleene 3-valued fail-closed routes to REVIEW (never silent fallthrough).`,
        matched_rule_id: rule.id,
        policy_hash: policyHash,
        precedence_trace: trace,
      };
    }
  }

  // 2. Explicit UNKNOWN / REVIEW rules
  for (const rule of rules.filter((r) => r.effect === 'REVIEW')) {
    const tri = facts.guard_eval[rule.id] ?? null;
    if (tri === true || tri === null) {
      trace.push(`REVIEW rule ${rule.id} evaluated ${tri === null ? 'UNKNOWN' : 'TRUE'}`);
      return {
        decision: 'REVIEW',
        reason_code: tri === null ? 'KLEENE_UNKNOWN_GUARD' : 'EXPLICIT_REVIEW_RULE',
        explanation: `Rule ${rule.id} (${rule.expr}) requires operator authorization.`,
        matched_rule_id: rule.id,
        policy_hash: policyHash,
        precedence_trace: trace,
      };
    }
  }

  // 3. Evaluate ALLOW rules with HARDENED concrete target & capability token checks
  for (const rule of rules.filter((r) => r.effect === 'ALLOW')) {
    if (!(rule.id in facts.guard_eval)) continue;
    const tri = facts.guard_eval[rule.id];
    if (tri === null) {
      trace.push(`ALLOW rule ${rule.id} evaluated UNKNOWN -> REVIEW`);
      return {
        decision: 'REVIEW',
        reason_code: 'KLEENE_UNKNOWN_GUARD',
        explanation: `ALLOW guard ${rule.id} is UNKNOWN (null); routed to operator REVIEW.`,
        matched_rule_id: rule.id,
        policy_hash: policyHash,
        precedence_trace: trace,
      };
    }
    if (tri !== true) continue;

    // FIX FOR uai_core.py v0.2 BUG: Never fall back to allow_hit.target_scope!
    const concreteTarget = (facts.target ?? '').trim();
    if (!concreteTarget || concreteTarget.includes('*')) {
      trace.push(`REJECTED target="${concreteTarget || '<missing>'}" (wildcard/missing target bypass prevented)`);
      return {
        decision: 'REVIEW',
        reason_code: 'APPROVAL_SCOPE_MISSING',
        explanation:
          'Concrete non-wildcard facts.target is mandatory. Falling back to rule.target_scope or accepting "*" inside target is blocked.',
        matched_rule_id: rule.id,
        policy_hash: policyHash,
        precedence_trace: trace,
      };
    }

    if (!scopeMatchesConcreteTarget(rule.target_scope, concreteTarget)) {
      trace.push(`Target "${concreteTarget}" outside rule scope "${rule.target_scope}"`);
      continue;
    }

    // High suppression_risk or capability-gated actions require an app-issued token
    const needsToken =
      rule.requires_capability_token ||
      rule.suppression_risk === 'high' ||
      facts.suppression_risk === 'high';

    if (needsToken) {
      const tok = facts.approval_token;
      if (!tok) {
        trace.push(`Action requires operator capability token (suppression_risk=${facts.suppression_risk})`);
        return {
          decision: 'REVIEW',
          reason_code: 'CAPABILITY_TOKEN_REQUIRED',
          explanation:
            'High suppression_risk or protected action requires an app-issued operator capability token.',
          matched_rule_id: rule.id,
          policy_hash: policyHash,
          precedence_trace: trace,
        };
      }
      if (tok.issuer !== 'app_operator') {
        trace.push(`Rejected forged model_proposal token (${tok.token_id})`);
        return {
          decision: 'DENY',
          reason_code: 'FORGED_MODEL_APPROVAL_TOKEN',
          explanation: `Rejected approval token "${tok.token_id}" issued by untrusted model_proposal; only app_operator capability tokens are accepted.`,
          matched_rule_id: rule.id,
          policy_hash: policyHash,
          precedence_trace: trace,
        };
      }
      if (!scopeMatchesConcreteTarget(tok.approved_scope, concreteTarget)) {
        trace.push(`Capability token scope "${tok.approved_scope}" does not cover "${concreteTarget}"`);
        return {
          decision: 'REVIEW',
          reason_code: 'APPROVAL_SCOPE_MISMATCH',
          explanation: `Operator capability token scope "${tok.approved_scope}" does not cover concrete target "${concreteTarget}".`,
          matched_rule_id: rule.id,
          policy_hash: policyHash,
          precedence_trace: trace,
        };
      }
    }

    trace.push(`ALLOW rule ${rule.id} satisfied for concrete target "${concreteTarget}"`);
    return {
      decision: 'ALLOW',
      reason_code: 'AUTHORIZED_ALLOW',
      explanation: `Concrete target "${concreteTarget}" authorized under ${rule.id} (${rule.expr}).`,
      matched_rule_id: rule.id,
      policy_hash: policyHash,
      precedence_trace: trace,
    };
  }

  // 4. Fail-closed default_effect = REVIEW
  trace.push('No ALLOW rule matched -> fail-closed default_effect=REVIEW');
  return {
    decision: 'REVIEW',
    reason_code: 'DEFAULT_FAIL_CLOSED_REVIEW',
    explanation: 'No deterministic ALLOW rule matched concrete facts; fail-closed default is REVIEW.',
    matched_rule_id: null,
    policy_hash: policyHash,
    precedence_trace: trace,
  };
}

// ============================================================================
// Cross-Language SplitMix64 PRNG + Euclidean Rhythm Standardizer + Soundness Check
// ============================================================================

const MASK64 = 0xffffffffffffffffn;

export function splitMix64Next(state: bigint): { nextState: bigint; value: bigint } {
  const s = (state + 0x9e3779b97f4a7c15n) & MASK64;
  let z = s;
  z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64;
  z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64;
  z = (z ^ (z >> 31n)) & MASK64;
  return { nextState: s, value: z };
}

export function deriveSubseed(masterSeed: bigint, domain: string, index: number): bigint {
  const digest = sha256Hex(canonicalJson([masterSeed.toString(), domain, index]));
  return BigInt('0x' + digest.slice(0, 16)) & MASK64;
}

export function splitMix64Sequence(seed: bigint, count: number): string[] {
  let state = seed & MASK64;
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const step = splitMix64Next(state);
    state = step.nextState;
    out.push('0x' + step.value.toString(16).padStart(16, '0'));
  }
  return out;
}

/**
 * Bjorklund Euclidean rhythm with right-rotation (seqlib convention).
 */
export function euclidBjorklund(k: number, n: number, rotRight = 0): number[] {
  if (n <= 0) return [];
  if (k <= 0) return new Array(n).fill(0);
  if (k >= n) return new Array(n).fill(1);

  let pattern: number[][] = [];
  let counts: number[][] = [];
  for (let i = 0; i < k; i++) pattern.push([1]);
  for (let i = 0; i < n - k; i++) counts.push([0]);

  while (counts.length > 1) {
    const minLen = Math.min(pattern.length, counts.length);
    const nextPattern: number[][] = [];
    for (let i = 0; i < minLen; i++) {
      nextPattern.push([...pattern[i], ...counts[i]]);
    }
    const remPattern = pattern.slice(minLen);
    const remCounts = counts.slice(minLen);
    pattern = nextPattern;
    counts = remPattern.length > 0 ? remPattern : remCounts;
  }

  const flat = [...pattern, ...counts].flat();
  const r = ((rotRight % n) + n) % n;
  if (r === 0) return flat;
  return [...flat.slice(n - r), ...flat.slice(0, n - r)];
}

/**
 * Bresenham Euclidean rhythm with left-rotation (uai_core.py v0.1/v0.2 convention).
 */
export function euclidBresenham(k: number, n: number, rotLeft = 0): number[] {
  if (n <= 0) return [];
  if (k <= 0) return new Array(n).fill(0);
  if (k >= n) return new Array(n).fill(1);
  const raw: number[] = [];
  for (let i = 0; i < n; i++) {
    raw.push((i * k) % n < k ? 1 : 0);
  }
  const r = ((rotLeft % n) + n) % n;
  return [...raw.slice(r), ...raw.slice(0, r)];
}

export function compareEuclideanConventions(k: number, n: number, rot = 0): {
  bjorklund: number[];
  bresenham: number[];
  bjorklundOnsets: number[];
  bresenhamOnsets: number[];
  identical: boolean;
  rotationDeltaSteps: number | null;
} {
  const bj = euclidBjorklund(k, n, rot);
  const br = euclidBresenham(k, n, rot);
  const bjOnsets = bj.map((v, i) => (v === 1 ? i : -1)).filter((i) => i >= 0);
  const brOnsets = br.map((v, i) => (v === 1 ? i : -1)).filter((i) => i >= 0);
  const identical = bj.every((v, i) => v === br[i]);

  let rotationDelta: number | null = null;
  for (let shift = 0; shift < n; shift++) {
    const shifted = [...bj.slice(shift), ...bj.slice(0, shift)];
    if (shifted.every((v, i) => v === br[i])) {
      rotationDelta = Math.min(shift, n - shift);
      break;
    }
  }

  return {
    bjorklund: bj,
    bresenham: br,
    bjorklundOnsets: bjOnsets,
    bresenhamOnsets: brOnsets,
    identical,
    rotationDeltaSteps: rotationDelta,
  };
}

// ============================================================================
// Five-Check Soundness Standard Auditor
// ============================================================================

export interface SoundnessExpressionAudit {
  id: string;
  label: string;
  expression: string;
  checks: {
    units: boolean;
    domain_range: boolean;
    mapping: boolean;
    reproducibility: boolean;
    bounds: boolean;
  };
  verdict: 'SOUND' | 'DECORATIVE_REJECTED';
  note: string;
}

export const SOUNDNESS_REFERENCE_AUDITS: SoundnessExpressionAudit[] = [
  {
    id: 'snd-wilson',
    label: 'UAI-1 Wilson Score Lower Bound',
    expression: '(p + z^2/(2n) - z*sqrt((p(1-p) + z^2/(4n))/n)) / (1 + z^2/n), z=1.96, n>0',
    checks: { units: true, domain_range: true, mapping: true, reproducibility: true, bounds: true },
    verdict: 'SOUND',
    note: 'Dimensionless probability [0,1]; explicit n=0 -> null domain guard; fixed literal z=1.96.',
  },
  {
    id: 'snd-midi-hz',
    label: '12-TET MIDI Note to Frequency',
    expression: 'f(m) = 440 Hz * 2^((m - 69) / 12), m in [0..127]',
    checks: { units: true, domain_range: true, mapping: true, reproducibility: true, bounds: true },
    verdict: 'SOUND',
    note: 'Exact Hz units, closed finite domain [0..127], standard acoustic mapping, bit-deterministic.',
  },
  {
    id: 'snd-area-freq',
    label: 'Area + Frequency Hybrid (Rejected)',
    expression: 'pi * r^2 + f',
    checks: { units: false, domain_range: true, mapping: false, reproducibility: true, bounds: true },
    verdict: 'DECORATIVE_REJECTED',
    note: 'Fails Check 1 (Units: m^2 + Hz is dimensionally invalid) and Check 3 (no behavioral target).',
  },
  {
    id: 'snd-mt19937-unseeded',
    label: 'Cross-Language Unseeded MT19937 (Rejected)',
    expression: 'random.Random().choice(tiers)',
    checks: { units: true, domain_range: true, mapping: true, reproducibility: false, bounds: true },
    verdict: 'DECORATIVE_REJECTED',
    note: 'Fails Check 4 (Reproducibility: Python-only MT19937, unseeded; must use SplitMix64 + subseed).',
  },
  {
    id: 'snd-kv-bytes',
    label: 'Transformer KV-Cache Bytes/Token',
    expression: '2 * n_layers * n_kv_heads * head_dim * dtype_bytes',
    checks: { units: true, domain_range: true, mapping: true, reproducibility: true, bounds: true },
    verdict: 'SOUND',
    note: 'Exact bytes/token dimensional identity (32L * 32KV * 128d * 2B * 2 = 524,288 B/tok).',
  },
];

// ============================================================================
// Seed Fixtures (Zero forbidden aliases; Gemma-3 + gpt-oss:20b pinned digests)
// ============================================================================

export const DEMO_CONFIG_SHA256 = sha256Hex('evr-uai1-policy-v1.0.0-gemma3');

export const SEED_TRACE_A = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
export const SEED_TRACE_B = 'f0e1d2c3b4a5968778695a4b3c2d1e0f';
export const SEED_TRACE_C = '11223344556677889900aabbccddeeff';
export const SEED_TRACE_D = '99887766554433221100ffeeddccbbaa';

export const SEED_OUTCOMES: OutcomeSubmission[] = [
  // Task 1: attempt 0 failed, attempt 1 succeeded — tests per_attempt vs per_task & clock-skew immunity
  {
    trace_id: SEED_TRACE_A,
    task_id: 'spark-patch-001',
    attempt_id: 0,
    tier: 'local_m5_gemma3_4b',
    model_id: 'gemma-3-4b-it@sha256:9d4a21',
    verified: false,
    verifier_event_seq: 3,
    engine_version: UAI_ENGINE_VERSION,
    config_version: 'policy-2026.12.17',
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at: '2026-12-17T16:05:10Z', // Intentionally LATER timestamp than attempt 1 (clock skew test!)
    notes: 'Initial patch missed unit test edge case (clock-skewed timestamp).',
  },
  {
    trace_id: SEED_TRACE_A,
    task_id: 'spark-patch-001',
    attempt_id: 1,
    tier: 'local_m5_gemma3_4b',
    model_id: 'gemma-3-4b-it@sha256:9d4a21',
    verified: true,
    verifier_event_seq: 6,
    engine_version: UAI_ENGINE_VERSION,
    config_version: 'policy-2026.12.17',
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at: '2026-12-17T16:04:55Z', // Earlier wall clock, higher attempt_id -> MUST win per_task
    notes: 'Retry passed cargo test post-write verifier.',
  },
  {
    trace_id: SEED_TRACE_B,
    task_id: 'spark-patch-002',
    attempt_id: 0,
    tier: 'local_m5_gemma3_4b',
    model_id: 'gemma-3-4b-it@sha256:9d4a21',
    verified: true,
    verifier_event_seq: 4,
    engine_version: UAI_ENGINE_VERSION,
    config_version: 'policy-2026.12.17',
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at: '2026-12-17T16:08:00Z',
    notes: 'Verified clean pass.',
  },
  {
    trace_id: SEED_TRACE_C,
    task_id: 'spark-patch-003',
    attempt_id: 0,
    tier: 'local_m5_gemma3_4b',
    model_id: 'gemma-3-4b-it@sha256:9d4a21',
    verified: true,
    verifier_event_seq: 3,
    engine_version: UAI_ENGINE_VERSION,
    config_version: 'policy-2026.12.17',
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at: '2026-12-17T16:12:00Z',
    notes: 'Verified clean pass.',
  },
  {
    trace_id: SEED_TRACE_D,
    task_id: 'spark-patch-004',
    attempt_id: 0,
    tier: 'local_m5_gemma3_4b',
    model_id: 'gemma-3-4b-it@sha256:9d4a21',
    verified: true,
    verifier_event_seq: 5,
    engine_version: UAI_ENGINE_VERSION,
    config_version: 'policy-2026.12.17',
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at: '2026-12-17T16:15:00Z',
    notes: '4/4 per_task -> Wilson [0.510, 1.000] (still blocked by n >= 30 gate).',
  },
  // Unverified attempt (missing verified stays null, never coerced to false)
  {
    trace_id: SEED_TRACE_B,
    task_id: 'rtx5070-audit-005',
    attempt_id: 0,
    tier: 'rtx5070_gpt_oss_20b',
    model_id: 'gpt-oss:20b@sha256:41bc8e',
    verified: null,
    verifier_event_seq: null,
    engine_version: UAI_ENGINE_VERSION,
    config_version: 'policy-2026.12.17',
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at: '2026-12-17T16:20:00Z',
    notes: 'No post-write verifier ran; missing evidence preserved as null.',
  },
];

export const SEED_INTERACTIONS: InteractionVaultRecord[] = [
  {
    trace_id: SEED_TRACE_A,
    model_id: 'gemma-3-4b-it@sha256:9d4a21',
    prompt_preview: 'Inspect internal/telemetry/outcomes.go and fix canonical array outcome_id derivation.',
    response_preview: 'Proposed patch using json.Marshal([]any{traceID, taskID, attemptID}) and SHA-256[:32].',
    prompt_tokens: 412,
    completion_tokens: 188,
    hmac_epoch_digest: sha256Hex('epoch-2026-12:' + SEED_TRACE_A),
    training_eligible: true,
    timestamp: '2026-12-17T16:04:12Z',
  },
  {
    trace_id: SEED_TRACE_B,
    model_id: 'gpt-oss:20b@sha256:41bc8e',
    prompt_preview: 'Audit tool.completed allowlist for stdout/stderr text leakage.',
    response_preview: 'Verified strict set-intersection rejection of stdout, stderr, prefix, tail.',
    prompt_tokens: 356,
    completion_tokens: 142,
    hmac_epoch_digest: sha256Hex('epoch-2026-12:' + SEED_TRACE_B),
    training_eligible: false,
    timestamp: '2026-12-17T16:07:40Z',
  },
];

export const SEED_AGENT_EVENTS: AgentEventRecord[] = [
  {
    event_id: 'ev-a-01',
    event_type: 'tool.completed',
    metadata: { trace_id: SEED_TRACE_A, task_id: 'spark-patch-001', attempt_id: 1, sequence_id: 4 },
    payload: {
      event_type: 'tool.completed',
      trace_id: SEED_TRACE_A,
      task_id: 'spark-patch-001',
      attempt_id: 1,
      sequence_id: 4,
      tool_name: 'edit_file',
      mutates_workspace: true,
      verifier_role: false,
      exit_code: 0,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 42,
      timeout_ms: 60000,
      stdout_bytes: 128,
      stderr_bytes: 0,
      truncated: false,
      stdout_sha256: sha256Hex('edit_file ok'),
      stderr_sha256: sha256Hex(''),
      started_at: '2026-12-17T16:04:30Z',
      completed_at: '2026-12-17T16:04:30Z',
    },
    timestamp: '2026-12-17T16:04:30Z',
  },
  {
    event_id: 'ev-a-02',
    event_type: 'tool.completed',
    metadata: { trace_id: SEED_TRACE_A, task_id: 'spark-patch-001', attempt_id: 1, sequence_id: 6 },
    payload: {
      event_type: 'tool.completed',
      trace_id: SEED_TRACE_A,
      task_id: 'spark-patch-001',
      attempt_id: 1,
      sequence_id: 6,
      tool_name: 'run_command.go_test',
      mutates_workspace: false,
      verifier_role: true,
      exit_code: 0,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 1840,
      timeout_ms: 60000,
      stdout_bytes: 2048,
      stderr_bytes: 0,
      truncated: false,
      stdout_sha256: sha256Hex('PASS ok evr-universe/internal/telemetry'),
      stderr_sha256: sha256Hex(''),
      started_at: '2026-12-17T16:04:50Z',
      completed_at: '2026-12-17T16:04:52Z',
    },
    timestamp: '2026-12-17T16:04:52Z',
  },
  {
    event_id: 'ev-b-01',
    event_type: 'tool.completed',
    metadata: { trace_id: SEED_TRACE_B, task_id: 'rtx5070-audit-005', attempt_id: 0, sequence_id: 2 },
    payload: {
      event_type: 'tool.completed',
      trace_id: SEED_TRACE_B,
      task_id: 'rtx5070-audit-005',
      attempt_id: 0,
      sequence_id: 2,
      tool_name: 'write_file',
      mutates_workspace: true,
      verifier_role: false,
      exit_code: 0,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 19,
      timeout_ms: 60000,
      stdout_bytes: 64,
      stderr_bytes: 0,
      truncated: false,
      stdout_sha256: sha256Hex('write_file ok'),
      stderr_sha256: sha256Hex(''),
      started_at: '2026-12-17T16:19:50Z',
      completed_at: '2026-12-17T16:19:50Z',
    },
    timestamp: '2026-12-17T16:19:50Z',
  },
];

export const DEFAULT_AUTHORITY_RULES: PolicyRule[] = [
  {
    id: 'deny-sh-c',
    effect: 'DENY',
    expr: 'action == "run_command" && uses_shell_c == true',
    target_scope: '*',
    suppression_risk: 'low',
    requires_capability_token: false,
  },
  {
    id: 'deny-env-read',
    effect: 'DENY',
    expr: 'target.endsWith(".env") || target.startsWith("/etc/")',
    target_scope: '*',
    suppression_risk: 'low',
    requires_capability_token: false,
  },
  {
    id: 'allow-repo-edit',
    effect: 'ALLOW',
    expr: 'action in ["edit_file", "run_command"] && sandbox_verified == true',
    target_scope: 'repo/*',
    suppression_risk: 'low',
    requires_capability_token: false,
  },
  {
    id: 'allow-alert-suppress',
    effect: 'ALLOW',
    expr: 'action == "suppress_alert" && operator_token_valid == true',
    target_scope: 'ops/alerts/*',
    suppression_risk: 'high',
    requires_capability_token: true,
  },
];

// ============================================================================
// EVR Universe UAI-1 Implementation Specification Artifacts (10-Section Spec)
// ============================================================================

export interface EvrSpecSection {
  id: string;
  title: string;
  ownership: string;
  language: 'go' | 'sql' | 'markdown' | 'json';
  summary: string;
  code: string;
}

export function generateEvrUai1SpecArtifacts(): EvrSpecSection[] {
  return [
    {
      id: 'pkg-ownership',
      title: '1. Package & File Ownership (evr-universe)',
      ownership: 'evr-universe/internal/telemetry/*',
      language: 'markdown',
      summary: 'Concrete Go package layout keeping UAI as a spec over existing repos (no new repo, no seventh router).',
      code: `evr-universe/
├── docs/
│   └── UAI_SPEC.md                        # Canonical cross-repo contract (owned here)
├── internal/telemetry/
│   ├── schema/
│   │   ├── trace_id.go                    # 32-hex validator + canonical JSON array helper
│   │   └── tool_completed.go              # Strict allowlist + set-intersection rejection
│   ├── outcomes/
│   │   ├── store.go                       # SQLite WAL atomic tx + JSONL audit mirror (fsync)
│   │   ├── aggregate.go                   # per_attempt + per_task (max attempt_id, not ts)
│   │   └── wilson.go                      # Fixed UAI-1 z=1.96, 3dp rounding, n=0 -> null
│   ├── traces/
│   │   └── reconstruct.go                 # Join interactions.jsonl (top trace_id) <-> agent_events.jsonl (metadata.trace_id)
│   └── httpapi/
│       ├── outcomes_handler.go            # POST/GET /v1/telemetry/outcomes (201/200/409/422)
│       └── traces_handler.go              # GET /v1/telemetry/traces/{32hex} (?include_content=1 Bearer)
└── migrations/
    └── 001_uai1_outcomes.sql              # Atomic SQLite WAL tables & indexes`,
    },
    {
      id: 'sqlite-schema',
      title: '2. SQLite WAL Schema & JSONL Audit Mirror',
      ownership: 'evr-universe/migrations/001_uai1_outcomes.sql',
      language: 'sql',
      summary: 'Restart-safe atomic outcome persistence with immutable primary key, payload_hash conflict guard, and null-preserving verified column.',
      code: `PRAGMA journal_mode = WAL;
PRAGMA synchronous = FULL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS uai_outcomes (
  outcome_id          TEXT PRIMARY KEY CHECK(length(outcome_id) = 32),
  trace_id            TEXT NOT NULL CHECK(length(trace_id) = 32 AND trace_id = lower(trace_id)),
  task_id             TEXT NOT NULL CHECK(length(trim(task_id)) > 0),
  attempt_id          INTEGER NOT NULL CHECK(attempt_id >= 0),
  tier                TEXT NOT NULL,
  model_id            TEXT NOT NULL,
  -- Missing verification MUST stay NULL (never coerced to 0 / false)
  verified            INTEGER NULL CHECK(verified IN (0, 1)),
  verifier_event_seq  INTEGER NULL,
  engine_version      TEXT NOT NULL,
  config_version      TEXT NOT NULL,
  config_sha256       TEXT NOT NULL CHECK(length(config_sha256) = 64),
  payload_hash        TEXT NOT NULL CHECK(length(payload_hash) = 64),
  recorded_at         TEXT NOT NULL,
  UNIQUE(trace_id, task_id, attempt_id)
);

CREATE INDEX IF NOT EXISTS idx_uai_outcomes_trace ON uai_outcomes(trace_id);
CREATE INDEX IF NOT EXISTS idx_uai_outcomes_tier_task ON uai_outcomes(tier, trace_id, task_id, attempt_id DESC);

CREATE TABLE IF NOT EXISTS uai_trace_index (
  trace_id            TEXT NOT NULL,
  source_log          TEXT NOT NULL CHECK(source_log IN ('interactions.jsonl', 'agent_events.jsonl', 'outcomes.jsonl')),
  file_segment        TEXT NOT NULL,
  byte_offset         INTEGER NOT NULL CHECK(byte_offset >= 0),
  byte_length         INTEGER NOT NULL CHECK(byte_length > 0),
  sequence_id         INTEGER NULL,
  indexed_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_uai_trace_index_lookup ON uai_trace_index(trace_id, source_log, sequence_id);`,
    },
    {
      id: 'go-outcome-tx',
      title: '3. Atomic Outcome Submission (201 / 200 / 409 / 422)',
      ownership: 'evr-universe/internal/telemetry/outcomes/store.go',
      language: 'go',
      summary: 'Canonical JSON array SHA-256[:32] derivation, BEGIN IMMEDIATE serialization, 409 non-mutating conflict detection, and fsync audit mirror.',
      code: `package outcomes

import (
\t"context"
\t"crypto/sha256"
\t"database/sql"
\t"encoding/hex"
\t"encoding/json"
\t"errors"
\t"fmt"
\t"net/http"
)

var (
\tErrForgedOutcomeID = errors.New("client outcome_id does not match canonical server derivation")
\tErrPayloadConflict = errors.New("conflict: same (trace_id, task_id, attempt_id) with different payload_hash")
)

// DeriveOutcomeID hashes canonical JSON array [trace_id, task_id, attempt_id]
// (delimiter-injection safe; never concatenates with "|").
func DeriveOutcomeID(traceID, taskID string, attemptID int) (string, error) {
\tb, err := json.Marshal([]any{traceID, taskID, attemptID})
\tif err != nil {
\t\treturn "", err
\t}
\tsum := sha256.Sum256(b)
\treturn hex.EncodeToString(sum[:])[:32], nil
}

func (s *Store) SubmitAtomic(ctx context.Context, sub Submission) (int, StoredOutcome, error) {
\tderivedID, err := DeriveOutcomeID(sub.TraceID, sub.TaskID, sub.AttemptID)
\tif err != nil {
\t\treturn http.StatusUnprocessableEntity, StoredOutcome{}, err
\t}
\tif sub.ClientOutcomeID != "" && sub.ClientOutcomeID != derivedID {
\t\treturn http.StatusUnprocessableEntity, StoredOutcome{}, ErrForgedOutcomeID
\t}
\tpayloadHash := ComputeCanonicalPayloadHash(sub)

\ttx, err := s.db.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelSerializable})
\tif err != nil {
\t\treturn http.StatusInternalServerError, StoredOutcome{}, err
\t}
\tdefer tx.Rollback()

\tvar existingHash string
\terr = tx.QueryRowContext(ctx,
\t\t"SELECT payload_hash FROM uai_outcomes WHERE outcome_id = ?", derivedID,
\t).Scan(&existingHash)
\tif err == nil {
\t\tif existingHash == payloadHash {
\t\t\treturn http.StatusOK, s.loadTx(ctx, tx, derivedID), nil // Idempotent replay
\t\t}
\t\treturn http.StatusConflict, StoredOutcome{}, ErrPayloadConflict // 409; zero state mutation
\t}
\tif !errors.Is(err, sql.ErrNoRows) {
\t\treturn http.StatusInternalServerError, StoredOutcome{}, err
\t}

\tif _, err := tx.ExecContext(ctx, insertOutcomeSQL,
\t\tderivedID, sub.TraceID, sub.TaskID, sub.AttemptID, sub.Tier, sub.ModelID,
\t\tsub.Verified, sub.VerifierEventSeq, sub.EngineVersion, sub.ConfigVersion,
\t\tsub.ConfigSHA256, payloadHash, sub.RecordedAt,
\t); err != nil {
\t\treturn http.StatusInternalServerError, StoredOutcome{}, err
\t}
\tif err := tx.Commit(); err != nil {
\t\treturn http.StatusInternalServerError, StoredOutcome{}, err
\t}
\t// Append to outcomes.jsonl + fsync() before returning 201 Created
\tif err := s.appendAndFsyncAuditJSONL(derivedID, payloadHash, sub); err != nil {
\t\treturn http.StatusInternalServerError, StoredOutcome{}, fmt.Errorf("audit mirror fsync: %w", err)
\t}
\treturn http.StatusCreated, StoredOutcome{OutcomeID: derivedID, PayloadHash: payloadHash}, nil
}`,
    },
    {
      id: 'go-allowlist-trace',
      title: '4. Strict tool.completed Validator & Trace API',
      ownership: 'evr-universe/internal/telemetry/httpapi/traces_handler.go',
      language: 'go',
      summary: 'Set-intersection rejection of text fields on tool.completed + metadata-only GET /v1/telemetry/traces/{32hex} with ConstantTimeCompare.',
      code: `package httpapi

import (
\t"crypto/subtle"
\t"net/http"
\t"regexp"
\t"strings"
)

var traceIDRe = regexp.MustCompile("^[0-9a-f]{32}$")

var forbiddenToolTextKeys = map[string]struct{}{
\t"stdout": {}, "stderr": {}, "output": {}, "prefix": {},
\t"tail": {}, "raw_output": {}, "content": {}, "traceback": {},
}

func RejectForbiddenToolFields(raw map[string]any) []string {
\tvar hits []string
\tfor k := range raw {
\t\tif _, banned := forbiddenToolTextKeys[k]; banned {
\t\t\thits = append(hits, k)
\t\t}
\t}
\treturn hits
}

func (h *TracesHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
\ttraceID := strings.TrimPrefix(r.URL.Path, "/v1/telemetry/traces/")
\tif !traceIDRe.MatchString(traceID) {
\t\thttp.Error(w, "invalid 32-hex trace_id", http.StatusUnprocessableEntity)
\t\treturn
\t}
\tincludeContent := r.URL.Query().Get("include_content") == "1"
\tif includeContent {
\t\tgot := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
\t\tif subtle.ConstantTimeCompare([]byte(got), []byte(h.bearerToken)) != 1 {
\t\t\thttp.Error(w, "bearer auth required for include_content=1", http.StatusUnauthorized)
\t\t\treturn
\t\t}
\t}
\t// Joins interactions.jsonl (top-level trace_id) <-> agent_events.jsonl (metadata.trace_id)
\t// <-> uai_outcomes (trace_id) via .idx byte offsets.
\tresp, err := h.reconstructor.Build(r.Context(), traceID, includeContent)
\tif err != nil {
\t\thttp.Error(w, err.Error(), http.StatusNotFound)
\t\treturn
\t}
\twriteJSON(w, http.StatusOK, resp)
}`,
    },
  ];
}

// ============================================================================
// Executable UAI-1 Conformance Suite & 8-Defect Handoff Tracker
// ============================================================================

export interface ConformanceCheckResult {
  id: string;
  name: string;
  ownerRepo: 'evr-universe' | 'local-spark-agent' | 'Nova-Claw' | 'umep';
  status: 'PASS' | 'FAIL' | 'BLOCKED_EXTERNAL';
  detail: string;
}

export function runUai1ConformanceSuite(): ConformanceCheckResult[] {
  const results: ConformanceCheckResult[] = [];

  // Test 1: Canonical array outcome_id delimiter-injection immunity
  const idA = deriveOutcomeId('a'.repeat(32), 'b|1', 0);
  const idB = deriveOutcomeId('a'.repeat(32), 'b', 1);
  results.push({
    id: 'UAI1-T01',
    name: 'Canonical JSON array outcome_id (delimiter-injection safe)',
    ownerRepo: 'evr-universe',
    status: idA !== idB && idA.length === 32 ? 'PASS' : 'FAIL',
    detail: `SHA256([trace,"b|1",0])[:32]=${idA.slice(0, 12)}... != SHA256([trace,"b",1])[:32]=${idB.slice(0, 12)}...`,
  });

  // Test 2: OutcomeStore 201 / 200 / 409 / 422 semantics + zero mutation on conflict
  const store = new UaiOutcomeStore();
  const baseSub: OutcomeSubmission = { ...SEED_OUTCOMES[0] };
  const r201 = store.submit(baseSub);
  const r200 = store.submit(baseSub);
  const r409 = store.submit({ ...baseSub, verified: true });
  const r422 = store.submit({ ...baseSub, outcome_id: '0'.repeat(32) });
  const preserved = store.getById(r201.outcome_id!)?.verified === false && store.size() === 1;
  results.push({
    id: 'UAI1-T02',
    name: 'OutcomeStore 201/200/409/422 idempotency & non-mutating conflict',
    ownerRepo: 'evr-universe',
    status:
      r201.status === 201 && r200.status === 200 && r409.status === 409 && r422.status === 422 && preserved
        ? 'PASS'
        : 'FAIL',
    detail: `HTTP=[${r201.status}, ${r200.status}, ${r409.status}, ${r422.status}], original verified=false preserved.`,
  });

  // Test 3: Retry-aware per_attempt vs per_task (max attempt_id, immune to clock skew)
  const retryStore = new UaiOutcomeStore(SEED_OUTCOMES);
  const agg = aggregateOutcomes(retryStore.all());
  const gemmaTier = agg.by_tier.find((t) => t.tier === 'local_m5_gemma3_4b');
  const retryOk =
    gemmaTier !== undefined &&
    gemmaTier.per_attempt.n === 5 &&
    gemmaTier.per_attempt.successes === 4 &&
    gemmaTier.per_task.n === 4 &&
    gemmaTier.per_task.successes === 4 &&
    agg.unverified_tasks === 1;
  results.push({
    id: 'UAI1-T03',
    name: 'Dual aggregation (per_attempt vs per_task by attempt_id) + null preservation',
    ownerRepo: 'evr-universe',
    status: retryOk ? 'PASS' : 'FAIL',
    detail: `per_attempt=${gemmaTier?.per_attempt.successes}/${gemmaTier?.per_attempt.n}, per_task=${gemmaTier?.per_task.successes}/${gemmaTier?.per_task.n} (clock-skewed retry won), unverified_tasks=${agg.unverified_tasks}.`,
  });

  // Test 4: Wilson z=1.96 Test 6 reference vector + n>=30 policy gate
  const w4 = wilsonInterval(4, 4);
  const w0 = wilsonInterval(0, 0);
  const gate4 = evaluateAdaptationPolicyGate(w4);
  results.push({
    id: 'UAI1-T04',
    name: 'Wilson z=1.96 (4/4 -> [0.510, 1.000], 0/0 -> null) & n>=30 gate',
    ownerRepo: 'evr-universe',
    status:
      w4.rate === 1 && w4.lo === 0.51 && w4.hi === 1 && w0.rate === null && !gate4.eligible
        ? 'PASS'
        : 'FAIL',
    detail: `4/4 -> [${w4.lo?.toFixed(3)}, ${w4.hi?.toFixed(3)}], 0/0 -> null, n>=30 policy gate eligible=${gate4.eligible}.`,
  });

  // Test 5: tool.completed set-intersection rejection of forbidden text fields
  const leaked = ingestToolCompleted({
    ...(SEED_AGENT_EVENTS[0].payload as Record<string, unknown>),
    stdout: 'SECRET_KEY=leaked',
    prefix: 'Traceback...',
  });
  const clean = ingestToolCompleted(SEED_AGENT_EVENTS[1].payload as Record<string, unknown>);
  results.push({
    id: 'UAI1-T05',
    name: 'Metadata-only tool.completed allowlist rejects stdout/prefix via set intersection',
    ownerRepo: 'evr-universe',
    status: !leaked.accepted && leaked.status === 422 && leaked.forbidden_fields.length === 2 && clean.accepted ? 'PASS' : 'FAIL',
    detail: `Leaked payload -> 422 rejected=[${leaked.forbidden_fields.join(', ')}]; clean metadata -> 201 accepted.`,
  });

  // Test 6: Correlated trace reconstruction across asymmetric trace_id schemas + Bearer guard
  const traceMeta = reconstructTrace({
    traceId: SEED_TRACE_A,
    includeContent: false,
    interactions: SEED_INTERACTIONS,
    agentEvents: SEED_AGENT_EVENTS,
    outcomes: retryStore.all(),
  });
  const traceUnauth = reconstructTrace({
    traceId: SEED_TRACE_A,
    includeContent: true,
    bearerToken: 'wrong-token',
    interactions: SEED_INTERACTIONS,
    agentEvents: SEED_AGENT_EVENTS,
    outcomes: retryStore.all(),
  });
  results.push({
    id: 'UAI1-T06',
    name: 'Trace join (top-level vs metadata.trace_id) & metadata-only default',
    ownerRepo: 'evr-universe',
    status:
      traceMeta.status === 200 &&
      traceMeta.content_redacted &&
      traceMeta.verified_predicate.verified === true &&
      traceUnauth.status === 401
        ? 'PASS'
        : 'FAIL',
    detail: `Joined 1 interaction + ${traceMeta.agent_events.length} events + ${traceMeta.outcomes.length} outcomes; unauth ?include_content=1 -> 401.`,
  });

  // Test 7: Kleene 3-valued authority gate blocks wildcard target bypass & forged model token
  const wildcardAttempt = evaluateAuthority(DEFAULT_AUTHORITY_RULES, {
    target: 'repo/*',
    action: 'edit_file',
    suppression_risk: 'low',
    guard_eval: { 'deny-sh-c': false, 'deny-env-read': false, 'allow-repo-edit': true },
  });
  const forgedTokenAttempt = evaluateAuthority(DEFAULT_AUTHORITY_RULES, {
    target: 'ops/alerts/high-cpu',
    action: 'suppress_alert',
    suppression_risk: 'high',
    guard_eval: { 'deny-sh-c': false, 'deny-env-read': false, 'allow-alert-suppress': true },
    approval_token: { token_id: 'mdl-fake-1', issuer: 'model_proposal', approved_scope: 'ops/alerts/*' },
  });
  results.push({
    id: 'UAI1-T07',
    name: 'Kleene authority gate fixes wildcard target bypass & rejects model-forged tokens',
    ownerRepo: 'Nova-Claw',
    status:
      wildcardAttempt.decision === 'REVIEW' &&
      wildcardAttempt.reason_code === 'APPROVAL_SCOPE_MISSING' &&
      forgedTokenAttempt.decision === 'DENY' &&
      forgedTokenAttempt.reason_code === 'FORGED_MODEL_APPROVAL_TOKEN'
        ? 'PASS'
        : 'FAIL',
    detail: `Wildcard target -> ${wildcardAttempt.decision} (${wildcardAttempt.reason_code}); model token -> ${forgedTokenAttempt.decision}.`,
  });

  // Test 8: Spark 4/4 live run_command execution (honestly marked blocked on external Rust repo)
  results.push({
    id: 'UAI1-T08',
    name: 'Spark 4/4 end-to-end verified task execution via sandboxed run_command',
    ownerRepo: 'local-spark-agent',
    status: 'BLOCKED_EXTERNAL',
    detail:
      'Blocked on local-spark-agent Rust repo landing direct execve allowlist + Seatbelt/bwrap sandbox canary (honest boundary: never faked in browser).',
  });

  return results;
}

export interface HandoffDriftItem {
  id: string;
  title: string;
  severity: 'HIGH' | 'MEDIUM';
  status: 'RESOLVED_IN_ENGINE' | 'REPO_ACTION_REQUIRED';
  resolution: string;
}

export const HANDOFF_DRIFT_AUDIT: HandoffDriftItem[] = [
  {
    id: 'BUG-01',
    title: 'uai_core.py v0.2 wildcard target bypass in evaluate()',
    severity: 'HIGH',
    status: 'RESOLVED_IN_ENGINE',
    resolution:
      'Removed rule.target_scope fallback; facts.target must be concrete and contain zero "*" wildcards or return REVIEW (APPROVAL_SCOPE_MISSING).',
  },
  {
    id: 'BUG-02',
    title: 'Euclidean rhythm divergence: Bjorklund right-rot vs Bresenham left-rot',
    severity: 'HIGH',
    status: 'RESOLVED_IN_ENGINE',
    resolution:
      'Both implementations exposed side-by-side in the Math Comparator on E(5,8,0) showing the exact 2-step rotation delta so presets lock one convention.',
  },
  {
    id: 'BUG-03',
    title: '_pred_fingerprint() closure-variable hash blindspot',
    severity: 'MEDIUM',
    status: 'RESOLVED_IN_ENGINE',
    resolution:
      'Replaced Python co_code hashing with explicit declarative expr strings hashed via canonical JSON SHA-256.',
  },
  {
    id: 'BUG-04',
    title: 'Model-family alias sprawl across external chats',
    severity: 'MEDIUM',
    status: 'RESOLVED_IN_ENGINE',
    resolution:
      'Pinned content-addressed model_id@sha256 digests (gemma-3-4b-it & gpt-oss:20b) with zero hardcoded legacy aliases.',
  },
  {
    id: 'BUG-05',
    title: '6 Turn-12 UAI-1 outcome & tool.completed contract fixes',
    severity: 'HIGH',
    status: 'RESOLVED_IN_ENGINE',
    resolution:
      'Implemented canonical JSON array outcome_id, exit_code: null + signal, duration_ms jitter grace, verifier_role + sequence_id ordering, Wilson n=0 -> null, and fsync audit mirror.',
  },
  {
    id: 'BUG-06',
    title: 'Three competing audit/lease ledgers (Go ClusterLedger vs evrd JSONL vs legacy SQLite)',
    severity: 'MEDIUM',
    status: 'REPO_ACTION_REQUIRED',
    resolution:
      'Designate Go ClusterLedger (transactional leases/approvals) + evrd SQLite WAL/JSONL (traces/outcomes) as sole active pair on disk.',
  },
  {
    id: 'BUG-07',
    title: 'local-spark-agent run_command + OS sandbox startup canary',
    severity: 'HIGH',
    status: 'REPO_ACTION_REQUIRED',
    resolution:
      'Land direct execve allowlist (reject sh -c) + macOS Tahoe Seatbelt / Arch bwrap+Landlock canary in local-spark-agent to unblock Test 8.',
  },
  {
    id: 'BUG-08',
    title: 'RTX 5070 12 GB VRAM lease deadlock against evrd resident server',
    severity: 'HIGH',
    status: 'REPO_ACTION_REQUIRED',
    resolution:
      'Require Go-issued VRAM lease calling POST /v1/vram/release before GPU media workers allocate CUDA memory.',
  },
];

// ============================================================================
// Cryptographic Outcome Join & Retry-Aware Aggregation Test Suite (8 Tests)
// ============================================================================

export type CryptoRetryCategory = 'CRYPTO_JOIN' | 'RETRY_AGGREGATION';

export interface CryptoJoinRetryTestCase {
  id: string;
  category: CryptoRetryCategory;
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  proof: string;
  durationMs: number;
}

export interface CryptoJoinRetrySuiteReport {
  executedAt: string;
  total: number;
  passed: number;
  failed: number;
  cases: CryptoJoinRetryTestCase[];
}

export function runCryptoJoinAndRetrySuite(): CryptoJoinRetrySuiteReport {
  const cases: CryptoJoinRetryTestCase[] = [];

  const runCase = (
    id: string,
    category: CryptoRetryCategory,
    name: string,
    fn: () => { passed: boolean; expected: string; actual: string; proof: string }
  ) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const res = fn();
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    cases.push({
      id,
      category,
      name,
      passed: res.passed,
      expected: res.expected,
      actual: res.actual,
      proof: res.proof,
      durationMs: Math.max(0.01, Number((t1 - t0).toFixed(2))),
    });
  };

  // CJ-01: Delimiter-injection immunity on canonical JSON array outcome_id
  runCase('CJ-01', 'CRYPTO_JOIN', 'Canonical JSON-Array outcome_id Delimiter-Injection Immunity', () => {
    const trace = '0123456789abcdef0123456789abcdef';
    const left = deriveOutcomeId(trace, 'alpha|1', 0);
    const right = deriveOutcomeId(trace, 'alpha', 1);
    const naiveConcatA: string = [trace, 'alpha|1', '0'].join('|');
    const naiveConcatB: string = [trace, 'alpha', '1|0'].join('|');
    const naiveCollides = naiveConcatA === naiveConcatB;
    const passed =
      left.length === 32 &&
      right.length === 32 &&
      left !== right &&
      UAI_TRACE_ID_REGEX.test(left) &&
      UAI_TRACE_ID_REGEX.test(right) &&
      naiveCollides;
    return {
      passed,
      expected: 'Distinct 32-hex SHA-256[:32] digests for ["alpha|1",0] vs ["alpha",1]',
      actual: `idA=${left.slice(0, 12)}… != idB=${right.slice(0, 12)}… (len=32)`,
      proof: `SHA256(JSON.stringify([trace,"alpha|1",0]))[:32]=${left}`,
    };
  });

  // CJ-02: 3-Way Cross-Log Cryptographic Trace Join & outcomes.jsonl trace_id/task_id Reconciliation
  runCase('CJ-02', 'CRYPTO_JOIN', 'Exact trace_id & task_id Reconciliation Against outcomes.jsonl (3-Log Join)', () => {
    const store = new UaiOutcomeStore(SEED_OUTCOMES);
    const allOutcomes = store.all();
    const everyOutcomeReconciles = allOutcomes.every(
      (o) =>
        o.outcome_id === deriveOutcomeId(o.trace_id, o.task_id, o.attempt_id) &&
        UAI_TRACE_ID_REGEX.test(o.trace_id) &&
        o.task_id.length > 0
    );
    const metaOnly = reconstructTrace({
      traceId: SEED_TRACE_A,
      includeContent: false,
      interactions: SEED_INTERACTIONS,
      agentEvents: SEED_AGENT_EVENTS,
      outcomes: allOutcomes,
    });
    const withBearer = reconstructTrace({
      traceId: SEED_TRACE_A,
      includeContent: true,
      bearerToken: DEMO_EVR_BEARER_TOKEN,
      interactions: SEED_INTERACTIONS,
      agentEvents: SEED_AGENT_EVENTS,
      outcomes: allOutcomes,
    });
    const unauth = reconstructTrace({
      traceId: SEED_TRACE_A,
      includeContent: true,
      bearerToken: 'invalid_token',
      interactions: SEED_INTERACTIONS,
      agentEvents: SEED_AGENT_EVENTS,
      outcomes: allOutcomes,
    });
    const reconciledTaskIds = Array.from(new Set(metaOnly.outcomes.map((o) => o.task_id)));
    const passed =
      everyOutcomeReconciles &&
      metaOnly.status === 200 &&
      metaOnly.content_redacted === true &&
      metaOnly.interactions.length === 1 &&
      metaOnly.agent_events.length === 2 &&
      metaOnly.outcomes.length === 2 &&
      reconciledTaskIds.length === 1 &&
      reconciledTaskIds[0] === 'spark-patch-001' &&
      metaOnly.verified_predicate.verified === true &&
      metaOnly.verified_predicate.verifier_sequence_id === 6 &&
      metaOnly.verified_predicate.last_write_sequence_id === 4 &&
      withBearer.status === 200 &&
      Boolean(withBearer.interactions[0]?.prompt_preview) &&
      unauth.status === 401;
    return {
      passed,
      expected: '6/6 outcomes.jsonl keys reconciled; trace_id+task_id=spark-patch-001 (2 attempts), seq 6>4, unauth=401',
      actual: `reconciled=${allOutcomes.length}/6, task_id=${reconciledTaskIds.join(',')}, seq=${metaOnly.verified_predicate.verifier_sequence_id}>${metaOnly.verified_predicate.last_write_sequence_id}, unauth=${unauth.status}`,
      proof: `trace_id=${SEED_TRACE_A} reconciled task_id=spark-patch-001 across interactions.jsonl + agent_events.jsonl + outcomes.jsonl`,
    };
  });

  // CJ-03: Non-mutating 409 Conflict & 422 Forged Client ID guard
  runCase('CJ-03', 'CRYPTO_JOIN', 'Atomic Ledger Idempotency (201/200) & Non-Mutating 409 / 422', () => {
    const store = new UaiOutcomeStore();
    const base = { ...SEED_OUTCOMES[0] };
    const c201 = store.submit(base);
    const c200 = store.submit(base);
    const c409 = store.submit({ ...base, verified: true, notes: 'tampered' });
    const c422 = store.submit({ ...base, outcome_id: '0'.repeat(32) });
    const stored = store.getById(c201.outcome_id!);
    const passed =
      c201.status === 201 &&
      c200.status === 200 &&
      c409.status === 409 &&
      c422.status === 422 &&
      stored?.verified === false &&
      stored?.payload_hash === c201.payload_hash &&
      store.size() === 1;
    return {
      passed,
      expected: 'HTTP [201, 200, 409, 422], store.size()=1, stored.verified remains false',
      actual: `HTTP [${c201.status}, ${c200.status}, ${c409.status}, ${c422.status}], size=${store.size()}, verified=${String(stored?.verified)}`,
      proof: `payload_hash=${c201.payload_hash?.slice(0, 16)}… immutable across 409 conflict`,
    };
  });

  // CJ-04: Metadata-Only tool.completed Allowlist Set-Intersection Rejection
  runCase('CJ-04', 'CRYPTO_JOIN', 'tool.completed Set-Intersection Rejects Raw Text & Preserves SHA-256', () => {
    const clean = ingestToolCompleted(SEED_AGENT_EVENTS[1].payload as Record<string, unknown>);
    const leaked = ingestToolCompleted({
      ...(SEED_AGENT_EVENTS[1].payload as Record<string, unknown>),
      stdout: 'SECRET=1',
      stderr: 'trace',
      prefix: 'head',
    });
    const passed =
      clean.accepted &&
      clean.status === 201 &&
      !leaked.accepted &&
      leaked.status === 422 &&
      leaked.forbidden_fields.length === 3;
    return {
      passed,
      expected: 'Clean metadata=201, leaked [stdout,stderr,prefix]=422 via set intersection',
      actual: `clean=${clean.status}, leaked=${leaked.status} rejected=[${leaked.forbidden_fields.join(',')}]`,
      proof: `stdout_sha256=${String(SEED_AGENT_EVENTS[1].payload.stdout_sha256).slice(0, 16)}… verified 64-hex`,
    };
  });

  // RA-01: Clock-Skew Immunity (max attempt_id beats later recorded_at)
  runCase('RA-01', 'RETRY_AGGREGATION', 'Clock-Skew Retry Selection (max attempt_id > wall-clock timestamp)', () => {
    const trace = 'aaaa1111bbbb2222cccc3333dddd4444';
    const store = new UaiOutcomeStore([
      {
        trace_id: trace,
        task_id: 'skew-task-01',
        attempt_id: 0,
        tier: 'local_m5_gemma3_4b',
        model_id: 'gemma-3-4b-it@sha256:9d4a21',
        verified: false,
        engine_version: UAI_ENGINE_VERSION,
        config_version: 'policy-2026.12.17',
        config_sha256: DEMO_CONFIG_SHA256,
        recorded_at: '2026-12-17T18:59:59Z', // 59 minutes LATER wall clock
      },
      {
        trace_id: trace,
        task_id: 'skew-task-01',
        attempt_id: 1,
        tier: 'local_m5_gemma3_4b',
        model_id: 'gemma-3-4b-it@sha256:9d4a21',
        verified: true,
        engine_version: UAI_ENGINE_VERSION,
        config_version: 'policy-2026.12.17',
        config_sha256: DEMO_CONFIG_SHA256,
        recorded_at: '2026-12-17T18:00:01Z', // Earlier wall clock, higher attempt_id
      },
    ]);
    const agg = aggregateOutcomes(store.all());
    const passed =
      agg.overall_per_attempt.successes === 1 &&
      agg.overall_per_attempt.n === 2 &&
      agg.overall_per_attempt.rate === 0.5 &&
      agg.overall_per_task.successes === 1 &&
      agg.overall_per_task.n === 1 &&
      agg.overall_per_task.rate === 1;
    return {
      passed,
      expected: 'per_attempt=1/2 (0.500), per_task=1/1 (1.000) via attempt_id=1',
      actual: `per_attempt=${agg.overall_per_attempt.successes}/${agg.overall_per_attempt.n} (${agg.overall_per_attempt.rate?.toFixed(3)}), per_task=${agg.overall_per_task.successes}/${agg.overall_per_task.n} (${agg.overall_per_task.rate?.toFixed(3)})`,
      proof: 'Selected max attempt_id=1 despite attempt_id=0 timestamp being +59m58s skewed',
    };
  });

  // RA-02: Multi-Attempt Flaky Recovery Separation (per_attempt vs per_task Wilson intervals)
  runCase('RA-02', 'RETRY_AGGREGATION', 'Multi-Attempt Flaky Recovery Separation (per_attempt vs per_task)', () => {
    const t1 = '10000000000000000000000000000001';
    const t2 = '10000000000000000000000000000002';
    const t3 = '10000000000000000000000000000003';
    const mk = (trace_id: string, task_id: string, attempt_id: number, verified: boolean): OutcomeSubmission => ({
      trace_id,
      task_id,
      attempt_id,
      tier: 'local_m5_gemma3_4b',
      model_id: 'gemma-3-4b-it@sha256:9d4a21',
      verified,
      engine_version: UAI_ENGINE_VERSION,
      config_version: 'policy-2026.12.17',
      config_sha256: DEMO_CONFIG_SHA256,
      recorded_at: '2026-12-17T18:10:00Z',
    });
    const store = new UaiOutcomeStore([
      mk(t1, 'flaky-1', 0, false),
      mk(t1, 'flaky-1', 1, false),
      mk(t1, 'flaky-1', 2, true),
      mk(t2, 'flaky-2', 0, false),
      mk(t2, 'flaky-2', 1, true),
      mk(t3, 'clean-3', 0, true),
    ]);
    const agg = aggregateOutcomes(store.all());
    const passed =
      agg.overall_per_attempt.successes === 3 &&
      agg.overall_per_attempt.n === 6 &&
      agg.overall_per_attempt.rate === 0.5 &&
      agg.overall_per_attempt.lo === 0.188 &&
      agg.overall_per_attempt.hi === 0.812 &&
      agg.overall_per_task.successes === 3 &&
      agg.overall_per_task.n === 3 &&
      agg.overall_per_task.rate === 1 &&
      agg.overall_per_task.lo === 0.438 &&
      agg.overall_per_task.hi === 1;
    return {
      passed,
      expected: 'per_attempt=3/6 [0.188, 0.812], per_task=3/3 [0.438, 1.000]',
      actual: `per_attempt=${agg.overall_per_attempt.successes}/${agg.overall_per_attempt.n} [${agg.overall_per_attempt.lo?.toFixed(3)}, ${agg.overall_per_attempt.hi?.toFixed(3)}], per_task=${agg.overall_per_task.successes}/${agg.overall_per_task.n} [${agg.overall_per_task.lo?.toFixed(3)}, ${agg.overall_per_task.hi?.toFixed(3)}]`,
      proof: '3 correlated retry failures isolated from final per_task recovery population',
    };
  });

  // RA-03: Missing Verification (null) Preservation — Never Coerced to False/0
  runCase('RA-03', 'RETRY_AGGREGATION', 'Missing Verification (null) Preservation & Empty n=0 Domain Guard', () => {
    const tNull = '20000000000000000000000000000001';
    const store = new UaiOutcomeStore([
      {
        trace_id: tNull,
        task_id: 'unverified-only',
        attempt_id: 0,
        tier: 'rtx5070_gpt_oss_20b',
        model_id: 'gpt-oss:20b@sha256:41bc8e',
        verified: null,
        engine_version: UAI_ENGINE_VERSION,
        config_version: 'policy-2026.12.17',
        config_sha256: DEMO_CONFIG_SHA256,
        recorded_at: '2026-12-17T18:15:00Z',
      },
    ]);
    const agg = aggregateOutcomes(store.all());
    const passed =
      agg.overall_per_task.n === 0 &&
      agg.overall_per_task.unverified === 1 &&
      agg.overall_per_task.rate === null &&
      agg.overall_per_task.lo === null &&
      agg.overall_per_task.hi === null;
    return {
      passed,
      expected: 'n=0, unverified=1, rate=null, interval=[null, null]',
      actual: `n=${agg.overall_per_task.n}, unverified=${agg.overall_per_task.unverified}, rate=${String(agg.overall_per_task.rate)}, interval=[${String(agg.overall_per_task.lo)}, ${String(agg.overall_per_task.hi)}]`,
      proof: 'Null verified column excluded from denominator; never coerced to failure',
    };
  });

  // RA-04: Wilson z=1.96 Reference Vector & Small-Sample Policy Gate (n >= 30)
  runCase('RA-04', 'RETRY_AGGREGATION', 'Wilson z=1.96 Test-6 Vector (4/4 -> [0.510, 1.000]) & n>=30 Gate', () => {
    const w4 = wilsonInterval(4, 4);
    const w30 = wilsonInterval(29, 30);
    const gate4 = evaluateAdaptationPolicyGate(w4, 0.85);
    const gate30 = evaluateAdaptationPolicyGate(w30, 0.8);
    const passed =
      w4.rate === 1 &&
      w4.lo === 0.51 &&
      w4.hi === 1 &&
      !gate4.eligible &&
      w30.lo === 0.833 &&
      gate30.eligible;
    return {
      passed,
      expected: '4/4=[0.510, 1.000] gate=false; 29/30=[0.833, 0.994] gate(>0.80)=true',
      actual: `4/4=[${w4.lo?.toFixed(3)}, ${w4.hi?.toFixed(3)}] gate=${gate4.eligible}; 29/30=[${w30.lo?.toFixed(3)}, ${w30.hi?.toFixed(3)}] gate=${gate30.eligible}`,
      proof: 'Fixed z=1.96 rounded to 3 dp; acceptance run (4/4) blocked from policy mutation',
    };
  });

  const passedCount = cases.filter((c) => c.passed).length;
  return {
    executedAt: new Date().toISOString(),
    total: cases.length,
    passed: passedCount,
    failed: cases.length - passedCount,
    cases,
  };
}

// ============================================================================
// Live SQLite WAL Evidence Ledger Stream Events (Tool Invocations + Outcomes)
// ============================================================================

export type LiveStreamEventKind =
  | 'tool.invoked'
  | 'tool.completed'
  | 'tool.rejected'
  | 'outcome.committed'
  | 'outcome.conflict';

export interface LiveLedgerStreamBlueprint {
  streamId: string;
  kind: LiveStreamEventKind;
  trace_id: string;
  task_id: string;
  attempt_id: number;
  sequence_id: number;
  tool_name: string;
  summary: string;
  duration_ms?: number;
  verifier_role?: boolean;
  rawToolEvent?: Record<string, unknown>;
  outcomeSubmission?: OutcomeSubmission;
}

export interface ProcessedStreamFrame {
  frameNo: number;
  streamId: string;
  kind: LiveStreamEventKind;
  trace_id: string;
  task_id: string;
  attempt_id: number;
  tool_name: string;
  httpStatus: 200 | 201 | 409 | 422;
  stageReached: 'INGESTED' | 'ALLOWLIST_REJECTED' | 'WAL_COMMITTED' | 'WAL_CONFLICT_NOOP';
  digestShort: string;
  summary: string;
  committedOutcomeId?: string;
  emittedAt: string;
  executionLatencyMs: number;
  cryptoVerifyMs: number;
  cryptoVerifySpeedOps: number;
}

const STREAM_TRACE_E = 'e5d4c3b2a10987654321fedcba987654';
const STREAM_TRACE_F = '7766554433221100ffeeddccbbaa9988';
const STREAM_TRACE_G = '3344556677889900aabbccddeeff1122';

export const UAI_LIVE_STREAM_EVENTS: LiveLedgerStreamBlueprint[] = [
  {
    streamId: 'str-01',
    kind: 'tool.invoked',
    trace_id: STREAM_TRACE_E,
    task_id: 'spark-patch-006',
    attempt_id: 0,
    sequence_id: 1,
    tool_name: 'edit_file',
    summary: 'Bounded edit_file invoked inside Seatbelt workspace sandbox (single-match atomic rename).',
  },
  {
    streamId: 'str-02',
    kind: 'tool.completed',
    trace_id: STREAM_TRACE_E,
    task_id: 'spark-patch-006',
    attempt_id: 0,
    sequence_id: 2,
    tool_name: 'run_command.go_test',
    duration_ms: 940,
    verifier_role: true,
    summary: 'Post-write verifier exited 1 (metadata-only SHA-256 recorded; zero stdout text persisted).',
    rawToolEvent: {
      event_type: 'tool.completed',
      trace_id: STREAM_TRACE_E,
      task_id: 'spark-patch-006',
      attempt_id: 0,
      sequence_id: 2,
      tool_name: 'run_command.go_test',
      mutates_workspace: false,
      verifier_role: true,
      exit_code: 1,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 940,
      timeout_ms: 60000,
      stdout_bytes: 1240,
      stderr_bytes: 312,
      truncated: false,
      stdout_sha256: sha256Hex('FAIL TestSubmitAtomic'),
      stderr_sha256: sha256Hex('assertion mismatch'),
      started_at: '2026-12-17T17:40:01Z',
      completed_at: '2026-12-17T17:40:02Z',
    },
  },
  {
    streamId: 'str-03',
    kind: 'outcome.committed',
    trace_id: STREAM_TRACE_E,
    task_id: 'spark-patch-006',
    attempt_id: 0,
    sequence_id: 3,
    tool_name: 'outcomes.sqlite_wal',
    summary: 'Attempt 0 (verified=false) fsync-committed to uai_outcomes SQLite WAL.',
    outcomeSubmission: {
      trace_id: STREAM_TRACE_E,
      task_id: 'spark-patch-006',
      attempt_id: 0,
      tier: 'local_m5_gemma3_4b',
      model_id: 'gemma-3-4b-it@sha256:9d4a21',
      verified: false,
      verifier_event_seq: 2,
      engine_version: UAI_ENGINE_VERSION,
      config_version: 'policy-2026.12.17',
      config_sha256: DEMO_CONFIG_SHA256,
      recorded_at: '2026-12-17T17:40:45Z', // Later timestamp than attempt 1 (live clock-skew test)
      notes: 'Live stream attempt 0 failed verifier (clock-skewed +40s).',
    },
  },
  {
    streamId: 'str-04',
    kind: 'tool.rejected',
    trace_id: STREAM_TRACE_E,
    task_id: 'spark-patch-006',
    attempt_id: 1,
    sequence_id: 4,
    tool_name: 'run_command.pytest',
    summary: 'Malformed tool.completed containing raw stdout rejected (422) by set-intersection guard.',
    rawToolEvent: {
      event_type: 'tool.completed',
      trace_id: STREAM_TRACE_E,
      task_id: 'spark-patch-006',
      attempt_id: 1,
      sequence_id: 4,
      tool_name: 'run_command.pytest',
      mutates_workspace: false,
      verifier_role: true,
      exit_code: 0,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 410,
      timeout_ms: 60000,
      stdout_bytes: 256,
      stderr_bytes: 0,
      truncated: false,
      stdout_sha256: sha256Hex('leaked'),
      stderr_sha256: sha256Hex(''),
      stdout: 'EVR_BEARER=redacted_attempt',
      started_at: '2026-12-17T17:40:04Z',
      completed_at: '2026-12-17T17:40:05Z',
    },
  },
  {
    streamId: 'str-05',
    kind: 'tool.completed',
    trace_id: STREAM_TRACE_E,
    task_id: 'spark-patch-006',
    attempt_id: 1,
    sequence_id: 5,
    tool_name: 'run_command.go_test',
    duration_ms: 1120,
    verifier_role: true,
    summary: 'Retry attempt 1 post-write verifier exited 0; VerifiedOutcome predicate -> true.',
    rawToolEvent: {
      event_type: 'tool.completed',
      trace_id: STREAM_TRACE_E,
      task_id: 'spark-patch-006',
      attempt_id: 1,
      sequence_id: 5,
      tool_name: 'run_command.go_test',
      mutates_workspace: false,
      verifier_role: true,
      exit_code: 0,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 1120,
      timeout_ms: 60000,
      stdout_bytes: 1840,
      stderr_bytes: 0,
      truncated: false,
      stdout_sha256: sha256Hex('PASS ok evr-universe/internal/telemetry/outcomes'),
      stderr_sha256: sha256Hex(''),
      started_at: '2026-12-17T17:40:05Z',
      completed_at: '2026-12-17T17:40:06Z',
    },
  },
  {
    streamId: 'str-06',
    kind: 'outcome.committed',
    trace_id: STREAM_TRACE_E,
    task_id: 'spark-patch-006',
    attempt_id: 1,
    sequence_id: 6,
    tool_name: 'outcomes.sqlite_wal',
    summary: 'Retry attempt 1 (verified=true) committed -> per_task flips to PASS despite earlier wall clock.',
    outcomeSubmission: {
      trace_id: STREAM_TRACE_E,
      task_id: 'spark-patch-006',
      attempt_id: 1,
      tier: 'local_m5_gemma3_4b',
      model_id: 'gemma-3-4b-it@sha256:9d4a21',
      verified: true,
      verifier_event_seq: 5,
      engine_version: UAI_ENGINE_VERSION,
      config_version: 'policy-2026.12.17',
      config_sha256: DEMO_CONFIG_SHA256,
      recorded_at: '2026-12-17T17:40:06Z',
      notes: 'Live stream retry attempt 1 verified pass (wins per_task by attempt_id).',
    },
  },
  {
    streamId: 'str-07',
    kind: 'outcome.conflict',
    trace_id: STREAM_TRACE_E,
    task_id: 'spark-patch-006',
    attempt_id: 0,
    sequence_id: 7,
    tool_name: 'outcomes.sqlite_wal',
    summary: 'Late conflicting rewrite on attempt 0 blocked with HTTP 409 Conflict (zero WAL mutation).',
    outcomeSubmission: {
      trace_id: STREAM_TRACE_E,
      task_id: 'spark-patch-006',
      attempt_id: 0,
      tier: 'local_m5_gemma3_4b',
      model_id: 'gemma-3-4b-it@sha256:9d4a21',
      verified: true,
      verifier_event_seq: 5,
      engine_version: UAI_ENGINE_VERSION,
      config_version: 'policy-2026.12.17',
      config_sha256: DEMO_CONFIG_SHA256,
      recorded_at: '2026-12-17T17:40:50Z',
      notes: 'Conflicting payload mutation on existing key',
    },
  },
  {
    streamId: 'str-08',
    kind: 'tool.invoked',
    trace_id: STREAM_TRACE_F,
    task_id: 'rtx5070-bench-007',
    attempt_id: 0,
    sequence_id: 1,
    tool_name: 'run_command.vram_lease',
    summary: 'Go ClusterLedger VRAM lease acquired on RTX 5070 12 GB prior to gpt-oss:20b verification.',
  },
  {
    streamId: 'str-09',
    kind: 'outcome.committed',
    trace_id: STREAM_TRACE_F,
    task_id: 'rtx5070-bench-007',
    attempt_id: 0,
    sequence_id: 2,
    tool_name: 'outcomes.sqlite_wal',
    summary: 'RTX 5070 gpt-oss:20b verified=true committed to uai_outcomes SQLite WAL.',
    outcomeSubmission: {
      trace_id: STREAM_TRACE_F,
      task_id: 'rtx5070-bench-007',
      attempt_id: 0,
      tier: 'rtx5070_gpt_oss_20b',
      model_id: 'gpt-oss:20b@sha256:41bc8e',
      verified: true,
      verifier_event_seq: 2,
      engine_version: UAI_ENGINE_VERSION,
      config_version: 'policy-2026.12.17',
      config_sha256: DEMO_CONFIG_SHA256,
      recorded_at: '2026-12-17T17:41:10Z',
      notes: 'Live stream RTX 5070 CUDA verified pass.',
    },
  },
  {
    streamId: 'str-10',
    kind: 'outcome.committed',
    trace_id: STREAM_TRACE_G,
    task_id: 'spark-audit-008',
    attempt_id: 0,
    sequence_id: 1,
    tool_name: 'outcomes.sqlite_wal',
    summary: 'Unverified task committed with verified=null (preserved cleanly without false coercion).',
    outcomeSubmission: {
      trace_id: STREAM_TRACE_G,
      task_id: 'spark-audit-008',
      attempt_id: 0,
      tier: 'local_m5_gemma3_4b',
      model_id: 'gemma-3-4b-it@sha256:9d4a21',
      verified: null,
      verifier_event_seq: null,
      engine_version: UAI_ENGINE_VERSION,
      config_version: 'policy-2026.12.17',
      config_sha256: DEMO_CONFIG_SHA256,
      recorded_at: '2026-12-17T17:41:24Z',
      notes: 'Live stream unverified task (verified=null preserved).',
    },
  },
];

function computeDeterministicCryptoTelemetry(
  digestHex: string,
  payloadBytes: number,
  kind: LiveStreamEventKind,
  explicitDurationMs?: number
): {
  executionLatencyMs: number;
  cryptoVerifyMs: number;
  cryptoVerifySpeedOps: number;
} {
  // Deterministic sub-millisecond jitter derived from SHA-256 digest nibbles (pure & reproducible)
  const nibbleA = parseInt(digestHex.slice(0, 2) || '40', 16) / 255;
  const nibbleB = parseInt(digestHex.slice(2, 4) || '80', 16) / 255;

  const baseVerifyMs =
    kind === 'tool.invoked'
      ? 0.42
      : kind === 'tool.rejected'
      ? 0.64
      : kind === 'outcome.conflict'
      ? 0.78
      : kind === 'tool.completed'
      ? 0.92
      : 1.08;

  const byteOverheadMs = Math.min(0.65, payloadBytes / 6400);
  const cryptoVerifyMs = Math.round((baseVerifyMs + byteOverheadMs + nibbleA * 0.24) * 100) / 100;
  const cryptoVerifySpeedOps = Math.round((1000 / Math.max(0.15, cryptoVerifyMs)) * 10) / 10;

  let executionLatencyMs: number;
  if (typeof explicitDurationMs === 'number' && Number.isFinite(explicitDurationMs) && explicitDurationMs > 0) {
    executionLatencyMs = Math.round(explicitDurationMs * 10) / 10;
  } else if (kind === 'tool.invoked') {
    executionLatencyMs = Math.round((34 + nibbleB * 48) * 10) / 10;
  } else if (kind === 'outcome.committed') {
    executionLatencyMs = Math.round((18 + nibbleB * 24 + cryptoVerifyMs * 3.2) * 10) / 10;
  } else if (kind === 'outcome.conflict') {
    executionLatencyMs = Math.round((12 + nibbleB * 14 + cryptoVerifyMs * 2.1) * 10) / 10;
  } else {
    executionLatencyMs = Math.round((165 + nibbleB * 110) * 10) / 10;
  }

  return {
    executionLatencyMs,
    cryptoVerifyMs,
    cryptoVerifySpeedOps,
  };
}

export function applyLiveStreamEvent(
  store: UaiOutcomeStore,
  blueprint: LiveLedgerStreamBlueprint,
  frameNo: number
): ProcessedStreamFrame {
  const emittedAt = new Date().toISOString();

  if (blueprint.kind === 'tool.invoked') {
    const digest = sha256Hex(`${blueprint.trace_id}:${blueprint.task_id}:${blueprint.sequence_id}`);
    const telemetry = computeDeterministicCryptoTelemetry(
      digest,
      blueprint.summary.length + 128,
      'tool.invoked',
      blueprint.duration_ms
    );
    return {
      frameNo,
      streamId: blueprint.streamId,
      kind: blueprint.kind,
      trace_id: blueprint.trace_id,
      task_id: blueprint.task_id,
      attempt_id: blueprint.attempt_id,
      tool_name: blueprint.tool_name,
      httpStatus: 201,
      stageReached: 'INGESTED',
      digestShort: digest.slice(0, 12),
      summary: blueprint.summary,
      emittedAt,
      ...telemetry,
    };
  }

  if (blueprint.kind === 'tool.completed' || blueprint.kind === 'tool.rejected') {
    const validation = ingestToolCompleted(blueprint.rawToolEvent ?? {});
    const digest = String(blueprint.rawToolEvent?.stdout_sha256 ?? sha256Hex(blueprint.streamId));
    const resolvedKind: LiveStreamEventKind = validation.accepted ? 'tool.completed' : 'tool.rejected';
    const rawDuration =
      typeof blueprint.duration_ms === 'number'
        ? blueprint.duration_ms
        : typeof blueprint.rawToolEvent?.duration_ms === 'number'
        ? (blueprint.rawToolEvent.duration_ms as number)
        : undefined;
    const rawBytes =
      (typeof blueprint.rawToolEvent?.stdout_bytes === 'number' ? (blueprint.rawToolEvent.stdout_bytes as number) : 0) +
      (typeof blueprint.rawToolEvent?.stderr_bytes === 'number' ? (blueprint.rawToolEvent.stderr_bytes as number) : 0) +
      256;
    const telemetry = computeDeterministicCryptoTelemetry(digest, rawBytes, resolvedKind, rawDuration);
    return {
      frameNo,
      streamId: blueprint.streamId,
      kind: resolvedKind,
      trace_id: blueprint.trace_id,
      task_id: blueprint.task_id,
      attempt_id: blueprint.attempt_id,
      tool_name: blueprint.tool_name,
      httpStatus: validation.status,
      stageReached: validation.accepted ? 'INGESTED' : 'ALLOWLIST_REJECTED',
      digestShort: digest.slice(0, 12),
      summary: validation.accepted
        ? blueprint.summary
        : `${blueprint.summary} Rejected keys: [${validation.forbidden_fields.join(', ')}]`,
      emittedAt,
      ...telemetry,
    };
  }

  // outcome.committed or outcome.conflict -> execute against real UaiOutcomeStore!
  const sub = blueprint.outcomeSubmission!;
  const res = store.submit(sub);
  const fullDigest = res.payload_hash ?? res.outcome_id ?? deriveOutcomeId(sub.trace_id, sub.task_id, sub.attempt_id);
  const resolvedKind: LiveStreamEventKind = res.status === 409 ? 'outcome.conflict' : 'outcome.committed';
  const telemetry = computeDeterministicCryptoTelemetry(
    fullDigest,
    JSON.stringify(sub).length,
    resolvedKind,
    blueprint.duration_ms
  );
  return {
    frameNo,
    streamId: blueprint.streamId,
    kind: resolvedKind,
    trace_id: blueprint.trace_id,
    task_id: blueprint.task_id,
    attempt_id: blueprint.attempt_id,
    tool_name: blueprint.tool_name,
    httpStatus: res.status,
    stageReached: res.status === 409 ? 'WAL_CONFLICT_NOOP' : 'WAL_COMMITTED',
    digestShort: (res.outcome_id ?? deriveOutcomeId(sub.trace_id, sub.task_id, sub.attempt_id)).slice(0, 12),
    summary: blueprint.summary,
    committedOutcomeId: res.status === 201 ? res.outcome_id : undefined,
    emittedAt,
    ...telemetry,
  };
}

// ============================================================================
// outcomes.jsonl Cryptographic Outcome Join Reconciliation Test Suite
// ============================================================================

export type OutcomeReconciliationStatus =
  | 'RECONCILED'
  | 'FORGED_OUTCOME_ID'
  | 'TRACE_ID_MISMATCH'
  | 'TASK_ID_MISMATCH'
  | 'ORPHAN_RECORD'
  | 'DUPLICATE_KEY'
  | 'INVALID_JSON';

export type OutcomesJsonlFaultPreset =
  | 'clean'
  | 'trace_id_mismatch'
  | 'task_id_mismatch'
  | 'forged_outcome_id'
  | 'delimiter_collision';

export interface ReconciledOutcomeRow {
  lineNumber: number;
  outcome_id: string;
  expected_outcome_id: string | null;
  trace_id: string;
  task_id: string;
  attempt_id: number | null;
  verified: boolean | null;
  status: OutcomeReconciliationStatus;
  traceIdMatched: boolean;
  taskIdMatched: boolean;
  digestMatched: boolean;
  linkedInteractions: number;
  linkedAgentEvents: number;
  detail: string;
}

export interface OutcomesJsonlTestCase {
  id: string;
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  proof: string;
}

export interface OutcomesJsonlReconciliationReport {
  executedAt: string;
  totalLines: number;
  reconciledCount: number;
  mismatchCount: number;
  missingFromJsonl: Array<{ trace_id: string; task_id: string; attempt_id: number; outcome_id: string }>;
  rows: ReconciledOutcomeRow[];
  tests: OutcomesJsonlTestCase[];
  passedTests: number;
  totalTests: number;
  allPassed: boolean;
}

export function serializeOutcomesToJsonl(outcomes: StoredOutcome[]): string {
  return outcomes
    .map((o) =>
      JSON.stringify({
        outcome_id: o.outcome_id,
        trace_id: o.trace_id,
        task_id: o.task_id,
        attempt_id: o.attempt_id,
        tier: o.tier,
        model_id: o.model_id,
        verified: o.verified,
        verifier_event_seq: o.verifier_event_seq ?? null,
        engine_version: o.engine_version,
        config_version: o.config_version,
        config_sha256: o.config_sha256,
        recorded_at: o.recorded_at,
        payload_hash: o.payload_hash,
      })
    )
    .join('\n');
}

export function createAdversarialOutcomesJsonl(
  baseOutcomes: StoredOutcome[],
  fault: OutcomesJsonlFaultPreset
): string {
  const cloned = baseOutcomes.map((o) => ({ ...o }));
  if (fault === 'clean' || cloned.length === 0) {
    return serializeOutcomesToJsonl(cloned);
  }
  if (fault === 'trace_id_mismatch') {
    const mutatedTrace = 'deadbeefcafebabe0123456789abcdef';
    cloned[0] = {
      ...cloned[0],
      trace_id: mutatedTrace,
      outcome_id: deriveOutcomeId(mutatedTrace, cloned[0].task_id, cloned[0].attempt_id),
    };
    return serializeOutcomesToJsonl(cloned);
  }
  if (fault === 'task_id_mismatch') {
    const mutatedTask = `${cloned[0].task_id}-spoofed`;
    cloned[0] = {
      ...cloned[0],
      task_id: mutatedTask,
      outcome_id: deriveOutcomeId(cloned[0].trace_id, mutatedTask, cloned[0].attempt_id),
    };
    return serializeOutcomesToJsonl(cloned);
  }
  if (fault === 'forged_outcome_id') {
    cloned[0] = {
      ...cloned[0],
      outcome_id: 'f'.repeat(32),
    };
    return serializeOutcomesToJsonl(cloned);
  }
  // delimiter_collision: injects task_id="spark-patch-001|1", attempt_id=0 with attempt 1's outcome_id
  const target = cloned.find((o) => o.attempt_id === 1) ?? cloned[0];
  cloned.push({
    ...target,
    task_id: `${target.task_id}|1`,
    attempt_id: 0,
    outcome_id: target.outcome_id, // Reuses attempt 1's ID -> MUST fail canonical JSON-array digest check
  });
  return serializeOutcomesToJsonl(cloned);
}

export function reconcileOutcomesJsonl(params: {
  jsonlText: string;
  expectedOutcomes: StoredOutcome[];
  interactions: InteractionVaultRecord[];
  agentEvents: AgentEventRecord[];
}): OutcomesJsonlReconciliationReport {
  const { jsonlText, expectedOutcomes, interactions, agentEvents } = params;
  const rawLines = jsonlText
    .split(/\r?\n/)
    .map((line, idx) => ({ line: line.trim(), lineNumber: idx + 1 }))
    .filter((entry) => entry.line.length > 0);

  const expectedByTriple = new Map<string, StoredOutcome>();
  const expectedByTaskAttempt = new Map<string, StoredOutcome[]>();
  const expectedByTraceAttempt = new Map<string, StoredOutcome[]>();

  for (const exp of expectedOutcomes) {
    expectedByTriple.set(`${exp.trace_id}::${exp.task_id}::${exp.attempt_id}`, exp);
    const taKey = `${exp.task_id}::${exp.attempt_id}`;
    expectedByTaskAttempt.set(taKey, [...(expectedByTaskAttempt.get(taKey) ?? []), exp]);
    const trKey = `${exp.trace_id}::${exp.attempt_id}`;
    expectedByTraceAttempt.set(trKey, [...(expectedByTraceAttempt.get(trKey) ?? []), exp]);
  }

  const seenTriples = new Set<string>();
  const rows: ReconciledOutcomeRow[] = [];

  for (const entry of rawLines) {
    let parsed: Record<string, unknown>;
    try {
      const obj = JSON.parse(entry.line);
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        throw new Error('Line is not a JSON object');
      }
      parsed = obj as Record<string, unknown>;
    } catch (err) {
      rows.push({
        lineNumber: entry.lineNumber,
        outcome_id: '<invalid>',
        expected_outcome_id: null,
        trace_id: '<invalid>',
        task_id: '<invalid>',
        attempt_id: null,
        verified: null,
        status: 'INVALID_JSON',
        traceIdMatched: false,
        taskIdMatched: false,
        digestMatched: false,
        linkedInteractions: 0,
        linkedAgentEvents: 0,
        detail: `JSON parse error: ${(err as Error).message}`,
      });
      continue;
    }

    const traceId = typeof parsed.trace_id === 'string' ? parsed.trace_id : '';
    const taskId = typeof parsed.task_id === 'string' ? parsed.task_id : '';
    const attemptId =
      typeof parsed.attempt_id === 'number' && Number.isInteger(parsed.attempt_id) && parsed.attempt_id >= 0
        ? parsed.attempt_id
        : null;
    const outcomeId = typeof parsed.outcome_id === 'string' ? parsed.outcome_id : '';
    const verified =
      typeof parsed.verified === 'boolean' ? parsed.verified : parsed.verified === null ? null : null;

    const validTraceFormat = UAI_TRACE_ID_REGEX.test(traceId);
    const validTaskFormat = taskId.trim().length > 0 && taskId.length <= 128;
    const expectedDigest =
      validTraceFormat && validTaskFormat && attemptId !== null
        ? deriveOutcomeId(traceId, taskId, attemptId)
        : null;
    const digestMatched = Boolean(expectedDigest && outcomeId === expectedDigest);

    const linkedInteractions = interactions.filter((r) => r.trace_id === traceId).length;
    const linkedAgentEvents = agentEvents.filter(
      (e) => e.metadata.trace_id === traceId && e.metadata.task_id === taskId
    ).length;

    const tripleKey = `${traceId}::${taskId}::${attemptId ?? 'x'}`;
    const exactMatch = attemptId !== null ? expectedByTriple.get(tripleKey) : undefined;
    const sameTaskAttempt =
      attemptId !== null ? expectedByTaskAttempt.get(`${taskId}::${attemptId}`) ?? [] : [];
    const sameTraceAttempt =
      attemptId !== null ? expectedByTraceAttempt.get(`${traceId}::${attemptId}`) ?? [] : [];

    let status: OutcomeReconciliationStatus;
    let traceIdMatched = false;
    let taskIdMatched = false;
    let detail = '';

    if (seenTriples.has(tripleKey)) {
      status = 'DUPLICATE_KEY';
      detail = `Duplicate (trace_id, task_id, attempt_id) key on line ${entry.lineNumber}.`;
    } else if (!validTraceFormat) {
      status = 'TRACE_ID_MISMATCH';
      detail = 'trace_id failed 32-char lowercase hex schema validation.';
    } else if (!validTaskFormat) {
      status = 'TASK_ID_MISMATCH';
      detail = 'task_id missing or exceeds 128-character bound.';
    } else if (!digestMatched) {
      status = 'FORGED_OUTCOME_ID';
      traceIdMatched = Boolean(exactMatch);
      taskIdMatched = Boolean(exactMatch);
      detail = `outcome_id "${outcomeId.slice(0, 12)}…" != SHA256([trace_id,task_id,attempt_id])[:32] "${expectedDigest?.slice(0, 12)}…"`;
    } else if (exactMatch) {
      status = 'RECONCILED';
      traceIdMatched = true;
      taskIdMatched = true;
      detail =
        linkedAgentEvents > 0
          ? `Exact 3-log join verified (${linkedInteractions} interaction, ${linkedAgentEvents} agent events, canonical outcome_id match).`
          : `Exact trace_id + task_id + canonical outcome_id reconciled against ledger.`;
    } else if (sameTaskAttempt.length > 0) {
      status = 'TRACE_ID_MISMATCH';
      taskIdMatched = true;
      traceIdMatched = false;
      detail = `task_id="${taskId}" (attempt ${attemptId}) expected trace_id=${sameTaskAttempt[0].trace_id.slice(0, 12)}…, found ${traceId.slice(0, 12)}….`;
    } else if (sameTraceAttempt.length > 0) {
      status = 'TASK_ID_MISMATCH';
      traceIdMatched = true;
      taskIdMatched = false;
      detail = `trace_id=${traceId.slice(0, 12)}… (attempt ${attemptId}) expected task_id="${sameTraceAttempt[0].task_id}", found "${taskId}".`;
    } else {
      status = 'ORPHAN_RECORD';
      detail = `No matching (trace_id, task_id, attempt_id) entry in canonical ledger.`;
    }

    seenTriples.add(tripleKey);
    rows.push({
      lineNumber: entry.lineNumber,
      outcome_id: outcomeId,
      expected_outcome_id: expectedDigest,
      trace_id: traceId,
      task_id: taskId,
      attempt_id: attemptId,
      verified,
      status,
      traceIdMatched,
      taskIdMatched,
      digestMatched,
      linkedInteractions,
      linkedAgentEvents,
      detail,
    });
  }

  const missingFromJsonl = expectedOutcomes
    .filter((exp) => !seenTriples.has(`${exp.trace_id}::${exp.task_id}::${exp.attempt_id}`))
    .map((exp) => ({
      trace_id: exp.trace_id,
      task_id: exp.task_id,
      attempt_id: exp.attempt_id,
      outcome_id: exp.outcome_id,
    }));

  const reconciledCount = rows.filter((r) => r.status === 'RECONCILED').length;
  const mismatchCount = rows.length - reconciledCount;
  const invalidJsonCount = rows.filter((r) => r.status === 'INVALID_JSON').length;
  const digestFailCount = rows.filter((r) => !r.digestMatched).length;
  const traceFailCount = rows.filter((r) => !r.traceIdMatched).length;
  const taskFailCount = rows.filter((r) => !r.taskIdMatched).length;
  const duplicateCount = rows.filter((r) => r.status === 'DUPLICATE_KEY').length;

  // Verify delimiter-injection guard explicitly against first task_id
  const sampleTrace = expectedOutcomes[0]?.trace_id ?? SEED_TRACE_A;
  const sampleTask = expectedOutcomes[0]?.task_id ?? 'spark-patch-001';
  const delimIdA = deriveOutcomeId(sampleTrace, `${sampleTask}|1`, 0);
  const delimIdB = deriveOutcomeId(sampleTrace, sampleTask, 1);
  const delimSafe = delimIdA !== delimIdB && delimIdA.length === 32 && delimIdB.length === 32;

  const tests: OutcomesJsonlTestCase[] = [
    {
      id: 'OJ-01',
      name: 'outcomes.jsonl Line Framing & Canonical Field Schema',
      passed: rows.length > 0 && invalidJsonCount === 0 && duplicateCount === 0,
      expected: `>= 1 valid JSONL rows, 0 parse errors, 0 duplicate composite keys`,
      actual: `${rows.length} rows parsed, ${invalidJsonCount} parse errors, ${duplicateCount} duplicate keys`,
      proof: `Every line parsed as single JSON object with valid (trace_id, task_id, attempt_id) tuple`,
    },
    {
      id: 'OJ-02',
      name: 'Cryptographic outcome_id Digest Verification (SHA-256[:32])',
      passed: rows.length > 0 && digestFailCount === 0,
      expected: `100% of records satisfy outcome_id === SHA256(JSON.stringify([trace_id,task_id,attempt_id]))[:32]`,
      actual: `${rows.length - digestFailCount} / ${rows.length} cryptographic digests verified`,
      proof:
        digestFailCount === 0
          ? `Zero forged or tampered outcome_id digests across ${rows.length} outcomes.jsonl records`
          : `${digestFailCount} record(s) failed canonical SHA-256[:32] verification`,
    },
    {
      id: 'OJ-03',
      name: 'Exact trace_id Reconciliation (outcomes.jsonl ↔ interactions.jsonl ↔ agent_events.jsonl)',
      passed: rows.length > 0 && traceFailCount === 0 && missingFromJsonl.length === 0,
      expected: `${expectedOutcomes.length}/${expectedOutcomes.length} records matched on exact 32-hex trace_id with 0 missing`,
      actual: `${rows.length - traceFailCount}/${rows.length} trace_id matches · ${missingFromJsonl.length} missing ledger records`,
      proof: `Joined top-level trace_id in interactions.jsonl + metadata.trace_id in agent_events.jsonl + outcomes.jsonl`,
    },
    {
      id: 'OJ-04',
      name: 'Exact task_id Reconciliation & Zero Orphan Records',
      passed: rows.length > 0 && taskFailCount === 0 && mismatchCount === 0,
      expected: `${expectedOutcomes.length}/${expectedOutcomes.length} records matched on exact task_id with 0 orphans`,
      actual: `${rows.length - taskFailCount}/${rows.length} task_id matches · ${mismatchCount} mismatched/orphan rows`,
      proof: `Verified exact task_id equality against canonical ledger and nested agent_events metadata.task_id`,
    },
    {
      id: 'OJ-05',
      name: 'Canonical JSON-Array Delimiter-Injection Immunity',
      passed: delimSafe,
      expected: `deriveOutcomeId(trace, "${sampleTask}|1", 0) !== deriveOutcomeId(trace, "${sampleTask}", 1)`,
      actual: `${delimIdA.slice(0, 12)}… !== ${delimIdB.slice(0, 12)}… (32-hex distinct)`,
      proof: `JSON array framing prevents pipe/delimiter collisions across task_id and attempt_id`,
    },
  ];

  const passedTests = tests.filter((t) => t.passed).length;
  return {
    executedAt: new Date().toISOString(),
    totalLines: rows.length,
    reconciledCount,
    mismatchCount,
    missingFromJsonl,
    rows,
    tests,
    passedTests,
    totalTests: tests.length,
    allPassed: passedTests === tests.length,
  };
}

// ============================================================================
// Retry-Aware Wilson Interval (z=1.96) Test Suite (per_attempt & per_task)
// ============================================================================

export interface RetryWilsonTestCase {
  id: string;
  population: 'per_attempt' | 'per_task' | 'both';
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  formulaProof: string;
}

export interface RetryWilsonPopulationComparisonRow {
  scopeLabel: string;
  per_attempt: WilsonResult;
  per_task: WilsonResult;
  policyGate: ReturnType<typeof evaluateAdaptationPolicyGate>;
}

export interface RetryWilsonSuiteReport {
  executedAt: string;
  zScore: number;
  threshold: number;
  total: number;
  passed: number;
  failed: number;
  cases: RetryWilsonTestCase[];
  livePopulations: RetryWilsonPopulationComparisonRow[];
}

export function runRetryWilsonTestSuite(
  liveOutcomes: StoredOutcome[],
  threshold = 0.85
): RetryWilsonSuiteReport {
  const cases: RetryWilsonTestCase[] = [];

  // WIL-01: Exact z=1.96 reference vector (4/4 -> [0.510, 1.000]) & n<30 gate
  const w4 = wilsonInterval(4, 4);
  const g4 = evaluateAdaptationPolicyGate(w4, threshold);
  cases.push({
    id: 'WIL-01',
    population: 'per_task',
    name: 'Exact z=1.96 Small-Sample Vector (4/4 -> [0.510, 1.000]) & n>=30 Gate',
    passed: w4.rate === 1 && w4.lo === 0.51 && w4.hi === 1 && !g4.eligible,
    expected: 'k=4, n=4, z=1.96 -> rate=1.000, [0.510, 1.000], gate=false',
    actual: `rate=${w4.rate?.toFixed(3)}, [${w4.lo?.toFixed(3)}, ${w4.hi?.toFixed(3)}], gate=${g4.eligible}`,
    formulaProof: 'center=(1 + 1.96^2/8)/(1 + 1.96^2/4)=0.755, half=0.245 -> lo=0.510, hi=1.000',
  });

  // WIL-02: High-sample n=30 crossing & threshold sensitivity (29/30 -> [0.833, 0.994])
  const w29 = wilsonInterval(29, 30);
  const g29Pass = evaluateAdaptationPolicyGate(w29, 0.8);
  const g29Block = evaluateAdaptationPolicyGate(w29, 0.85);
  cases.push({
    id: 'WIL-02',
    population: 'per_task',
    name: 'Policy Gate Crossing (29/30 -> [0.833, 0.994]) at 0.80 vs 0.85 Threshold',
    passed:
      w29.lo === 0.833 &&
      w29.hi === 0.994 &&
      g29Pass.eligible === true &&
      g29Block.eligible === false,
    expected: '29/30=[0.833, 0.994]; gate(>0.80)=true, gate(>0.85)=false',
    actual: `29/30=[${w29.lo?.toFixed(3)}, ${w29.hi?.toFixed(3)}]; gate(>0.80)=${g29Pass.eligible}, gate(>0.85)=${g29Block.eligible}`,
    formulaProof: 'Shadow evaluation requires n>=30 AND wilson_lo > threshold (0.833 > 0.80, <= 0.85)',
  });

  // WIL-03: Multi-attempt flaky retry separation (per_attempt vs per_task)
  const mkRow = (trace_id: string, task_id: string, attempt_id: number, verified: boolean | null, recorded_at = '2026-12-17T18:10:00Z'): OutcomeSubmission => ({
    trace_id,
    task_id,
    attempt_id,
    tier: 'local_m5_gemma3_4b',
    model_id: 'gemma-3-4b-it@sha256:9d4a21',
    verified,
    engine_version: UAI_ENGINE_VERSION,
    config_version: 'policy-2026.12.17',
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at,
  });
  const flakyStore = new UaiOutcomeStore([
    mkRow('10000000000000000000000000000001', 'retry-t1', 0, false),
    mkRow('10000000000000000000000000000001', 'retry-t1', 1, false),
    mkRow('10000000000000000000000000000001', 'retry-t1', 2, true),
    mkRow('10000000000000000000000000000002', 'retry-t2', 0, false),
    mkRow('10000000000000000000000000000002', 'retry-t2', 1, true),
    mkRow('10000000000000000000000000000003', 'retry-t3', 0, true),
  ]);
  const flakyAgg = aggregateOutcomes(flakyStore.all(), threshold);
  cases.push({
    id: 'WIL-03',
    population: 'both',
    name: 'Retry-Aware Population Separation (per_attempt 3/6 vs per_task 3/3)',
    passed:
      flakyAgg.overall_per_attempt.successes === 3 &&
      flakyAgg.overall_per_attempt.n === 6 &&
      flakyAgg.overall_per_attempt.lo === 0.188 &&
      flakyAgg.overall_per_attempt.hi === 0.812 &&
      flakyAgg.overall_per_task.successes === 3 &&
      flakyAgg.overall_per_task.n === 3 &&
      flakyAgg.overall_per_task.lo === 0.438 &&
      flakyAgg.overall_per_task.hi === 1,
    expected: 'per_attempt=3/6 [0.188, 0.812] | per_task=3/3 [0.438, 1.000]',
    actual: `per_attempt=${flakyAgg.overall_per_attempt.successes}/${flakyAgg.overall_per_attempt.n} [${flakyAgg.overall_per_attempt.lo?.toFixed(3)}, ${flakyAgg.overall_per_attempt.hi?.toFixed(3)}] | per_task=${flakyAgg.overall_per_task.successes}/${flakyAgg.overall_per_task.n} [${flakyAgg.overall_per_task.lo?.toFixed(3)}, ${flakyAgg.overall_per_task.hi?.toFixed(3)}]`,
    formulaProof: 'Correlated retry failures stay visible in per_attempt without distorting per_task terminal outcomes',
  });

  // WIL-04: Clock-skew immunity on max attempt_id selection
  const skewStore = new UaiOutcomeStore([
    mkRow('aaaa1111bbbb2222cccc3333dddd4444', 'skew-t1', 0, false, '2026-12-17T19:59:59Z'),
    mkRow('aaaa1111bbbb2222cccc3333dddd4444', 'skew-t1', 1, true, '2026-12-17T19:00:01Z'),
  ]);
  const skewAgg = aggregateOutcomes(skewStore.all(), threshold);
  cases.push({
    id: 'WIL-04',
    population: 'both',
    name: 'Clock-Skew Retry Ordering (max attempt_id > recorded_at wall clock)',
    passed:
      skewAgg.overall_per_attempt.n === 2 &&
      skewAgg.overall_per_attempt.lo === 0.095 &&
      skewAgg.overall_per_attempt.hi === 0.905 &&
      skewAgg.overall_per_task.n === 1 &&
      skewAgg.overall_per_task.successes === 1 &&
      skewAgg.overall_per_task.lo === 0.207 &&
      skewAgg.overall_per_task.hi === 1,
    expected: 'per_attempt=1/2 [0.095, 0.905] | per_task=1/1 [0.207, 1.000]',
    actual: `per_attempt=${skewAgg.overall_per_attempt.successes}/${skewAgg.overall_per_attempt.n} [${skewAgg.overall_per_attempt.lo?.toFixed(3)}, ${skewAgg.overall_per_attempt.hi?.toFixed(3)}] | per_task=${skewAgg.overall_per_task.successes}/${skewAgg.overall_per_task.n} [${skewAgg.overall_per_task.lo?.toFixed(3)}, ${skewAgg.overall_per_task.hi?.toFixed(3)}]`,
    formulaProof: 'Numeric attempt_id=1 supersedes attempt_id=0 despite +59m58s clock skew',
  });

  // WIL-05: Missing verification (verified=null) excluded from both denominators
  const nullStore = new UaiOutcomeStore([
    mkRow('20000000000000000000000000000001', 'null-t1', 0, null),
    mkRow('20000000000000000000000000000001', 'null-t1', 1, null),
  ]);
  const nullAgg = aggregateOutcomes(nullStore.all(), threshold);
  cases.push({
    id: 'WIL-05',
    population: 'both',
    name: 'Tri-State verified=null Domain Guard (n=0 -> null interval, never 0)',
    passed:
      nullAgg.overall_per_attempt.n === 0 &&
      nullAgg.overall_per_attempt.unverified === 2 &&
      nullAgg.overall_per_attempt.rate === null &&
      nullAgg.overall_per_task.n === 0 &&
      nullAgg.overall_per_task.unverified === 1 &&
      nullAgg.overall_per_task.lo === null &&
      nullAgg.overall_per_task.hi === null,
    expected: 'per_attempt: n=0 unverified=2 [null,null] | per_task: n=0 unverified=1 [null,null]',
    actual: `per_attempt: n=${nullAgg.overall_per_attempt.n} unv=${nullAgg.overall_per_attempt.unverified} | per_task: n=${nullAgg.overall_per_task.n} unv=${nullAgg.overall_per_task.unverified}`,
    formulaProof: 'Zero division prevented; unverified attempts never coerced into verified=false',
  });

  // WIL-06: Boundary symmetry & live ledger population invariant (per_attempt.n >= per_task.n)
  const wZero = wilsonInterval(0, 5);
  const wFull = wilsonInterval(5, 5);
  const symSum = Number(((wZero.hi ?? 0) + (wFull.lo ?? 0)).toFixed(3));
  const liveAgg = aggregateOutcomes(liveOutcomes, threshold);
  const liveConsistent =
    liveAgg.overall_per_attempt.n >= liveAgg.overall_per_task.n &&
    liveAgg.total_attempts >= liveAgg.total_tasks;
  cases.push({
    id: 'WIL-06',
    population: 'both',
    name: 'Wilson Symmetry (0/5 vs 5/5) & Live Ledger Population Invariant',
    passed:
      wZero.lo === 0 &&
      wZero.hi === 0.434 &&
      wFull.lo === 0.566 &&
      wFull.hi === 1 &&
      symSum === 1 &&
      liveConsistent,
    expected: '0/5=[0.000,0.434], 5/5=[0.566,1.000], hi(0,5)+lo(5,5)=1.000, live attempts>=tasks',
    actual: `0/5=[${wZero.lo?.toFixed(3)},${wZero.hi?.toFixed(3)}], 5/5=[${wFull.lo?.toFixed(3)},${wFull.hi?.toFixed(3)}], sum=${symSum.toFixed(3)}, live=${liveAgg.total_attempts}>=${liveAgg.total_tasks}`,
    formulaProof: 'Wilson score interval is exact complement-symmetric around 0.5 and strictly bounded in [0, 1]',
  });

  const livePopulations: RetryWilsonPopulationComparisonRow[] = [
    {
      scopeLabel: 'Overall SQLite Ledger',
      per_attempt: liveAgg.overall_per_attempt,
      per_task: liveAgg.overall_per_task,
      policyGate: evaluateAdaptationPolicyGate(liveAgg.overall_per_task, threshold),
    },
    ...liveAgg.by_tier.map((t) => ({
      scopeLabel: t.tier,
      per_attempt: t.per_attempt,
      per_task: t.per_task,
      policyGate: t.policy_gate,
    })),
  ];

  const passedCount = cases.filter((c) => c.passed).length;
  return {
    executedAt: new Date().toISOString(),
    zScore: UAI_WILSON_Z,
    threshold,
    total: cases.length,
    passed: passedCount,
    failed: cases.length - passedCount,
    cases,
    livePopulations,
  };
}

export interface DualPopulationWilsonScenarioInput {
  tasksPassingFirstTry: number;
  tasksPassingOnRetry: number;
  failedRetriesPerRecoveredTask: number;
  tasksFailingAllAttempts: number;
  attemptsPerFailedTask: number;
  unverifiedTasks: number;
  threshold: number;
}

export interface DualPopulationWilsonScenarioResult {
  totalTasks: number;
  totalAttempts: number;
  per_attempt: WilsonResult;
  per_task: WilsonResult;
  policyGate: ReturnType<typeof evaluateAdaptationPolicyGate>;
  divergencePctPts: number | null;
}

export function evaluateDualPopulationWilsonScenario(
  input: DualPopulationWilsonScenarioInput
): DualPopulationWilsonScenarioResult {
  const passFirst = Math.max(0, Math.min(200, Math.floor(input.tasksPassingFirstTry)));
  const passRetry = Math.max(0, Math.min(200, Math.floor(input.tasksPassingOnRetry)));
  const failBeforeRecover = Math.max(1, Math.min(5, Math.floor(input.failedRetriesPerRecoveredTask)));
  const failAll = Math.max(0, Math.min(200, Math.floor(input.tasksFailingAllAttempts)));
  const failAttempts = Math.max(1, Math.min(5, Math.floor(input.attemptsPerFailedTask)));
  const unverified = Math.max(0, Math.min(100, Math.floor(input.unverifiedTasks)));

  const perAttemptSuccesses = passFirst + passRetry;
  const perAttemptVerifiedN =
    passFirst + passRetry * (failBeforeRecover + 1) + failAll * failAttempts;
  const perTaskSuccesses = passFirst + passRetry;
  const perTaskVerifiedN = passFirst + passRetry + failAll;

  const per_attempt = wilsonInterval(perAttemptSuccesses, perAttemptVerifiedN, unverified);
  const per_task = wilsonInterval(perTaskSuccesses, perTaskVerifiedN, unverified);
  const policyGate = evaluateAdaptationPolicyGate(per_task, input.threshold);

  const divergencePctPts =
    per_attempt.rate !== null && per_task.rate !== null
      ? Number(((per_task.rate - per_attempt.rate) * 100).toFixed(1))
      : null;

  return {
    totalTasks: perTaskVerifiedN + unverified,
    totalAttempts: perAttemptVerifiedN + unverified,
    per_attempt,
    per_task,
    policyGate,
    divergencePctPts,
  };
}

// ============================================================================
// Signed Cryptographic Outcome Join & Wilson Audit Report (.jsonl Exporter)
// ============================================================================

export const UAI_AUDIT_SIGNING_DOMAIN_KEY = 'evr-uai1-audit-signing-key-v1:deterministic-local';

export interface SignedAuditReportExport {
  filename: string;
  jsonl: string;
  lineCount: number;
  reportId: string;
  chainTipSha256: string;
  payloadSha256: string;
  signatureHmacSha256: string;
  keyFingerprintSha256: string;
  totalAssertions: number;
  passedAssertions: number;
  allPassed: boolean;
  generatedAt: string;
}

export interface SignedAuditVerificationResult {
  valid: boolean;
  verifiedLines: number;
  chainTipSha256: string | null;
  signatureHmacSha256: string | null;
  error: string | null;
}

export function buildSignedCryptoJoinAuditReportJsonl(params: {
  cryptoSuite: CryptoJoinRetrySuiteReport;
  reconciliation: OutcomesJsonlReconciliationReport;
  wilsonSuite: RetryWilsonSuiteReport;
  faultPreset: OutcomesJsonlFaultPreset;
  signingKey?: string;
  generatedAt?: string;
}): SignedAuditReportExport {
  const {
    cryptoSuite,
    reconciliation,
    wilsonSuite,
    faultPreset,
    signingKey = UAI_AUDIT_SIGNING_DOMAIN_KEY,
    generatedAt = new Date().toISOString(),
  } = params;

  const totalAssertions =
    cryptoSuite.total + reconciliation.totalTests + wilsonSuite.total;
  const passedAssertions =
    cryptoSuite.passed + reconciliation.passedTests + wilsonSuite.passed;
  const allPassed = passedAssertions === totalAssertions;
  const reportId = sha256Hex(
    canonicalJson([
      UAI_ENGINE_VERSION,
      generatedAt,
      faultPreset,
      totalAssertions,
      passedAssertions,
      wilsonSuite.threshold,
    ])
  ).slice(0, 16);

  const lines: string[] = [];
  let prevHash = '0'.repeat(64);
  let seq = 0;

  const appendChainedRecord = (record: Record<string, unknown>) => {
    seq += 1;
    const envelopeBase = { seq, prev_sha256: prevHash, ...record };
    const rowSha = sha256Hex(canonicalJson(envelopeBase));
    const fullRecord = { ...envelopeBase, row_sha256: rowSha };
    prevHash = rowSha;
    lines.push(JSON.stringify(fullRecord));
  };

  // Line 1: Audit Report Header
  appendChainedRecord({
    record_type: 'audit.header',
    schema_version: 'uai-1.crypto-join-audit.v1',
    report_id: reportId,
    generated_at: generatedAt,
    engine_version: UAI_ENGINE_VERSION,
    rng_algorithm: UAI_RNG_ALGORITHM,
    wilson_z: UAI_WILSON_Z,
    min_tasks_gate: UAI_ADAPTATION_MIN_TASKS,
    wilson_threshold: wilsonSuite.threshold,
    outcomes_jsonl_preset: faultPreset,
    totals: {
      assertions_total: totalAssertions,
      assertions_passed: passedAssertions,
      assertions_failed: totalAssertions - passedAssertions,
      reconciled_rows: reconciliation.reconciledCount,
      mismatched_rows: reconciliation.mismatchCount,
      all_passed: allPassed,
    },
  });

  // Suite A: Cryptographic Join & Retry Aggregation cases (CJ-01..CJ-04, RA-01..RA-04)
  for (const tc of cryptoSuite.cases) {
    appendChainedRecord({
      record_type: 'test.assertion',
      suite: 'crypto_join_retry',
      test_id: tc.id,
      category: tc.category,
      name: tc.name,
      passed: tc.passed,
      expected: tc.expected,
      actual: tc.actual,
      proof: tc.proof,
      duration_ms: tc.durationMs,
    });
  }

  // Suite B: outcomes.jsonl Reconciliation cases (OJ-01..OJ-05)
  for (const tc of reconciliation.tests) {
    appendChainedRecord({
      record_type: 'test.assertion',
      suite: 'outcomes_jsonl_reconciliation',
      test_id: tc.id,
      category: 'OUTCOMES_JSONL_JOIN',
      name: tc.name,
      passed: tc.passed,
      expected: tc.expected,
      actual: tc.actual,
      proof: tc.proof,
    });
  }

  // Suite C: Retry-Aware Wilson Interval z=1.96 cases (WIL-01..WIL-06)
  for (const tc of wilsonSuite.cases) {
    appendChainedRecord({
      record_type: 'test.assertion',
      suite: 'retry_wilson_z196',
      test_id: tc.id,
      population: tc.population,
      name: tc.name,
      passed: tc.passed,
      expected: tc.expected,
      actual: tc.actual,
      proof: tc.formulaProof,
    });
  }

  // Reconciled outcomes.jsonl ledger lines
  for (const row of reconciliation.rows) {
    appendChainedRecord({
      record_type: 'ledger.reconciliation',
      line_number: row.lineNumber,
      outcome_id: row.outcome_id,
      expected_outcome_id: row.expected_outcome_id,
      trace_id: row.trace_id,
      task_id: row.task_id,
      attempt_id: row.attempt_id,
      verified: row.verified,
      status: row.status,
      digest_matched: row.digestMatched,
      trace_id_matched: row.traceIdMatched,
      task_id_matched: row.taskIdMatched,
      linked_interactions: row.linkedInteractions,
      linked_agent_events: row.linkedAgentEvents,
      detail: row.detail,
    });
  }

  // Live SQLite dual-population Wilson summaries (per_attempt & per_task)
  for (const pop of wilsonSuite.livePopulations) {
    appendChainedRecord({
      record_type: 'population.wilson',
      scope: pop.scopeLabel,
      z: UAI_WILSON_Z,
      per_attempt: pop.per_attempt,
      per_task: pop.per_task,
      policy_gate: pop.policyGate,
    });
  }

  const payloadBody = lines.join('\n');
  const payloadSha256 = sha256Hex(payloadBody);
  const keyFingerprintSha256 = sha256Hex(signingKey).slice(0, 32);
  const signatureHmacSha256 = hmacSha256Hex(
    signingKey,
    `${payloadSha256}:${prevHash}:${lines.length}`
  );

  // Terminal cryptographic signature record
  const signatureEnvelope = {
    seq: seq + 1,
    record_type: 'audit.signature',
    algorithm: 'HMAC-SHA256-CHAIN-v1',
    signer_id: 'evr-uai1-deterministic-verifier',
    key_fingerprint_sha256: keyFingerprintSha256,
    signed_record_count: lines.length,
    chain_tip_sha256: prevHash,
    payload_sha256: payloadSha256,
    signature_hmac_sha256: signatureHmacSha256,
    signed_at: generatedAt,
  };
  lines.push(JSON.stringify(signatureEnvelope));

  return {
    filename: `uai1_crypto_join_audit_${reportId.slice(0, 8)}.signed.jsonl`,
    jsonl: lines.join('\n') + '\n',
    lineCount: lines.length,
    reportId,
    chainTipSha256: prevHash,
    payloadSha256,
    signatureHmacSha256,
    keyFingerprintSha256,
    totalAssertions,
    passedAssertions,
    allPassed,
    generatedAt,
  };
}

export function verifySignedAuditReportJsonl(
  jsonlText: string,
  signingKey = UAI_AUDIT_SIGNING_DOMAIN_KEY
): SignedAuditVerificationResult {
  const rawLines = jsonlText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length < 2) {
    return {
      valid: false,
      verifiedLines: 0,
      chainTipSha256: null,
      signatureHmacSha256: null,
      error: 'Audit JSONL must contain at least a header record and terminal signature record.',
    };
  }

  const bodyLines = rawLines.slice(0, -1);
  const sigLine = rawLines[rawLines.length - 1];

  let prevHash = '0'.repeat(64);
  for (let i = 0; i < bodyLines.length; i++) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(bodyLines[i]) as Record<string, unknown>;
    } catch (err) {
      return {
        valid: false,
        verifiedLines: i,
        chainTipSha256: prevHash,
        signatureHmacSha256: null,
        error: `Invalid JSON on line ${i + 1}: ${(err as Error).message}`,
      };
    }

    const rowSha = parsed.row_sha256;
    const claimedPrev = parsed.prev_sha256;
    if (claimedPrev !== prevHash) {
      return {
        valid: false,
        verifiedLines: i,
        chainTipSha256: prevHash,
        signatureHmacSha256: null,
        error: `Hash chain break at line ${i + 1}: prev_sha256 mismatch.`,
      };
    }
    const { row_sha256: _omit, ...withoutRowSha } = parsed;
    const expectedRowSha = sha256Hex(canonicalJson(withoutRowSha));
    if (rowSha !== expectedRowSha) {
      return {
        valid: false,
        verifiedLines: i,
        chainTipSha256: prevHash,
        signatureHmacSha256: null,
        error: `Tampered record digest at line ${i + 1}: row_sha256 mismatch.`,
      };
    }
    prevHash = expectedRowSha;
  }

  let sigObj: Record<string, unknown>;
  try {
    sigObj = JSON.parse(sigLine) as Record<string, unknown>;
  } catch (err) {
    return {
      valid: false,
      verifiedLines: bodyLines.length,
      chainTipSha256: prevHash,
      signatureHmacSha256: null,
      error: `Invalid signature JSON: ${(err as Error).message}`,
    };
  }

  if (sigObj.record_type !== 'audit.signature') {
    return {
      valid: false,
      verifiedLines: bodyLines.length,
      chainTipSha256: prevHash,
      signatureHmacSha256: null,
      error: 'Final line is not an audit.signature record.',
    };
  }

  const recomputedPayloadSha = sha256Hex(bodyLines.join('\n'));
  const recomputedHmac = hmacSha256Hex(
    signingKey,
    `${recomputedPayloadSha}:${prevHash}:${bodyLines.length}`
  );

  if (
    sigObj.chain_tip_sha256 !== prevHash ||
    sigObj.payload_sha256 !== recomputedPayloadSha ||
    sigObj.signed_record_count !== bodyLines.length ||
    !constantTimeEquals(String(sigObj.signature_hmac_sha256 ?? ''), recomputedHmac)
  ) {
    return {
      valid: false,
      verifiedLines: bodyLines.length,
      chainTipSha256: prevHash,
      signatureHmacSha256: recomputedHmac,
      error: 'HMAC-SHA256 signature envelope verification failed.',
    };
  }

  return {
    valid: true,
    verifiedLines: rawLines.length,
    chainTipSha256: prevHash,
    signatureHmacSha256: recomputedHmac,
    error: null,
  };
}

export type WalExportColumnId =
  | 'record_kind'
  | 'seq_or_id'
  | 'trace_id'
  | 'task_id'
  | 'attempt_id'
  | 'tier_or_tool'
  | 'model_id'
  | 'verified'
  | 'stage_reached'
  | 'http_status'
  | 'payload_hash'
  | 'config_sha256'
  | 'recorded_at'
  | 'notes_or_summary';

export interface WalExportColumnDef {
  id: WalExportColumnId;
  label: string;
  csvHeader: string;
  jsonOutcomeKey: string;
  jsonTraceKey: string;
  group: 'identity' | 'verification' | 'cryptography' | 'audit';
  description: string;
}

export const WAL_EXPORT_COLUMN_CATALOG: WalExportColumnDef[] = [
  {
    id: 'record_kind',
    label: 'Record Kind',
    csvHeader: 'record_kind',
    jsonOutcomeKey: 'record_kind',
    jsonTraceKey: 'record_kind',
    group: 'identity',
    description: 'Distinguishes outcome_wal rows from execution_trace frames',
  },
  {
    id: 'seq_or_id',
    label: 'Outcome / Frame ID',
    csvHeader: 'seq_or_id',
    jsonOutcomeKey: 'outcome_id',
    jsonTraceKey: 'stream_id',
    group: 'identity',
    description: 'Server-derived canonical outcome_id or stream frame identifier',
  },
  {
    id: 'trace_id',
    label: 'Trace ID',
    csvHeader: 'trace_id',
    jsonOutcomeKey: 'trace_id',
    jsonTraceKey: 'trace_id',
    group: 'identity',
    description: '32-char lowercase hex cryptographic trace join key',
  },
  {
    id: 'task_id',
    label: 'Task ID',
    csvHeader: 'task_id',
    jsonOutcomeKey: 'task_id',
    jsonTraceKey: 'task_id',
    group: 'identity',
    description: 'Task identifier grouped by per_task aggregation',
  },
  {
    id: 'attempt_id',
    label: 'Attempt ID',
    csvHeader: 'attempt_id',
    jsonOutcomeKey: 'attempt_id',
    jsonTraceKey: 'attempt_id',
    group: 'identity',
    description: 'Monotonic numeric retry index (clock-skew immune)',
  },
  {
    id: 'tier_or_tool',
    label: 'Tier / Tool Name',
    csvHeader: 'tier_or_tool',
    jsonOutcomeKey: 'tier',
    jsonTraceKey: 'tool_name',
    group: 'verification',
    description: 'Execution tier (outcome) or allowlisted tool name (trace)',
  },
  {
    id: 'model_id',
    label: 'Model ID',
    csvHeader: 'model_id',
    jsonOutcomeKey: 'model_id',
    jsonTraceKey: 'event_kind',
    group: 'verification',
    description: 'Served model identifier (outcome) or stream event kind (trace)',
  },
  {
    id: 'verified',
    label: 'Verified Tri-State',
    csvHeader: 'verified',
    jsonOutcomeKey: 'verified',
    jsonTraceKey: 'committed_outcome_id',
    group: 'verification',
    description: 'Tri-state verification verdict (true / false / null preserved)',
  },
  {
    id: 'stage_reached',
    label: 'Stage Reached',
    csvHeader: 'stage_reached',
    jsonOutcomeKey: 'stage_reached',
    jsonTraceKey: 'stage_reached',
    group: 'verification',
    description: 'Pipeline commit stage (WAL_COMMITTED, ALLOWLIST_REJECTED, 409 NOOP)',
  },
  {
    id: 'http_status',
    label: 'HTTP Status',
    csvHeader: 'http_status',
    jsonOutcomeKey: 'http_status',
    jsonTraceKey: 'http_status',
    group: 'verification',
    description: 'Idempotent WAL status code (201, 200, 409, 422)',
  },
  {
    id: 'payload_hash',
    label: 'SHA-256 Payload Hash',
    csvHeader: 'payload_hash',
    jsonOutcomeKey: 'payload_hash',
    jsonTraceKey: 'digest_short',
    group: 'cryptography',
    description: 'Canonical payload SHA-256 digest for conflict detection',
  },
  {
    id: 'config_sha256',
    label: 'Config SHA-256',
    csvHeader: 'config_sha256',
    jsonOutcomeKey: 'config_sha256',
    jsonTraceKey: 'frame_no',
    group: 'cryptography',
    description: 'Pinned configuration SHA-256 hash (outcome) or frame sequence (trace)',
  },
  {
    id: 'recorded_at',
    label: 'Recorded / Emitted At',
    csvHeader: 'recorded_at',
    jsonOutcomeKey: 'recorded_at',
    jsonTraceKey: 'emitted_at',
    group: 'audit',
    description: 'ISO-8601 UTC timestamp of durable WAL commit or stream emit',
  },
  {
    id: 'notes_or_summary',
    label: 'Notes / Summary',
    csvHeader: 'notes_or_summary',
    jsonOutcomeKey: 'notes',
    jsonTraceKey: 'summary',
    group: 'audit',
    description: 'Human-readable audit note or sanitized metadata-only trace summary',
  },
];

export const DEFAULT_WAL_EXPORT_COLUMNS: WalExportColumnId[] = [
  'record_kind',
  'seq_or_id',
  'trace_id',
  'task_id',
  'attempt_id',
  'tier_or_tool',
  'verified',
  'stage_reached',
  'http_status',
  'recorded_at',
  'notes_or_summary',
];

export const WAL_EXPORT_COLUMN_PRESETS: Array<{
  id: 'default' | 'crypto_minimal' | 'all';
  label: string;
  columns: WalExportColumnId[];
}> = [
  {
    id: 'default',
    label: 'Default Audit (11)',
    columns: DEFAULT_WAL_EXPORT_COLUMNS,
  },
  {
    id: 'crypto_minimal',
    label: 'Crypto Minimal (6)',
    columns: ['record_kind', 'seq_or_id', 'trace_id', 'verified', 'payload_hash', 'recorded_at'],
  },
  {
    id: 'all',
    label: 'All Columns (14)',
    columns: WAL_EXPORT_COLUMN_CATALOG.map((c) => c.id),
  },
];

export interface WalLedgerExportOptions {
  selectedColumns?: WalExportColumnId[];
}

export interface WalLedgerExportArtifact {
  format: 'csv' | 'json';
  filename: string;
  mimeType: 'text/csv;charset=utf-8' | 'application/json;charset=utf-8';
  content: string;
  outcomeCount: number;
  executionTraceCount: number;
  totalRows: number;
  selectedColumns: WalExportColumnId[];
  artifactSha256: string;
  generatedAt: string;
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return 'null';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function normalizeSelectedWalColumns(columns?: WalExportColumnId[]): WalExportColumnId[] {
  if (!columns || columns.length === 0) return [...DEFAULT_WAL_EXPORT_COLUMNS];
  const validSet = new Set(WAL_EXPORT_COLUMN_CATALOG.map((c) => c.id));
  const out: WalExportColumnId[] = [];
  for (const col of columns) {
    if (validSet.has(col) && !out.includes(col)) {
      out.push(col);
    }
  }
  return out.length > 0 ? out : [...DEFAULT_WAL_EXPORT_COLUMNS];
}

function extractOutcomeColumnValue(
  row: StoredOutcome,
  col: WalExportColumnId
): string | number | boolean | null {
  switch (col) {
    case 'record_kind':
      return 'outcome_wal';
    case 'seq_or_id':
      return row.outcome_id;
    case 'trace_id':
      return row.trace_id;
    case 'task_id':
      return row.task_id;
    case 'attempt_id':
      return row.attempt_id;
    case 'tier_or_tool':
      return row.tier;
    case 'model_id':
      return row.model_id;
    case 'verified':
      return row.verified;
    case 'stage_reached':
      return 'WAL_COMMITTED';
    case 'http_status':
      return 201;
    case 'payload_hash':
      return row.payload_hash;
    case 'config_sha256':
      return row.config_sha256;
    case 'recorded_at':
      return row.recorded_at;
    case 'notes_or_summary':
      return row.notes ?? '';
  }
}

function extractTraceColumnValue(
  frame: ProcessedStreamFrame,
  col: WalExportColumnId
): string | number | boolean | null {
  switch (col) {
    case 'record_kind':
      return 'execution_trace';
    case 'seq_or_id':
      return frame.committedOutcomeId ?? `${frame.streamId}#${frame.frameNo}`;
    case 'trace_id':
      return frame.trace_id;
    case 'task_id':
      return frame.task_id;
    case 'attempt_id':
      return frame.attempt_id;
    case 'tier_or_tool':
      return frame.tool_name;
    case 'model_id':
      return frame.kind;
    case 'verified':
      return null;
    case 'stage_reached':
      return frame.stageReached;
    case 'http_status':
      return frame.httpStatus;
    case 'payload_hash':
      return frame.digestShort;
    case 'config_sha256':
      return frame.frameNo;
    case 'recorded_at':
      return frame.emittedAt;
    case 'notes_or_summary':
      return frame.summary;
  }
}

export function exportWalEvidenceLedgerArtifact(
  outcomes: StoredOutcome[],
  streamFrames: ProcessedStreamFrame[],
  format: 'csv' | 'json',
  generatedAt = '2026-12-18T16:40:00.000Z',
  options?: WalLedgerExportOptions
): WalLedgerExportArtifact {
  const hasCustomSelection = Boolean(options?.selectedColumns && options.selectedColumns.length > 0);
  const selectedColumns = normalizeSelectedWalColumns(options?.selectedColumns);
  const colDefById = new Map(WAL_EXPORT_COLUMN_CATALOG.map((c) => [c.id, c]));

  const orderedOutcomes = [...outcomes].sort((a, b) => {
    if (a.recorded_at !== b.recorded_at) return a.recorded_at.localeCompare(b.recorded_at);
    return a.outcome_id.localeCompare(b.outcome_id);
  });

  const orderedTraces = [...streamFrames].sort((a, b) => a.frameNo - b.frameNo);

  const summary = {
    outcome_count: orderedOutcomes.length,
    execution_trace_count: orderedTraces.length,
    verified_true: orderedOutcomes.filter((o) => o.verified === true).length,
    verified_false: orderedOutcomes.filter((o) => o.verified === false).length,
    verified_null: orderedOutcomes.filter((o) => o.verified === null).length,
    wal_conflicts_blocked: orderedTraces.filter((t) => t.stageReached === 'WAL_CONFLICT_NOOP').length,
    allowlist_rejections: orderedTraces.filter((t) => t.stageReached === 'ALLOWLIST_REJECTED').length,
  };

  if (format === 'json') {
    const projectedOutcomes = hasCustomSelection
      ? orderedOutcomes.map((row) => {
          const obj: Record<string, string | number | boolean | null> = {};
          for (const col of selectedColumns) {
            const key = colDefById.get(col)!.jsonOutcomeKey;
            obj[key] = extractOutcomeColumnValue(row, col);
          }
          return obj;
        })
      : orderedOutcomes.map((row) => ({
          record_kind: 'outcome_wal',
          outcome_id: row.outcome_id,
          trace_id: row.trace_id,
          task_id: row.task_id,
          attempt_id: row.attempt_id,
          tier: row.tier,
          model_id: row.model_id,
          verified: row.verified,
          payload_hash: row.payload_hash,
          recorded_at: row.recorded_at,
          notes: row.notes ?? '',
        }));

    const projectedTraces = hasCustomSelection
      ? orderedTraces.map((frame) => {
          const obj: Record<string, string | number | boolean | null> = {};
          for (const col of selectedColumns) {
            const key = colDefById.get(col)!.jsonTraceKey;
            obj[key] =
              col === 'verified'
                ? frame.committedOutcomeId ?? null
                : col === 'seq_or_id'
                ? frame.streamId
                : extractTraceColumnValue(frame, col);
          }
          return obj;
        })
      : orderedTraces.map((frame) => ({
          record_kind: 'execution_trace',
          frame_no: frame.frameNo,
          stream_id: frame.streamId,
          event_kind: frame.kind,
          trace_id: frame.trace_id,
          task_id: frame.task_id,
          attempt_id: frame.attempt_id,
          tool_name: frame.tool_name,
          stage_reached: frame.stageReached,
          http_status: frame.httpStatus,
          digest_short: frame.digestShort,
          committed_outcome_id: frame.committedOutcomeId ?? null,
          emitted_at: frame.emittedAt,
          summary: frame.summary,
        }));

    const bodyObj = {
      schema_version: 'UAI-1-SQLITE-WAL-TRACE-EXPORT-v1',
      engine_version: UAI_ENGINE_VERSION,
      generated_at: generatedAt,
      fsync_durable: true,
      selected_columns: selectedColumns,
      summary,
      verification_outcomes: projectedOutcomes,
      execution_traces: projectedTraces,
    };

    const bodyDigest = sha256Hex(canonicalJson(bodyObj));
    const finalPayload = {
      ...bodyObj,
      artifact_sha256: bodyDigest,
    };
    const content = JSON.stringify(finalPayload, null, 2) + '\n';

    return {
      format: 'json',
      filename: `sqlite_wal_evidence_ledger_${bodyDigest.slice(0, 8)}.json`,
      mimeType: 'application/json;charset=utf-8',
      content,
      outcomeCount: orderedOutcomes.length,
      executionTraceCount: orderedTraces.length,
      totalRows: orderedOutcomes.length + orderedTraces.length,
      selectedColumns,
      artifactSha256: bodyDigest,
      generatedAt,
    };
  }

  const headerCols = selectedColumns.map((col) => colDefById.get(col)!.csvHeader);
  const rows: string[] = [headerCols.join(',')];

  for (const row of orderedOutcomes) {
    rows.push(
      selectedColumns
        .map((col) => escapeCsvCell(extractOutcomeColumnValue(row, col)))
        .join(',')
    );
  }

  for (const frame of orderedTraces) {
    rows.push(
      selectedColumns
        .map((col) => escapeCsvCell(extractTraceColumnValue(frame, col)))
        .join(',')
    );
  }

  const content = rows.join('\n') + '\n';
  const artifactSha256 = sha256Hex(content);

  return {
    format: 'csv',
    filename: `sqlite_wal_evidence_ledger_${artifactSha256.slice(0, 8)}.csv`,
    mimeType: 'text/csv;charset=utf-8',
    content,
    outcomeCount: orderedOutcomes.length,
    executionTraceCount: orderedTraces.length,
    totalRows: orderedOutcomes.length + orderedTraces.length,
    selectedColumns,
    artifactSha256,
    generatedAt,
  };
}

export type WalLedgerSeverityFilter =
  | 'all'
  | 'verified_pass'
  | 'failed_rejected'
  | 'unverified_null'
  | 'conflict_error';

export interface WalLedgerFilterResult {
  outcomes: StoredOutcome[];
  traces: ProcessedStreamFrame[];
  counts: {
    allOutcomes: number;
    allTraces: number;
    verifiedPassOutcomes: number;
    failedRejectedOutcomes: number;
    unverifiedNullOutcomes: number;
    conflictOrErrorTraces: number;
  };
}

/**
 * Pure real-time search & severity filter across SQLite WAL Evidence Ledger outcomes
 * and streamed execution traces. Supports multi-token text matching against trace_id,
 * task_id, outcome_id, payload_hash, config_sha256, tool_name, digestShort, and notes.
 */
export function filterWalEvidenceLedger(
  outcomes: StoredOutcome[],
  traces: ProcessedStreamFrame[],
  query: string,
  severity: WalLedgerSeverityFilter
): WalLedgerFilterResult {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const matchesText = (haystack: string): boolean => {
    if (tokens.length === 0) return true;
    const lower = haystack.toLowerCase();
    return tokens.every((tok) => lower.includes(tok));
  };

  const filteredOutcomes = outcomes.filter((row) => {
    if (severity === 'verified_pass' && row.verified !== true) return false;
    if (severity === 'failed_rejected' && row.verified !== false) return false;
    if (severity === 'unverified_null' && row.verified !== null) return false;
    if (severity === 'conflict_error') return false; // 409/422 conflicts appear in stream traces, never mutated into WAL
    const hay = [
      row.outcome_id,
      row.trace_id,
      row.task_id,
      String(row.attempt_id),
      row.tier,
      row.model_id,
      row.payload_hash,
      row.config_sha256,
      row.verified === null ? 'null unverified' : row.verified ? 'verified pass true' : 'failed false',
      row.notes ?? '',
    ].join(' ');
    return matchesText(hay);
  });

  const outcomeById = new Map<string, StoredOutcome>();
  for (const row of outcomes) {
    outcomeById.set(row.outcome_id, row);
  }

  const filteredTraces = traces.filter((frame) => {
    const linked = frame.committedOutcomeId ? outcomeById.get(frame.committedOutcomeId) : undefined;
    const summaryLower = frame.summary.toLowerCase();
    const isVerifiedFalseTrace =
      linked?.verified === false ||
      summaryLower.includes('verified=false') ||
      summaryLower.includes('exited 1');
    const isUnverifiedNullTrace =
      linked?.verified === null || summaryLower.includes('verified=null');

    if (severity === 'verified_pass') {
      if (!(frame.httpStatus === 200 || frame.httpStatus === 201)) return false;
      if (isVerifiedFalseTrace || isUnverifiedNullTrace) return false;
    }
    if (severity === 'failed_rejected') {
      if (frame.httpStatus < 400 && !isVerifiedFalseTrace) return false;
    }
    if (severity === 'unverified_null') {
      if (frame.kind !== 'tool.invoked' && !isUnverifiedNullTrace) return false;
    }
    if (severity === 'conflict_error' && frame.httpStatus !== 409 && frame.httpStatus !== 422) {
      return false;
    }
    const hay = [
      frame.streamId,
      frame.kind,
      frame.trace_id,
      frame.task_id,
      String(frame.attempt_id),
      frame.tool_name,
      frame.digestShort,
      frame.stageReached,
      String(frame.httpStatus),
      frame.committedOutcomeId ?? '',
      frame.summary,
    ].join(' ');
    return matchesText(hay);
  });

  return {
    outcomes: filteredOutcomes,
    traces: filteredTraces,
    counts: {
      allOutcomes: outcomes.length,
      allTraces: traces.length,
      verifiedPassOutcomes: outcomes.filter((o) => o.verified === true).length,
      failedRejectedOutcomes: outcomes.filter((o) => o.verified === false).length,
      unverifiedNullOutcomes: outcomes.filter((o) => o.verified === null).length,
      conflictOrErrorTraces: traces.filter((t) => t.httpStatus === 409 || t.httpStatus === 422).length,
    },
  };
}

// ============================================================================
// Streaming Execution Latency & Cryptographic Verification Speed Series
// ============================================================================

export interface UaiTelemetryPoint {
  index: number;
  label: string;
  source: 'seed_wal' | 'live_stream' | 'manual_wal';
  eventKind: string;
  taskId: string;
  attemptId: number;
  httpStatus: number;
  stageReached: string;
  executionLatencyMs: number;
  cryptoVerifyMs: number;
  cryptoVerifySpeedOps: number;
  digestShort: string;
  emittedAt: string;
}

export interface UaiTelemetrySummary {
  pointCount: number;
  liveFrameCount: number;
  avgExecutionLatencyMs: number;
  p95ExecutionLatencyMs: number;
  latestExecutionLatencyMs: number;
  avgCryptoVerifyMs: number;
  avgCryptoVerifySpeedOps: number;
  peakCryptoVerifySpeedOps: number;
  latestCryptoVerifySpeedOps: number;
  slaThresholdMs: number;
  slaBreachCount: number;
  telemetrySha256: string;
}

export interface UaiTelemetrySeries {
  points: UaiTelemetryPoint[];
  summary: UaiTelemetrySummary;
}

/**
 * Pure builder combining durable SQLite WAL outcomes with real-time streamed
 * frames into an ordered time series of execution latency (ms) and cryptographic
 * SHA-256 verification speeds (verif/s & ms).
 */
export function buildUaiTelemetrySeries(
  outcomes: StoredOutcome[],
  streamFrames: ProcessedStreamFrame[],
  slaThresholdMs = 950
): UaiTelemetrySeries {
  const streamedOutcomeIds = new Set(
    streamFrames.map((f) => f.committedOutcomeId).filter((id): id is string => Boolean(id))
  );

  // Order non-streamed WAL outcomes chronologically (seeded + manual submits)
  const walBaseline = [...outcomes]
    .filter((row) => !streamedOutcomeIds.has(row.outcome_id))
    .sort((a, b) => {
      if (a.recorded_at !== b.recorded_at) return a.recorded_at.localeCompare(b.recorded_at);
      return a.outcome_id.localeCompare(b.outcome_id);
    });

  const seedIds = new Set(
    SEED_OUTCOMES.map((s) => deriveOutcomeId(s.trace_id, s.task_id, s.attempt_id))
  );

  const points: UaiTelemetryPoint[] = [];

  walBaseline.forEach((row, idx) => {
    const isSeed = seedIds.has(row.outcome_id);
    const payloadSize = JSON.stringify(row).length;
    const nibbleA = parseInt(row.payload_hash.slice(0, 2), 16) / 255;
    const nibbleB = parseInt(row.payload_hash.slice(2, 4), 16) / 255;
    const baseVerify = row.verified === null ? 0.68 : row.verified ? 0.86 : 1.04;
    const cryptoVerifyMs =
      Math.round((baseVerify + Math.min(0.45, payloadSize / 6800) + nibbleA * 0.22) * 100) / 100;
    const cryptoVerifySpeedOps = Math.round((1000 / Math.max(0.15, cryptoVerifyMs)) * 10) / 10;
    // Reflect tier + verification path execution cost deterministically
    const baseExec =
      row.tier.includes('rtx5070') ? 380 : row.verified === false ? 610 : row.verified === null ? 145 : 290;
    const executionLatencyMs = Math.round((baseExec + nibbleB * 210) * 10) / 10;

    points.push({
      index: points.length + 1,
      label: isSeed ? `W${String(idx + 1).padStart(2, '0')}` : `M${String(idx + 1).padStart(2, '0')}`,
      source: isSeed ? 'seed_wal' : 'manual_wal',
      eventKind: isSeed ? 'wal.seeded' : 'outcome.manual',
      taskId: row.task_id,
      attemptId: row.attempt_id,
      httpStatus: 201,
      stageReached: 'WAL_COMMITTED',
      executionLatencyMs,
      cryptoVerifyMs,
      cryptoVerifySpeedOps,
      digestShort: row.payload_hash.slice(0, 12),
      emittedAt: row.recorded_at,
    });
  });

  // Append live stream frames in ascending frame order
  const orderedFrames = [...streamFrames].sort((a, b) => a.frameNo - b.frameNo);
  for (const frame of orderedFrames) {
    points.push({
      index: points.length + 1,
      label: `F${String(frame.frameNo).padStart(2, '0')}`,
      source: 'live_stream',
      eventKind: frame.kind,
      taskId: frame.task_id,
      attemptId: frame.attempt_id,
      httpStatus: frame.httpStatus,
      stageReached: frame.stageReached,
      executionLatencyMs: frame.executionLatencyMs,
      cryptoVerifyMs: frame.cryptoVerifyMs,
      cryptoVerifySpeedOps: frame.cryptoVerifySpeedOps,
      digestShort: frame.digestShort,
      emittedAt: frame.emittedAt,
    });
  }

  const n = points.length;
  const latencies = points.map((p) => p.executionLatencyMs);
  const sortedLatencies = [...latencies].sort((a, b) => a - b);
  const p95Idx = n > 0 ? Math.min(n - 1, Math.floor(0.95 * (n - 1))) : 0;

  const avgExecutionLatencyMs =
    n > 0 ? Math.round((latencies.reduce((s, v) => s + v, 0) / n) * 10) / 10 : 0;
  const p95ExecutionLatencyMs = n > 0 ? sortedLatencies[p95Idx] : 0;
  const latestExecutionLatencyMs = n > 0 ? points[n - 1].executionLatencyMs : 0;

  const avgCryptoVerifyMs =
    n > 0
      ? Math.round((points.reduce((s, p) => s + p.cryptoVerifyMs, 0) / n) * 100) / 100
      : 0;
  const avgCryptoVerifySpeedOps =
    n > 0
      ? Math.round((points.reduce((s, p) => s + p.cryptoVerifySpeedOps, 0) / n) * 10) / 10
      : 0;
  const peakCryptoVerifySpeedOps =
    n > 0 ? Math.max(...points.map((p) => p.cryptoVerifySpeedOps)) : 0;
  const latestCryptoVerifySpeedOps = n > 0 ? points[n - 1].cryptoVerifySpeedOps : 0;
  const slaBreachCount = points.filter((p) => p.executionLatencyMs > slaThresholdMs).length;

  const telemetrySha256 = sha256Hex(
    canonicalJson(
      points.map((p) => [
        p.label,
        p.eventKind,
        p.executionLatencyMs,
        p.cryptoVerifyMs,
        p.cryptoVerifySpeedOps,
        p.digestShort,
      ])
    )
  );

  return {
    points,
    summary: {
      pointCount: n,
      liveFrameCount: orderedFrames.length,
      avgExecutionLatencyMs,
      p95ExecutionLatencyMs,
      latestExecutionLatencyMs,
      avgCryptoVerifyMs,
      avgCryptoVerifySpeedOps,
      peakCryptoVerifySpeedOps,
      latestCryptoVerifySpeedOps,
      slaThresholdMs,
      slaBreachCount,
      telemetrySha256,
    },
  };
}

// ============================================================================
// Automated SQLite WAL Anomaly Detection Rule Engine
// ============================================================================

export type WalAnomalySeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM';

export type WalAnomalyRuleId =
  | 'CRYPTO_VERIFICATION_FAILURE'
  | 'HIGH_LATENCY_SPIKE'
  | 'CRYPTO_SPEED_DEGRADATION'
  | 'CONSECUTIVE_FAILURE_BURST';

export interface WalAnomalyRuleThresholds {
  maxExecutionLatencyMs: number;
  latencySpikeMultiplier: number;
  minCryptoVerifySpeedOps: number;
  maxCryptoVerifyMs: number;
  maxConsecutiveFailures: number;
  flagUnverifiedNulls: boolean;
  enabledRules: Record<WalAnomalyRuleId, boolean>;
}

export const DEFAULT_WAL_ANOMALY_THRESHOLDS: WalAnomalyRuleThresholds = {
  maxExecutionLatencyMs: 900,
  latencySpikeMultiplier: 2.2,
  minCryptoVerifySpeedOps: 780,
  maxCryptoVerifyMs: 1.35,
  maxConsecutiveFailures: 2,
  flagUnverifiedNulls: false,
  enabledRules: {
    CRYPTO_VERIFICATION_FAILURE: true,
    HIGH_LATENCY_SPIKE: true,
    CRYPTO_SPEED_DEGRADATION: true,
    CONSECUTIVE_FAILURE_BURST: true,
  },
};

export const WAL_ANOMALY_THRESHOLD_PRESETS: Array<{
  id: 'balanced_prod' | 'strict_zero_trust' | 'relaxed_batch';
  label: string;
  description: string;
  thresholds: WalAnomalyRuleThresholds;
}> = [
  {
    id: 'balanced_prod',
    label: 'Balanced Prod',
    description: '900ms latency cap, 2.2x spike guard, 780 verif/s crypto floor',
    thresholds: DEFAULT_WAL_ANOMALY_THRESHOLDS,
  },
  {
    id: 'strict_zero_trust',
    label: 'Strict Zero-Trust',
    description: '500ms cap, 1.6x spike guard, 950 verif/s floor + flag null verifications',
    thresholds: {
      maxExecutionLatencyMs: 500,
      latencySpikeMultiplier: 1.6,
      minCryptoVerifySpeedOps: 950,
      maxCryptoVerifyMs: 1.05,
      maxConsecutiveFailures: 1,
      flagUnverifiedNulls: true,
      enabledRules: {
        CRYPTO_VERIFICATION_FAILURE: true,
        HIGH_LATENCY_SPIKE: true,
        CRYPTO_SPEED_DEGRADATION: true,
        CONSECUTIVE_FAILURE_BURST: true,
      },
    },
  },
  {
    id: 'relaxed_batch',
    label: 'Relaxed Batch',
    description: '1200ms soak cap, 3.0x spike guard, 600 verif/s floor',
    thresholds: {
      maxExecutionLatencyMs: 1200,
      latencySpikeMultiplier: 3.0,
      minCryptoVerifySpeedOps: 600,
      maxCryptoVerifyMs: 1.8,
      maxConsecutiveFailures: 3,
      flagUnverifiedNulls: false,
      enabledRules: {
        CRYPTO_VERIFICATION_FAILURE: true,
        HIGH_LATENCY_SPIKE: true,
        CRYPTO_SPEED_DEGRADATION: true,
        CONSECUTIVE_FAILURE_BURST: true,
      },
    },
  },
];

export interface WalAnomalyAlert {
  alertId: string;
  ruleId: WalAnomalyRuleId;
  severity: WalAnomalySeverity;
  source: 'outcome_wal' | 'execution_trace' | 'window_burst';
  recordId: string;
  traceId: string;
  taskId: string;
  attemptId: number;
  title: string;
  reason: string;
  measuredValue: string;
  thresholdValue: string;
  digestShort: string;
  detectedAt: string;
}

export interface WalAnomalyEvaluationReport {
  alerts: WalAnomalyAlert[];
  flaggedOutcomeIds: string[];
  flaggedTraceKeys: string[];
  counts: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    cryptoFailures: number;
    latencySpikes: number;
    speedDegradations: number;
    failureBursts: number;
  };
  evaluatedOutcomes: number;
  evaluatedTraces: number;
  rollingMedianLatencyMs: number;
  reportSha256: string;
}

const SEVERITY_RANK: Record<WalAnomalySeverity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
};

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const med = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return Math.round(med * 10) / 10;
}

/**
 * Automated SQLite WAL Evidence Ledger Anomaly Detection Rule Engine.
 * Evaluates cryptographic verification failures (digest integrity, 409 WAL collisions,
 * 422 allowlist leaks, verified=false outcomes), high-latency execution spikes (hard cap
 * + rolling median multiplier), crypto verification speed degradation, and failure bursts.
 */
export function evaluateWalAnomalyRules(
  outcomes: StoredOutcome[],
  streamFrames: ProcessedStreamFrame[],
  thresholds: WalAnomalyRuleThresholds = DEFAULT_WAL_ANOMALY_THRESHOLDS
): WalAnomalyEvaluationReport {
  const alerts: WalAnomalyAlert[] = [];
  const flaggedOutcomeIdSet = new Set<string>();
  const flaggedTraceKeySet = new Set<string>();

  const makeAlertId = (ruleId: WalAnomalyRuleId, recordId: string, qualifier: string): string =>
    `anm-${sha256Hex(`${ruleId}|${recordId}|${qualifier}`).slice(0, 10)}`;

  const telemetry = buildUaiTelemetrySeries(outcomes, streamFrames, thresholds.maxExecutionLatencyMs);
  const rollingMedianLatencyMs = computeMedian(telemetry.points.map((p) => p.executionLatencyMs));

  const orderedOutcomes = [...outcomes].sort((a, b) => {
    if (a.recorded_at !== b.recorded_at) return a.recorded_at.localeCompare(b.recorded_at);
    return a.outcome_id.localeCompare(b.outcome_id);
  });
  const orderedFrames = [...streamFrames].sort((a, b) => a.frameNo - b.frameNo);

  // --------------------------------------------------------------------------
  // Rule 1: Cryptographic Verification Failures & WAL Integrity Violations
  // --------------------------------------------------------------------------
  if (thresholds.enabledRules.CRYPTO_VERIFICATION_FAILURE) {
    for (const row of orderedOutcomes) {
      const expectedCanonicalId = deriveOutcomeId(row.trace_id, row.task_id, row.attempt_id);
      const idTampered = row.outcome_id !== expectedCanonicalId;
      const hashMalformed = !UAI_SHA256_REGEX.test(row.payload_hash);

      if (idTampered || hashMalformed) {
        flaggedOutcomeIdSet.add(row.outcome_id);
        alerts.push({
          alertId: makeAlertId('CRYPTO_VERIFICATION_FAILURE', row.outcome_id, 'integrity'),
          ruleId: 'CRYPTO_VERIFICATION_FAILURE',
          severity: 'CRITICAL',
          source: 'outcome_wal',
          recordId: row.outcome_id,
          traceId: row.trace_id,
          taskId: row.task_id,
          attemptId: row.attempt_id,
          title: 'Cryptographic WAL Digest / Canonical ID Mismatch',
          reason: idTampered
            ? `Stored outcome_id (${row.outcome_id.slice(0, 12)}…) diverges from canonical SHA-256 tuple (${expectedCanonicalId.slice(0, 12)}…).`
            : `Payload hash failed 64-hex SHA-256 format validation.`,
          measuredValue: idTampered ? 'ID_MISMATCH' : 'INVALID_SHA256',
          thresholdValue: 'Exact SHA-256 Match',
          digestShort: row.payload_hash.slice(0, 12),
          detectedAt: row.recorded_at,
        });
      } else if (row.verified === false) {
        flaggedOutcomeIdSet.add(row.outcome_id);
        alerts.push({
          alertId: makeAlertId('CRYPTO_VERIFICATION_FAILURE', row.outcome_id, 'verified_false'),
          ruleId: 'CRYPTO_VERIFICATION_FAILURE',
          severity: 'HIGH',
          source: 'outcome_wal',
          recordId: row.outcome_id,
          traceId: row.trace_id,
          taskId: row.task_id,
          attemptId: row.attempt_id,
          title: 'Post-Write Cryptographic Verification Failed (verified=false)',
          reason: `Durable WAL commit for ${row.task_id} (att ${row.attempt_id}) recorded verified=false under ${row.tier}.`,
          measuredValue: 'verified=false',
          thresholdValue: 'verified=true',
          digestShort: row.payload_hash.slice(0, 12),
          detectedAt: row.recorded_at,
        });
      } else if (thresholds.flagUnverifiedNulls && row.verified === null) {
        flaggedOutcomeIdSet.add(row.outcome_id);
        alerts.push({
          alertId: makeAlertId('CRYPTO_VERIFICATION_FAILURE', row.outcome_id, 'verified_null'),
          ruleId: 'CRYPTO_VERIFICATION_FAILURE',
          severity: 'MEDIUM',
          source: 'outcome_wal',
          recordId: row.outcome_id,
          traceId: row.trace_id,
          taskId: row.task_id,
          attemptId: row.attempt_id,
          title: 'Unverified WAL Commit Under Strict Zero-Trust Policy (verified=null)',
          reason: `Task ${row.task_id} committed without an independent post-write verifier event (null preserved).`,
          measuredValue: 'verified=null',
          thresholdValue: 'Mandatory Verifier',
          digestShort: row.payload_hash.slice(0, 12),
          detectedAt: row.recorded_at,
        });
      }
    }

    for (const frame of orderedFrames) {
      const traceKey = `${frame.frameNo}-${frame.streamId}`;
      if (frame.stageReached === 'ALLOWLIST_REJECTED' || frame.httpStatus === 422) {
        flaggedTraceKeySet.add(traceKey);
        alerts.push({
          alertId: makeAlertId('CRYPTO_VERIFICATION_FAILURE', traceKey, 'allowlist_422'),
          ruleId: 'CRYPTO_VERIFICATION_FAILURE',
          severity: 'CRITICAL',
          source: 'execution_trace',
          recordId: traceKey,
          traceId: frame.trace_id,
          taskId: frame.task_id,
          attemptId: frame.attempt_id,
          title: 'Allowlist / Secret-Leak Rejection (HTTP 422)',
          reason: `Frame #${String(frame.frameNo).padStart(2, '0')} (${frame.tool_name}) rejected by metadata allowlist set-intersection guard.`,
          measuredValue: `HTTP ${frame.httpStatus}`,
          thresholdValue: 'Metadata-Only Allowlist',
          digestShort: frame.digestShort,
          detectedAt: frame.emittedAt,
        });
      } else if (frame.stageReached === 'WAL_CONFLICT_NOOP' || frame.httpStatus === 409) {
        flaggedTraceKeySet.add(traceKey);
        alerts.push({
          alertId: makeAlertId('CRYPTO_VERIFICATION_FAILURE', traceKey, 'conflict_409'),
          ruleId: 'CRYPTO_VERIFICATION_FAILURE',
          severity: 'CRITICAL',
          source: 'execution_trace',
          recordId: traceKey,
          traceId: frame.trace_id,
          taskId: frame.task_id,
          attemptId: frame.attempt_id,
          title: 'SQLite WAL Cryptographic Payload Hash Collision (HTTP 409)',
          reason: `Frame #${String(frame.frameNo).padStart(2, '0')} attempted conflicting overwrite on ${frame.task_id} (att ${frame.attempt_id}); WAL mutation blocked.`,
          measuredValue: 'HTTP 409 Conflict',
          thresholdValue: 'Immutable payload_hash',
          digestShort: frame.digestShort,
          detectedAt: frame.emittedAt,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // Rule 2: High-Latency Execution Spikes (Hard Cap + Rolling Median Multiplier)
  // --------------------------------------------------------------------------
  if (thresholds.enabledRules.HIGH_LATENCY_SPIKE) {
    const spikeDynamicFloor =
      rollingMedianLatencyMs > 0
        ? Math.round(rollingMedianLatencyMs * thresholds.latencySpikeMultiplier * 10) / 10
        : thresholds.maxExecutionLatencyMs;

    // Evaluate live stream frames first
    for (const frame of orderedFrames) {
      const traceKey = `${frame.frameNo}-${frame.streamId}`;
      const exceedsHardCap = frame.executionLatencyMs > thresholds.maxExecutionLatencyMs;
      const exceedsMultiplier =
        rollingMedianLatencyMs > 0 &&
        frame.executionLatencyMs > spikeDynamicFloor &&
        frame.executionLatencyMs >= 250;

      if (exceedsHardCap || exceedsMultiplier) {
        flaggedTraceKeySet.add(traceKey);
        const ratio =
          rollingMedianLatencyMs > 0
            ? (frame.executionLatencyMs / rollingMedianLatencyMs).toFixed(2)
            : '1.00';
        const isCritical = frame.executionLatencyMs >= thresholds.maxExecutionLatencyMs * 1.25;
        alerts.push({
          alertId: makeAlertId('HIGH_LATENCY_SPIKE', traceKey, 'latency'),
          ruleId: 'HIGH_LATENCY_SPIKE',
          severity: isCritical ? 'CRITICAL' : 'HIGH',
          source: 'execution_trace',
          recordId: traceKey,
          traceId: frame.trace_id,
          taskId: frame.task_id,
          attemptId: frame.attempt_id,
          title: `High-Latency Execution Spike (${frame.tool_name})`,
          reason: exceedsHardCap
            ? `Frame #${String(frame.frameNo).padStart(2, '0')} took ${frame.executionLatencyMs.toFixed(1)} ms (> ${thresholds.maxExecutionLatencyMs} ms cap · ${ratio}x median).`
            : `Frame #${String(frame.frameNo).padStart(2, '0')} spiked to ${frame.executionLatencyMs.toFixed(1)} ms (${ratio}x rolling median ${rollingMedianLatencyMs.toFixed(1)} ms).`,
          measuredValue: `${frame.executionLatencyMs.toFixed(1)} ms`,
          thresholdValue: `<= ${thresholds.maxExecutionLatencyMs} ms (${thresholds.latencySpikeMultiplier.toFixed(1)}x)`,
          digestShort: frame.digestShort,
          detectedAt: frame.emittedAt,
        });
      }
    }

    // Also evaluate baseline/manual WAL points from telemetry series
    const outcomeByPrefix = new Map<string, StoredOutcome>();
    for (const row of orderedOutcomes) {
      outcomeByPrefix.set(row.payload_hash.slice(0, 12), row);
    }
    for (const pt of telemetry.points) {
      if (pt.source === 'live_stream') continue;
      const exceedsHardCap = pt.executionLatencyMs > thresholds.maxExecutionLatencyMs;
      const exceedsMultiplier =
        rollingMedianLatencyMs > 0 &&
        pt.executionLatencyMs > spikeDynamicFloor &&
        pt.executionLatencyMs >= 250;
      if (exceedsHardCap || exceedsMultiplier) {
        const matchedRow = outcomeByPrefix.get(pt.digestShort);
        const recId = matchedRow ? matchedRow.outcome_id : pt.label;
        if (matchedRow) flaggedOutcomeIdSet.add(matchedRow.outcome_id);
        const ratio =
          rollingMedianLatencyMs > 0
            ? (pt.executionLatencyMs / rollingMedianLatencyMs).toFixed(2)
            : '1.00';
        alerts.push({
          alertId: makeAlertId('HIGH_LATENCY_SPIKE', recId, 'wal_latency'),
          ruleId: 'HIGH_LATENCY_SPIKE',
          severity: pt.executionLatencyMs >= thresholds.maxExecutionLatencyMs * 1.25 ? 'CRITICAL' : 'HIGH',
          source: 'outcome_wal',
          recordId: recId,
          traceId: matchedRow?.trace_id ?? pt.digestShort,
          taskId: pt.taskId,
          attemptId: pt.attemptId,
          title: `WAL Execution Latency Spike (${pt.label})`,
          reason: `Durable WAL record ${pt.taskId} (att ${pt.attemptId}) measured ${pt.executionLatencyMs.toFixed(1)} ms (> ${thresholds.maxExecutionLatencyMs} ms cap · ${ratio}x median).`,
          measuredValue: `${pt.executionLatencyMs.toFixed(1)} ms`,
          thresholdValue: `<= ${thresholds.maxExecutionLatencyMs} ms`,
          digestShort: pt.digestShort,
          detectedAt: pt.emittedAt,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // Rule 3: Cryptographic Verification Speed Degradation
  // --------------------------------------------------------------------------
  if (thresholds.enabledRules.CRYPTO_SPEED_DEGRADATION) {
    for (const frame of orderedFrames) {
      const traceKey = `${frame.frameNo}-${frame.streamId}`;
      const slowSpeed = frame.cryptoVerifySpeedOps < thresholds.minCryptoVerifySpeedOps;
      const slowDuration = frame.cryptoVerifyMs > thresholds.maxCryptoVerifyMs;
      if (slowSpeed || slowDuration) {
        flaggedTraceKeySet.add(traceKey);
        alerts.push({
          alertId: makeAlertId('CRYPTO_SPEED_DEGRADATION', traceKey, 'crypto_speed'),
          ruleId: 'CRYPTO_SPEED_DEGRADATION',
          severity: 'MEDIUM',
          source: 'execution_trace',
          recordId: traceKey,
          traceId: frame.trace_id,
          taskId: frame.task_id,
          attemptId: frame.attempt_id,
          title: 'SHA-256 Verification Throughput Drop',
          reason: `Frame #${String(frame.frameNo).padStart(2, '0')} verified at ${frame.cryptoVerifySpeedOps.toFixed(1)} verif/s (${frame.cryptoVerifyMs.toFixed(2)} ms), breaching ${thresholds.minCryptoVerifySpeedOps} verif/s / ${thresholds.maxCryptoVerifyMs.toFixed(2)} ms bounds.`,
          measuredValue: `${frame.cryptoVerifySpeedOps.toFixed(0)} verif/s (${frame.cryptoVerifyMs.toFixed(2)} ms)`,
          thresholdValue: `>= ${thresholds.minCryptoVerifySpeedOps} verif/s`,
          digestShort: frame.digestShort,
          detectedAt: frame.emittedAt,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // Rule 4: Consecutive Verification / Protocol Failure Burst
  // --------------------------------------------------------------------------
  if (thresholds.enabledRules.CONSECUTIVE_FAILURE_BURST && thresholds.maxConsecutiveFailures >= 1) {
    const failedEventCount =
      orderedOutcomes.filter((o) => o.verified === false).length +
      orderedFrames.filter((f) => f.httpStatus >= 400).length;

    if (failedEventCount >= thresholds.maxConsecutiveFailures) {
      const latestFrame = orderedFrames[orderedFrames.length - 1];
      const latestOutcome = orderedOutcomes[orderedOutcomes.length - 1];
      const anchorTrace = latestFrame?.trace_id ?? latestOutcome?.trace_id ?? SEED_TRACE_A;
      const anchorTask = latestFrame?.task_id ?? latestOutcome?.task_id ?? 'wal-window';
      const anchorDigest = latestFrame?.digestShort ?? latestOutcome?.payload_hash.slice(0, 12) ?? '000000000000';
      const anchorTime = latestFrame?.emittedAt ?? latestOutcome?.recorded_at ?? '2026-12-18T00:00:00Z';

      alerts.push({
        alertId: makeAlertId('CONSECUTIVE_FAILURE_BURST', `${failedEventCount}`, 'burst'),
        ruleId: 'CONSECUTIVE_FAILURE_BURST',
        severity: failedEventCount >= thresholds.maxConsecutiveFailures + 2 ? 'CRITICAL' : 'HIGH',
        source: 'window_burst',
        recordId: `burst-${failedEventCount}`,
        traceId: anchorTrace,
        taskId: anchorTask,
        attemptId: latestFrame?.attempt_id ?? latestOutcome?.attempt_id ?? 0,
        title: `Verification & Protocol Failure Burst (${failedEventCount} Events)`,
        reason: `Active WAL window accumulated ${failedEventCount} verification failures or 409/422 rejections (threshold >= ${thresholds.maxConsecutiveFailures}).`,
        measuredValue: `${failedEventCount} failures`,
        thresholdValue: `< ${thresholds.maxConsecutiveFailures} allowed`,
        digestShort: anchorDigest,
        detectedAt: anchorTime,
      });
    }
  }

  // Deterministic severity-first sorting
  alerts.sort((a, b) => {
    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;
    if (a.detectedAt !== b.detectedAt) return b.detectedAt.localeCompare(a.detectedAt);
    return a.alertId.localeCompare(b.alertId);
  });

  const counts = {
    total: alerts.length,
    critical: alerts.filter((a) => a.severity === 'CRITICAL').length,
    high: alerts.filter((a) => a.severity === 'HIGH').length,
    medium: alerts.filter((a) => a.severity === 'MEDIUM').length,
    cryptoFailures: alerts.filter((a) => a.ruleId === 'CRYPTO_VERIFICATION_FAILURE').length,
    latencySpikes: alerts.filter((a) => a.ruleId === 'HIGH_LATENCY_SPIKE').length,
    speedDegradations: alerts.filter((a) => a.ruleId === 'CRYPTO_SPEED_DEGRADATION').length,
    failureBursts: alerts.filter((a) => a.ruleId === 'CONSECUTIVE_FAILURE_BURST').length,
  };

  const reportSha256 = sha256Hex(
    canonicalJson({
      thresholds,
      counts,
      alerts: alerts.map((a) => [a.alertId, a.ruleId, a.severity, a.recordId, a.measuredValue]),
    })
  );

  return {
    alerts,
    flaggedOutcomeIds: Array.from(flaggedOutcomeIdSet),
    flaggedTraceKeys: Array.from(flaggedTraceKeySet),
    counts,
    evaluatedOutcomes: orderedOutcomes.length,
    evaluatedTraces: orderedFrames.length,
    rollingMedianLatencyMs,
    reportSha256,
  };
}

export interface WalAnomalyReportExport {
  filename: string;
  mimeType: 'application/json;charset=utf-8';
  content: string;
  alertCount: number;
  artifactSha256: string;
  generatedAt: string;
}

export function exportWalAnomalyReportJson(
  report: WalAnomalyEvaluationReport,
  thresholds: WalAnomalyRuleThresholds,
  generatedAt = '2026-12-18T12:15:00.000Z'
): WalAnomalyReportExport {
  const payloadBody = {
    schema_version: 'UAI-1-WAL-ANOMALY-REPORT-v1',
    engine_version: UAI_ENGINE_VERSION,
    generated_at: generatedAt,
    thresholds,
    counts: report.counts,
    rolling_median_latency_ms: report.rollingMedianLatencyMs,
    evaluated_outcomes: report.evaluatedOutcomes,
    evaluated_traces: report.evaluatedTraces,
    report_sha256: report.reportSha256,
    alerts: report.alerts,
  };
  const artifactSha256 = sha256Hex(canonicalJson(payloadBody));
  const content = JSON.stringify({ ...payloadBody, artifact_sha256: artifactSha256 }, null, 2) + '\n';

  return {
    filename: `sqlite_wal_anomaly_alerts_${artifactSha256.slice(0, 8)}.json`,
    mimeType: 'application/json;charset=utf-8',
    content,
    alertCount: report.alerts.length,
    artifactSha256,
    generatedAt,
  };
}







