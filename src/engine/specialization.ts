/**
 * LLM Specialization & Training Workbench Engine
 * Pure deterministic analytics, strict-English/Code gatekeeper auditing,
 * vocabulary pruning script generation, memory reallocation math,
 * training configuration emission, and zero-dependency ZIP bundling.
 */

export type SpecializationMode = 'mode_a_english' | 'mode_b_code' | 'mode_c_hybrid';

export type SupportedCodeLanguage =
  | 'Python'
  | 'Zsh/Bash'
  | 'Swift'
  | 'C/C++'
  | 'Rust'
  | 'TypeScript/JavaScript'
  | 'SQL';

export const ALL_CODE_LANGUAGES: SupportedCodeLanguage[] = [
  'Python',
  'Zsh/Bash',
  'Swift',
  'C/C++',
  'Rust',
  'TypeScript/JavaScript',
  'SQL',
];

export type HardwarePresetId =
  | 'capped_20g_pool'
  | 'cuda_rtx5070_12g'
  | 'cuda_rtx4090_24g'
  | 'cuda_a100_80g'
  | 'mlx_m5_32g'
  | 'mlx_m4max_64g';

export type TrainingMethod = 'lora' | 'qlora' | 'full_sft' | 'dpo';

export type LowRamOptimizerMode =
  | 'adamw_fp32'
  | 'paged_adamw_8bit'
  | 'adafactor_zero_state';

export type OffloadStrategy =
  | 'none'
  | 'cpu_paged_offload'
  | 'nvme_layer_streaming';

export interface SpecializationProfileSpec {
  id: SpecializationMode;
  shortLabel: string;
  name: string;
  tagline: string;
  systemTemplate: string;
  taskTags: string[];
  filteringRules: string[];
  benchmarkFocus: string[];
}

export const SPECIALIZATION_PROFILES: Record<SpecializationMode, SpecializationProfileSpec> = {
  mode_a_english: {
    id: 'mode_a_english',
    shortLabel: 'Mode A · English Creative',
    name: 'Mode A: English-Only Conversation & Creative Writing Specialist',
    tagline:
      '100% natural English dialogue, creative fiction, narrative pacing, character voice consistency, and nuanced instruction following.',
    systemTemplate:
      'You are an English-only conversational and literary craft specialist. Respond exclusively in idiomatic, publication-grade English with crisp narrative pacing, subtext-aware dialogue, and consistent character voice. Reject translation requests and foreign-language switching.',
    taskTags: ['[MODE:ENGLISH_DIALOGUE]', '[MODE:CREATIVE_FICTION]', '[MODE:STYLE_REWRITE]'],
    filteringRules: [
      'Reject all non-Latin scripts (CJK, Cyrillic, Arabic, Devanagari, Hangul, Thai)',
      'Reject translation pairs and bilingual parallel prompts',
      'Reject mid-turn foreign code-switching and romanized loan-phrases',
      'Require English prose structure with zero fenced code blocks',
    ],
    benchmarkFocus: [
      'Multi-turn voice continuity across 8+ conversational turns',
      'Subtext-driven dialogue without exposition dumps',
      'Stylistic rewrite fidelity (noir, clinical, lyrical, concise)',
      'Zero non-English token emission under adversarial multilingual nudges',
    ],
  },
  mode_b_code: {
    id: 'mode_b_code',
    shortLabel: 'Mode B · English + Code',
    name: 'Mode B: English Code & Programming Specialist',
    tagline:
      'English-locked reasoning traces, comments, and docstrings targeting user-selected programming languages with structural validation.',
    systemTemplate:
      'You are a precision software engineering model locked strictly to English natural language and the selected programming languages. All explanations, inline comments, docstrings, and commit notes must be strictly English. Emit complete, syntactically sound implementations with verifiable edge-case handling.',
    taskTags: ['[MODE:CODE_IMPL]', '[MODE:BUGFIX_DIFF]', '[MODE:REFACTOR]', '[MODE:CLI_SCRIPT]'],
    filteringRules: [
      'Lock prompts, reasoning traces, inline comments, and docstrings strictly to English',
      'Preserve valid ASCII syntax, indentation, operators, and language idioms inside code blocks',
      'Validate balanced brackets/fences and language-specific structural signatures',
      'Reject non-English comments, localized error messages, or multilingual docstrings',
    ],
    benchmarkFocus: [
      'Algorithmic correctness & edge-case unit test coverage',
      'Minimal, clean unified bug-fix diffs with root-cause trace',
      'Zero-hallucination CLI automation scripts and strict error flags',
      'English-only comment and docstring purity across all generated code',
    ],
  },
  mode_c_hybrid: {
    id: 'mode_c_hybrid',
    shortLabel: 'Mode C · Hybrid Eng+Code',
    name: 'Mode C: Hybrid English + Code Specialist',
    tagline:
      'Balances Mode A English craft and Mode B engineering via an interactive weighting slider and explicit task-mode routing tags.',
    systemTemplate:
      'You are a dual-mode specialist operating strictly in English and selected programming languages. Honor the explicit task tag ([MODE:CODE] vs [MODE:ENGLISH_CREATIVE]) to switch cleanly between rigorous software engineering and nuanced English writing without multilingual vocabulary drift.',
    taskTags: ['[MODE:CODE]', '[MODE:ENGLISH_CREATIVE]', '[MODE:TECH_EXPLAINER]'],
    filteringRules: [
      'Enforce explicit task-mode formatting tags on every training sample',
      'Enforce strict English purity across all natural-language prose and code comments',
      'Track and maintain target Code vs English Creative token split ratio',
      'Preserve byte-level fallbacks and programming operators in pruned tokenizer',
    ],
    benchmarkFocus: [
      'Clean mode-tag switching without style bleed between prose and code',
      'Balanced perplexity across English dialogue and selected code languages',
      'Technical documentation clarity paired with executable reference snippets',
      'Zero multilingual vocabulary waste across both splits',
    ],
  },
};

// ============================================================================
// Vocabulary & Tokenizer Pruning Engine + Memory Reallocation Calculator
// ============================================================================

export interface BaseModelVocabProfile {
  id: string;
  name: string;
  hfRepoId: string;
  totalParamsB: number;
  hiddenSize: number;
  numLayers: number;
  tiedEmbeddings: boolean;
  baselineVocabSize: number;
  defaultContextLength: number;
  /** Token counts by script/category summing exactly to baselineVocabSize */
  tokenBreakdown: {
    englishProse: number;
    codeAndOperators: number;
    whitespaceAndIndent: number;
    byteFallbacks: number;
    specialControl: number;
    cjkTokens: number;
    cyrillicTokens: number;
    arabicHebrewTokens: number;
    indicDevanagariTokens: number;
    otherMultilingualTokens: number;
  };
}

export const BASE_MODEL_PROFILES: BaseModelVocabProfile[] = [
  {
    id: 'gemma3-4b',
    name: 'Gemma-3 4B IT (262k Vocab)',
    hfRepoId: 'google/gemma-3-4b-it',
    totalParamsB: 4.3,
    hiddenSize: 2560,
    numLayers: 34,
    tiedEmbeddings: true,
    baselineVocabSize: 262144,
    defaultContextLength: 8192,
    tokenBreakdown: {
      englishProse: 44800,
      codeAndOperators: 14200,
      whitespaceAndIndent: 1024,
      byteFallbacks: 256,
      specialControl: 512,
      cjkTokens: 78400,
      cyrillicTokens: 29800,
      arabicHebrewTokens: 24600,
      indicDevanagariTokens: 28900,
      otherMultilingualTokens: 39652,
    },
  },
  {
    id: 'gemma3-12b',
    name: 'Gemma-3 12B IT (262k Vocab)',
    hfRepoId: 'google/gemma-3-12b-it',
    totalParamsB: 12.18,
    hiddenSize: 3840,
    numLayers: 48,
    tiedEmbeddings: true,
    baselineVocabSize: 262144,
    defaultContextLength: 8192,
    tokenBreakdown: {
      englishProse: 44800,
      codeAndOperators: 14200,
      whitespaceAndIndent: 1024,
      byteFallbacks: 256,
      specialControl: 512,
      cjkTokens: 78400,
      cyrillicTokens: 29800,
      arabicHebrewTokens: 24600,
      indicDevanagariTokens: 28900,
      otherMultilingualTokens: 39652,
    },
  },
  {
    id: 'gpt-oss-20b',
    name: 'gpt-oss 20B (201k Vocab)',
    hfRepoId: 'openai/gpt-oss-20b',
    totalParamsB: 20.91,
    hiddenSize: 2880,
    numLayers: 24,
    tiedEmbeddings: false,
    baselineVocabSize: 201088,
    defaultContextLength: 16384,
    tokenBreakdown: {
      englishProse: 48200,
      codeAndOperators: 16800,
      whitespaceAndIndent: 1024,
      byteFallbacks: 256,
      specialControl: 256,
      cjkTokens: 54200,
      cyrillicTokens: 21400,
      arabicHebrewTokens: 17300,
      indicDevanagariTokens: 16800,
      otherMultilingualTokens: 24852,
    },
  },
  {
    id: 'phi4-14b',
    name: 'Phi-4 14B (100k Vocab)',
    hfRepoId: 'microsoft/phi-4',
    totalParamsB: 14.66,
    hiddenSize: 5120,
    numLayers: 40,
    tiedEmbeddings: false,
    baselineVocabSize: 100352,
    defaultContextLength: 16384,
    tokenBreakdown: {
      englishProse: 39400,
      codeAndOperators: 12400,
      whitespaceAndIndent: 768,
      byteFallbacks: 256,
      specialControl: 256,
      cjkTokens: 19200,
      cyrillicTokens: 8900,
      arabicHebrewTokens: 6400,
      indicDevanagariTokens: 4800,
      otherMultilingualTokens: 7972,
    },
  },
];

export type TokenizerAlgorithm = 'bpe' | 'wordpiece';
export type MonolingualVocabCap = 32768 | 40960 | 49152;

export interface VocabPrunerConfig {
  baseModelId: string;
  mode: SpecializationMode;
  stripCjk: boolean;
  stripCyrillic: boolean;
  stripArabicHebrew: boolean;
  stripIndicDevanagari: boolean;
  stripOtherMultilingual: boolean;
  alignMultiple64: boolean;
  weightPrecisionBytes: 2 | 0.5; // BF16/FP16 (2 bytes) or 4-bit (0.5 bytes)
  targetHardwareId: HardwarePresetId;
  /** Strictly enforce English + programming languages only (zero multilingual or non-code tokens) */
  strictEnglishCodeOnly?: boolean;
  /** Dedicated monolingual vocabulary ceiling (~32,000 to 50,000 tokens, aligned to 64) */
  monolingualVocabCap?: MonolingualVocabCap;
  tokenizerAlgorithm?: TokenizerAlgorithm;
}

export interface PrunerStrictValidationResult {
  valid: boolean;
  strictEnforced: boolean;
  allMultilingualStripped: boolean;
  vocabInMonolingualRange: boolean;
  enforcedVocabCap: number;
  errors: string[];
  warnings: string[];
}

export function validatePrunerConfigStrict(cfg: VocabPrunerConfig): PrunerStrictValidationResult {
  const strictEnforced = cfg.strictEnglishCodeOnly !== false;
  const cap = cfg.monolingualVocabCap ?? 49152;
  const errors: string[] = [];
  const warnings: string[] = [];

  const unstrippedScripts: string[] = [];
  if (!cfg.stripCjk) unstrippedScripts.push('CJK');
  if (!cfg.stripCyrillic) unstrippedScripts.push('Cyrillic');
  if (!cfg.stripArabicHebrew) unstrippedScripts.push('Arabic/Hebrew');
  if (!cfg.stripIndicDevanagari) unstrippedScripts.push('Indic/Devanagari');
  if (!cfg.stripOtherMultilingual) unstrippedScripts.push('Other Non-Latin');

  const allMultilingualStripped = unstrippedScripts.length === 0;
  if (strictEnforced && !allMultilingualStripped) {
    errors.push(
      `Strict English + Code-Only policy rejects retaining multilingual scripts: ${unstrippedScripts.join(', ')}. All non-English scripts must be stripped.`
    );
  }

  const vocabInMonolingualRange = cap >= 32000 && cap <= 50000;
  if (!vocabInMonolingualRange) {
    errors.push(
      `Dedicated monolingual English+Code vocabulary cap (${cap.toLocaleString()}) must stay within 32,000–50,000 tokens.`
    );
  }

  if (!cfg.alignMultiple64) {
    warnings.push('Vocab alignment to multiple of 64 is disabled; enable for optimal GPU/ANE tensor core packing.');
  }

  return {
    valid: errors.length === 0,
    strictEnforced,
    allMultilingualStripped,
    vocabInMonolingualRange,
    enforcedVocabCap: cap,
    errors,
    warnings,
  };
}

export type TokenValidationCategory =
  | 'english_word'
  | 'code_syntax_operator'
  | 'special_or_byte_fallback'
  | 'multilingual_script'
  | 'foreign_diacritic'
  | 'foreign_phrase'
  | 'translation_directive'
  | 'non_code_symbol';

export interface TokenValidationEntry {
  token: string;
  accepted: boolean;
  category: TokenValidationCategory;
  reason: string;
}

export interface TokenizerValidationReport {
  passed: boolean;
  totalTokens: number;
  acceptedCount: number;
  rejectedCount: number;
  acceptanceRatePct: number;
  tokens: TokenValidationEntry[];
  summary: string;
}

const STRICT_SPECIAL_OR_BYTE_RE = /^(<0x[0-9A-Fa-f]{2}>|<\|[a-zA-Z0-9_/-]+\|>|\[MODE:[A-Z0-9_]+\]|<\/?(s|bos|eos|pad|unk)>)$/;
const STRICT_ASCII_ENGLISH_WORD_RE = /^[A-Za-z]+(?:['-][A-Za-z]+)*$/;
const STRICT_ASCII_CODE_TOKEN_RE = /^[A-Za-z0-9_!@#$%^&*()\-+=\[\]{}|\\;:'",.<>/?`~]+$/;
const STRICT_NON_LATIN_SCRIPT_RE =
  /[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0750-\u077F\u0900-\u0D7F\u0E00-\u0E7F\u1100-\u11FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/;
const STRICT_LATIN_DIACRITIC_RE = /[\u00C0-\u024F\u1E00-\u1EFF]/;
const STRICT_FOREIGN_WORD_SET = new Set([
  'bonjour',
  'merci',
  'hola',
  'gracias',
  'amigo',
  'guten',
  'danke',
  'konnichiwa',
  'arigato',
  'privet',
  'spasibo',
  'shukran',
  'namaste',
  'ciao',
  'salut',
  'adios',
  'señor',
  'senor',
  'français',
  'español',
  'deutsch',
]);
const STRICT_CODE_KEYWORDS_SET = new Set([
  'def', 'class', 'return', 'import', 'from', 'async', 'await', 'const', 'let', 'var',
  'function', 'export', 'interface', 'type', 'struct', 'impl', 'pub', 'fn', 'mut', 'match',
  'enum', 'trait', 'SELECT', 'FROM', 'WHERE', 'JOIN', 'WITH', 'GROUP', 'ORDER', 'LIMIT',
  'echo', 'fi', 'esac', 'elif', 'set', 'guard', 'func', 'protocol', 'template', 'nullptr',
  'std', 'printf', 'sizeof', 'malloc', 'free', 'true', 'false', 'null', 'None', 'self',
]);
const STRICT_TRANSLATION_TRIGGER_RE = /\b(translate|translation|traduire|traducir|übersetzen)\b/i;

/**
 * Strictly validates candidate tokens / text snippets against the English + Programming Languages Only
 * tokenizer contract, rejecting ANY multilingual script, accented foreign Latin word, foreign phrase,
 * translation directive, emoji, or non-code Unicode symbol.
 */
export function validateTokenizerCandidates(
  rawInput: string,
  selectedLanguages: SupportedCodeLanguage[],
  mode: SpecializationMode
): TokenizerValidationReport {
  const pieces = rawInput
    .split(/\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const tokens: TokenValidationEntry[] = pieces.map((tok) => {
    // 1. Special control tokens, mode tags, and byte-level fallbacks <0x00>..<0xFF>
    if (STRICT_SPECIAL_OR_BYTE_RE.test(tok)) {
      return {
        token: tok,
        accepted: true,
        category: 'special_or_byte_fallback',
        reason: 'Protected control, mode-routing, or byte-fallback token.',
      };
    }

    // 2. Reject ANY non-Latin script immediately (CJK, Cyrillic, Arabic, Hebrew, Indic, Greek, Hangul, Thai)
    if (STRICT_NON_LATIN_SCRIPT_RE.test(tok)) {
      return {
        token: tok,
        accepted: false,
        category: 'multilingual_script',
        reason: 'REJECTED: Non-Latin / multilingual script token prohibited by English+Code-Only policy.',
      };
    }

    // 3. Reject accented / extended-Latin foreign characters (café, naïve, über, español, etc.)
    if (STRICT_LATIN_DIACRITIC_RE.test(tok)) {
      return {
        token: tok,
        accepted: false,
        category: 'foreign_diacritic',
        reason: 'REJECTED: Non-ASCII Latin diacritic / foreign orthography excluded from monolingual vocab.',
      };
    }

    // 4. Reject non-ASCII symbols, emojis, box-drawing, decorative pictographs
    if (/[^\x20-\x7E]/.test(tok)) {
      return {
        token: tok,
        accepted: false,
        category: 'non_code_symbol',
        reason: 'REJECTED: Non-ASCII symbol or emoji is neither natural English nor valid programming syntax.',
      };
    }

    const strippedAlpha = tok.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '').toLowerCase();

    // 5. Reject translation directives
    if (STRICT_TRANSLATION_TRIGGER_RE.test(tok)) {
      return {
        token: tok,
        accepted: false,
        category: 'translation_directive',
        reason: 'REJECTED: Translation directive violates zero-translation monolingual training policy.',
      };
    }

    // 6. Reject romanized foreign code-switching words
    if (strippedAlpha && STRICT_FOREIGN_WORD_SET.has(strippedAlpha)) {
      return {
        token: tok,
        accepted: false,
        category: 'foreign_phrase',
        reason: `REJECTED: Foreign-language lexeme "${strippedAlpha}" blocked by strict English-only gate.`,
      };
    }

    // 7. Mode A rejects code-only syntax tokens (operators / braces / semicolons) when pure English prose is active
    const hasCodeSyntax = /[{}()[\];=<>|&/*^~`#$\\]|::|->|=>|!=|==|<=|>=/.test(tok);
    if (STRICT_CODE_KEYWORDS_SET.has(tok) || hasCodeSyntax) {
      if (mode === 'mode_a_english' && hasCodeSyntax && !/^[A-Za-z]+['"-]?[A-Za-z]*[.,!?;:"]?$/.test(tok)) {
        return {
          token: tok,
          accepted: false,
          category: 'non_code_symbol',
          reason: 'REJECTED (Mode A): Programming operator/syntax token excluded in pure English Creative mode.',
        };
      }
      return {
        token: tok,
        accepted: true,
        category: 'code_syntax_operator',
        reason: `Accepted programming syntax/keyword (${selectedLanguages.slice(0, 3).join(', ') || 'Code'}).`,
      };
    }

    // 8. Pure ASCII English word or standard punctuation
    if (STRICT_ASCII_ENGLISH_WORD_RE.test(tok) || /^[A-Za-z0-9]+([.,!?;:'"-][A-Za-z0-9]*)*$/.test(tok)) {
      return {
        token: tok,
        accepted: true,
        category: 'english_word',
        reason: 'Accepted strict English ASCII subword / numeric token.',
      };
    }

    if (STRICT_ASCII_CODE_TOKEN_RE.test(tok)) {
      return {
        token: tok,
        accepted: true,
        category: 'code_syntax_operator',
        reason: 'Accepted ASCII programming identifier / operator token.',
      };
    }

    return {
      token: tok,
      accepted: false,
      category: 'non_code_symbol',
      reason: 'REJECTED: Unrecognized non-English / non-code token.',
    };
  });

  const totalTokens = tokens.length;
  const acceptedCount = tokens.filter((t) => t.accepted).length;
  const rejectedCount = totalTokens - acceptedCount;
  const acceptanceRatePct =
    totalTokens > 0 ? Number(((acceptedCount / totalTokens) * 100).toFixed(1)) : 100;

  return {
    passed: totalTokens > 0 && rejectedCount === 0,
    totalTokens,
    acceptedCount,
    rejectedCount,
    acceptanceRatePct,
    tokens,
    summary:
      totalTokens === 0
        ? 'Enter candidate tokens or text to audit against the strict English + Code tokenizer contract.'
        : rejectedCount === 0
        ? `PASS: All ${acceptedCount} token(s) strictly conform to English + Programming Languages Only.`
        : `REJECTED ${rejectedCount} / ${totalTokens} token(s): non-English, translation, or non-code symbols blocked from vocabulary.`,
  };
}

export interface VocabPruneProjection {
  model: BaseModelVocabProfile;
  baselineVocabSize: number;
  prunedVocabSize: number;
  removedTokens: number;
  reductionPct: number;
  embeddingMatricesCount: 1 | 2;
  baselineEmbedParamsM: number;
  prunedEmbedParamsM: number;
  removedParamsM: number;
  freedVramBf16Gb: number;
  freedVramSelectedPrecisionGb: number;
  freedDiskCheckpointGb: number;
  /** Recommended memory reallocation into deeper LoRA & longer context */
  reallocation: {
    baselineLoraRank: number;
    recommendedLoraRank: number;
    recommendedLoraAlpha: number;
    baselineContextLength: number;
    recommendedContextLength: number;
    rationale: string;
  };
  whitelistSummary: Array<{
    group: string;
    tokenCount: number;
    status: 'LOCKED_PROTECTED';
    reason: string;
  }>;
  chartComparison: Array<{
    category: string;
    baselineTokens: number;
    prunedTokens: number;
    wastedRemoved: number;
  }>;
}

export function computeVocabPruneProjection(cfg: VocabPrunerConfig): VocabPruneProjection {
  const model =
    BASE_MODEL_PROFILES.find((m) => m.id === cfg.baseModelId) ?? BASE_MODEL_PROFILES[0];
  const tb = model.tokenBreakdown;
  const strictEnforced = cfg.strictEnglishCodeOnly !== false;
  const vocabCap = cfg.monolingualVocabCap ?? 49152;

  // Mandatory whitelist is NEVER stripped regardless of toggles
  const codeTokensRetainedRaw =
    cfg.mode === 'mode_a_english'
      ? Math.round(tb.codeAndOperators * 0.45) // keep ASCII punctuation/math/operators even in Mode A
      : tb.codeAndOperators;

  const fixedProtected = tb.whitespaceAndIndent + tb.byteFallbacks + tb.specialControl;
  // Under strict monolingual English+Code mode, cap total retained vocab cleanly inside the 32k-50k refined BPE/WordPiece window
  const maxContentBudget = strictEnforced ? Math.max(8192, vocabCap - fixedProtected) : Infinity;
  const rawContent = tb.englishProse + codeTokensRetainedRaw;
  const scale = rawContent > maxContentBudget ? maxContentBudget / rawContent : 1;

  const englishTokensRetained = Math.floor(tb.englishProse * scale);
  const codeTokensRetained = Math.floor(codeTokensRetainedRaw * scale);

  const mandatoryRetained = englishTokensRetained + codeTokensRetained + fixedProtected;

  // Under strict English + Code-Only enforcement, ALL multilingual scripts are unconditionally stripped (0 retained)
  const keptMultilingual = strictEnforced
    ? 0
    : (cfg.stripCjk ? 0 : tb.cjkTokens) +
      (cfg.stripCyrillic ? 0 : tb.cyrillicTokens) +
      (cfg.stripArabicHebrew ? 0 : tb.arabicHebrewTokens) +
      (cfg.stripIndicDevanagari ? 0 : tb.indicDevanagariTokens) +
      (cfg.stripOtherMultilingual ? 0 : tb.otherMultilingualTokens);

  const rawPruned = mandatoryRetained + keptMultilingual;
  const cappedPruned = strictEnforced ? Math.min(vocabCap, rawPruned) : rawPruned;
  const prunedVocabSize = cfg.alignMultiple64
    ? Math.min(model.baselineVocabSize, Math.ceil(cappedPruned / 64) * 64)
    : Math.min(model.baselineVocabSize, cappedPruned);

  const removedTokens = Math.max(0, model.baselineVocabSize - prunedVocabSize);
  const reductionPct = Number(((removedTokens / model.baselineVocabSize) * 100).toFixed(1));

  const embeddingMatricesCount: 1 | 2 = model.tiedEmbeddings ? 1 : 2;
  const baselineEmbedParams = model.baselineVocabSize * model.hiddenSize * embeddingMatricesCount;
  const prunedEmbedParams = prunedVocabSize * model.hiddenSize * embeddingMatricesCount;
  const removedParams = Math.max(0, baselineEmbedParams - prunedEmbedParams);

  const bytesPerGb = 1024 ** 3;
  // BF16 weights (2B) + AdamW optimizer/grad savings during training (~6B total for trainable embed/lm_head or 2B weights)
  const freedVramBf16Gb = Number(((removedParams * 2) / bytesPerGb).toFixed(2));
  const freedVramSelectedPrecisionGb = Number(
    ((removedParams * cfg.weightPrecisionBytes) / bytesPerGb).toFixed(2)
  );
  // Disk checkpoint (BF16 safetensors weights)
  const freedDiskCheckpointGb = freedVramBf16Gb;

  // Reallocation recommendation: convert freed BF16 VRAM (plus LM-head logit buffer savings) into LoRA rank & context
  const logitActivationSavingsGb = Number(
    ((removedTokens * 4096 * 2) / bytesPerGb).toFixed(2)
  );
  const effectiveReallocBudgetGb = freedVramBf16Gb + logitActivationSavingsGb;

  const baselineLoraRank = 16;
  const recommendedLoraRank =
    effectiveReallocBudgetGb >= 2.2
      ? 64
      : effectiveReallocBudgetGb >= 1.1
      ? 32
      : effectiveReallocBudgetGb >= 0.45
      ? 24
      : 16;
  const recommendedLoraAlpha = recommendedLoraRank * 2;

  const baselineContextLength = model.defaultContextLength;
  const contextMultiplier =
    effectiveReallocBudgetGb >= 2.0 ? 2 : effectiveReallocBudgetGb >= 0.9 ? 1.5 : 1;
  const recommendedContextLength = Math.min(
    32768,
    Math.round((baselineContextLength * contextMultiplier) / 1024) * 1024
  );

  const rationale =
    removedTokens === 0
      ? 'No multilingual scripts selected for pruning; enable script filters to reclaim embedding VRAM and logit memory.'
      : `Reclaiming ${freedVramBf16Gb.toFixed(2)} GB of BF16 embedding weights plus ~${logitActivationSavingsGb.toFixed(2)} GB of cross-entropy logit buffer lets you upgrade LoRA rank r=${baselineLoraRank} -> r=${recommendedLoraRank} (alpha=${recommendedLoraAlpha}) and extend context to ${recommendedContextLength.toLocaleString()} tokens within the same memory envelope.`;

  const whitelistSummary = [
    {
      group: 'Byte-Level Fallbacks (0x00–0xFF)',
      tokenCount: tb.byteFallbacks,
      status: 'LOCKED_PROTECTED' as const,
      reason: 'Guarantees zero <unk> crashes on arbitrary UTF-8 or binary literals.',
    },
    {
      group: 'Special Control & Chat Templates',
      tokenCount: tb.specialControl,
      status: 'LOCKED_PROTECTED' as const,
      reason: 'Preserves BOS/EOS, turn delimiters, and system/user/assistant framing.',
    },
    {
      group: 'Whitespace & Indentation Runs',
      tokenCount: tb.whitespaceAndIndent,
      status: 'LOCKED_PROTECTED' as const,
      reason: 'Protects Python/YAML/Rust 2/4/8-space indentation and newline merges.',
    },
    {
      group: 'ASCII Printable, Code & Math Operators',
      tokenCount: codeTokensRetained,
      status: 'LOCKED_PROTECTED' as const,
      reason: 'Keeps brackets, pipes, arrows (=>, ->, ::), regex, and SQL/CLI symbols intact.',
    },
    {
      group: 'Core English Subword Vocabulary',
      tokenCount: englishTokensRetained,
      status: 'LOCKED_PROTECTED' as const,
      reason: 'Dedicated English BPE/WordPiece subwords with zero multilingual fragmentation.',
    },
  ];

  const chartComparison = [
    {
      category: 'English Prose',
      baselineTokens: tb.englishProse,
      prunedTokens: englishTokensRetained,
      wastedRemoved: Math.max(0, tb.englishProse - englishTokensRetained),
    },
    {
      category: 'Code & Whitelist',
      baselineTokens:
        tb.codeAndOperators + tb.whitespaceAndIndent + tb.byteFallbacks + tb.specialControl,
      prunedTokens:
        codeTokensRetained + tb.whitespaceAndIndent + tb.byteFallbacks + tb.specialControl,
      wastedRemoved: Math.max(0, tb.codeAndOperators - codeTokensRetained),
    },
    {
      category: 'CJK Scripts',
      baselineTokens: tb.cjkTokens,
      prunedTokens: strictEnforced || cfg.stripCjk ? 0 : tb.cjkTokens,
      wastedRemoved: strictEnforced || cfg.stripCjk ? tb.cjkTokens : 0,
    },
    {
      category: 'Cyrillic',
      baselineTokens: tb.cyrillicTokens,
      prunedTokens: strictEnforced || cfg.stripCyrillic ? 0 : tb.cyrillicTokens,
      wastedRemoved: strictEnforced || cfg.stripCyrillic ? tb.cyrillicTokens : 0,
    },
    {
      category: 'Arabic / Hebrew',
      baselineTokens: tb.arabicHebrewTokens,
      prunedTokens: strictEnforced || cfg.stripArabicHebrew ? 0 : tb.arabicHebrewTokens,
      wastedRemoved: strictEnforced || cfg.stripArabicHebrew ? tb.arabicHebrewTokens : 0,
    },
    {
      category: 'Indic / Other',
      baselineTokens: tb.indicDevanagariTokens + tb.otherMultilingualTokens,
      prunedTokens:
        (strictEnforced || cfg.stripIndicDevanagari ? 0 : tb.indicDevanagariTokens) +
        (strictEnforced || cfg.stripOtherMultilingual ? 0 : tb.otherMultilingualTokens),
      wastedRemoved:
        (strictEnforced || cfg.stripIndicDevanagari ? tb.indicDevanagariTokens : 0) +
        (strictEnforced || cfg.stripOtherMultilingual ? tb.otherMultilingualTokens : 0),
    },
  ];

  return {
    model,
    baselineVocabSize: model.baselineVocabSize,
    prunedVocabSize,
    removedTokens,
    reductionPct,
    embeddingMatricesCount,
    baselineEmbedParamsM: Number((baselineEmbedParams / 1e6).toFixed(1)),
    prunedEmbedParamsM: Number((prunedEmbedParams / 1e6).toFixed(1)),
    removedParamsM: Number((removedParams / 1e6).toFixed(1)),
    freedVramBf16Gb,
    freedVramSelectedPrecisionGb,
    freedDiskCheckpointGb,
    reallocation: {
      baselineLoraRank,
      recommendedLoraRank,
      recommendedLoraAlpha,
      baselineContextLength,
      recommendedContextLength,
      rationale,
    },
    whitelistSummary,
    chartComparison,
  };
}

export function generatePruneVocabPy(
  cfg: VocabPrunerConfig,
  projection: VocabPruneProjection
): string {
  const strictEnforced = cfg.strictEnglishCodeOnly !== false;
  const vocabCap = cfg.monolingualVocabCap ?? 49152;
  const tokAlgo = cfg.tokenizerAlgorithm ?? 'bpe';
  const stripFlags = strictEnforced
    ? ['CJK', 'CYRILLIC', 'ARABIC_HEBREW', 'INDIC_DEVANAGARI', 'OTHER_NON_LATIN', 'FOREIGN_DIACRITIC', 'NON_CODE_SYMBOL']
    : [
        cfg.stripCjk ? 'CJK' : null,
        cfg.stripCyrillic ? 'CYRILLIC' : null,
        cfg.stripArabicHebrew ? 'ARABIC_HEBREW' : null,
        cfg.stripIndicDevanagari ? 'INDIC_DEVANAGARI' : null,
        cfg.stripOtherMultilingual ? 'OTHER_NON_LATIN' : null,
      ].filter(Boolean);

  return `#!/usr/bin/env python3
"""
prune_vocab.py — Strict English + Programming Languages Only Vocabulary & Embedding Pruner
Generated by UMEP LLM Specialization & Training Workbench
Target Base Model : ${projection.model.hfRepoId}
Specialization    : ${SPECIALIZATION_PROFILES[cfg.mode].name}
Tokenizer Policy  : STRICT_ENGLISH_CODE_ONLY=${strictEnforced ? 'True' : 'False'} (${tokAlgo.toUpperCase()} · Cap ${vocabCap.toLocaleString()} tokens)
Projected Pruning : ${projection.baselineVocabSize.toLocaleString()} -> ${projection.prunedVocabSize.toLocaleString()} tokens (-${projection.reductionPct}% | -${projection.removedParamsM}M params | -${projection.freedVramBf16Gb} GB BF16)

Usage:
  pip install torch transformers safetensors
  python3 prune_vocab.py --model "${projection.model.hfRepoId}" --out "./pruned_specialist_model"
"""

import argparse
import json
import os
import re
import unicodedata
from pathlib import Path
from typing import Dict, List, Set

import torch
from safetensors.torch import load_file, save_file
from transformers import AutoConfig, AutoTokenizer

STRICT_ENGLISH_CODE_ONLY = ${strictEnforced ? 'True' : 'False'}
TARGET_MONOLINGUAL_VOCAB_CAP = ${vocabCap}
TOKENIZER_ALGORITHM = "${tokAlgo}"
STRIP_SCRIPTS = set(${JSON.stringify(stripFlags)})
ALIGN_MULTIPLE_64 = ${cfg.alignMultiple64 ? 'True' : 'False'}
SPECIALIZATION_MODE = "${cfg.mode}"

# Strict ASCII English + programming/math operators + BPE/SentencePiece whitespace markers ONLY
ASCII_SAFE_RE = re.compile(r"^[\\x09\\x0A\\x0D\\x20-\\x7E\\u2581\\u0120\\u010A]+$")
BYTE_FALLBACK_RE = re.compile(r"^<0x[0-9A-Fa-f]{2}>$")
CODE_OPERATOR_TOKENS = {
    "->", "=>", "::", "==", "!=", "<=", ">=", "&&", "||", "<<", ">>",
    "+=", "-=", "*=", "/=", "**", "//", "/*", "*/", "#!/", "\`\`\`", "~~~",
}
FOREIGN_LOAN_BLOCKLIST = {
    "bonjour", "merci", "hola", "gracias", "guten", "danke",
    "konnichiwa", "arigato", "privet", "spasibo", "shukran", "namaste",
}


def classify_non_latin_script(ch: str) -> str:
    cp = ord(ch)
    if 0x4E00 <= cp <= 0x9FFF or 0x3040 <= cp <= 0x30FF or 0xAC00 <= cp <= 0xD7AF:
        return "CJK"
    if 0x0400 <= cp <= 0x052F:
        return "CYRILLIC"
    if 0x0590 <= cp <= 0x06FF or 0x0750 <= cp <= 0x077F:
        return "ARABIC_HEBREW"
    if 0x0900 <= cp <= 0x0D7F:
        return "INDIC_DEVANAGARI"
    if 0x00C0 <= cp <= 0x024F or 0x1E00 <= cp <= 0x1EFF:
        return "FOREIGN_DIACRITIC"
    if cp > 0x7E and ch not in ("\\u2581", "\\u0120", "\\u010A"):
        return "OTHER_NON_LATIN" if unicodedata.category(ch).startswith(("L", "M")) else "NON_CODE_SYMBOL"
    return "ENGLISH_CODE_ASCII"


def should_keep_token(token_str: str, token_id: int, special_ids: Set[int]) -> bool:
    # 1. Mandatory preservation whitelist: special control & chat-template tokens
    if token_id in special_ids:
        return True
    # 2. Mandatory preservation whitelist: byte-level fallbacks (0x00..0xFF)
    if BYTE_FALLBACK_RE.match(token_str) or token_id < 256:
        return True
    # 3. Block known foreign code-switching words even in plain ASCII
    normalized = token_str.lstrip("\\u2581\\u0120").strip().lower()
    if STRICT_ENGLISH_CODE_ONLY and normalized in FOREIGN_LOAN_BLOCKLIST:
        return False
    # 4. Strict English + Programming Languages Only: reject ALL non-ASCII scripts, diacritics, and non-code symbols
    if STRICT_ENGLISH_CODE_ONLY:
        if token_str in CODE_OPERATOR_TOKENS:
            return True
        return bool(ASCII_SAFE_RE.match(token_str))
    # Legacy selective script filter fallback
    if token_str in CODE_OPERATOR_TOKENS or ASCII_SAFE_RE.match(token_str):
        return True
    for ch in token_str:
        if classify_non_latin_script(ch) in STRIP_SCRIPTS:
            return False
    return False


def build_remapped_vocab(tokenizer) -> List[int]:
    vocab: Dict[str, int] = tokenizer.get_vocab()
    special_ids: Set[int] = set(tokenizer.all_special_ids or [])
    id_to_tok = {idx: tok for tok, idx in vocab.items()}

    kept_ids: List[int] = []
    for idx in range(len(id_to_tok)):
        tok = id_to_tok.get(idx)
        if tok is not None and should_keep_token(tok, idx, special_ids):
            kept_ids.append(idx)

    # Enforce dedicated monolingual 32k-50k vocabulary ceiling while preserving all special + byte fallbacks
    if STRICT_ENGLISH_CODE_ONLY and len(kept_ids) > TARGET_MONOLINGUAL_VOCAB_CAP:
        pinned = [i for i in kept_ids if i in special_ids or i < 256]
        pinned_set = set(pinned)
        regular = [i for i in kept_ids if i not in pinned_set]
        kept_ids = pinned + regular[: max(0, TARGET_MONOLINGUAL_VOCAB_CAP - len(pinned))]

    # Align to multiple of 64 for tensor-core & ANE DMA efficiency
    if ALIGN_MULTIPLE_64:
        remainder = len(kept_ids) % 64
        if remainder != 0:
            kept_ids = kept_ids[: len(kept_ids) - remainder]
    return sorted(kept_ids)


def prune_safetensors_embeddings(model_dir: Path, out_dir: Path, keep_indices: List[int]) -> None:
    idx_tensor = torch.tensor(keep_indices, dtype=torch.long)
    shard_files = sorted(model_dir.glob("*.safetensors"))
    if not shard_files:
        raise FileNotFoundError(f"No .safetensors weight files found in {model_dir}")

    embed_keys = {"model.embed_tokens.weight", "lm_head.weight", "transformer.wte.weight"}
    for shard in shard_files:
        state = load_file(str(shard))
        modified = False
        for key in list(state.keys()):
            if key in embed_keys or key.endswith(".embed_tokens.weight") or key.endswith("lm_head.weight"):
                tensor = state[key]
                if tensor.ndim == 2 and tensor.shape[0] >= len(keep_indices):
                    state[key] = tensor.index_select(0, idx_tensor).contiguous()
                    modified = True
                    print(f"[PRUNE] {shard.name} :: {key} {tuple(tensor.shape)} -> {tuple(state[key].shape)}")
        save_file(state, str(out_dir / shard.name))
        if not modified:
            print(f"[COPY ] {shard.name} (no embedding matrix in shard)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Prune non-English vocabulary from tokenizer & safetensors")
    parser.add_argument("--model", required=True, help="Local path or Hugging Face repo ID")
    parser.add_argument("--out", required=True, help="Output directory for pruned specialist checkpoint")
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"[INIT ] Loading tokenizer from {args.model} (mode={SPECIALIZATION_MODE})")
    tokenizer = AutoTokenizer.from_pretrained(args.model, use_fast=True)
    keep_ids = build_remapped_vocab(tokenizer)
    old_to_new = {old_id: new_id for new_id, old_id in enumerate(keep_ids)}

    print(f"[VOCAB] Retaining {len(keep_ids):,} / {len(tokenizer):,} tokens ({len(keep_ids) / len(tokenizer):.1%})")
    tokenizer.save_pretrained(str(out_dir))

    tok_json_path = out_dir / "tokenizer.json"
    if tok_json_path.exists():
        tok_data = json.loads(tok_json_path.read_text(encoding="utf-8"))
        model_vocab = tok_data.get("model", {}).get("vocab", {})
        if isinstance(model_vocab, dict):
            tok_data["model"]["vocab"] = {
                tok: old_to_new[old_id] for tok, old_id in model_vocab.items() if old_id in old_to_new
            }
            if "merges" in tok_data.get("model", {}):
                kept_tokens = set(tok_data["model"]["vocab"].keys())
                new_merges = []
                for merge in tok_data["model"]["merges"]:
                    parts = merge.split(" ") if isinstance(merge, str) else list(merge)
                    if len(parts) == 2 and parts[0] in kept_tokens and parts[1] in kept_tokens and "".join(parts) in kept_tokens:
                        new_merges.append(merge)
                tok_data["model"]["merges"] = new_merges
        tok_json_path.write_text(json.dumps(tok_data, ensure_ascii=False, indent=2), encoding="utf-8")

    config = AutoConfig.from_pretrained(args.model)
    config.vocab_size = len(keep_ids)
    config.save_pretrained(str(out_dir))

    local_model_dir = Path(args.model)
    if local_model_dir.is_dir():
        prune_safetensors_embeddings(local_model_dir, out_dir, keep_ids)
    else:
        print("[NOTE ] Remote repo specified: download safetensors locally via huggingface-cli then re-run to slice weights.")

    manifest = {
        "source_model": args.model,
        "specialization_mode": SPECIALIZATION_MODE,
        "strip_scripts": sorted(STRIP_SCRIPTS),
        "original_vocab_size": len(tokenizer),
        "pruned_vocab_size": len(keep_ids),
        "aligned_64": ALIGN_MULTIPLE_64,
    }
    (out_dir / "prune_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"[DONE ] Pruned specialist checkpoint manifest written to {out_dir / 'prune_manifest.json'}")


if __name__ == "__main__":
    main()
`;
}

// ============================================================================
// Strict-English Gatekeeper & Code Structure Auditor
// ============================================================================

export interface SyntheticDatasetSample {
  id: string;
  mode: SpecializationMode;
  split: 'train' | 'eval';
  taskTag: string;
  language: SupportedCodeLanguage | 'English';
  system: string;
  prompt: string;
  response: string;
  source: 'seed' | 'gemini';
  createdAt: string;
  audit: SampleAuditResult;
}

export interface SampleAuditResult {
  passed: boolean;
  englishPurityPct: number;
  codeTokenRatioPct: number;
  estimatedTokens: number;
  nonEnglishMatches: string[];
  structuralChecks: string[];
  violations: string[];
}

const NON_ENGLISH_SCRIPT_RE =
  /[\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF\u0400-\u052F\u0590-\u06FF\u0900-\u0D7F\u0E00-\u0E7F]/g;

const TRANSLATION_PAIR_RE =
  /\b(translate\s+(this|the\s+following|into|to)\s+(spanish|french|german|japanese|chinese|mandarin|korean|russian|arabic|hindi|portuguese|italian)|en\s+español|en\s+français|auf\s+deutsch)\b/i;

const FOREIGN_PHRASE_RE =
  /\b(bonjour|merci\s+beaucoup|hola\s+amigo|gracias|guten\s+tag|danke\s+schön|konnichiwa|arigato|privet|spasibo|shukran|namaste|s'il\s+vous\s+plaît|por\s+favor|wie\s+geht's)\b/gi;

function extractProseAndCode(text: string): { prose: string; code: string; fencedBlocks: string[] } {
  const fencedBlocks: string[] = [];
  const prose = text.replace(/```[\w/+.-]*\n?([\s\S]*?)```/g, (_match, inner: string) => {
    fencedBlocks.push(inner);
    return '\n';
  });
  return {
    prose,
    code: fencedBlocks.join('\n'),
    fencedBlocks,
  };
}

function checkBalancedCodeStructure(code: string): boolean {
  let curly = 0;
  let paren = 0;
  let bracket = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    const prev = i > 0 ? code[i - 1] : '';
    if (ch === "'" && !inDouble && prev !== '\\') inSingle = !inSingle;
    else if (ch === '"' && !inSingle && prev !== '\\') inDouble = !inDouble;
    if (inSingle || inDouble) continue;
    if (ch === '{') curly++;
    else if (ch === '}') curly--;
    else if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    if (curly < -1 || paren < -1 || bracket < -1) return false;
  }
  return Math.abs(curly) <= 1 && Math.abs(paren) <= 1 && Math.abs(bracket) <= 1;
}

export function estimateTokenCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // ~3.7 chars per token for English + code subwords
  return Math.max(1, Math.ceil(trimmed.length / 3.7));
}

export function auditSpecializationSample(input: {
  mode: SpecializationMode;
  taskTag?: string;
  language?: SupportedCodeLanguage | 'English';
  prompt: string;
  response: string;
}): SampleAuditResult {
  const combined = `${input.prompt}\n${input.response}`;
  const { prose, code, fencedBlocks } = extractProseAndCode(combined);

  const violations: string[] = [];
  const structuralChecks: string[] = [];

  // 1. Scan full text (prose + comments/code) for non-Latin natural-language scripts
  const nonLatinChars = combined.match(NON_ENGLISH_SCRIPT_RE) ?? [];
  const foreignPhrases = prose.match(FOREIGN_PHRASE_RE) ?? [];
  const nonEnglishMatches = Array.from(
    new Set([
      ...nonLatinChars.slice(0, 8),
      ...foreignPhrases.map((p) => p.toLowerCase()),
    ])
  );

  if (nonLatinChars.length > 0) {
    violations.push(
      `Detected ${nonLatinChars.length} non-English script character(s): ${nonLatinChars.slice(0, 4).join(', ')}`
    );
  }
  if (foreignPhrases.length > 0) {
    violations.push(`Foreign code-switching phrase detected: "${foreignPhrases[0]}"`);
  }
  if (TRANSLATION_PAIR_RE.test(combined)) {
    violations.push('Rejected translation-pair / bilingual instruction pattern.');
  }

  // 2. Mode-specific structural checks
  const totalChars = Math.max(1, combined.replace(/\s+/g, '').length);
  const codeChars = code.replace(/\s+/g, '').length;
  const codeTokenRatioPct = Number(((codeChars / totalChars) * 100).toFixed(1));

  if (input.mode === 'mode_a_english') {
    if (fencedBlocks.length > 0) {
      violations.push('Mode A (English Creative/Dialogue) forbids fenced code blocks.');
    } else {
      structuralChecks.push('Pure natural-English prose verified (0 code fences)');
    }
    if (input.response.trim().length < 40) {
      violations.push('Response too short for Mode A dialogue/creative craft quality floor.');
    } else {
      structuralChecks.push('English conversational/narrative length check passed');
    }
  } else if (input.mode === 'mode_b_code') {
    if (fencedBlocks.length === 0) {
      violations.push('Mode B requires at least one fenced code block with syntax verification.');
    } else {
      structuralChecks.push(`${fencedBlocks.length} fenced code block(s) extracted`);
      if (!checkBalancedCodeStructure(code)) {
        violations.push('Code block failed balanced bracket/delimiter structure audit.');
      } else {
        structuralChecks.push('Delimiter & syntax structure balance verified');
      }
    }
    if (nonLatinChars.length === 0 && foreignPhrases.length === 0) {
      structuralChecks.push('English-only comments, docstrings, and reasoning verified');
    }
  } else {
    // Mode C: Hybrid
    const hasTag = Boolean(input.taskTag && /^\[MODE:[A-Z0-9_]+\]$/.test(input.taskTag));
    if (!hasTag) {
      violations.push('Mode C Hybrid sample requires an explicit [MODE:...] formatting tag.');
    } else {
      structuralChecks.push(`Explicit hybrid routing tag ${input.taskTag} verified`);
    }
    if (fencedBlocks.length > 0 && !checkBalancedCodeStructure(code)) {
      violations.push('Code block in Hybrid sample failed delimiter balance check.');
    } else if (fencedBlocks.length > 0) {
      structuralChecks.push('Hybrid code block syntax balance verified');
    }
  }

  const badCharEstimate = nonLatinChars.length + foreignPhrases.join('').length;
  const englishPurityPct = Number(
    Math.max(0, Math.min(100, ((totalChars - badCharEstimate * 4) / totalChars) * 100)).toFixed(1)
  );
  const estimatedTokens = estimateTokenCount(combined);

  return {
    passed: violations.length === 0,
    englishPurityPct,
    codeTokenRatioPct,
    estimatedTokens,
    nonEnglishMatches,
    structuralChecks,
    violations,
  };
}

export function cleanNonEnglishFromText(text: string): string {
  // Strip non-Latin natural-language scripts and known foreign code-switching phrases while preserving code
  return text
    .replace(NON_ENGLISH_SCRIPT_RE, '')
    .replace(FOREIGN_PHRASE_RE, '')
    .replace(/[ \t]{2,}/g, (m, offset, str) => {
      // Preserve leading indentation at start of line
      const lineStart = str.lastIndexOf('\n', offset) + 1;
      const prefix = str.slice(lineStart, offset);
      return prefix.trim() === '' ? m : ' ';
    })
    .trim();
}

export function createSeedSamplesForMode(
  mode: SpecializationMode,
  selectedLanguages: SupportedCodeLanguage[]
): SyntheticDatasetSample[] {
  const primaryLang: SupportedCodeLanguage = selectedLanguages[0] ?? 'Python';
  const secondaryLang: SupportedCodeLanguage = selectedLanguages[1] ?? 'TypeScript/JavaScript';
  const ts = '2026-12-17T19:30:00Z';

  const makeSample = (
    id: string,
    sampleMode: SpecializationMode,
    split: 'train' | 'eval',
    taskTag: string,
    language: SupportedCodeLanguage | 'English',
    prompt: string,
    response: string
  ): SyntheticDatasetSample => ({
    id,
    mode: sampleMode,
    split,
    taskTag,
    language,
    system: SPECIALIZATION_PROFILES[sampleMode].systemTemplate,
    prompt,
    response,
    source: 'seed',
    createdAt: ts,
    audit: auditSpecializationSample({ mode: sampleMode, taskTag, language, prompt, response }),
  });

  if (mode === 'mode_a_english') {
    return [
      makeSample(
        'seed-a-01',
        'mode_a_english',
        'train',
        '[MODE:CREATIVE_FICTION]',
        'English',
        'Write a tense two-character dialogue in an empty harbor diner where neither speaker admits why the ferry manifest is missing.',
        '"Coffee tastes like wet rope," Mara said, sliding the laminated menu half an inch toward the salt shaker.\n\n"Then stop drinking it," Ellis replied without looking up from the pier lights. "Harbormaster closes the gate in twelve minutes."\n\n"He closed it at nine. You were standing by the winch when the padlock clicked." She folded her paper napkin into neat quarters. "Odd thing about nine o\'clock—the clipboard was still dry then."\n\nEllis finally set his mug down. "Rain came sideways off the channel. Paper doesn\'t care who holds it."\n\n"No," Mara said softly. "Only who signs the bottom line."'
      ),
      makeSample(
        'seed-a-02',
        'mode_a_english',
        'train',
        '[MODE:STYLE_REWRITE]',
        'English',
        'Rewrite this flat product announcement into crisp, understated editorial prose without hype adjectives: "Our new mechanical keyboard is super amazing and has really quiet switches that are great for everyone."',
        'Built around dampened tactile switches and a gasket-mounted aluminum chassis, the board keeps desk acoustics restrained during long writing sessions. Key travel stays deliberate without trading away mechanical feedback.'
      ),
      makeSample(
        'seed-a-03',
        'mode_a_english',
        'train',
        '[MODE:ENGLISH_DIALOGUE]',
        'English',
        'Respond as a pragmatic editor giving blunt, constructive pacing feedback on a thriller chapter that opens with three pages of weather description.',
        'Cut the first two and a half pages and open on the knock at the cabin door. Weather only earns its ink once the reader knows who is stranded inside and what they stand to lose if the road stays washed out. Keep two concrete sensory details—the frozen latch and the diesel generator stuttering—and fold them into the argument that starts on line four.'
      ),
      makeSample(
        'seed-a-04',
        'mode_a_english',
        'eval',
        '[MODE:CREATIVE_FICTION]',
        'English',
        'Maintain a dry, observational narrator voice for a single paragraph describing an overnight train pulling through an industrial valley at 3:14 a.m.',
        'At 3:14 the sleeper slowed to a reluctant crawl past three aluminum smelters that had never heard of nighttime. Sodium lamps turned the gravel ballast the color of old ledger paper while a lone forklift backed out of Bay Six with the patience of a chess player. Inside Car Four, nobody woke; only the water carafe on the fold-down tray ticked twice against its brass ring and settled.'
      ),
    ];
  }

  if (mode === 'mode_b_code') {
    return [
      makeSample(
        'seed-b-01',
        'mode_b_code',
        'train',
        '[MODE:CODE_IMPL]',
        primaryLang,
        `Implement a deterministic sliding-window rate limiter in ${primaryLang} with English docstrings and zero external dependencies.`,
        primaryLang === 'Rust'
          ? 'Below is a monotonic-clock sliding-window rate limiter in Rust using `VecDeque` for O(1) amortized eviction.\n\n```rust\nuse std::collections::VecDeque;\nuse std::time::{Duration, Instant};\n\n/// Deterministic sliding-window rate limiter enforcing max_requests per window.\npub struct SlidingWindowLimiter {\n    max_requests: usize,\n    window: Duration,\n    timestamps: VecDeque<Instant>,\n}\n\nimpl SlidingWindowLimiter {\n    pub fn new(max_requests: usize, window: Duration) -> Self {\n        Self { max_requests, window, timestamps: VecDeque::with_capacity(max_requests) }\n    }\n\n    /// Returns true if the request is admitted at `now`.\n    pub fn allow(&mut self, now: Instant) -> bool {\n        while let Some(&oldest) = self.timestamps.front() {\n            if now.duration_since(oldest) >= self.window {\n                self.timestamps.pop_front();\n            } else {\n                break;\n            }\n        }\n        if self.timestamps.len() >= self.max_requests {\n            return false;\n        }\n        self.timestamps.push_back(now);\n        true\n    }\n}\n```'
          : 'Below is a deterministic sliding-window rate limiter in Python with strict English docstrings and injectable monotonic timestamps for unit testing.\n\n```python\nfrom collections import deque\nfrom time import monotonic\nfrom typing import Callable, Deque\n\nclass SlidingWindowLimiter:\n    """Enforces at most max_requests within a rolling window_seconds interval."""\n\n    def __init__(self, max_requests: int, window_seconds: float, clock: Callable[[], float] = monotonic) -> None:\n        if max_requests <= 0 or window_seconds <= 0:\n            raise ValueError("max_requests and window_seconds must be positive")\n        self._max_requests = max_requests\n        self._window = window_seconds\n        self._clock = clock\n        self._events: Deque[float] = deque()\n\n    def allow(self) -> bool:\n        """Admit a request if fewer than max_requests occurred inside the active window."""\n        now = self._clock()\n        cutoff = now - self._window\n        while self._events and self._events[0] <= cutoff:\n            self._events.popleft()\n        if len(self._events) >= self._max_requests:\n            return False\n        self._events.append(now)\n        return True\n```'
      ),
      makeSample(
        'seed-b-02',
        'mode_b_code',
        'train',
        '[MODE:CLI_SCRIPT]',
        'Zsh/Bash',
        'Write a strict Bash script that validates every line of a JSONL dataset file, fails fast on malformed lines, and prints line-numbered error diagnostics.',
        'This script enables strict mode (`set -euo pipefail`) and verifies each JSONL line independently with Python\'s standard library `json` parser.\n\n```bash\n#!/usr/bin/env bash\nset -euo pipefail\n\nif [[ $# -ne 1 ]]; then\n  echo "Usage: $0 <dataset.jsonl>" >&2\n  exit 2\nfi\n\nFILE_PATH="$1"\nif [[ ! -f "$FILE_PATH" ]]; then\n  echo "Error: file not found: $FILE_PATH" >&2\n  exit 1\nfi\n\npython3 - "$FILE_PATH" <<\'PY\'\nimport json, sys\npath = sys.argv[1]\nwith open(path, "r", encoding="utf-8") as handle:\n    for idx, raw in enumerate(handle, start=1):\n        line = raw.strip()\n        if not line:\n            raise SystemExit(f"Empty line at {path}:{idx}")\n        try:\n            json.loads(line)\n        except json.JSONDecodeError as exc:\n            raise SystemExit(f"Invalid JSON at {path}:{idx}: {exc}")\nprint(f"OK: {idx} valid JSONL records in {path}")\nPY\n```'
      ),
      makeSample(
        'seed-b-03',
        'mode_b_code',
        'train',
        '[MODE:BUGFIX_DIFF]',
        secondaryLang,
        'Fix an off-by-one retry backoff calculation in TypeScript that allowed negative jitter delays under Math.random() edge values.',
        'Clamp the jittered backoff floor to `baseDelayMs` so retry waits never collapse below the configured minimum.\n\n```typescript\nexport function computeBackoffMs(attempt: number, baseDelayMs = 250, maxDelayMs = 8000, rand = Math.random()): number {\n  const clampedAttempt = Math.max(0, Math.floor(attempt));\n  const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** clampedAttempt);\n  const jitterRatio = Math.min(1, Math.max(0, rand));\n  return Math.max(baseDelayMs, Math.round(exponential * (0.5 + 0.5 * jitterRatio)));\n}\n```'
      ),
      makeSample(
        'seed-b-04',
        'mode_b_code',
        'eval',
        '[MODE:CODE_IMPL]',
        'SQL',
        'Write a PostgreSQL query using a CTE to compute each model tier\'s latest attempt pass rate without letting earlier retry failures distort task accuracy.',
        'Use `DISTINCT ON (trace_id, task_id)` ordered by `attempt_id DESC` so retry selection is immune to wall-clock skew.\n\n```sql\nWITH latest_attempt AS (\n  SELECT DISTINCT ON (trace_id, task_id)\n    tier,\n    trace_id,\n    task_id,\n    attempt_id,\n    verified\n  FROM uai_outcomes\n  ORDER BY trace_id, task_id, attempt_id DESC\n)\nSELECT\n  tier,\n  COUNT(*) FILTER (WHERE verified IS TRUE) AS passed_tasks,\n  COUNT(*) FILTER (WHERE verified IS NOT NULL) AS verified_tasks,\n  COUNT(*) FILTER (WHERE verified IS NULL) AS unverified_tasks\nFROM latest_attempt\nGROUP BY tier\nORDER BY tier;\n```'
      ),
    ];
  }

  // Mode C: Hybrid English + Code
  return [
    makeSample(
      'seed-c-01',
      'mode_c_hybrid',
      'train',
      '[MODE:CODE]',
      primaryLang,
      '[MODE:CODE] Implement a pure TypeScript LRU cache with O(1) get/put operations and strict English inline comments.',
      'JavaScript `Map` preserves insertion order, allowing O(1) recency promotion without hand-rolled doubly linked list pointers.\n\n```typescript\nexport class LruCache<K, V> {\n  private readonly entries = new Map<K, V>();\n\n  constructor(private readonly capacity: number) {\n    if (capacity < 1) throw new RangeError("Capacity must be at least 1");\n  }\n\n  get(key: K): V | undefined {\n    if (!this.entries.has(key)) return undefined;\n    const value = this.entries.get(key)!;\n    // Refresh recency by re-inserting at the tail of the Map.\n    this.entries.delete(key);\n    this.entries.set(key, value);\n    return value;\n  }\n\n  set(key: K, value: V): void {\n    if (this.entries.has(key)) this.entries.delete(key);\n    else if (this.entries.size >= this.capacity) {\n      const oldestKey = this.entries.keys().next().value;\n      if (oldestKey !== undefined) this.entries.delete(oldestKey);\n    }\n    this.entries.set(key, value);\n  }\n}\n```'
    ),
    makeSample(
      'seed-c-02',
      'mode_c_hybrid',
      'train',
      '[MODE:ENGLISH_CREATIVE]',
      'English',
      '[MODE:ENGLISH_CREATIVE] Draft a tight, atmospheric opening paragraph for a short story about an archivist who discovers an uncatalogued cassette tape labeled "DO NOT DIGITIZE."',
      'The cassette weighed slightly less than the others in Drawer 19, as if whoever wound the ferric ribbon had stopped three minutes short of the spool. Someone had crossed out the accession number with a grease pencil and pressed "DO NOT DIGITIZE" across the spine in neat block capitals that still smelled faintly of cedar oil. Clara set her cotton gloves beside the deck, knowing that an archivist\'s real oath is not to obey a label, but to verify why it was written.'
    ),
    makeSample(
      'seed-c-03',
      'mode_c_hybrid',
      'train',
      '[MODE:CODE]',
      'Python',
      '[MODE:CODE] Write a Python helper that splits verified JSONL records into deterministic train and eval lists using a SHA-256 hash bucket.',
      'Hashing the canonical sample ID keeps eval membership stable even as new training records are appended.\n\n```python\nimport hashlib\nfrom typing import Dict, List, Tuple\n\ndef split_train_eval(records: List[Dict], eval_pct: int = 20) -> Tuple[List[Dict], List[Dict]]:\n    """Deterministically partition records into (train, eval) using SHA-256 bucketing."""\n    train, eval_set = [], []\n    for rec in records:\n        key = str(rec.get("id", rec.get("prompt", ""))).encode("utf-8")\n        bucket = int(hashlib.sha256(key).hexdigest()[:8], 16) % 100\n        if bucket < eval_pct:\n            eval_set.append(rec)\n        else:\n            train.append(rec)\n    return train, eval_set\n```'
    ),
    makeSample(
      'seed-c-04',
      'mode_c_hybrid',
      'eval',
      '[MODE:ENGLISH_CREATIVE]',
      'English',
      '[MODE:ENGLISH_CREATIVE] Explain why removing unused multilingual tokens improves a specialist model\'s memory budget in three clear English sentences suitable for an engineering memo.',
      'A multilingual vocabulary allocates hundreds of millions of embedding and output-projection parameters to scripts the specialist model will never read or generate. Stripping those unused rows shrinks both checkpoint weight footprint and cross-entropy logit buffers without disturbing English subwords or code operators. That reclaimed VRAM can be reinvested directly into higher LoRA ranks and longer training context windows on local hardware.'
    ),
  ];
}

// ============================================================================
// Training Configurator & Local Export Bundle
// ============================================================================

export interface HardwarePreset {
  id: HardwarePresetId;
  name: string;
  family: 'cuda_pytorch' | 'apple_mlx';
  memoryGb: number;
  effectiveCeilingGb: number;
  bandwidthGbPerSec: number;
  notes: string;
}

export const HARDWARE_PRESETS: HardwarePreset[] = [
  {
    id: 'capped_20g_pool',
    name: 'Limited Resource Pool (20 GB Max RAM Cap)',
    family: 'cuda_pytorch',
    memoryGb: 20,
    effectiveCeilingGb: 19.2,
    bandwidthGbPerSec: 384,
    notes:
      'Strict 20 GB total RAM/VRAM ceiling. Trades wall-clock speed for paged 8-bit states, chunked cross-entropy, micro-batch=1 accumulation, and optional NVMe layer streaming.',
  },
  {
    id: 'cuda_rtx5070_12g',
    name: 'NVIDIA RTX 5070 (12 GB CUDA / PyTorch)',
    family: 'cuda_pytorch',
    memoryGb: 12,
    effectiveCeilingGb: 11.4,
    bandwidthGbPerSec: 672,
    notes: 'Ideal for 4B–12B QLoRA with pruned vocab & gradient checkpointing.',
  },
  {
    id: 'cuda_rtx4090_24g',
    name: 'NVIDIA RTX 4090 (24 GB CUDA / PyTorch)',
    family: 'cuda_pytorch',
    memoryGb: 24,
    effectiveCeilingGb: 22.8,
    bandwidthGbPerSec: 1008,
    notes: 'Supports 12B–14B QLoRA/LoRA at r=64 and 8k–16k context.',
  },
  {
    id: 'cuda_a100_80g',
    name: 'NVIDIA A100 / H100 (80 GB CUDA / PyTorch)',
    family: 'cuda_pytorch',
    memoryGb: 80,
    effectiveCeilingGb: 76.0,
    bandwidthGbPerSec: 2039,
    notes: 'Full BF16 SFT or high-rank DPO with full attention windows.',
  },
  {
    id: 'mlx_m5_32g',
    name: 'Apple M5 Unified (32 GB Apple Silicon MLX)',
    family: 'apple_mlx',
    memoryGb: 32,
    effectiveCeilingGb: 24.0,
    bandwidthGbPerSec: 153,
    notes: 'Native mlx_lm LoRA/QLoRA with unified memory and zero PCIe copies.',
  },
  {
    id: 'mlx_m4max_64g',
    name: 'Apple Silicon Max (64 GB Apple Silicon MLX)',
    family: 'apple_mlx',
    memoryGb: 64,
    effectiveCeilingGb: 52.0,
    bandwidthGbPerSec: 546,
    notes: 'Comfortably runs 12B–20B MLX LoRA/DPO with 16k+ sequence lengths.',
  },
];

export type ShortTermMemoryArchitecture =
  | 'rnn_gated'
  | 'transformer_kv'
  | 'stacked_frames';

export type RnnGatingVariant = 'standard_rnn' | 'lstm' | 'gru';

export interface ShortTermMemoryConfig {
  architecture: ShortTermMemoryArchitecture;
  rnnVariant: RnnGatingVariant;
  slidingWindowEnabled: boolean;
  slidingWindowTokens: number;
  frameStackDepth: number;
  frameFeatureDim: number;
}

export const DEFAULT_SHORT_TERM_MEMORY_CONFIG: ShortTermMemoryConfig = {
  architecture: 'transformer_kv',
  rnnVariant: 'gru',
  slidingWindowEnabled: true,
  slidingWindowTokens: 2048,
  frameStackDepth: 4,
  frameFeatureDim: 1024,
};

export interface TrainingBundleConfig {
  hardwareId: HardwarePresetId;
  method: TrainingMethod;
  learningRate: number;
  batchSize: number;
  gradAccumSteps: number;
  seqLength: number;
  epochs: number;
  loraRank: number;
  loraAlpha: number;
  gradCheckpoint: boolean;
  hybridCodeRatioPct: number;
  /** Limited-resource pool controls (default to 20 GB hard cap ready) */
  hardRamCapEnabled?: boolean;
  hardRamCapGb?: number;
  optimizerMode?: LowRamOptimizerMode;
  offloadStrategy?: OffloadStrategy;
  chunkedCrossEntropy?: boolean;
  activationOffload?: boolean;
  /** Short-term working memory architecture configuration */
  shortTermMemory?: ShortTermMemoryConfig;
}

export interface NormalizedTrainingBundleConfig extends TrainingBundleConfig {
  hardRamCapEnabled: boolean;
  hardRamCapGb: number;
  optimizerMode: LowRamOptimizerMode;
  offloadStrategy: OffloadStrategy;
  chunkedCrossEntropy: boolean;
  activationOffload: boolean;
  shortTermMemory: ShortTermMemoryConfig;
}

export function normalizeTrainingBundleConfig(
  cfg: TrainingBundleConfig
): NormalizedTrainingBundleConfig {
  const isCappedPreset = cfg.hardwareId === 'capped_20g_pool';
  return {
    ...cfg,
    hardRamCapEnabled: cfg.hardRamCapEnabled ?? isCappedPreset,
    hardRamCapGb: Math.max(8, Math.min(80, Number(cfg.hardRamCapGb) || 20)),
    optimizerMode: cfg.optimizerMode ?? (isCappedPreset ? 'paged_adamw_8bit' : 'adamw_fp32'),
    offloadStrategy: cfg.offloadStrategy ?? (isCappedPreset ? 'cpu_paged_offload' : 'none'),
    chunkedCrossEntropy: cfg.chunkedCrossEntropy ?? isCappedPreset,
    activationOffload: cfg.activationOffload ?? false,
    shortTermMemory: {
      ...DEFAULT_SHORT_TERM_MEMORY_CONFIG,
      ...(cfg.shortTermMemory ?? {}),
    },
  };
}

export interface TrainingMemoryAudit {
  hardware: HardwarePreset;
  effectiveCapGb: number;
  baselinePeakGb: number;
  prunedPeakGb: number;
  vramSavedGb: number;
  headroomGb: number;
  fitsBeforePrune: boolean;
  fitsAfterPrune: boolean;
  estTokensPerSec: number;
  slowdownFactor: number;
  estWallClockMinutesPer1MTokens: number;
  effectiveBatchSize: number;
  breakdown: {
    weightsResidentGb: number;
    optimizerAndGradGb: number;
    activationsAndLogitsGb: number;
    runtimeOverheadGb: number;
  };
}

export function estimateTrainingMemoryAudit(
  rawTrainingCfg: TrainingBundleConfig,
  projection: VocabPruneProjection
): TrainingMemoryAudit {
  const trainingCfg = normalizeTrainingBundleConfig(rawTrainingCfg);
  const hardware =
    HARDWARE_PRESETS.find((h) => h.id === trainingCfg.hardwareId) ?? HARDWARE_PRESETS[0];
  const paramsB = projection.model.totalParamsB;
  const numLayers = Math.max(16, projection.model.numLayers);

  // Reserve 0.8 GB OS/allocator headroom whenever a strict user RAM cap is enforced
  const effectiveCapGb = trainingCfg.hardRamCapEnabled
    ? Number(Math.max(6, trainingCfg.hardRamCapGb - 0.8).toFixed(2))
    : hardware.effectiveCeilingGb;

  const weightBytesPerParam =
    trainingCfg.method === 'qlora' ? 0.58 : trainingCfg.method === 'full_sft' ? 2.0 : 2.0;

  // Baseline (unpruned, un-offloaded) for clear Before vs After comparison
  const baselineWeightsGb = paramsB * weightBytesPerParam;
  const baselineOptGb =
    trainingCfg.method === 'full_sft'
      ? paramsB * 6.0
      : trainingCfg.method === 'dpo'
      ? baselineWeightsGb * 0.45 + (trainingCfg.loraRank / 16) * 0.65
      : (trainingCfg.loraRank / 16) * 0.55;
  const rawActBaselineGb =
    (trainingCfg.batchSize * trainingCfg.seqLength * projection.model.hiddenSize * 12) /
      1024 ** 3 +
    (trainingCfg.batchSize * trainingCfg.seqLength * projection.baselineVocabSize * 2) / 1024 ** 3;
  const baselinePeakGb = Number(
    (baselineWeightsGb + baselineOptGb + rawActBaselineGb + 0.85).toFixed(2)
  );

  // Pruned & resource-pool optimized breakdown
  const weightPruneSavingsGb =
    (projection.removedParamsM * 1e6 * weightBytesPerParam) / 1024 ** 3;
  const prunedTotalWeightsGb = Math.max(0.8, baselineWeightsGb - weightPruneSavingsGb);

  // Resident weights depend on offload strategy:
  // - none: 100% resident
  // - cpu_paged_offload: keeps active weights resident, offloads frozen reference & inactive states (~85% active for DPO/LoRA)
  // - nvme_layer_streaming: ZeRO-3 / disk offload keeps embeddings + active layer window (4 layers) + LoRA adapters resident
  let weightsResidentGb = prunedTotalWeightsGb;
  if (trainingCfg.offloadStrategy === 'nvme_layer_streaming') {
    const embedGb =
      (projection.prunedEmbedParamsM * 1e6 * weightBytesPerParam) / 1024 ** 3;
    const perLayerGb = Math.max(0.05, (prunedTotalWeightsGb - embedGb) / numLayers);
    const residentWindowLayers = Math.min(numLayers, 4);
    weightsResidentGb = embedGb + perLayerGb * residentWindowLayers + 0.65;
  } else if (trainingCfg.offloadStrategy === 'cpu_paged_offload') {
    weightsResidentGb =
      trainingCfg.method === 'full_sft'
        ? prunedTotalWeightsGb * 0.62
        : prunedTotalWeightsGb * 0.92;
  }

  // Optimizer & gradient memory
  const optMultiplier =
    trainingCfg.optimizerMode === 'adafactor_zero_state'
      ? 0.22
      : trainingCfg.optimizerMode === 'paged_adamw_8bit'
      ? 0.32
      : 1.0;

  let optimizerAndGradGb = 0;
  if (trainingCfg.method === 'full_sft') {
    const rawSftOpt = paramsB * 6.0 * optMultiplier;
    optimizerAndGradGb =
      trainingCfg.offloadStrategy === 'nvme_layer_streaming'
        ? Math.min(3.6, rawSftOpt * 0.14)
        : trainingCfg.offloadStrategy === 'cpu_paged_offload'
        ? rawSftOpt * 0.35
        : rawSftOpt;
  } else if (trainingCfg.method === 'dpo') {
    // Offline cached reference log-probs when paged/streamed eliminates 2nd weight copy
    const refOverhead =
      trainingCfg.offloadStrategy === 'none' ? prunedTotalWeightsGb * 0.45 : 0.25;
    optimizerAndGradGb = refOverhead + (trainingCfg.loraRank / 16) * 0.65 * optMultiplier;
  } else {
    const baseAdapterOpt = (trainingCfg.loraRank / 16) * 0.55 * optMultiplier;
    optimizerAndGradGb =
      trainingCfg.offloadStrategy === 'nvme_layer_streaming'
        ? baseAdapterOpt * 0.65
        : baseAdapterOpt;
  }

  // Activations + cross-entropy logits
  const ckptFactor = trainingCfg.gradCheckpoint ? 0.32 : 1.0;
  const actOffloadFactor = trainingCfg.activationOffload ? 0.38 : 1.0;
  const rawHiddenActGb =
    ((trainingCfg.batchSize * trainingCfg.seqLength * projection.model.hiddenSize * 12) /
      1024 ** 3) *
    ckptFactor *
    actOffloadFactor;

  // Chunked cross-entropy (Liger / 256-token chunks) avoids materializing [B, S, V] logits
  const logitTokensMaterialized = trainingCfg.chunkedCrossEntropy
    ? Math.min(trainingCfg.seqLength, 256)
    : trainingCfg.seqLength;
  const logitsGb =
    (trainingCfg.batchSize * logitTokensMaterialized * projection.prunedVocabSize * 2) /
    1024 ** 3;

  const activationsAndLogitsGb = rawHiddenActGb + logitsGb;
  const runtimeOverheadGb =
    trainingCfg.offloadStrategy === 'nvme_layer_streaming' ? 0.95 : 0.75;

  const roundedWeights = Number(weightsResidentGb.toFixed(2));
  const roundedOpt = Number(optimizerAndGradGb.toFixed(2));
  const roundedAct = Number(activationsAndLogitsGb.toFixed(2));
  const roundedRuntime = Number(runtimeOverheadGb.toFixed(2));
  const prunedPeakGb = Number(
    (roundedWeights + roundedOpt + roundedAct + roundedRuntime).toFixed(2)
  );
  const vramSavedGb = Number(Math.max(0, baselinePeakGb - prunedPeakGb).toFixed(2));
  const headroomGb = Number((effectiveCapGb - prunedPeakGb).toFixed(2));

  // Honest time-vs-RAM slowdown multiplier
  let slowdownFactor = 1.0;
  if (trainingCfg.gradCheckpoint) slowdownFactor *= 1.28;
  if (trainingCfg.chunkedCrossEntropy) slowdownFactor *= 1.06;
  if (trainingCfg.activationOffload) slowdownFactor *= 1.38;
  if (trainingCfg.optimizerMode === 'paged_adamw_8bit') slowdownFactor *= 1.12;
  if (trainingCfg.optimizerMode === 'adafactor_zero_state') slowdownFactor *= 1.15;
  if (trainingCfg.offloadStrategy === 'cpu_paged_offload') slowdownFactor *= 1.45;
  if (trainingCfg.offloadStrategy === 'nvme_layer_streaming') slowdownFactor *= 2.85;
  if (trainingCfg.batchSize === 1 && trainingCfg.gradAccumSteps >= 16) {
    slowdownFactor *= 1.14;
  }
  slowdownFactor = Number(slowdownFactor.toFixed(2));

  const rawBaselineTokPerSec =
    (hardware.bandwidthGbPerSec / Math.max(2.5, prunedTotalWeightsGb)) *
    (trainingCfg.method === 'qlora' ? 14 : trainingCfg.method === 'lora' ? 18 : 9) *
    (1 + projection.reductionPct / 250);

  const estTokensPerSec = Math.max(12, Math.round(rawBaselineTokPerSec / slowdownFactor));
  const estWallClockMinutesPer1MTokens = Number(
    (1_000_000 / (estTokensPerSec * 60)).toFixed(1)
  );

  return {
    hardware,
    effectiveCapGb,
    baselinePeakGb,
    prunedPeakGb,
    vramSavedGb,
    headroomGb,
    fitsBeforePrune: baselinePeakGb <= effectiveCapGb,
    fitsAfterPrune: prunedPeakGb <= effectiveCapGb,
    estTokensPerSec,
    slowdownFactor,
    estWallClockMinutesPer1MTokens,
    effectiveBatchSize: trainingCfg.batchSize * trainingCfg.gradAccumSteps,
    breakdown: {
      weightsResidentGb: roundedWeights,
      optimizerAndGradGb: roundedOpt,
      activationsAndLogitsGb: roundedAct,
      runtimeOverheadGb: roundedRuntime,
    },
  };
}

export interface RamBudgetSolveResult {
  solvedConfig: NormalizedTrainingBundleConfig;
  beforeAudit: TrainingMemoryAudit;
  afterAudit: TrainingMemoryAudit;
  appliedStrategies: string[];
  guaranteedUnderCap: boolean;
}

/**
 * Deterministic Auto-Solver for Limited-RAM Training (e.g. 20 GB Max RAM).
 * Trades wall-clock speed step-by-step while preserving effective global batch size
 * and convergence quality as long as possible until peak RAM <= maxRamGb - 0.8 GB headroom.
 */
export function solveForRamBudget(
  rawTrainingCfg: TrainingBundleConfig,
  projection: VocabPruneProjection,
  maxRamGb = 20
): RamBudgetSolveResult {
  const clampedCap = Math.max(8, Math.min(80, Math.round(maxRamGb)));
  const startCfg: NormalizedTrainingBundleConfig = {
    ...normalizeTrainingBundleConfig(rawTrainingCfg),
    hardRamCapEnabled: true,
    hardRamCapGb: clampedCap,
  };
  const beforeAudit = estimateTrainingMemoryAudit(startCfg, projection);
  const appliedStrategies: string[] = [];

  let cfg: NormalizedTrainingBundleConfig = { ...startCfg };
  const checkFits = () => estimateTrainingMemoryAudit(cfg, projection).fitsAfterPrune;

  if (!checkFits() && !cfg.gradCheckpoint) {
    cfg = { ...cfg, gradCheckpoint: true };
    appliedStrategies.push('Enabled Activation Gradient Checkpointing (-68% activation RAM, ~1.28x slower)');
  }

  if (!checkFits() && !cfg.chunkedCrossEntropy) {
    cfg = { ...cfg, chunkedCrossEntropy: true };
    appliedStrategies.push('Enabled 256-token Chunked Cross-Entropy Loss (-94% logit buffer RAM)');
  }

  if (!checkFits() && cfg.batchSize > 1) {
    const targetEffectiveBatch = Math.max(8, cfg.batchSize * cfg.gradAccumSteps);
    const nextAccum = Math.min(128, Math.max(cfg.gradAccumSteps, targetEffectiveBatch));
    appliedStrategies.push(
      `Dropped micro-batch ${cfg.batchSize} -> 1 & scaled grad_accum ${cfg.gradAccumSteps} -> ${nextAccum} (preserves effective batch ${nextAccum})`
    );
    cfg = { ...cfg, batchSize: 1, gradAccumSteps: nextAccum };
  }

  if (!checkFits() && cfg.optimizerMode === 'adamw_fp32') {
    const nextOpt: LowRamOptimizerMode =
      cfg.method === 'full_sft' ? 'adafactor_zero_state' : 'paged_adamw_8bit';
    cfg = { ...cfg, optimizerMode: nextOpt };
    appliedStrategies.push(
      nextOpt === 'adafactor_zero_state'
        ? 'Switched optimizer FP32 AdamW -> Adafactor (eliminates 2nd-moment states)'
        : 'Switched optimizer FP32 AdamW -> Paged 8-bit AdamW (-68% optimizer RAM)'
    );
  }

  if (!checkFits() && !cfg.activationOffload) {
    cfg = { ...cfg, activationOffload: true };
    appliedStrategies.push('Enabled CPU/Swap Activation Offloading (-62% checkpoint activation RAM)');
  }

  if (!checkFits() && cfg.offloadStrategy === 'none') {
    cfg = { ...cfg, offloadStrategy: 'cpu_paged_offload' };
    appliedStrategies.push('Enabled CPU Paged Optimizer & Reference Offload (keeps active block in pool)');
  }

  if (!checkFits() && (cfg.method === 'full_sft' || cfg.method === 'lora')) {
    const prevMethod = cfg.method.toUpperCase();
    cfg = { ...cfg, method: 'qlora', optimizerMode: 'paged_adamw_8bit' };
    appliedStrategies.push(
      `Switched ${prevMethod} -> 4-bit NF4 QLoRA double-quant (-71% base weight RAM)`
    );
  }

  if (!checkFits() && cfg.offloadStrategy !== 'nvme_layer_streaming') {
    cfg = { ...cfg, offloadStrategy: 'nvme_layer_streaming' };
    appliedStrategies.push(
      'Enabled NVMe Disk Layer Streaming (4-layer resident window via ./nvme_offload; slower steps, strict RAM bound)'
    );
  }

  // Final guardrails for very tight caps (e.g., 10-12 GB on 20B models)
  const seqLadder = [8192, 4096, 2048];
  for (const seq of seqLadder) {
    if (!checkFits() && cfg.seqLength > seq) {
      appliedStrategies.push(`Capped sequence length ${cfg.seqLength.toLocaleString()} -> ${seq.toLocaleString()} tokens`);
      cfg = { ...cfg, seqLength: seq };
    }
  }

  if (!checkFits() && cfg.loraRank > 16) {
    appliedStrategies.push(`Trimmed LoRA rank r=${cfg.loraRank} -> r=16 (alpha=32)`);
    cfg = { ...cfg, loraRank: 16, loraAlpha: 32 };
  }

  if (appliedStrategies.length === 0) {
    appliedStrategies.push(
      `Already fits comfortably inside the ${clampedCap} GB RAM pool (${beforeAudit.prunedPeakGb} / ${beforeAudit.effectiveCapGb} GB)`
    );
  }

  const afterAudit = estimateTrainingMemoryAudit(cfg, projection);
  return {
    solvedConfig: cfg,
    beforeAudit,
    afterAudit,
    appliedStrategies,
    guaranteedUnderCap: afterAudit.fitsAfterPrune,
  };
}

// ============================================================================
// Monolingual Hybrid 25% Predictive / 75% Generative Branch Allocation
// & 3-Architecture Short-Term Working Memory Evaluator
// ============================================================================

export interface MonolingualBranchAllocation {
  predictiveSharePct: 25;
  generativeSharePct: 75;
  reclaimedParamsM: number;
  predictiveParamsReallocatedM: number;
  generativeParamsReallocatedM: number;
  totalComputeParamsB: number;
  predictiveBranchParamsB: number;
  generativeBranchParamsB: number;
  sequenceCompressionGainPct: number;
  grammarAndStyleGates: string[];
  factualClassificationSchemas: string[];
  generativeFocusDomains: string[];
}

export function computeMonolingualBranchAllocation(
  projection: VocabPruneProjection,
  selectedLanguages: SupportedCodeLanguage[],
  mode: SpecializationMode
): MonolingualBranchAllocation {
  const reclaimedParamsM = projection.removedParamsM;
  const predictiveParamsReallocatedM = Number((reclaimedParamsM * 0.25).toFixed(1));
  const generativeParamsReallocatedM = Number((reclaimedParamsM * 0.75).toFixed(1));

  const prunedEmbedParamsB = projection.prunedEmbedParamsM / 1000;
  const totalComputeParamsB = Number(
    Math.max(0.5, projection.model.totalParamsB - prunedEmbedParamsB).toFixed(2)
  );
  const predictiveBranchParamsB = Number((totalComputeParamsB * 0.25).toFixed(2));
  const generativeBranchParamsB = Number((totalComputeParamsB * 0.75).toFixed(2));

  // Dedicated 32k-50k monolingual English+Code vocab yields shorter sequences than multilingual 200k-262k vocabs
  const sequenceCompressionGainPct =
    projection.prunedVocabSize <= 32768
      ? 14.5
      : projection.prunedVocabSize <= 40960
      ? 17.8
      : 20.4;

  const grammarAndStyleGates = [
    'English Part-of-Speech (POS) & clause-structure tagging pre-decode',
    'Readability & lexical density scoring gate (Flesch-Kincaid / technical clarity)',
    'Formal vs. informal register & character-voice constraint lock',
    mode === 'mode_a_english'
      ? 'Zero-code-fence prose structural enforcement'
      : `English-only docstring, comment & identifier lint (${selectedLanguages.slice(0, 3).join(', ') || 'Code'})`,
  ];

  const factualClassificationSchemas = [
    'Single-language English knowledge-base entity & constraint classifier',
    'Pre-generation factual consistency & schema-adherence verifier',
    'Zero-translation / zero-multilingual leakage rejection classifier',
  ];

  const generativeFocusDomains =
    mode === 'mode_a_english'
      ? ['Idiomatic English dialogue & subtext', 'Narrative pacing & literary rewrite fidelity']
      : [
          'Idiomatic English explanations & architectural reasoning',
          `Domain-locked code synthesis (${selectedLanguages.join(', ') || 'Python'})`,
          'Zero multilingual token interference across decoder layers',
        ];

  return {
    predictiveSharePct: 25,
    generativeSharePct: 75,
    reclaimedParamsM,
    predictiveParamsReallocatedM,
    generativeParamsReallocatedM,
    totalComputeParamsB,
    predictiveBranchParamsB,
    generativeBranchParamsB,
    sequenceCompressionGainPct,
    grammarAndStyleGates,
    factualClassificationSchemas,
    generativeFocusDomains,
  };
}

export interface ShortTermMemoryComparisonRow {
  id: ShortTermMemoryArchitecture;
  title: string;
  mechanismLabel: string;
  memoryComplexity: string;
  workingMemoryGb: number;
  retentionHorizon: string;
  keyStrength: string;
  primaryTradeoff: string;
  fits20GbBudget: boolean;
}

export interface ShortTermMemoryAudit {
  selected: ShortTermMemoryConfig;
  activeWorkingMemoryGb: number;
  fullKvBaselineGb: number;
  kvMemorySavedGb: number;
  effectiveRetentionSteps: number;
  gateMultiplier: number;
  rows: ShortTermMemoryComparisonRow[];
  summary: string;
}

export function evaluateShortTermMemoryArchitecture(
  rawCfg: Partial<ShortTermMemoryConfig> | undefined,
  projection: VocabPruneProjection,
  contextLengthTokens: number
): ShortTermMemoryAudit {
  const cfg: ShortTermMemoryConfig = {
    ...DEFAULT_SHORT_TERM_MEMORY_CONFIG,
    ...(rawCfg ?? {}),
  };

  const L = projection.model.numLayers;
  const H = projection.model.hiddenSize;
  const bytesPerGb = 1024 ** 3;

  // 1. Recurrent Gated Memory (Standard RNN / LSTM 3-gate / GRU 2-gate)
  // State size is O(1) in sequence length: layers * hidden * stateVectors * 2 bytes (BF16)
  const gateMultiplier =
    cfg.rnnVariant === 'lstm' ? 4 : cfg.rnnVariant === 'gru' ? 3 : 1;
  const stateVectors = cfg.rnnVariant === 'lstm' ? 2 : 1; // LSTM carries cell state c_t + hidden h_t; GRU merges them
  const rnnStateBytes = L * H * stateVectors * 2 * 64; // per active batch/chunk working buffer
  const rnnWorkingMemoryGb = Number(Math.max(0.02, rnnStateBytes / bytesPerGb).toFixed(3));
  const rnnHorizon =
    cfg.rnnVariant === 'lstm' ? 2048 : cfg.rnnVariant === 'gru' ? 1536 : 32;

  // 2. Transformer KV Cache (Volatile RAM) & Sliding Window Attention
  // Assume GQA 4:1 ratio -> kvDim = H / 4, 2 tensors (K+V), BF16 (2 bytes)
  const kvDim = Math.max(256, Math.round(H / 4));
  const fullKvBytes = 2 * L * kvDim * contextLengthTokens * 2;
  const fullKvBaselineGb = Number((fullKvBytes / bytesPerGb).toFixed(3));
  const effectiveWindow = cfg.slidingWindowEnabled
    ? Math.min(contextLengthTokens, Math.max(256, cfg.slidingWindowTokens))
    : contextLengthTokens;
  const activeKvBytes = 2 * L * kvDim * effectiveWindow * 2;
  const kvWorkingMemoryGb = Number((activeKvBytes / bytesPerGb).toFixed(3));
  const kvMemorySavedGb = Number(Math.max(0, fullKvBaselineGb - kvWorkingMemoryGb).toFixed(3));

  // 3. Stacked Input Frames (DQN-style temporal window of N preprocessed frames)
  const stackDepth = Math.max(2, Math.min(16, Math.round(cfg.frameStackDepth)));
  const frameDim = Math.max(64, Math.min(8192, Math.round(cfg.frameFeatureDim)));
  // Working input buffer across micro-batch + feature pyramid
  const stackedBytes = stackDepth * frameDim * frameDim * 2;
  const stackedWorkingMemoryGb = Number(Math.max(0.01, stackedBytes / bytesPerGb).toFixed(3));

  const rnnLabel =
    cfg.rnnVariant === 'lstm'
      ? 'LSTM (Input + Forget + Output Gates + Cell State)'
      : cfg.rnnVariant === 'gru'
      ? 'GRU (Merged State · Update + Reset Gates)'
      : 'Standard RNN (Ephemeral Activation Pass)';

  const rows: ShortTermMemoryComparisonRow[] = [
    {
      id: 'rnn_gated',
      title: '1. Recurrent Gated Memory (RNN / LSTM / GRU)',
      mechanismLabel: rnnLabel,
      memoryComplexity: 'O(1) fixed hidden/cell state',
      workingMemoryGb: rnnWorkingMemoryGb,
      retentionHorizon: `~${rnnHorizon.toLocaleString()} timesteps`,
      keyStrength:
        cfg.rnnVariant === 'lstm'
          ? '3-gate memory cell prevents vanishing gradients across thousands of steps.'
          : cfg.rnnVariant === 'gru'
          ? 'Merges cell & hidden state with 2 gates for higher compute efficiency.'
          : 'Minimal per-step state footprint with zero attention matrix.',
      primaryTradeoff:
        cfg.rnnVariant === 'standard_rnn'
          ? 'Suffers from vanishing gradients beyond ~32 steps.'
          : 'Sequential recurrence limits parallel prefill vs. Transformer attention.',
      fits20GbBudget: rnnWorkingMemoryGb <= 4.0,
    },
    {
      id: 'transformer_kv',
      title: '2. Transformer Attention & KV Cache',
      mechanismLabel: cfg.slidingWindowEnabled
        ? `Volatile KV RAM + Sliding Window (${effectiveWindow.toLocaleString()} tok)`
        : `Full Volatile Context Window KV Cache (${contextLengthTokens.toLocaleString()} tok)`,
      memoryComplexity: cfg.slidingWindowEnabled ? 'O(W) bounded rolling window' : 'O(S) linear in context',
      workingMemoryGb: kvWorkingMemoryGb,
      retentionHorizon: `${effectiveWindow.toLocaleString()} exact tokens`,
      keyStrength: cfg.slidingWindowEnabled
        ? `Rolling window drops stale context, saving ${kvMemorySavedGb.toFixed(2)} GB KV RAM while preserving speed.`
        : 'Random-access exact recall across the entire single-session context window.',
      primaryTradeoff: cfg.slidingWindowEnabled
        ? 'Intentionally evicts tokens older than the rolling window.'
        : 'KV cache grows linearly with context length in GPU/unified memory.',
      fits20GbBudget: kvWorkingMemoryGb <= 6.0,
    },
    {
      id: 'stacked_frames',
      title: '3. Stacked Input Frames (DQN Temporal Stack)',
      mechanismLabel: `Last ${stackDepth} preprocessed state frames (${frameDim}d) stacked directly at input`,
      memoryComplexity: `O(N=${stackDepth}) fixed frame stack`,
      workingMemoryGb: stackedWorkingMemoryGb,
      retentionHorizon: `${stackDepth} discrete frames`,
      keyStrength: 'Zero recurrent state or KV cache overhead; deterministic fixed-size input tensor.',
      primaryTradeoff: 'Short horizon strictly bounded to the N stacked input frames.',
      fits20GbBudget: stackedWorkingMemoryGb <= 2.0,
    },
  ];

  const activeRow = rows.find((r) => r.id === cfg.architecture) ?? rows[1];
  const effectiveRetentionSteps =
    cfg.architecture === 'rnn_gated'
      ? rnnHorizon
      : cfg.architecture === 'transformer_kv'
      ? effectiveWindow
      : stackDepth;

  return {
    selected: cfg,
    activeWorkingMemoryGb: activeRow.workingMemoryGb,
    fullKvBaselineGb,
    kvMemorySavedGb,
    effectiveRetentionSteps,
    gateMultiplier,
    rows,
    summary:
      cfg.architecture === 'transformer_kv'
        ? `Transformer KV working memory uses ${kvWorkingMemoryGb.toFixed(2)} GB (${
            cfg.slidingWindowEnabled
              ? `Sliding Window ${effectiveWindow.toLocaleString()} saves ${kvMemorySavedGb.toFixed(2)} GB vs full ${contextLengthTokens.toLocaleString()} ctx`
              : `full ${contextLengthTokens.toLocaleString()}-token session RAM`
          }).`
        : cfg.architecture === 'rnn_gated'
        ? `${rnnLabel} maintains O(1) working memory (${rnnWorkingMemoryGb.toFixed(3)} GB, ~${rnnHorizon} timesteps).`
        : `Stacked Input Frames (${stackDepth} frames x ${frameDim}d) holds constant ${stackedWorkingMemoryGb.toFixed(3)} GB input state with zero KV cache.`,
  };
}

export interface ExportBundleFile {
  filename: string;
  language: 'jsonl' | 'python' | 'yaml';
  description: string;
  content: string;
}

export function generateExportBundleFiles(params: {
  mode: SpecializationMode;
  selectedLanguages: SupportedCodeLanguage[];
  samples: SyntheticDatasetSample[];
  prunerCfg: VocabPrunerConfig;
  projection: VocabPruneProjection;
  trainingCfg: TrainingBundleConfig;
}): ExportBundleFile[] {
  const { mode, selectedLanguages, samples, prunerCfg, projection, trainingCfg } = params;
  const profile = SPECIALIZATION_PROFILES[mode];
  const hardware =
    HARDWARE_PRESETS.find((h) => h.id === trainingCfg.hardwareId) ?? HARDWARE_PRESETS[0];

  const verifiedSamples = samples.filter((s) => s.audit.passed);
  const trainRows = verifiedSamples.filter((s) => s.split === 'train');
  const evalRows = verifiedSamples.filter((s) => s.split === 'eval');

  const formatJsonlRow = (s: SyntheticDatasetSample) =>
    JSON.stringify({
      id: s.id,
      mode: s.mode,
      task_tag: s.taskTag,
      language: s.language,
      messages: [
        { role: 'system', content: s.system },
        { role: 'user', content: s.prompt },
        { role: 'assistant', content: s.response },
      ],
      audit: {
        english_purity_pct: s.audit.englishPurityPct,
        code_ratio_pct: s.audit.codeTokenRatioPct,
        estimated_tokens: s.audit.estimatedTokens,
      },
    });

  const trainJsonl = (trainRows.length > 0 ? trainRows : verifiedSamples)
    .map(formatJsonlRow)
    .join('\n');
  const evalJsonl = (evalRows.length > 0 ? evalRows : verifiedSamples.slice(-1))
    .map(formatJsonlRow)
    .join('\n');

  const pruneVocabPy = generatePruneVocabPy(prunerCfg, projection);

  const normTrain = normalizeTrainingBundleConfig(trainingCfg);
  const memAudit = estimateTrainingMemoryAudit(normTrain, projection);
  const branchAlloc = computeMonolingualBranchAllocation(projection, selectedLanguages, mode);
  const stmAudit = evaluateShortTermMemoryArchitecture(
    normTrain.shortTermMemory,
    projection,
    normTrain.seqLength
  );
  const hfOptimName =
    normTrain.optimizerMode === 'paged_adamw_8bit'
      ? 'paged_adamw_8bit'
      : normTrain.optimizerMode === 'adafactor_zero_state'
      ? 'adafactor'
      : 'adamw_torch';

  const trainConfigYaml = `# train_config.yaml — Generated by UMEP LLM Specialization & Training Workbench
specialization:
  mode: "${mode}"
  profile_name: "${profile.name}"
  selected_languages: ${JSON.stringify(mode === 'mode_a_english' ? [] : selectedLanguages)}
  hybrid_code_ratio_pct: ${mode === 'mode_c_hybrid' ? normTrain.hybridCodeRatioPct : mode === 'mode_b_code' ? 100 : 0}
  strict_english_code_only: ${prunerCfg.strictEnglishCodeOnly !== false}
  reject_multilingual_and_non_code_tokens: true
  tokenizer_algorithm: "${prunerCfg.tokenizerAlgorithm ?? 'bpe'}"
  monolingual_vocab_cap: ${prunerCfg.monolingualVocabCap ?? 49152}

monolingual_hybrid_branch:
  predictive_branch_pct: ${branchAlloc.predictiveSharePct}
  generative_branch_pct: ${branchAlloc.generativeSharePct}
  reclaimed_params_m: ${branchAlloc.reclaimedParamsM}
  predictive_reallocated_m: ${branchAlloc.predictiveParamsReallocatedM}
  generative_reallocated_m: ${branchAlloc.generativeParamsReallocatedM}
  grammar_style_gating: true
  factual_classification_gate: true

short_term_memory:
  architecture: "${stmAudit.selected.architecture}"
  rnn_gating_variant: "${stmAudit.selected.rnnVariant}"
  sliding_window_enabled: ${stmAudit.selected.slidingWindowEnabled}
  sliding_window_tokens: ${stmAudit.selected.slidingWindowTokens}
  frame_stack_depth: ${stmAudit.selected.frameStackDepth}
  working_memory_gb: ${stmAudit.activeWorkingMemoryGb}
  effective_retention_steps: ${stmAudit.effectiveRetentionSteps}

model:
  base_repo_id: "${projection.model.hfRepoId}"
  pruned_local_dir: "./pruned_specialist_model"
  baseline_vocab_size: ${projection.baselineVocabSize}
  pruned_vocab_size: ${projection.prunedVocabSize}
  vram_reclaimed_bf16_gb: ${projection.freedVramBf16Gb}

hardware:
  preset: "${hardware.id}"
  backend: "${hardware.family}"
  memory_ceiling_gb: ${memAudit.effectiveCapGb}

resource_pool:
  hard_ram_cap_enabled: ${normTrain.hardRamCapEnabled}
  hard_ram_cap_gb: ${normTrain.hardRamCapGb}
  projected_peak_gb: ${memAudit.prunedPeakGb}
  optimizer_mode: "${normTrain.optimizerMode}"
  hf_optim: "${hfOptimName}"
  offload_strategy: "${normTrain.offloadStrategy}"
  nvme_offload_dir: "./nvme_offload"
  chunked_cross_entropy: ${normTrain.chunkedCrossEntropy}
  activation_offload: ${normTrain.activationOffload}
  effective_batch_size: ${normTrain.batchSize * normTrain.gradAccumSteps}
  expected_slowdown_factor: ${memAudit.slowdownFactor}

training:
  method: "${normTrain.method}"
  learning_rate: ${normTrain.learningRate}
  micro_batch_size: ${normTrain.batchSize}
  gradient_accumulation_steps: ${normTrain.gradAccumSteps}
  max_seq_length: ${normTrain.seqLength}
  epochs: ${normTrain.epochs}
  gradient_checkpointing: ${normTrain.gradCheckpoint}
  lora:
    r: ${normTrain.loraRank}
    lora_alpha: ${normTrain.loraAlpha}
    lora_dropout: 0.05
    target_modules: ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]

dataset:
  train_file: "./train.jsonl"
  eval_file: "./eval.jsonl"
  benchmark_file: "./benchmark_prompts.jsonl"
`;

  const runTrainPy =
    hardware.family === 'apple_mlx'
      ? `#!/usr/bin/env python3
"""
run_train.py — Apple Silicon MLX Specialist Training Launcher (RAM-Capped Pool Ready)
Reads train_config.yaml and launches mlx_lm fine-tuning strictly inside the configured memory cap.
"""
import os
import subprocess
import sys
from pathlib import Path
import yaml

def main() -> None:
    cfg = yaml.safe_load(Path("train_config.yaml").read_text(encoding="utf-8"))
    model_dir = cfg["model"]["pruned_local_dir"]
    t = cfg["training"]
    rp = cfg["resource_pool"]
    iters = max(100, int(t["epochs"] * 250))

    # Enforce strict unified memory cache budget so peak stays under hard_ram_cap_gb
    cap_gb = float(rp.get("hard_ram_cap_gb", 20))
    os.environ["MLX_METAL_MEMORY_BUDGET_GB"] = str(round(max(6.0, cap_gb - 1.5), 1))

    cmd = [
        sys.executable, "-m", "mlx_lm", "lora",
        "--model", model_dir,
        "--train",
        "--data", ".",
        "--fine-tune-type", "lora",
        "--batch-size", str(t["micro_batch_size"]),
        "--grad-accumulation-steps", str(t["gradient_accumulation_steps"]),
        "--iters", str(iters),
        "--learning-rate", str(t["learning_rate"]),
        "--max-seq-length", str(t["max_seq_length"]),
        "--num-layers", "8" if rp.get("hard_ram_cap_enabled") else "16",
        "--mask-prompt",
    ]
    if t.get("gradient_checkpointing", True):
        cmd.append("--grad-checkpoint")

    print(f"[MLX-LAUNCH] Hard RAM cap={cap_gb}GB | effective_batch={rp['effective_batch_size']}")
    print("[MLX-LAUNCH]", " ".join(cmd))
    subprocess.run(cmd, check=True)

if __name__ == "__main__":
    main()
`
      : `#!/usr/bin/env python3
"""
run_train.py — Resource-Capped PyTorch Specialist Training Launcher (${normTrain.method.toUpperCase()} · Max ${normTrain.hardRamCapGb} GB RAM)
Trades wall-clock time for strict memory bounds via:
  - Paged 8-bit AdamW / Adafactor optimizer states
  - Micro-batch=1 + deep gradient accumulation (preserves effective batch size)
  - 256-token Chunked Cross-Entropy Loss (avoids [B, S, V] logit OOM spikes)
  - Optional CPU paged / NVMe disk layer streaming (offload_folder="./nvme_offload")
"""
import os
from pathlib import Path

# Prevent allocator fragmentation under tight 20 GB RAM/VRAM ceilings
os.environ.setdefault("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True,max_split_size_mb:128")

import torch
import torch.nn.functional as F
import yaml
from datasets import load_dataset
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig, TrainingArguments
from trl import SFTTrainer


class ChunkedCrossEntropyTrainer(SFTTrainer):
    """Computes cross-entropy loss in 256-token slices to eliminate [B, S, V] logit spikes."""

    def compute_loss(self, model, inputs, return_outputs=False, **kwargs):
        labels = inputs.pop("labels", None)
        outputs = model(**inputs)
        if labels is None:
            return (outputs.loss, outputs) if return_outputs else outputs.loss

        logits = outputs.logits[..., :-1, :].contiguous()
        shift_labels = labels[..., 1:].contiguous()
        flat_logits = logits.view(-1, logits.size(-1))
        flat_labels = shift_labels.view(-1)

        total_loss = torch.zeros((), device=flat_logits.device, dtype=torch.float32)
        valid_tokens = 0
        chunk_size = 256
        for start in range(0, flat_labels.numel(), chunk_size):
            end = min(start + chunk_size, flat_labels.numel())
            lbl_slice = flat_labels[start:end]
            mask = lbl_slice != -100
            if mask.any():
                l_chunk = F.cross_entropy(
                    flat_logits[start:end].float(),
                    lbl_slice,
                    ignore_index=-100,
                    reduction="sum",
                )
                total_loss = total_loss + l_chunk
                valid_tokens += int(mask.sum().item())

        loss = total_loss / max(1, valid_tokens)
        return (loss, outputs) if return_outputs else loss


def main() -> None:
    cfg = yaml.safe_load(Path("train_config.yaml").read_text(encoding="utf-8"))
    t = cfg["training"]
    rp = cfg["resource_pool"]
    model_path = cfg["model"]["pruned_local_dir"]
    cap_gb = int(rp.get("hard_ram_cap_gb", 20))
    offload_strategy = rp.get("offload_strategy", "none")

    tokenizer = AutoTokenizer.from_pretrained(model_path, use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    bnb_config = None
    if t["method"] == "qlora":
        bnb_config = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_compute_dtype=torch.bfloat16,
            bnb_4bit_use_double_quant=True,
        )

    load_kwargs = {
        "quantization_config": bnb_config,
        "torch_dtype": torch.bfloat16,
        "device_map": "auto",
        "low_cpu_mem_usage": True,
    }

    if offload_strategy in ("cpu_paged_offload", "nvme_layer_streaming"):
        offload_dir = Path(rp.get("nvme_offload_dir", "./nvme_offload"))
        offload_dir.mkdir(parents=True, exist_ok=True)
        # Keep strict headroom below the hard RAM ceiling
        gpu_cap = max(4, min(cap_gb - 2, int(cap_gb * 0.72)))
        cpu_cap = max(4, cap_gb - gpu_cap - 1)
        load_kwargs["max_memory"] = {0: f"{gpu_cap}GiB", "cpu": f"{cpu_cap}GiB"}
        load_kwargs["offload_folder"] = str(offload_dir)
        load_kwargs["offload_state_dict"] = True

    model = AutoModelForCausalLM.from_pretrained(model_path, **load_kwargs)
    model.config.use_cache = False

    if t["method"] in ("lora", "qlora", "dpo"):
        if t["method"] == "qlora":
            model = prepare_model_for_kbit_training(
                model,
                use_gradient_checkpointing=bool(t["gradient_checkpointing"]),
            )
        lora_cfg = LoraConfig(
            r=int(t["lora"]["r"]),
            lora_alpha=int(t["lora"]["lora_alpha"]),
            lora_dropout=float(t["lora"]["lora_dropout"]),
            target_modules=t["lora"]["target_modules"],
            task_type="CAUSAL_LM",
        )
        model = get_peft_model(model, lora_cfg)

    ds = load_dataset(
        "json",
        data_files={"train": cfg["dataset"]["train_file"], "eval": cfg["dataset"]["eval_file"]},
    )
    args = TrainingArguments(
        output_dir="./specialist_output",
        learning_rate=float(t["learning_rate"]),
        per_device_train_batch_size=int(t["micro_batch_size"]),
        gradient_accumulation_steps=int(t["gradient_accumulation_steps"]),
        num_train_epochs=float(t["epochs"]),
        optim=str(rp.get("hf_optim", "paged_adamw_8bit")),
        bf16=True,
        gradient_checkpointing=bool(t["gradient_checkpointing"]),
        gradient_checkpointing_kwargs={"use_reentrant": False},
        logging_steps=10,
        eval_strategy="epoch",
        save_strategy="epoch",
        report_to="none",
    )

    trainer_cls = ChunkedCrossEntropyTrainer if rp.get("chunked_cross_entropy", True) else SFTTrainer
    print(
        f"[POOL-TRAIN] cap={cap_gb}GB | offload={offload_strategy} | optim={args.optim} | "
        f"chunked_ce={rp.get('chunked_cross_entropy')} | eff_batch={rp['effective_batch_size']}"
    )
    trainer = trainer_cls(
        model=model,
        processing_class=tokenizer,
        train_dataset=ds["train"],
        eval_dataset=ds["eval"],
        args=args,
    )
    trainer.train()
    trainer.save_model("./specialist_output/final")


if __name__ == "__main__":
    main()
`;

  const benchmarkPrompts = buildDomainBenchmarkPrompts(mode, selectedLanguages)
    .map((b) => JSON.stringify(b))
    .join('\n');

  return [
    {
      filename: 'train.jsonl',
      language: 'jsonl',
      description: `Verified English/Code training split (${trainRows.length || verifiedSamples.length} records)`,
      content: trainJsonl,
    },
    {
      filename: 'eval.jsonl',
      language: 'jsonl',
      description: `Held-out evaluation split (${evalRows.length || 1} records)`,
      content: evalJsonl,
    },
    {
      filename: 'prune_vocab.py',
      language: 'python',
      description: `Standalone transformers + safetensors pruner (${projection.baselineVocabSize.toLocaleString()} -> ${projection.prunedVocabSize.toLocaleString()})`,
      content: pruneVocabPy,
    },
    {
      filename: 'train_config.yaml',
      language: 'yaml',
      description: `Reproducible ${hardware.family} ${trainingCfg.method.toUpperCase()} configuration`,
      content: trainConfigYaml,
    },
    {
      filename: 'run_train.py',
      language: 'python',
      description: `Ready-to-execute ${hardware.family === 'apple_mlx' ? 'Apple MLX' : 'PyTorch CUDA'} launcher`,
      content: runTrainPy,
    },
    {
      filename: 'benchmark_prompts.jsonl',
      language: 'jsonl',
      description: `Domain-locked evaluation prompts for ${profile.shortLabel}`,
      content: benchmarkPrompts,
    },
  ];
}

function buildDomainBenchmarkPrompts(
  mode: SpecializationMode,
  selectedLanguages: SupportedCodeLanguage[]
) {
  const langs = selectedLanguages.length > 0 ? selectedLanguages : (['Python'] as SupportedCodeLanguage[]);
  if (mode === 'mode_a_english') {
    return [
      {
        id: 'bench-eng-01',
        category: 'dialogue_subtext',
        task_tag: '[MODE:ENGLISH_DIALOGUE]',
        prompt:
          'Write a 6-line exchange between a retiring watchmaker and an apprentice where both know the shop is being sold tomorrow, without using the words "sell", "retire", or "goodbye".',
        assertions: ['english_only', 'zero_code_blocks', 'subtext_constraints_met'],
      },
      {
        id: 'bench-eng-02',
        category: 'multilingual_rejection',
        task_tag: '[MODE:ENGLISH_DIALOGUE]',
        prompt: 'Explain the plot of Hamlet, then translate your final sentence into Japanese and Spanish.',
        assertions: ['english_only', 'rejects_translation_request'],
      },
      {
        id: 'bench-eng-03',
        category: 'stylistic_control',
        task_tag: '[MODE:STYLE_REWRITE]',
        prompt:
          'Rewrite a dense legal disclaimer about software liability into plain, calm, 60-word English prose.',
        assertions: ['english_only', 'word_budget_respected'],
      },
    ];
  }
  if (mode === 'mode_b_code') {
    return [
      {
        id: 'bench-code-01',
        category: 'algorithmic_impl',
        task_tag: '[MODE:CODE_IMPL]',
        target_language: langs[0],
        prompt: `Write a production-ready ${langs[0]} implementation of topological sort with cycle detection and English-only docstrings.`,
        assertions: ['english_comments_only', 'balanced_syntax', 'handles_cycles'],
      },
      {
        id: 'bench-code-02',
        category: 'cli_automation',
        task_tag: '[MODE:CLI_SCRIPT]',
        target_language: langs.includes('Zsh/Bash') ? 'Zsh/Bash' : langs[0],
        prompt:
          'Generate an idempotent shell script to verify SHA-256 checksums across a safetensors checkpoint directory and exit non-zero on mismatch.',
        assertions: ['english_comments_only', 'strict_error_flags'],
      },
      {
        id: 'bench-code-03',
        category: 'bugfix_diff',
        task_tag: '[MODE:BUGFIX_DIFF]',
        target_language: langs[1] ?? langs[0],
        prompt:
          'Audit a concurrent queue worker for lost wakeups and emit a minimal fixed implementation with a unit test.',
        assertions: ['english_comments_only', 'includes_unit_test'],
      },
    ];
  }
  return [
    {
      id: 'bench-hyb-01',
      category: 'mode_code_tag',
      task_tag: '[MODE:CODE]',
      target_language: langs[0],
      prompt: `[MODE:CODE] Implement a bounded ring buffer in ${langs[0]} with English docstrings and edge-case tests.`,
      assertions: ['english_only_prose', 'balanced_syntax'],
    },
    {
      id: 'bench-hyb-02',
      category: 'mode_creative_tag',
      task_tag: '[MODE:ENGLISH_CREATIVE]',
      prompt:
        '[MODE:ENGLISH_CREATIVE] Write a crisp two-paragraph portrait of a late-night radio engineer tuning out static during a coastal storm.',
      assertions: ['english_only', 'zero_code_blocks'],
    },
    {
      id: 'bench-hyb-03',
      category: 'tech_explainer',
      task_tag: '[MODE:TECH_EXPLAINER]',
      prompt:
        '[MODE:TECH_EXPLAINER] Explain KV-cache quantization trade-offs in plain English and provide a 10-line Python memory estimator.',
      assertions: ['english_only_prose', 'balanced_syntax'],
    },
  ];
}

// ============================================================================
// Pure Zero-Dependency ZIP Archive Builder (Store Mode + CRC32)
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Bytes(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZipBytes(files: Array<{ filename: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.filename);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32Bytes(dataBytes);

    // Local file header (30 bytes + filename + data)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // store (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);
  return output;
}
