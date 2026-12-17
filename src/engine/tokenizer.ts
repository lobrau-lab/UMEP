import type { SpeculativePairValidation, TokenizerSemantics } from './contracts';

// Pure deterministic SHA-256 implementation (synchronous, zero Node/WebCrypto dependency mismatch)
export function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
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

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

const CANONICAL_COMPONENT_ORDER: Array<keyof TokenizerSemantics['componentDigests']> = [
  'vocabMappingSha256',
  'addedTokensSha256',
  'specialTokensSha256',
  'normalizerSha256',
  'preTokenizerSha256',
  'mergeOrScoreRulesSha256',
  'postProcessorSha256',
  'decoderSha256',
];

/**
 * TOK-001: Domain-separated, fixed-order, length-prefixed canonical tokenizer semantics hash.
 */
export function computeCanonicalSemanticsHash(
  digests: TokenizerSemantics['componentDigests']
): string {
  const parts = ['UMEP-TOK-001:v1'];
  for (const key of CANONICAL_COMPONENT_ORDER) {
    const val = digests[key] ?? '';
    parts.push(`${key}:${val.length}:${val}`);
  }
  return sha256Hex(parts.join('|'));
}

export function verifyCanonicalSemanticsHash(semantics: TokenizerSemantics): boolean {
  const expected = computeCanonicalSemanticsHash(semantics.componentDigests);
  return semantics.canonicalSemanticsSha256 === expected;
}

/**
 * TOK-001: Pairwise Speculative Decoding Validator.
 * Always compares ALL 8 component digests (including postProcessorSha256)
 * AND independently verifies both canonical hashes (never short-circuits on matching canonical hashes).
 */
export function validateSpeculativePair(
  draft: TokenizerSemantics,
  target: TokenizerSemantics
): SpeculativePairValidation {
  const mismatchReasons: string[] = [];

  for (const key of CANONICAL_COMPONENT_ORDER) {
    if (draft.componentDigests[key] !== target.componentDigests[key]) {
      mismatchReasons.push(`MISMATCH_${key.toUpperCase()}`);
    }
  }

  if (!verifyCanonicalSemanticsHash(draft)) {
    mismatchReasons.push('INVALID_DRAFT_CANONICAL_HASH');
  }

  if (!verifyCanonicalSemanticsHash(target)) {
    mismatchReasons.push('INVALID_TARGET_CANONICAL_HASH');
  }

  if (draft.canonicalSemanticsSha256 !== target.canonicalSemanticsSha256) {
    mismatchReasons.push('CANONICAL_HASH_MISMATCH');
  }

  if (draft.logicalVocabSize !== target.logicalVocabSize) {
    mismatchReasons.push('LOGICAL_VOCAB_SIZE_MISMATCH');
  }

  return {
    draftModelSha256: draft.modelArtifactSha256,
    targetModelSha256: target.modelArtifactSha256,
    status: mismatchReasons.length === 0 ? 'compatible' : 'incompatible',
    mismatchReasons,
    verifiedAt: new Date().toISOString(),
  };
}

// Vocabulary & Tokenizer Pruning Engine
export type TokenCategory =
  | 'english'
  | 'code_syntax'
  | 'byte_fallback'
  | 'special_structural'
  | 'non_english_candidate';

export type PruningMode = 'audit' | 'conservative' | 'aggressive';

export interface VocabTokenSample {
  oldId: number;
  token: string;
  category: TokenCategory;
  corpusFreq: number;
  bpeMergeDependency: boolean;
  protectedReason?: string;
}

export interface PruningSimulationResult {
  mode: PruningMode;
  originalVocabSize: number;
  retainedVocabSize: number;
  removedCount: number;
  reductionPct: number;
  embeddingSavingsMb: number;
  lmHeadSavingsMb: number;
  totalTensorSavingsMb: number;
  newCanonicalHash: string;
  idRemapPreview: Array<{
    newId: number;
    oldId: number;
    token: string;
    category: TokenCategory;
  }>;
  removedPreview: Array<{
    oldId: number;
    token: string;
    reason: string;
  }>;
  invariants: {
    contiguousIds: boolean;
    alignedToMultiple64: boolean;
    byteFallbacksIntact: boolean;
    specialTokensIntact: boolean;
    codeSyntaxIntact: boolean;
    mergeDependenciesResolved: boolean;
  };
  estimatedPplDeltaPct: number;
}

export const SAMPLE_VOCAB_ENTRIES: VocabTokenSample[] = [
  { oldId: 0, token: '<|begin_of_text|>', category: 'special_structural', corpusFreq: 99999, bpeMergeDependency: false, protectedReason: 'BOS structural token' },
  { oldId: 1, token: '<|end_of_text|>', category: 'special_structural', corpusFreq: 99999, bpeMergeDependency: false, protectedReason: 'EOS structural token' },
  { oldId: 2, token: '<|im_start|>', category: 'special_structural', corpusFreq: 84200, bpeMergeDependency: false, protectedReason: 'Chat role marker' },
  { oldId: 3, token: '<|tool_call|>', category: 'special_structural', corpusFreq: 31200, bpeMergeDependency: false, protectedReason: 'Tool invocation marker' },
  { oldId: 14, token: '<0x0A>', category: 'byte_fallback', corpusFreq: 95400, bpeMergeDependency: false, protectedReason: '256-byte UTF-8 recovery' },
  { oldId: 229, token: '<0xE5>', category: 'byte_fallback', corpusFreq: 18400, bpeMergeDependency: false, protectedReason: '256-byte UTF-8 recovery' },
  { oldId: 312, token: '=> {', category: 'code_syntax', corpusFreq: 42100, bpeMergeDependency: false, protectedReason: 'Programming syntax delimiter' },
  { oldId: 408, token: 'async fn', category: 'code_syntax', corpusFreq: 28900, bpeMergeDependency: false, protectedReason: 'Rust/TS syntax token' },
  { oldId: 512, token: 'transformer', category: 'english', corpusFreq: 61500, bpeMergeDependency: false, protectedReason: 'English vocabulary' },
  { oldId: 640, token: 'architecture', category: 'english', corpusFreq: 49200, bpeMergeDependency: false, protectedReason: 'English vocabulary' },
  { oldId: 84210, token: '日本語', category: 'non_english_candidate', corpusFreq: 142, bpeMergeDependency: true, protectedReason: 'Protected in Conservative: BPE merge parent' },
  { oldId: 91044, token: 'пожалуйста', category: 'non_english_candidate', corpusFreq: 0, bpeMergeDependency: false },
  { oldId: 102488, token: 'العربية', category: 'non_english_candidate', corpusFreq: 0, bpeMergeDependency: false },
  { oldId: 118902, token: '한국어', category: 'non_english_candidate', corpusFreq: 12, bpeMergeDependency: false },
  { oldId: 134510, token: 'संविधान', category: 'non_english_candidate', corpusFreq: 0, bpeMergeDependency: false },
  { oldId: 149211, token: 'ความหมาย', category: 'non_english_candidate', corpusFreq: 0, bpeMergeDependency: false },
];

export function simulateVocabularyPruning(params: {
  originalVocabSize: number;
  hiddenDim: number;
  tiedEmbeddings: boolean;
  bytesPerWeight: number;
  mode: PruningMode;
  baseSemantics: TokenizerSemantics;
}): PruningSimulationResult {
  const { originalVocabSize, hiddenDim, tiedEmbeddings, bytesPerWeight, mode, baseSemantics } = params;

  // Deterministic scale factors reflecting multilingual vocab pruning padded to a multiple of 64 for ANE & tensor-core tile alignment
  const removalFraction = mode === 'audit' ? 0 : mode === 'conservative' ? 0.18 : 0.31;
  const rawRetained = Math.max(256, originalVocabSize - Math.round(originalVocabSize * removalFraction));
  const retainedVocabSize =
    mode === 'audit' ? originalVocabSize : Math.min(originalVocabSize, Math.ceil(rawRetained / 64) * 64);
  const removedCount = Math.max(0, originalVocabSize - retainedVocabSize);

  const embeddingSavingsMb = (removedCount * hiddenDim * bytesPerWeight) / 1e6;
  const lmHeadSavingsMb = tiedEmbeddings ? 0 : embeddingSavingsMb;
  const totalTensorSavingsMb = embeddingSavingsMb + lmHeadSavingsMb;

  const retainedSamples: VocabTokenSample[] = [];
  const removedPreview: PruningSimulationResult['removedPreview'] = [];

  for (const entry of SAMPLE_VOCAB_ENTRIES) {
    const isMandatoryProtected =
      entry.category === 'byte_fallback' ||
      entry.category === 'special_structural' ||
      entry.category === 'code_syntax' ||
      entry.category === 'english';

    if (mode === 'audit' || isMandatoryProtected) {
      retainedSamples.push(entry);
    } else if (mode === 'conservative') {
      if (entry.bpeMergeDependency || entry.corpusFreq > 0) {
        retainedSamples.push(entry);
      } else {
        removedPreview.push({
          oldId: entry.oldId,
          token: entry.token,
          reason: 'Zero corpus frequency · No BPE merge dependency',
        });
      }
    } else {
      // Aggressive: still protects mandatory groups AND BPE merge parents if needed, removes low-freq non-English
      if (entry.bpeMergeDependency) {
        retainedSamples.push(entry);
      } else {
        removedPreview.push({
          oldId: entry.oldId,
          token: entry.token,
          reason:
            entry.corpusFreq === 0
              ? 'Zero English/Code frequency · Non-English script'
              : `Low frequency (${entry.corpusFreq}) · Aggressive non-English pruning`,
        });
      }
    }
  }

  // Contiguous ID remapping M(i) -> oldId
  const idRemapPreview = retainedSamples.map((entry, idx) => ({
    newId: idx,
    oldId: entry.oldId,
    token: entry.token,
    category: entry.category,
  }));

  const newDigests: TokenizerSemantics['componentDigests'] =
    mode === 'audit'
      ? { ...baseSemantics.componentDigests }
      : {
          ...baseSemantics.componentDigests,
          vocabMappingSha256: sha256Hex(`${baseSemantics.componentDigests.vocabMappingSha256}:${mode}:${retainedVocabSize}`),
          mergeOrScoreRulesSha256: sha256Hex(
            `${baseSemantics.componentDigests.mergeOrScoreRulesSha256}:${mode}:${retainedVocabSize}`
          ),
        };

  const newCanonicalHash = computeCanonicalSemanticsHash(newDigests);

  return {
    mode,
    originalVocabSize,
    retainedVocabSize,
    removedCount,
    reductionPct: Number(((removedCount / originalVocabSize) * 100).toFixed(1)),
    embeddingSavingsMb: Number(embeddingSavingsMb.toFixed(1)),
    lmHeadSavingsMb: Number(lmHeadSavingsMb.toFixed(1)),
    totalTensorSavingsMb: Number(totalTensorSavingsMb.toFixed(1)),
    newCanonicalHash,
    idRemapPreview,
    removedPreview,
    invariants: {
      contiguousIds: idRemapPreview.every((r, i) => r.newId === i),
      alignedToMultiple64: retainedVocabSize % 64 === 0,
      byteFallbacksIntact: retainedSamples.filter((s) => s.category === 'byte_fallback').length === 2,
      specialTokensIntact: retainedSamples.filter((s) => s.category === 'special_structural').length === 4,
      codeSyntaxIntact: retainedSamples.filter((s) => s.category === 'code_syntax').length === 2,
      mergeDependenciesResolved: retainedSamples.some((s) => s.bpeMergeDependency),
    },
    estimatedPplDeltaPct: mode === 'audit' ? 0 : mode === 'conservative' ? 0.3 : 1.9,
  };
}

export function createSeedTokenizerSemantics(): {
  target: TokenizerSemantics;
  draftAligned: TokenizerSemantics;
  draftPostProcessorMismatch: TokenizerSemantics;
} {
  const sharedDigests: TokenizerSemantics['componentDigests'] = {
    vocabMappingSha256: sha256Hex('gemma3-vocab-262144-v1'),
    addedTokensSha256: sha256Hex('gemma3-added-tokens-v1'),
    specialTokensSha256: sha256Hex('gemma3-special-bos-eos-turn-v1'),
    normalizerSha256: sha256Hex('nfc-normalizer-v1'),
    preTokenizerSha256: sha256Hex('sentencepiece-byte-fallback-pretok-v1'),
    mergeOrScoreRulesSha256: sha256Hex('gemma3-sp-scores-v1'),
    postProcessorSha256: sha256Hex('gemma3-turn-postproc-v1'),
    decoderSha256: sha256Hex('byte-level-decoder-v1'),
  };

  const canonical = computeCanonicalSemanticsHash(sharedDigests);

  const target: TokenizerSemantics = {
    modelId: 'subj-gemma3-12b-bf16',
    modelName: 'Gemma-3-12B-IT (Target)',
    modelArtifactSha256: 'a81e7f42c90b11d4e21a09c5f83e7b21d6409a81f2c3e4d5b6a79801c2d3e4f5',
    rawTokenizerFileSha256: sha256Hex('raw-file-target-gemma3-12b'),
    canonicalSemanticsSha256: canonical,
    algorithm: 'SentencePiece',
    logicalVocabSize: 262144,
    physicalEmbeddingRows: 262144,
    paddingPolicy: 'physical_only',
    componentDigests: { ...sharedDigests },
  };

  const draftAligned: TokenizerSemantics = {
    modelId: 'subj-gemma3-1b-draft',
    modelName: 'Gemma-3-1B-Draft (Aligned)',
    modelArtifactSha256: '11f4b820d90c33e1a76b45c2d89e1f00',
    rawTokenizerFileSha256: sha256Hex('raw-file-draft-different-whitespace-metadata'),
    canonicalSemanticsSha256: canonical,
    algorithm: 'SentencePiece',
    logicalVocabSize: 262144,
    physicalEmbeddingRows: 262144,
    paddingPolicy: 'physical_only',
    componentDigests: { ...sharedDigests },
  };

  const mismatchedDigests = {
    ...sharedDigests,
    postProcessorSha256: sha256Hex('legacy-template-auto-prepend-bos'),
  };

  const draftPostProcessorMismatch: TokenizerSemantics = {
    modelId: 'subj-gemma3-1b-drift',
    modelName: 'Gemma-3-1B-Draft (Auto-BOS Drift)',
    modelArtifactSha256: '88e2a190c44d77b3f21e60a8c53b9d12',
    rawTokenizerFileSha256: sha256Hex('raw-file-draft-autoboss'),
    canonicalSemanticsSha256: computeCanonicalSemanticsHash(mismatchedDigests),
    algorithm: 'SentencePiece',
    logicalVocabSize: 262144,
    physicalEmbeddingRows: 262144,
    paddingPolicy: 'none',
    componentDigests: mismatchedDigests,
  };

  return { target, draftAligned, draftPostProcessorMismatch };
}
