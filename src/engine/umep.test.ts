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
import {
  assessAnePreparation,
  auditAneCompileAndDispatch,
  padVocabForAneAlignment,
  ISO_001_MACOS_TAHOE_ANE_SEATBELT,
} from './ane';
import {
  evaluateNitroLaunch,
  computeEjectoSeatoOutcome,
} from './nitro';
import {
  CLUSTER_PROFILES,
  computeArchSpecHash,
  computeEffectiveSurgeryStats,
  countArchForgeParams,
  diffArchForgeSpecs,
  emitArchForgeModelPy,
  emitComposedTrainPy,
  emitHfConfigJson,
  emitShardsPlanJson,
  estimateArchForgeResources,
  estimateClusterTraining,
  filterEnglishAscii,
  growLayersSimulation,
  initForgeSurgeryState,
  parseTargetParamBudget,
  pruneHeadsSimulation,
  pruneMlpSimulation,
  restorePrunedSimulation,
  runArchForgeSweep,
  solveForTargetParams,
  specFromArchForgePreset,
} from './archforge';

test('Architecture validator catches GQA divisibility and MoE active > total invariants', () => {
  const valid = validateArchitectureConfig(ARCHITECTURE_PRESETS['gemma3-12b-bf16']);
  assert.equal(valid.valid, true);
  assert.equal(valid.errors.length, 0);

  const badGqa = validateArchitectureConfig({
    ...ARCHITECTURE_PRESETS['gemma3-12b-bf16'],
    numHeads: 16,
    numKvHeads: 6,
  });
  assert.equal(badGqa.valid, false);
  assert.ok(badGqa.errors.some((e) => e.includes('GQA invariant')));

  const badMoe = validateArchitectureConfig({
    ...ARCHITECTURE_PRESETS['gpt-oss-20b-4bit'],
    totalExperts: 8,
    activeExperts: 10,
  });
  assert.equal(badMoe.valid, false);
  assert.ok(badMoe.errors.some((e) => e.includes('Active experts')));
});

test('Analytical M5 32 GB memory math: full AdamW exceeds ceiling, checkpointed LoRA/QLoRA fits', () => {
  const fullAdamW = estimateMemoryFootprint({
    ...ARCHITECTURE_PRESETS['gemma3-12b-bf16'],
    basePrecision: 'bf16',
    trainingMethod: 'full_adamw',
    gradCheckpoint: true,
  });
  assert.equal(fullAdamW.fitsM5Default24Gb, false);
  assert.equal(fullAdamW.fitsM5Sysctl26Gb, false);
  assert.ok(fullAdamW.totalTrainingPeakGb > 90, `Expected >90 GB, got ${fullAdamW.totalTrainingPeakGb}`);
  assert.equal(fullAdamW.recommendCloudOffload, true);

  const loraCkpt = estimateMemoryFootprint({
    ...ARCHITECTURE_PRESETS['gemma3-4b-ane'],
    trainingMethod: 'lora',
    gradCheckpoint: true,
  });
  assert.equal(loraCkpt.fitsM5Default24Gb, true);
  assert.equal(loraCkpt.m5Verdict, 'Fits Comfortably');

  const cmd = generateMlxPlaybookCommand(ARCHITECTURE_PRESETS['gpt-oss-20b-4bit'], loraCkpt);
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

test('TOK-001: vocabulary pruning preserves mandatory protection groups, 64-byte ANE padding, and contiguous M(i)', () => {
  const { target } = createSeedTokenizerSemantics();
  const res = simulateVocabularyPruning({
    originalVocabSize: 262144,
    hiddenDim: 3840,
    tiedEmbeddings: true,
    bytesPerWeight: 2,
    mode: 'conservative',
    baseSemantics: target,
  });

  assert.equal(res.invariants.contiguousIds, true);
  assert.equal(res.invariants.alignedToMultiple64, true);
  assert.equal(res.retainedVocabSize % 64, 0);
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

test('COMP-001: environment-bound resolver blocks cross-backend drift, 4K->32K escalation, apple_ane isolation, and preserves OS-patch cache', () => {
  const seed = createSeedCompatibilityEvidence();
  const gemma12bSha = seed[0].subjectArtifactSha256;
  const gemma4bAneSha = seed[1].subjectArtifactSha256;

  // 1. Valid 4K CUDA query is authorized
  const ok = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: gemma12bSha,
    operation: 'infer',
    acceleratorBackend: 'cuda',
    weightDtype: 'int4',
    requestedContextLength: 4096,
    requestedBatchSize: 1,
  });
  assert.equal(ok.status, 'authorized');

  // 1b. Valid apple_ane query is authorized for Gemma-3-4B-IT-ANE-Pal4, and NOT for metal_mlx
  const aneOk = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: gemma4bAneSha,
    operation: 'infer',
    acceleratorBackend: 'apple_ane',
    weightDtype: 'palettized_4bit_fp16',
    requestedContextLength: 2048,
    requestedBatchSize: 1,
  });
  assert.equal(aneOk.status, 'authorized');
  assert.equal(aneOk.matchedEvidenceId, 'ev-ane-gemma4b-2k');
  const matchedAneRecord = seed.find((e) => e.evidenceId === aneOk.matchedEvidenceId);
  assert.equal(matchedAneRecord?.measurements.aneDispatchRatio, 0.964);
  assert.equal(matchedAneRecord?.measurements.fallbackOpCount, 3);

  const aneCross = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: gemma4bAneSha,
    operation: 'infer',
    acceleratorBackend: 'metal_mlx',
    weightDtype: 'palettized_4bit_fp16',
    requestedContextLength: 2048,
    requestedBatchSize: 1,
  });
  assert.equal(aneCross.status, 'not_applicable');

  // 2. CUDA evidence queried by MLX returns not_applicable
  const crossBackend = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: gemma12bSha,
    operation: 'infer',
    acceleratorBackend: 'metal_mlx',
    weightDtype: 'affine_4bit',
    requestedContextLength: 4096,
    requestedBatchSize: 1,
  });
  assert.equal(crossBackend.status, 'not_applicable');

  // 3. 4K verified evidence queried at 32K returns out_of_envelope
  const ctxEscalation = resolveCompatibilityEvidence(seed, {
    subjectArtifactSha256: gemma12bSha,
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
  const staleRec = rtUpgrade.updated.find((r) => r.evidenceId === 'ev-cuda-gemma12b-4k');
  assert.equal(staleRec?.lifecycleStatus, 'stale');
  assert.equal(staleRec?.outcome, 'passed'); // Historical test outcome preserved!

  const afterStale = resolveCompatibilityEvidence(rtUpgrade.updated, {
    subjectArtifactSha256: gemma12bSha,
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
    modelName: 'gpt-oss:20b-MLX-4bit',
    paramsBillions: 20.91,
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

  // Standard DPO doubles base weights and overflows 32 GB M5 on a 20.91B 4-bit checkpoint
  assert.equal(dpoInMem.referenceWeightsGb, dpoInMem.policyWeightsGb);
  assert.equal(dpoInMem.m5FitLevel, 'fail');

  // ORPO requires 0 GB reference weights and fits under 24 GB Metal ceiling
  assert.equal(orpo.referenceWeightsGb, 0);
  assert.equal(orpo.m5FitLevel, 'ok');
  assert.ok(orpo.orpoSavingsVsStandardDpoGb > 11, `Expected >11 GB savings, got ${orpo.orpoSavingsVsStandardDpoGb}`);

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
    modelLabel: 'Gemma-3-12B',
    paramsBillions: 12.18,
    bits: 4,
    groupSize: 32,
    keepEmbeddingsBf16: true,
    evalContextLength: 4096,
  });
  const q4g128 = estimateMlxGroupQuantization({
    modelLabel: 'Gemma-3-12B',
    paramsBillions: 12.18,
    bits: 4,
    groupSize: 128,
    keepEmbeddingsBf16: true,
    evalContextLength: 4096,
  });
  const q2g64 = estimateMlxGroupQuantization({
    modelLabel: 'Gemma-3-12B',
    paramsBillions: 12.18,
    bits: 2,
    groupSize: 64,
    keepEmbeddingsBf16: true,
    evalContextLength: 4096,
  });
  const q8g64 = estimateMlxGroupQuantization({
    modelLabel: 'Gemma-3-12B',
    paramsBillions: 12.18,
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
    modelLabel: 'Gemma-3-12B',
    paramsBillions: 12.18,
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
    ...ARCHITECTURE_PRESETS['gemma3-4b-ane'],
    name: 'UMEP-Genesis-Gemma-4B',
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

test('ANE Stage 1-3 engine: FP16 overflow block, LUT palettization, MLComputePlan op conservation, and ISO-001 Tahoe Seatbelt', () => {
  // Vocab alignment helper
  assert.equal(padVocabForAneAlignment(100000, 64), 100032);
  assert.equal(padVocabForAneAlignment(262144, 128), 262144);

  // Stage 1: Unclamped BF16 triggers critical FP16 overflow risk and blocks CoreML lowering
  const unclampedPrep = assessAnePreparation({
    modelName: 'Gemma-3-4B-IT-BF16',
    paramsBillions: 4.3,
    sourcePrecision: 'bf16',
    prepBackend: 'metal_mlx',
    palettizationBits: 4,
    fp16RangeClamping: false,
    staticBuckets: [128, 512, 1024, 2048],
    vocabSize: 262144,
    alignVocabTo128: false,
    optimizer: 'AdamW',
  });
  assert.equal(unclampedPrep.fp16OverflowRisk, 'critical');
  assert.equal(unclampedPrep.readyForCoreMlLowering, false);
  assert.ok(unclampedPrep.executionHostLabel.includes('NOT ANE backprop'));

  // Stage 1: Clamped 6-bit LUT passes readiness and generates coremltools.optimize recipe
  const clampedPrep = assessAnePreparation({
    modelName: 'Gemma-3-4B-IT-BF16',
    paramsBillions: 4.3,
    sourcePrecision: 'bf16',
    prepBackend: 'cuda',
    palettizationBits: 6,
    fp16RangeClamping: true,
    staticBuckets: [128, 512, 1024, 2048],
    vocabSize: 262144,
    alignVocabTo128: true,
    optimizer: 'AdamW',
  });
  assert.equal(clampedPrep.fp16OverflowRisk, 'safe');
  assert.equal(clampedPrep.lutClusterCount, 64);
  assert.equal(clampedPrep.readyForCoreMlLowering, true);
  assert.ok(clampedPrep.pythonRecipe.includes('coremltools.optimize.torch'));

  // Stages 2 & 3: Compliant static-bucket + MLState + 64-byte aligned graph authorizes ANE
  const healthyAudit = auditAneCompileAndDispatch({
    modelName: 'Gemma-3-4B',
    paramsBillions: 4.3,
    palettizationBits: 4,
    computeUnit: 'CPU_AND_NE',
    statefulMlStateKv: true,
    staticBucketsEnabled: true,
    vocabAligned64: true,
    fp16RangeClamped: true,
    concurrentMlxOrEvrdActive: false,
  });
  assert.equal(healthyAudit.verdict, 'AUTHORIZED_ANE');
  assert.ok(healthyAudit.aneDispatchRatio >= 0.95);
  assert.equal(healthyAudit.silentFallbackMasked, false);
  assert.equal(
    healthyAudit.opPlacements.reduce((sum, r) => sum + r.opCount, 0),
    healthyAudit.totalMilOps
  );
  assert.equal(
    healthyAudit.aneOps + healthyAudit.gpuOps + healthyAudit.cpuFallbackOps,
    healthyAudit.totalMilOps
  );

  // Stages 2 & 3: ComputeUnit.ALL without static buckets catches silent CPU/GPU fallback masking
  const maskedFallback = auditAneCompileAndDispatch({
    modelName: 'Gemma-3-4B',
    paramsBillions: 4.3,
    palettizationBits: 4,
    computeUnit: 'ALL',
    statefulMlStateKv: false,
    staticBucketsEnabled: false,
    vocabAligned64: false,
    fp16RangeClamped: true,
    concurrentMlxOrEvrdActive: true,
  });
  assert.equal(maskedFallback.verdict, 'DEGRADED_CPU_FALLBACK');
  assert.equal(maskedFallback.silentFallbackMasked, true);
  assert.ok(maskedFallback.memoryContentionWarning !== null);
  assert.equal(
    maskedFallback.opPlacements.reduce((sum, r) => sum + r.opCount, 0),
    maskedFallback.totalMilOps
  );

  // Stages 2 & 3: Unclamped BF16 blocks at verification gate
  const blockedFp16 = auditAneCompileAndDispatch({
    modelName: 'Gemma-3-4B',
    paramsBillions: 4.3,
    palettizationBits: 4,
    computeUnit: 'CPU_AND_NE',
    statefulMlStateKv: true,
    staticBucketsEnabled: true,
    vocabAligned64: true,
    fp16RangeClamped: false,
    concurrentMlxOrEvrdActive: false,
  });
  assert.equal(blockedFp16.verdict, 'BLOCKED_FP16_OVERFLOW');

  // ISO-001 macOS Tahoe ANE Seatbelt allows required Mach services & IOKit classes
  assert.ok(ISO_001_MACOS_TAHOE_ANE_SEATBELT.includes('com.apple.aned'));
  assert.ok(ISO_001_MACOS_TAHOE_ANE_SEATBELT.includes('com.apple.ane.compiler'));
  assert.ok(ISO_001_MACOS_TAHOE_ANE_SEATBELT.includes('AppleNeuralEngine'));
  assert.ok(ISO_001_MACOS_TAHOE_ANE_SEATBELT.includes('AppleH11ANEInterface'));
  assert.ok(ISO_001_MACOS_TAHOE_ANE_SEATBELT.includes('RW_SHADER_COMPILE_CACHE'));
});

test('ANE Nitro Accelerator Launchpad: Boat Touchdown, River Splash, Rough Deck, and Ejecto Seato Safe-Abort', () => {
  const arch = ARCHITECTURE_PRESETS['gemma3-4b-ane'];
  const mem = estimateMemoryFootprint(arch);
  const birthed = createEngineeringSubjectFromArchitecture(arch, mem);

  // 1. Clean Nitro Boost touchdown on the ANE Boat
  const clean = evaluateNitroLaunch(
    {
      arch,
      palettizationBits: 4,
      fp16RangeClamped: true,
      staticBucketsEnabled: true,
      statefulMlStateKv: true,
      nitroTurboBoost: true,
    },
    birthed
  );
  assert.equal(clean.landingVerdict, 'LANDED_ON_BOAT');
  assert.equal(clean.ownersHash, birthed.ownership.ownersHash);
  assert.equal(clean.stages.length, 6);
  assert.equal(clean.tests.length, 6);
  assert.ok(clean.compositeScore >= 80, `Expected high composite score, got ${clean.compositeScore}`);
  assert.equal(clean.memoryProfile.fitsM5Default24GbCap, true);
  assert.ok(clean.memoryProfile.nitroSpeedupX > 1.5);

  // 2. Unclamped BF16 triggers River Splash & drops score
  const splash = evaluateNitroLaunch(
    {
      arch: ARCHITECTURE_PRESETS['gemma3-12b-bf16'],
      palettizationBits: 4,
      fp16RangeClamped: false,
      staticBucketsEnabled: true,
      statefulMlStateKv: true,
      nitroTurboBoost: true,
    },
    null
  );
  assert.equal(splash.landingVerdict, 'RIVER_SPLASH');
  assert.ok(splash.compositeScore < clean.compositeScore);
  const fp16Test = splash.tests.find((t) => t.id === 'test-fp16');
  assert.equal(fp16Test?.status, 'failed');

  // 3. Dynamic shapes under ALL causes Rough Deck Landing
  const rough = evaluateNitroLaunch(
    {
      arch,
      palettizationBits: 4,
      fp16RangeClamped: true,
      staticBucketsEnabled: false,
      statefulMlStateKv: true,
      nitroTurboBoost: false,
    },
    birthed
  );
  assert.equal(rough.landingVerdict, 'ROUGH_DECK_LANDING');

  // 4. Ejecto Seato Cuz! safe abort preserves CAS-001 integrity & reclaims staged unified RAM
  const eject = computeEjectoSeatoOutcome(clean, 'jump_river');
  assert.equal(eject.abortedStageId, 'jump_river');
  assert.equal(eject.signalSent, 'SIGINT (POSIX Safe-Abort)');
  assert.equal(eject.casIntegrity, 'INTACT · ZERO_PARTIAL_WRITES');
  assert.ok(eject.reclaimedRamGb > 0);
  assert.ok(eject.message.includes('Ejecto Seato Cuz!'));
});

test('ArchForge v2 solves Dense 7B & Sparse MoE budgets accurately with TP/EP constraints and canonical SHA-256', () => {
  assert.equal(parseTargetParamBudget('350M'), 350_000_000);
  assert.equal(parseTargetParamBudget('7B'), 7_000_000_000);
  assert.equal(parseTargetParamBudget('1.5b'), 1_500_000_000);
  assert.ok(Number.isNaN(parseTargetParamBudget('invalid')));

  // Dense 7B under TP=4 constraint
  const dense7b = solveForTargetParams({
    targetParams: 7_000_000_000,
    preset: 'modern_gqa',
    hwConstraints: { tp: 4, pp: 1, ep: 1, enforceFlashHeadDim: true, enforceDff256: true },
  });
  assert.ok(dense7b.length > 0);
  const topDense = dense7b[0];
  assert.ok(topDense.relErrorPct < 5.0, `Expected < 5% error, got ${topDense.relErrorPct}%`);
  assert.equal(topDense.spec.n_heads % 4, 0);
  assert.equal(topDense.spec.n_kv_heads % 4, 0);
  assert.equal(topDense.exactParams, topDense.activeParams);
  assert.equal(topDense.specHash, computeArchSpecHash(topDense.spec));

  // Sparse MoE (8 experts, top-2, 1 shared) under EP=4
  const moe = solveForTargetParams({
    targetParams: 7_000_000_000,
    preset: 'moe_sparse',
    nExperts: 8,
    topK: 2,
    nSharedExperts: 1,
    hwConstraints: { tp: 2, pp: 1, ep: 4, enforceFlashHeadDim: true, enforceDff256: true },
  });
  assert.ok(moe.length > 0);
  const topMoe = moe[0];
  assert.equal(topMoe.breakdown.is_moe, true);
  assert.ok(
    topMoe.activeParams < topMoe.exactParams * 0.6,
    `Expected MoE active (${topMoe.activeParams}) << total (${topMoe.exactParams})`
  );
  assert.equal(topMoe.spec.n_experts % 4, 0);
});

test('ArchForge MLA & Hybrid 5:1 Sliding-Window shrink KV cache and Sweep/Diff/Cluster/HF/Shards emitters work', () => {
  const mlaSpec = specFromArchForgePreset('mla_latent');
  const mlaRes = estimateArchForgeResources(mlaSpec);
  assert.ok(
    mlaRes.kvCacheBf16MaxCtxGb < mlaRes.kvCacheDenseFullBaselineGb * 0.5,
    'MLA must shrink KV cache by >50% vs dense GQA baseline'
  );

  const gemmaHybrid = specFromArchForgePreset('gemma3');
  const gemmaRes = estimateArchForgeResources(gemmaHybrid);
  assert.ok(gemmaRes.kvCacheSavingsPct > 60, '5:1 hybrid sliding window must substantially cut KV cache');

  // Sweep ladder
  const sweep = runArchForgeSweep(['350M', '1B', '7B'], { preset: 'modern_gqa' });
  assert.equal(sweep.length, 3);
  assert.ok(sweep.every((r) => r.candidate !== null));

  // Diff two distinct specs
  const diff = diffArchForgeSpecs(mlaSpec, gemmaHybrid);
  assert.equal(diff.identical, false);
  assert.ok(diff.fields.some((f) => f.field === 'attention_type' && f.changed));

  // Cluster estimator: gradient checkpointing must cut activation memory
  const h100Node = CLUSTER_PROFILES.find((c) => c.id === '8x-h100')!;
  const noCkpt = estimateClusterTraining(gemmaHybrid, h100Node, {
    targetTokens: 1e12,
    microBatchSize: 4,
    trainSeqLen: 4096,
    gradCheckpoint: false,
    tp: 2,
    pp: 1,
    zeroStage: 2,
  });
  const withCkpt = estimateClusterTraining(gemmaHybrid, h100Node, {
    targetTokens: 1e12,
    microBatchSize: 4,
    trainSeqLen: 4096,
    gradCheckpoint: true,
    tp: 2,
    pp: 1,
    zeroStage: 2,
  });
  assert.ok(withCkpt.peakPerGpuGb < noCkpt.peakPerGpuGb);
  assert.ok(withCkpt.wallClockHours > 0 && withCkpt.gpuHours > 0);

  // HF config.json, shards.json, model.py, and composed train.py
  const moeSpec = specFromArchForgePreset('moe_sparse');
  const hfParsed = JSON.parse(emitHfConfigJson(moeSpec));
  assert.equal(hfParsed.num_local_experts, moeSpec.n_experts);
  assert.equal(hfParsed.num_experts_per_tok, moeSpec.top_k);
  const shardsParsed = JSON.parse(emitShardsPlanJson(moeSpec, { tp: 2, pp: 2, ep: 4, enforceFlashHeadDim: true, enforceDff256: true }));
  assert.ok(shardsParsed.metadata.total_shards >= 1);
  assert.ok(emitArchForgeModelPy(moeSpec).includes('class SparseMoE'));
  assert.ok(emitComposedTrainPy(moeSpec).includes('ArchConfig.from_arch_json'));
});

test('LLM-Forge structured head/MLP pruning, restore, layer growth & ASCII English filter preserve invariants', () => {
  const spec = specFromArchForgePreset('gpt2');
  const init = initForgeSurgeryState(spec);
  const baseStats = computeEffectiveSurgeryStats(init);
  assert.equal(baseStats.activeHeadsPct, 100);
  assert.equal(baseStats.effectiveActiveParams, countArchForgeParams(spec).active);

  // Prune heads & MLP -> active params drop, >= 1 head & neuron retained per layer
  const pruned = pruneMlpSimulation(pruneHeadsSimulation(init, 0.5), 0.5);
  const prunedStats = computeEffectiveSurgeryStats(pruned);
  assert.ok(prunedStats.effectiveActiveParams < baseStats.effectiveActiveParams);
  assert.ok(pruned.layers.every((l) => l.headMask.reduce((a, b) => a + b, 0) >= 1));
  assert.ok(pruned.layers.every((l) => l.activeNeurons >= 1));

  // Restore returns 100%
  const restored = restorePrunedSimulation(pruned);
  const restoredStats = computeEffectiveSurgeryStats(restored);
  assert.equal(restoredStats.activeHeadsPct, 100);
  assert.equal(restoredStats.activeNeuronsPct, 100);

  // Grow +2 layers increments layer count and increases params
  const grown = growLayersSimulation(restored, 2);
  const grownStats = computeEffectiveSurgeryStats(grown);
  assert.equal(grownStats.currentLayers, spec.n_layers + 2);
  assert.ok(grownStats.effectiveActiveParams > baseStats.effectiveActiveParams);

  // ASCII filter removes non-ASCII while keeping newline & tab
  const filtered = filterEnglishAscii('Hello café 東京!\n\tOK 123');
  assert.equal(filtered.filtered, 'Hello caf !\n\tOK 123');
  assert.ok(filtered.droppedChars === 3);
});




