import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHITECTURE_PRESETS,
  validateArchitectureConfig,
  estimateMemoryFootprint,
  generateMlxPlaybookCommand,
  createEngineeringSubjectFromArchitecture,
  computeModelOwnersHash,
  verifyModelOwnersHash,
} from './architecture';
import { INITIAL_SUBJECTS } from './contracts';
import {
  createSeedTokenizerSemantics,
  validateSpeculativePair,
  verifyCanonicalSemanticsHash,
  simulateVocabularyPruning,
  sha256Hex,
} from './tokenizer';
import {
  validatePluginSchemaIntake,
  ADVERSARIAL_SCHEMA_FIXTURES,
} from './security';
import {
  createSeedCompatibilityEvidence,
  resolveCompatibilityEvidence,
  applyEnvironmentChangeInvalidation,
  runThreeStageOptimizationFunnel,
  SEED_OPTIMIZATION_CANDIDATES,
} from './compatibility';
import {
  estimatePreferenceAlignmentMemory,
  generatePreferenceMlxCli,
  estimateMlxGroupQuantization,
  generateMlxConvertCli,
} from './mlxTools';

test('Architecture validator catches GQA divisibility and MoE active > total invariants', () => {
  const valid = validateArchitectureConfig(ARCHITECTURE_PRESETS['qwen3-7b-bf16']);
  assert.equal(valid.valid, true);
  assert.equal(valid.errors.length, 0);

  const badGqa = validateArchitectureConfig({
    ...ARCHITECTURE_PRESETS['qwen3-7b-bf16'],
    numHeads: 32,
    numKvHeads: 6,
  });
  assert.equal(badGqa.valid, false);
  assert.ok(badGqa.errors.some((e) => e.includes('GQA invariant')));

  const badMoe = validateArchitectureConfig({
    ...ARCHITECTURE_PRESETS['hybrid-moe-16b'],
    totalExperts: 8,
    activeExperts: 10,
  });
  assert.equal(badMoe.valid, false);
  assert.ok(badMoe.errors.some((e) => e.includes('Active experts')));
});

test('Analytical M5 32 GB memory math: full AdamW exceeds ceiling, checkpointed LoRA/QLoRA fits', () => {
  const fullAdamW = estimateMemoryFootprint({
    ...ARCHITECTURE_PRESETS['qwen3-7b-bf16'],
    trainingMethod: 'full_adamw',
    gradCheckpoint: true,
  });
  assert.equal(fullAdamW.fitsM5Default24Gb, false);
  assert.equal(fullAdamW.fitsM5Sysctl26Gb, false);
  assert.ok(fullAdamW.totalTrainingPeakGb > 90, `Expected >90 GB, got ${fullAdamW.totalTrainingPeakGb}`);
  assert.equal(fullAdamW.recommendCloudOffload, true);

  const loraCkpt = estimateMemoryFootprint({
    ...ARCHITECTURE_PRESETS['qwen3-7b-bf16'],
    trainingMethod: 'lora',
    gradCheckpoint: true,
  });
  assert.equal(loraCkpt.fitsM5Default24Gb, true);
  assert.equal(loraCkpt.m5Verdict, 'Fits Comfortably');

  const cmd = generateMlxPlaybookCommand(ARCHITECTURE_PRESETS['codestral-22b-4bit'], loraCkpt);
  assert.ok(cmd.includes('--grad-checkpoint'));
  assert.ok(cmd.includes('--mask-prompt'));
});

test('TOK-001: speculative pair validator enforces all 8 digests and detects tampered canonical hash', () => {
  const { target, draftAligned, draftPostProcessorMismatch } = createSeedTokenizerSemantics();

  assert.equal(verifyCanonicalSemanticsHash(target), true);
  assert.equal(verifyCanonicalSemanticsHash(draftAligned), true);

  // Aligned pair passes even when raw file hashes differ
  assert.notEqual(target.rawTokenizerFileSha256, draftAligned.rawTokenizerFileSha256);
  const alignedRes = validateSpeculativePair(draftAligned, target);
  assert.equal(alignedRes.status, 'compatible');
  assert.equal(alignedRes.mismatchReasons.length, 0);

  // Different postProcessorSha256 (auto-BOS) MUST reject
  const driftRes = validateSpeculativePair(draftPostProcessorMismatch, target);
  assert.equal(driftRes.status, 'incompatible');
  assert.ok(driftRes.mismatchReasons.includes('MISMATCH_POSTPROCESSORSHA256'));

  // Adversarial check: identical canonical hash copied onto tampered component MUST still reject!
  const tamperedDraft = {
    ...draftAligned,
    componentDigests: {
      ...draftAligned.componentDigests,
      vocabMappingSha256: sha256Hex('silently-tampered-vocab'),
    },
    // Maliciously keep the old canonical hash equal to target
    canonicalSemanticsSha256: target.canonicalSemanticsSha256,
  };
  const tamperedRes = validateSpeculativePair(tamperedDraft, target);
  assert.equal(tamperedRes.status, 'incompatible');
  assert.ok(tamperedRes.mismatchReasons.includes('MISMATCH_VOCABMAPPINGSHA256'));
  assert.ok(tamperedRes.mismatchReasons.includes('INVALID_DRAFT_CANONICAL_HASH'));
});

test('TOK-001: vocabulary pruning preserves mandatory protection groups and produces contiguous M(i)', () => {
  const { target } = createSeedTokenizerSemantics();
  const res = simulateVocabularyPruning({
    originalVocabSize: 151936,
    hiddenDim: 4096,
    tiedEmbeddings: false,
    bytesPerWeight: 2,
    mode: 'conservative',
    baseSemantics: target,
  });

  assert.equal(res.invariants.contiguousIds, true);
  assert.equal(res.invariants.byteFallbacksIntact, true);
  assert.equal(res.invariants.specialTokensIntact, true);
  assert.equal(res.invariants.codeSyntaxIntact, true);
  assert.equal(res.invariants.mergeDependenciesResolved, true);
  assert.ok(res.removedCount > 0);
  assert.ok(res.totalTensorSavingsMb > 0);
});

test('SEC-001: bounded JSON Schema intake rejects all adversarial fixtures and accepts valid Draft 2020-12', () => {
  for (const fixture of ADVERSARIAL_SCHEMA_FIXTURES) {
    const res = validatePluginSchemaIntake(fixture.payload);
    if (fixture.expectedOutcome === 'ACCEPTED') {
      assert.equal(res.accepted, true, `Expected ${fixture.id} to be accepted, got ${res.errorCode}`);
    } else {
      assert.equal(res.accepted, false, `Expected ${fixture.id} to be rejected`);
      if (fixture.expectedCode) {
        assert.equal(res.errorCode, fixture.expectedCode, `Fixture ${fixture.id} error mismatch`);
      }
    }
  }
});

test('COMP-001: environment-bound resolver blocks cross-backend drift, 4K->32K escalation, and preserves OS-patch cache', () => {
  const seed = createSeedCompatibilityEvidence();
  const qwen8bSha = seed[0].subjectArtifactSha256;

  // 1. Valid 4K CUDA query is authorized
  const ok = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: qwen8bSha,
    operation: 'infer',
    acceleratorBackend: 'cuda',
    weightDtype: 'int4',
    requestedContextLength: 4096,
    requestedBatchSize: 1,
  });
  assert.equal(ok.status, 'authorized');

  // 2. CUDA evidence queried by MLX returns not_applicable
  const crossBackend = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: qwen8bSha,
    operation: 'infer',
    acceleratorBackend: 'metal_mlx',
    weightDtype: 'affine_4bit',
    requestedContextLength: 4096,
    requestedBatchSize: 1,
  });
  assert.equal(crossBackend.status, 'not_applicable');

  // 3. 4K verified evidence queried at 32K returns out_of_envelope
  const ctxEscalation = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: qwen8bSha,
    operation: 'infer',
    acceleratorBackend: 'cuda',
    weightDtype: 'int4',
    requestedContextLength: 32768,
    requestedBatchSize: 1,
  });
  assert.equal(ctxEscalation.status, 'out_of_envelope');

  // 4. OS patch update does NOT invalidate active CUDA evidence
  const osPatch = applyEnvironmentChangeInvalidation(seed, {
    type: 'os_patch_update',
    targetBackend: 'cuda',
    description: 'Arch Linux routine kernel patch',
  });
  assert.equal(osPatch.invalidatedCount, 0);

  // 5. Runtime upgrade marks matching active evidence stale WITHOUT mutating historical outcome
  const rtUpgrade = applyEnvironmentChangeInvalidation(seed, {
    type: 'runtime_upgrade',
    targetBackend: 'cuda',
    description: 'PyTorch 2.6 -> 2.7 upgrade',
  });
  assert.ok(rtUpgrade.invalidatedCount >= 1);
  const staleRec = rtUpgrade.updated.find((r) => r.evidenceId === 'ev-cuda-8b-4k');
  assert.equal(staleRec?.lifecycleStatus, 'stale');
  assert.equal(staleRec?.outcome, 'passed'); // Historical test outcome preserved!

  const afterStale = resolveCompatibilityEvidence(rtUpgrade.updated, {
    subjectArtifactSha256: qwen8bSha,
    operation: 'infer',
    acceleratorBackend: 'cuda',
    weightDtype: 'int4',
    requestedContextLength: 4096,
    requestedBatchSize: 1,
  });
  assert.equal(afterStale.status, 'stale_only');
});

test('Automated Optimization 3-Stage Elimination Funnel filters >8GB at Stage 1 and >15% PPL at Stage 2', () => {
  const results = runThreeStageOptimizationFunnel(SEED_OPTIMIZATION_CANDIDATES, {
    maxMemoryGb: 8.0,
    minBenchmarkScore: 75.0,
    maxLatencyMs: 25,
    maxPplRegressionPct: 15.0,
    preferredBackend: 'cuda',
    maxTrials: 20,
    maxWallClockMinutes: 60,
    maxThermalThrottleSeconds: 180,
  });

  const baseline = results.find((r) => r.id === 'opt-baseline-bf16');
  assert.equal(baseline?.stageOutcome, 'ELIMINATED_STAGE_1_ANALYTICAL');

  const mlxOnly = results.find((r) => r.id === 'opt-mlx-4bit-g64');
  assert.equal(mlxOnly?.stageOutcome, 'ELIMINATED_STAGE_1_ANALYTICAL');

  const int3Aggressive = results.find((r) => r.id === 'opt-int3-prune-aggressive');
  assert.equal(int3Aggressive?.stageOutcome, 'ELIMINATED_STAGE_2_PROXY_GATE');

  const paretoOptimal = results.filter((r) => r.stageOutcome === 'PARETO_OPTIMAL');
  assert.ok(paretoOptimal.length >= 1, 'Expected at least 1 Pareto-optimal candidate');
});

test('MLX DPO vs ORPO memory estimator models 2x in-memory reference model vs 0 GB ORPO savings', () => {
  const baseCfg = {
    modelName: 'Codestral-22B-MLX-4bit',
    paramsBillions: 22.25,
    basePrecision: 'mlx_4bit' as const,
    dpoRefStrategy: 'in_memory_ref' as const,
    beta: 0.1,
    loraRank: 16,
    adaptedLayers: 16,
    seqLen: 2048,
    gradCheckpoint: true,
  };

  const dpoInMem = estimatePreferenceAlignmentMemory({ ...baseCfg, algorithm: 'dpo' });
  const orpo = estimatePreferenceAlignmentMemory({ ...baseCfg, algorithm: 'orpo' });
  const dpoCached = estimatePreferenceAlignmentMemory({
    ...baseCfg,
    algorithm: 'dpo',
    dpoRefStrategy: 'offline_cached_ref',
  });

  // Standard DPO doubles base weights and overflows 32 GB M5 on a 22.25B 4-bit checkpoint (~12.5 GB x 2)
  assert.equal(dpoInMem.referenceWeightsGb, dpoInMem.policyWeightsGb);
  assert.equal(dpoInMem.m5FitLevel, 'fail');

  // ORPO requires 0 GB reference weights and fits under 24 GB Metal ceiling
  assert.equal(orpo.referenceWeightsGb, 0);
  assert.equal(orpo.m5FitLevel, 'ok');
  assert.ok(orpo.orpoSavingsVsStandardDpoGb > 12, `Expected >12 GB savings, got ${orpo.orpoSavingsVsStandardDpoGb}`);

  // Pre-computed cached ref log-probs also eliminates the 2nd full copy of weights
  assert.ok(dpoCached.referenceWeightsGb < 0.5);
  assert.equal(dpoCached.m5FitLevel, 'ok');

  const cli = generatePreferenceMlxCli({
    ...baseCfg,
    algorithm: 'orpo',
    lossObjective: 'orpo_length_norm',
    beta: 0.2,
  });
  assert.ok(cli.includes('--train-mode orpo'));
  assert.ok(cli.includes('--loss-type odds_ratio_len_norm'));
  assert.ok(cli.includes('--beta 0.20'));
  assert.ok(cli.includes('--grad-checkpoint'));

  const ipoEstimate = estimatePreferenceAlignmentMemory({
    ...baseCfg,
    algorithm: 'dpo',
    lossObjective: 'ipo',
  });
  assert.equal(ipoEstimate.resolvedLoss.cliValue, 'ipo');
  const ipoCli = generatePreferenceMlxCli({
    ...baseCfg,
    algorithm: 'dpo',
    lossObjective: 'ipo',
  });
  assert.ok(ipoCli.includes('--loss-type ipo'));
});

test('MLX 2/3/4/8-bit affine group-size quantization models scale/bias overhead and quality trade-offs', () => {
  const q4g32 = estimateMlxGroupQuantization({
    modelLabel: 'Qwen3-14B',
    paramsBillions: 14.77,
    bits: 4,
    groupSize: 32,
    keepEmbeddingsBf16: true,
    evalContextLength: 4096,
  });
  const q4g128 = estimateMlxGroupQuantization({
    modelLabel: 'Qwen3-14B',
    paramsBillions: 14.77,
    bits: 4,
    groupSize: 128,
    keepEmbeddingsBf16: true,
    evalContextLength: 4096,
  });
  const q2g64 = estimateMlxGroupQuantization({
    modelLabel: 'Qwen3-14B',
    paramsBillions: 14.77,
    bits: 2,
    groupSize: 64,
    keepEmbeddingsBf16: true,
    evalContextLength: 4096,
  });
  const q8g64 = estimateMlxGroupQuantization({
    modelLabel: 'Qwen3-14B',
    paramsBillions: 14.77,
    bits: 8,
    groupSize: 64,
    keepEmbeddingsBf16: true,
    evalContextLength: 4096,
  });

  // Smaller group size (32) has higher scale/bias overhead than 128, but lower proxy PPL drift
  assert.ok(q4g32.scaleBiasOverheadGb > q4g128.scaleBiasOverheadGb);
  assert.ok(q4g32.effectiveBitsPerParam > q4g128.effectiveBitsPerParam);
  assert.ok(q4g32.estimatedPplDeltaPct < q4g128.estimatedPplDeltaPct);

  // Strict monotonic size ordering: 2-bit < 4-bit < 8-bit
  assert.ok(q2g64.totalDiskWeightsGb < q4g128.totalDiskWeightsGb);
  assert.ok(q4g32.totalDiskWeightsGb < q8g64.totalDiskWeightsGb);

  // 2-bit triggers Stage 2 PPL risk (>15% proxy PPL delta)
  assert.equal(q2g64.funnelStageVerdict, 'STAGE_2_PPL_RISK');
  assert.equal(q4g32.funnelStageVerdict, 'PASSES_STAGE_1_AND_2');

  const cli = generateMlxConvertCli({
    modelLabel: 'Qwen3-14B',
    paramsBillions: 14.77,
    bits: 3,
    groupSize: 32,
    keepEmbeddingsBf16: false,
    evalContextLength: 4096,
  });
  assert.ok(cli.includes('--q-bits 3'));
  assert.ok(cli.includes('--q-group-size 32'));
  assert.ok(cli.includes('--quantize-embeddings'));
});

test("Model Owner's Hash is co-generated at model creation time as the model's canonical SHA-256 hash", () => {
  const cfg = {
    ...ARCHITECTURE_PRESETS['qwen3-7b-bf16'],
    name: 'UMEP-Genesis-7B',
    ownerId: 'lordlobrau@gmail.com',
  };
  const mem = estimateMemoryFootprint(cfg);
  const ts = '2026-12-16T11:55:00.000Z';

  const subject = createEngineeringSubjectFromArchitecture(cfg, mem, ts);
  const expected = computeModelOwnersHash(cfg, ts);

  // Valid 64-char SHA-256 hex digest
  assert.match(subject.ownership.ownersHash, /^[a-f0-9]{64}$/);
  assert.equal(subject.ownership.ownersHash, expected.ownersHash);

  // Model's primary artifact hash and LIN-001 lineage hash ARE the Owner's Hash
  const weightsArtifact = subject.artifacts.find((a) => a.role === 'weights');
  assert.ok(weightsArtifact);
  assert.equal(weightsArtifact.sha256, subject.ownership.ownersHash);
  assert.equal(subject.lineage.artifactSha256, subject.ownership.ownersHash);
  assert.equal(subject.lineage.ownersHash, subject.ownership.ownersHash);
  assert.equal(subject.lineage.ownerId, 'lordlobrau@gmail.com');

  // Co-generated at the exact same timestamp as the model
  assert.equal(subject.createdAt, ts);
  assert.equal(subject.ownership.generatedAt, ts);
  assert.equal(subject.lineage.producedAt, ts);

  // Changing ownerId mints a completely different Owner's Hash
  const otherOwnerSubject = createEngineeringSubjectFromArchitecture(
    { ...cfg, ownerId: 'other-lab@local' },
    mem,
    ts
  );
  assert.notEqual(otherOwnerSubject.ownership.ownersHash, subject.ownership.ownersHash);

  // Empty ownerId blocks generation
  const emptyOwnerValidation = validateArchitectureConfig({ ...cfg, ownerId: '   ' });
  assert.equal(emptyOwnerValidation.valid, false);
  assert.ok(emptyOwnerValidation.errors.some((e) => e.includes("Owner's Hash")));

  // Verification passes on newly created model and all seed subjects
  assert.equal(verifyModelOwnersHash(subject).valid, true);
  for (const seed of INITIAL_SUBJECTS) {
    assert.equal(verifyModelOwnersHash(seed).valid, true, `Seed subject ${seed.id} failed Owner's Hash check`);
  }

  // Tampering with model hash so it diverges from ownersHash fails verification
  const tampered = {
    ...subject,
    lineage: {
      ...subject.lineage,
      artifactSha256: '0'.repeat(64),
    },
  };
  assert.equal(verifyModelOwnersHash(tampered).valid, false);
});


