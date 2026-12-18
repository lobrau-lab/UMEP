/**
 * Live Model Eval Arena, Offline JSONL Benchmark Scorer,
 * Side-by-Side Experiment Comparator, and UAI-1 Outcome Submission Builder.
 */

import {
  auditSpecializationSample,
  type SpecializationMode,
  type SupportedCodeLanguage,
} from './specialization';
import { sha256HexSync } from './sia';
import {
  DEMO_CONFIG_SHA256,
  UAI_ENGINE_VERSION,
  wilsonInterval,
  type OutcomeSubmission,
} from './uai';

export type EvalEndpointKind =
  | 'local_openai_compat'
  | 'server_gemini'
  | 'offline_jsonl'
  | 'deterministic_ref';

export interface EvalArenaPromptPreset {
  id: string;
  title: string;
  mode: SpecializationMode;
  language: SupportedCodeLanguage | 'English';
  taskTag: string;
  prompt: string;
  referenceResponse: string;
}

export interface EvalArenaRunRecord {
  runId: string;
  endpointKind: EvalEndpointKind;
  endpointLabel: string;
  modelId: string;
  tier: string;
  mode: SpecializationMode;
  language: SupportedCodeLanguage | 'English';
  taskTag: string;
  prompt: string;
  response: string;
  latencyMs: number;
  tokensPerSec: number;
  englishOnlyPassed: boolean;
  codeStructurePassed: boolean;
  verifiedPass: boolean;
  failureReasons: string[];
  estimatedTokens: number;
  createdAt: string;
  pushedToUaiWal: boolean;
  traceId: string;
  taskId: string;
}

export interface ExperimentComparisonProfile {
  id: string;
  name: string;
  tag: string;
  vocabSize: number;
  peakRamGb: number;
  fits20GbCap: boolean;
  tokensPerSec: number;
  passCount: number;
  totalTasks: number;
  passRatePct: number;
  wilsonLowerPct: number;
  englishLeakRatePct: number;
  quantization: string;
  rigLabel: string;
}

export const EVAL_ARENA_PRESETS: EvalArenaPromptPreset[] = [
  {
    id: 'code-rust-ringbuf',
    title: 'Rust Lock-Free Ring Buffer',
    mode: 'mode_b_code',
    language: 'Rust',
    taskTag: 'code_implementation',
    prompt:
      'Write a bounded ring buffer struct in Rust with push, pop, len, and English docstrings explaining wrap-around safety.',
    referenceResponse: [
      'A fixed-capacity ring buffer stores head and tail indices modulo capacity to avoid heap reallocation on every push.',
      '',
      '```rust',
      '/// Fixed-capacity ring buffer with deterministic wrap-around indexing.',
      'pub struct RingBuffer<T> {',
      '    buf: Vec<Option<T>>,',
      '    head: usize,',
      '    tail: usize,',
      '    count: usize,',
      '}',
      '',
      'impl<T> RingBuffer<T> {',
      '    /// Creates a new ring buffer with the requested non-zero capacity.',
      '    pub fn new(capacity: usize) -> Self {',
      '        assert!(capacity > 0, "capacity must be greater than zero");',
      '        Self { buf: (0..capacity).map(|_| None).collect(), head: 0, tail: 0, count: 0 }',
      '    }',
      '',
      '    /// Pushes an item, returning Err(item) when the buffer is full.',
      '    pub fn push(&mut self, item: T) -> Result<(), T> {',
      '        if self.count == self.buf.len() { return Err(item); }',
      '        self.buf[self.tail] = Some(item);',
      '        self.tail = (self.tail + 1) % self.buf.len();',
      '        self.count += 1;',
      '        Ok(())',
      '    }',
      '',
      '    /// Removes and returns the oldest item if present.',
      '    pub fn pop(&mut self) -> Option<T> {',
      '        if self.count == 0 { return None; }',
      '        let item = self.buf[self.head].take();',
      '        self.head = (self.head + 1) % self.buf.len();',
      '        self.count -= 1;',
      '        item',
      '    }',
      '',
      '    pub fn len(&self) -> usize { self.count }',
      '}',
      '```',
    ].join('\n'),
  },
  {
    id: 'code-python-qlora-audit',
    title: 'Python 20 GB RAM Guard',
    mode: 'mode_c_hybrid',
    language: 'Python',
    taskTag: 'bugfix_diff',
    prompt:
      'Implement a Python memory guard function that checks whether a QLoRA step stays under a 19.2 GB ceiling and returns a structured status dict.',
    referenceResponse: [
      'Use an explicit ceiling check before launching gradient accumulation steps so out-of-memory crashes fail closed with actionable diagnostics.',
      '',
      '```python',
      'from typing import Dict, Union',
      '',
      'def audit_ram_ceiling(peak_gb: float, ceiling_gb: float = 19.2) -> Dict[str, Union[bool, float, str]]:',
      '    """Verify that projected peak RAM fits within the strict 20 GB resource pool ceiling."""',
      '    headroom_gb = round(ceiling_gb - peak_gb, 2)',
      '    fits = peak_gb <= ceiling_gb',
      '    status = "PASS" if fits else "EXCEEDS_CEILING"',
      '    return {"fits": fits, "status": status, "peak_gb": round(peak_gb, 2), "headroom_gb": headroom_gb}',
      '```',
    ].join('\n'),
  },
  {
    id: 'eng-creative-dialogue',
    title: 'English Subtext Dialogue',
    mode: 'mode_a_english',
    language: 'English',
    taskTag: 'creative_dialogue',
    prompt:
      'Write a tight four-line English exchange between two systems engineers debating whether to deploy an unverified quantization patch before midnight.',
    referenceResponse: [
      '"The latency numbers dropped by thirty percent," Mara said, tapping the benchmark monitor without looking up.',
      '"And the accuracy verifier is still returning null on half the regression suite," Devon replied, pulling his chair closer to the terminal.',
      '"Users will feel the speed tonight; they will never notice a rounding shift in the fourth decimal place."',
      '"They will notice the rollback pager at two in the morning—run the full suite or leave the baseline weights pinned."',
    ].join('\n\n'),
  },
];

export const SAMPLE_OFFLINE_BENCHMARK_JSONL = [
  JSON.stringify({
    task_id: 'bench-en-code-001',
    mode: 'mode_b_code',
    language: 'Python',
    model_id: 'gemma3-12b-en-code-int4',
    tier: 'local_rtx5070_12b',
    prompt: 'Write a Python binary search function with English docstring.',
    response:
      'Binary search halves the sorted interval on each iteration.\n\n```python\ndef binary_search(nums: list[int], target: int) -> int:\n    """Return index of target in sorted nums, or -1 if absent."""\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n```',
    latency_ms: 412,
    tokens_per_sec: 118.4,
  }),
  JSON.stringify({
    task_id: 'bench-en-code-002',
    mode: 'mode_a_english',
    language: 'English',
    model_id: 'gemma3-12b-en-code-int4',
    tier: 'local_rtx5070_12b',
    prompt: 'Summarize why monolingual English tokenizers save VRAM.',
    response:
      'Removing unused multilingual tokens shrinks both the input embedding table and the final language modeling head, freeing gigabytes of VRAM for deeper layers and longer context windows.',
    latency_ms: 285,
    tokens_per_sec: 121.7,
  }),
  JSON.stringify({
    task_id: 'bench-en-code-003',
    mode: 'mode_b_code',
    language: 'TypeScript/JavaScript',
    model_id: 'gemma3-12b-en-code-int4',
    tier: 'local_rtx5070_12b',
    prompt: 'Write a TypeScript clamp helper function.',
    response:
      'Voici une fonction clamp en TypeScript: 日本語コメント\n```ts\nexport const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));\n```',
    latency_ms: 340,
    tokens_per_sec: 112.0,
  }),
].join('\n');

export const SEED_EXPERIMENT_PROFILES: ExperimentComparisonProfile[] = [
  {
    id: 'exp-base-12b-bf16',
    name: 'Baseline 12B Multilingual (BF16)',
    tag: 'Unpruned 256K Vocab',
    vocabSize: 256000,
    peakRamGb: 26.8,
    fits20GbCap: false,
    tokensPerSec: 64.2,
    passCount: 24,
    totalTasks: 30,
    passRatePct: 80.0,
    wilsonLowerPct: Number(((wilsonInterval(24, 30).lo ?? 0) * 100).toFixed(1)),
    englishLeakRatePct: 4.8,
    quantization: 'BF16 Full',
    rigLabel: 'Exceeds 20G Pool',
  },
  {
    id: 'exp-spec-12b-qlora-rtx5070',
    name: 'English+Code 12B QLoRA (49K Vocab)',
    tag: 'Mode C · 70/30 Code/Eng',
    vocabSize: 49152,
    peakRamGb: 11.1,
    fits20GbCap: true,
    tokensPerSec: 118.4,
    passCount: 28,
    totalTasks: 30,
    passRatePct: 93.3,
    wilsonLowerPct: Number(((wilsonInterval(28, 30).lo ?? 0) * 100).toFixed(1)),
    englishLeakRatePct: 0.0,
    quantization: 'INT4 AWQ + FP8 KV',
    rigLabel: 'RTX 5070 12G VRAM',
  },
  {
    id: 'exp-spec-12b-m5-mlx',
    name: 'English+Code 12B MLX (49K Vocab)',
    tag: 'Mode C · Unified 32G',
    vocabSize: 49152,
    peakRamGb: 15.6,
    fits20GbCap: true,
    tokensPerSec: 78.6,
    passCount: 27,
    totalTasks: 30,
    passRatePct: 90.0,
    wilsonLowerPct: Number(((wilsonInterval(27, 30).lo ?? 0) * 100).toFixed(1)),
    englishLeakRatePct: 0.0,
    quantization: 'MLX 4-bit Group 64',
    rigLabel: 'Apple M5 32G Unified',
  },
  {
    id: 'exp-spec-4b-draft-hp',
    name: 'English+Code 4B Specialist (32K Vocab)',
    tag: 'Mode B · Fast Draft',
    vocabSize: 32768,
    peakRamGb: 6.4,
    fits20GbCap: true,
    tokensPerSec: 154.0,
    passCount: 25,
    totalTasks: 30,
    passRatePct: 83.3,
    wilsonLowerPct: Number(((wilsonInterval(25, 30).lo ?? 0) * 100).toFixed(1)),
    englishLeakRatePct: 0.0,
    quantization: 'Q4_K_M / LUT-4',
    rigLabel: 'RTX 5070 / M5 / HP Slim',
  },
];

export function scoreEvalArenaResponse(input: {
  endpointKind: EvalEndpointKind;
  endpointLabel: string;
  modelId: string;
  tier: string;
  mode: SpecializationMode;
  language: SupportedCodeLanguage | 'English';
  taskTag: string;
  prompt: string;
  response: string;
  latencyMs: number;
  tokensPerSec?: number;
  taskId?: string;
  createdAt?: string;
}): EvalArenaRunRecord {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const audit = auditSpecializationSample({
    mode: input.mode,
    taskTag: input.taskTag,
    language: input.language,
    prompt: input.prompt,
    response: input.response,
  });

  const nonEmpty = input.response.trim().length >= 24;
  const englishOnlyPassed =
    audit.nonEnglishMatches.length === 0 &&
    !audit.violations.some((v) => /non-english|multilingual|foreign|translation/i.test(v));
  const codeStructurePassed = !audit.violations.some((v) => /code|fence|syntax/i.test(v));
  const failureReasons = [...audit.violations];
  if (!nonEmpty) {
    failureReasons.push('Response too short (< 24 chars) to verify.');
  }
  const verifiedPass = nonEmpty && audit.passed;

  const estimatedTokens = Math.max(1, audit.estimatedTokens);
  const safeLatency = Math.max(1, Math.round(input.latencyMs));
  const tokensPerSec =
    input.tokensPerSec !== undefined && Number.isFinite(input.tokensPerSec)
      ? Number(Math.max(0, input.tokensPerSec).toFixed(1))
      : Number(((estimatedTokens / safeLatency) * 1000).toFixed(1));

  const digest = sha256HexSync(
    `${input.modelId}|${input.prompt}|${input.response}|${createdAt}`
  );

  return {
    runId: `eval-${digest.slice(0, 8)}`,
    endpointKind: input.endpointKind,
    endpointLabel: input.endpointLabel,
    modelId: input.modelId,
    tier: input.tier,
    mode: input.mode,
    language: input.language,
    taskTag: input.taskTag,
    prompt: input.prompt,
    response: input.response,
    latencyMs: safeLatency,
    tokensPerSec,
    englishOnlyPassed,
    codeStructurePassed,
    verifiedPass,
    failureReasons,
    estimatedTokens,
    createdAt,
    pushedToUaiWal: false,
    traceId: `tr-arena-${digest.slice(0, 12)}`,
    taskId: input.taskId?.trim() || `arena-${input.taskTag}-${digest.slice(12, 16)}`,
  };
}

export function parseOfflineBenchmarkJsonl(
  rawText: string,
  filename = 'benchmark_runs.jsonl'
): { runs: EvalArenaRunRecord[]; rejected: number; summary: string } {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const runs: EvalArenaRunRecord[] = [];
  let rejected = 0;

  for (const line of lines.slice(0, 100)) {
    try {
      const obj = JSON.parse(line) as Record<string, unknown>;
      const prompt = typeof obj.prompt === 'string' ? obj.prompt : '';
      const response = typeof obj.response === 'string' ? obj.response : '';
      if (!prompt || !response) {
        rejected++;
        continue;
      }
      const mode: SpecializationMode =
        obj.mode === 'mode_a_english' || obj.mode === 'mode_b_code' || obj.mode === 'mode_c_hybrid'
          ? obj.mode
          : 'mode_c_hybrid';
      const language =
        typeof obj.language === 'string' && obj.language.trim()
          ? (obj.language.trim() as SupportedCodeLanguage | 'English')
          : mode === 'mode_a_english'
          ? 'English'
          : 'Python';

      runs.push(
        scoreEvalArenaResponse({
          endpointKind: 'offline_jsonl',
          endpointLabel: `Offline JSONL (${filename})`,
          modelId: typeof obj.model_id === 'string' ? obj.model_id : 'imported-model',
          tier: typeof obj.tier === 'string' ? obj.tier : 'offline_benchmark',
          mode,
          language,
          taskTag: typeof obj.task_tag === 'string' ? obj.task_tag : 'offline_eval',
          prompt,
          response,
          latencyMs: typeof obj.latency_ms === 'number' ? obj.latency_ms : 320,
          tokensPerSec: typeof obj.tokens_per_sec === 'number' ? obj.tokens_per_sec : undefined,
          taskId: typeof obj.task_id === 'string' ? obj.task_id : undefined,
        })
      );
    } catch {
      rejected++;
    }
  }

  const passed = runs.filter((r) => r.verifiedPass).length;
  return {
    runs,
    rejected,
    summary: `Scored ${runs.length} offline JSONL benchmark rows from ${filename}: ${passed} passed, ${runs.length - passed} failed${rejected > 0 ? ` (${rejected} malformed lines skipped)` : ''}.`,
  };
}

export function buildUaiOutcomeFromArenaRun(run: EvalArenaRunRecord): OutcomeSubmission {
  return {
    trace_id: run.traceId,
    task_id: run.taskId,
    attempt_id: 0,
    tier: run.tier,
    model_id: run.modelId,
    verified: run.verifiedPass,
    verifier_event_seq: 1,
    engine_version: UAI_ENGINE_VERSION,
    config_version: `arena-${run.endpointKind}`,
    config_sha256: DEMO_CONFIG_SHA256,
    recorded_at: run.createdAt,
    notes: run.verifiedPass
      ? `Arena PASS (${run.endpointLabel} · ${run.tokensPerSec} tok/s · English+Code verified)`
      : `Arena FAIL (${run.failureReasons[0] ?? 'Verification gate failed'})`,
  };
}

export function compareExperiments(
  a: ExperimentComparisonProfile,
  b: ExperimentComparisonProfile
): {
  ramDeltaGb: number;
  tokSecDelta: number;
  wilsonDeltaPct: number;
  vocabReductionPct: number;
  paretoWinner: 'A' | 'B' | 'TIE';
  verdict: string;
} {
  const ramDeltaGb = Number((b.peakRamGb - a.peakRamGb).toFixed(2));
  const tokSecDelta = Number((b.tokensPerSec - a.tokensPerSec).toFixed(1));
  const wilsonDeltaPct = Number((b.wilsonLowerPct - a.wilsonLowerPct).toFixed(1));
  const vocabReductionPct =
    a.vocabSize > 0 ? Number((((a.vocabSize - b.vocabSize) / a.vocabSize) * 100).toFixed(1)) : 0;

  let scoreA = 0;
  let scoreB = 0;
  if (a.fits20GbCap && !b.fits20GbCap) scoreA += 2;
  if (b.fits20GbCap && !a.fits20GbCap) scoreB += 2;
  if (b.wilsonLowerPct > a.wilsonLowerPct) scoreB += 2;
  else if (a.wilsonLowerPct > b.wilsonLowerPct) scoreA += 2;
  if (b.tokensPerSec > a.tokensPerSec) scoreB += 1;
  else if (a.tokensPerSec > b.tokensPerSec) scoreA += 1;
  if (b.peakRamGb < a.peakRamGb) scoreB += 1;
  else if (a.peakRamGb < b.peakRamGb) scoreA += 1;
  if (b.englishLeakRatePct < a.englishLeakRatePct) scoreB += 1;
  else if (a.englishLeakRatePct < b.englishLeakRatePct) scoreA += 1;

  const paretoWinner: 'A' | 'B' | 'TIE' = scoreB > scoreA ? 'B' : scoreA > scoreB ? 'A' : 'TIE';
  const verdict =
    paretoWinner === 'B'
      ? `${b.name} dominates on the 20 GB-capped Pareto frontier (${ramDeltaGb <= 0 ? `${ramDeltaGb} GB RAM` : `+${ramDeltaGb} GB RAM`}, ${tokSecDelta >= 0 ? `+${tokSecDelta}` : tokSecDelta} tok/s, ${wilsonDeltaPct >= 0 ? `+${wilsonDeltaPct}` : wilsonDeltaPct}% Wilson CI).`
      : paretoWinner === 'A'
      ? `${a.name} remains stronger on combined 20 GB fit, accuracy lower bound, and throughput.`
      : 'Both configurations sit on the same Pareto trade-off frontier; pick based on latency vs VRAM priority.';

  return { ramDeltaGb, tokSecDelta, wilsonDeltaPct, vocabReductionPct, paretoWinner, verdict };
}
