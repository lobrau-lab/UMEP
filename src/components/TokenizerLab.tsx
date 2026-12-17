import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Shield, RefreshCw } from 'lucide-react';
import {
  computeCanonicalSemanticsHash,
  createSeedTokenizerSemantics,
  sha256Hex,
  simulateVocabularyPruning,
  validateSpeculativePair,
  type PruningMode,
} from '../engine/tokenizer';
import type { TokenizerSemantics } from '../engine/contracts';

export const TokenizerLab: React.FC = () => {
  const seed = useMemo(() => createSeedTokenizerSemantics(), []);
  const [targetSemantics, setTargetSemantics] = useState<TokenizerSemantics>(seed.target);
  const [draftVariant, setDraftVariant] = useState<'aligned' | 'postproc_drift' | 'tampered'>(
    'postproc_drift'
  );
  const [mode, setMode] = useState<PruningMode>('audit');
  const [hiddenDim, setHiddenDim] = useState(4096);
  const [tiedEmbeddings, setTiedEmbeddings] = useState(false);
  const [coordinatedSynced, setCoordinatedSynced] = useState(false);

  const pruning = useMemo(
    () =>
      simulateVocabularyPruning({
        originalVocabSize: targetSemantics.logicalVocabSize,
        hiddenDim,
        tiedEmbeddings,
        bytesPerWeight: 2,
        mode,
        baseSemantics: targetSemantics,
      }),
    [targetSemantics, hiddenDim, tiedEmbeddings, mode]
  );

  const activeDraft: TokenizerSemantics = useMemo(() => {
    if (coordinatedSynced) {
      // Coordinated pruning produces bit-identical canonical semantics on both target and draft
      return {
        ...seed.draftAligned,
        modelName: 'Gemma-3-1B-Draft (Coordinated Prune Synced)',
        logicalVocabSize: pruning.retainedVocabSize,
        physicalEmbeddingRows: pruning.retainedVocabSize,
        componentDigests: {
          ...targetSemantics.componentDigests,
          vocabMappingSha256: sha256Hex(
            `${targetSemantics.componentDigests.vocabMappingSha256}:${mode}:${pruning.retainedVocabSize}`
          ),
          mergeOrScoreRulesSha256: sha256Hex(
            `${targetSemantics.componentDigests.mergeOrScoreRulesSha256}:${mode}:${pruning.retainedVocabSize}`
          ),
        },
        canonicalSemanticsSha256: pruning.newCanonicalHash,
      };
    }

    if (draftVariant === 'aligned') return seed.draftAligned;
    if (draftVariant === 'postproc_drift') return seed.draftPostProcessorMismatch;
    // Tampered canonical hash test: component changed, old hash maliciously kept
    return {
      ...seed.draftAligned,
      modelName: 'Gemma-3-1B-Draft (Tampered Hash Attack)',
      componentDigests: {
        ...seed.draftAligned.componentDigests,
        vocabMappingSha256: sha256Hex('tampered-vocab-mapping-rows'),
      },
      canonicalSemanticsSha256: seed.target.canonicalSemanticsSha256,
    };
  }, [coordinatedSynced, draftVariant, seed, pruning, targetSemantics, mode]);

  const effectiveTarget: TokenizerSemantics = useMemo(() => {
    if (!coordinatedSynced) return targetSemantics;
    const syncedDigests = {
      ...targetSemantics.componentDigests,
      vocabMappingSha256: sha256Hex(
        `${targetSemantics.componentDigests.vocabMappingSha256}:${mode}:${pruning.retainedVocabSize}`
      ),
      mergeOrScoreRulesSha256: sha256Hex(
        `${targetSemantics.componentDigests.mergeOrScoreRulesSha256}:${mode}:${pruning.retainedVocabSize}`
      ),
    };
    return {
      ...targetSemantics,
      logicalVocabSize: pruning.retainedVocabSize,
      physicalEmbeddingRows: pruning.retainedVocabSize,
      componentDigests: syncedDigests,
      canonicalSemanticsSha256: computeCanonicalSemanticsHash(syncedDigests),
    };
  }, [coordinatedSynced, targetSemantics, mode, pruning]);

  const pairValidation = useMemo(
    () => validateSpeculativePair(activeDraft, effectiveTarget),
    [activeDraft, effectiveTarget]
  );

  const handleCoordinatedPrune = () => {
    if (mode === 'audit') {
      setMode('conservative');
    }
    setCoordinatedSynced(true);
  };

  const handleResetPair = () => {
    setCoordinatedSynced(false);
    setTargetSemantics(seed.target);
    setMode('audit');
    setDraftVariant('postproc_drift');
  };

  const componentKeys = Object.keys(
    effectiveTarget.componentDigests
  ) as Array<keyof TokenizerSemantics['componentDigests']>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            02. Tokenizer Laboratory · Vocabulary Pruning Engine &amp; TOK-001 Semantics
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Vocabulary Pruning &amp; Speculative Pair Identity
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            Audit or prune unused non-English rows from tokenizer.json, embed_tokens, and lm_head
            with deterministic ID remapping M(i), mandatory byte/code/special protection, and
            8-component canonical semantic verification for speculative decoding.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCoordinatedPrune}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Run Coordinated Prune (Target + Draft)
          </button>
          <button
            type="button"
            onClick={handleResetPair}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Mode Controls & Tensor Savings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Pruning Workbench */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Vocabulary Pruning Mode &amp; Tensor Remapping
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Audit-only is the safe default. Logical vocabulary size is separated from physical tensor padding.
              </p>
            </div>
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
              {(['audit', 'conservative', 'aggressive'] as PruningMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setCoordinatedSynced(false);
                    setMode(m);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    mode === m
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-slate-500 dark:text-slate-400">Retained Vocab</div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {pruning.retainedVocabSize.toLocaleString()}
              </div>
              <div className="text-slate-500 font-mono">-{pruning.reductionPct}%</div>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-slate-500 dark:text-slate-400">embed_tokens Saved</div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {pruning.embeddingSavingsMb} MB
              </div>
              <div className="text-slate-500 font-mono">d={hiddenDim}</div>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-slate-500 dark:text-slate-400">lm_head Saved</div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {pruning.lmHeadSavingsMb} MB
              </div>
              <div className="text-slate-500">{tiedEmbeddings ? 'Tied' : 'Untied'}</div>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-slate-500 dark:text-slate-400">Est. PPL Delta</div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                +{pruning.estimatedPplDeltaPct}%
              </div>
              <div className="text-slate-500">Softmax shift</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span>Hidden Dim:</span>
              <select
                value={hiddenDim}
                onChange={(e) => setHiddenDim(Number(e.target.value))}
                className="px-2 py-1 font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              >
                <option value={2560}>2560</option>
                <option value={4096}>4096</option>
                <option value={5120}>5120</option>
                <option value={6144}>6144</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={tiedEmbeddings}
                onChange={(e) => setTiedEmbeddings(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Tied Embeddings (preserve shared-weight consistency)</span>
            </label>
          </div>

          {/* Mandatory Protection Invariants */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
              <Shield className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Mandatory Protection &amp; Fail-Closed Invariants</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-slate-600 dark:text-slate-300">
              <div>Contiguous IDs: {pruning.invariants.contiguousIds ? 'Verified' : 'Failed'}</div>
              <div>256 Byte Fallback: {pruning.invariants.byteFallbacksIntact ? 'Intact' : 'Broken'}</div>
              <div>Special / Chat: {pruning.invariants.specialTokensIntact ? 'Intact' : 'Broken'}</div>
              <div>Code Syntax: {pruning.invariants.codeSyntaxIntact ? 'Intact' : 'Broken'}</div>
              <div>BPE Merge Closure: {pruning.invariants.mergeDependenciesResolved ? 'Protected' : 'Failed'}</div>
              <div>ANE 64-Byte Pad: {pruning.invariants.alignedToMultiple64 ? 'V\' % 64 = 0 (Aligned)' : 'Unaligned'}</div>
            </div>
          </div>

          {/* Contiguous ID Remapping Preview Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-md">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-medium">New ID (i)</th>
                  <th className="px-3 py-2 font-medium">Old ID M(i)</th>
                  <th className="px-3 py-2 font-medium">Token</th>
                  <th className="px-3 py-2 font-medium">Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {pruning.idRemapPreview.slice(0, 10).map((row) => (
                  <tr key={row.newId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{row.newId}</td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.oldId}</td>
                    <td className="px-3 py-2 text-blue-700 dark:text-blue-400">{row.token}</td>
                    <td className="px-3 py-2 font-sans text-slate-600 dark:text-slate-400">
                      {row.category.replace(/_/g, ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pruning.removedPreview.length > 0 && (
            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                Removed Non-English Sample Candidates ({pruning.removedPreview.length} shown of{' '}
                {pruning.removedCount.toLocaleString()})
              </div>
              <div className="space-y-1 font-mono">
                {pruning.removedPreview.map((r) => (
                  <div key={r.oldId} className="flex justify-between gap-2">
                    <span>
                      ID {r.oldId}: {r.token}
                    </span>
                    <span className="font-sans text-slate-500">{r.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: TOK-001 Speculative Decoding Pair Validator */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              TOK-001 Speculative Decoding Pair Validator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compares all 8 canonical semantic component digests (including postProcessorSha256) and
              re-verifies canonical SHA-256 integrity on both models.
            </p>
          </div>

          <div>
            <label
              htmlFor="draft-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Draft Model Tokenizer Candidate
            </label>
            <select
              id="draft-select"
              value={coordinatedSynced ? 'aligned' : draftVariant}
              disabled={coordinatedSynced}
              onChange={(e) =>
                setDraftVariant(e.target.value as 'aligned' | 'postproc_drift' | 'tampered')
              }
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 disabled:opacity-60"
            >
              <option value="postproc_drift">
                Gemma-3-1B-Draft (Auto-BOS Post-Processor Drift)
              </option>
              <option value="aligned">
                Gemma-3-1B-Draft (Canonical Aligned · Different Raw File Hash)
              </option>
              <option value="tampered">
                Adversarial Test: Tampered Vocab with Copied Canonical Hash
              </option>
            </select>
          </div>

          {/* Verdict Banner */}
          <div
            data-testid="speculative-verdict"
            className={`p-4 rounded-lg border space-y-2 ${
              pairValidation.status === 'compatible'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              {pairValidation.status === 'compatible' ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span className="text-emerald-900 dark:text-emerald-200">
                    Speculative Pair Compatible
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
                  <span className="text-red-900 dark:text-red-200">
                    Speculative Pair Rejected (Incompatible)
                  </span>
                </>
              )}
            </div>

            {pairValidation.mismatchReasons.length > 0 ? (
              <ul className="list-disc pl-5 text-xs font-mono text-red-800 dark:text-red-300 space-y-0.5">
                {pairValidation.mismatchReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                All 8 component digests and both independent canonical SHA-256 hashes match exactly
                (even though raw tokenizer.json file metadata hashes differ).
              </p>
            )}
          </div>

          {/* 8-Component Digest Comparison */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              8-Component Canonical Semantics Comparison
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
              {componentKeys.map((key) => {
                const match =
                  effectiveTarget.componentDigests[key] === activeDraft.componentDigests[key];
                return (
                  <div
                    key={key}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
                      {key.replace('Sha256', '')}
                    </span>
                    <span
                      className={`font-mono shrink-0 ${
                        match
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400 font-semibold'
                      }`}
                    >
                      {match
                        ? `${effectiveTarget.componentDigests[key].slice(0, 10)}… (Match)`
                        : 'MISMATCH'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 space-y-1 pt-1">
            <div>Target Canonical: {effectiveTarget.canonicalSemanticsSha256.slice(0, 24)}…</div>
            <div>Draft Canonical:  {activeDraft.canonicalSemanticsSha256.slice(0, 24)}…</div>
          </div>
        </div>
      </div>
    </div>
  );
};
