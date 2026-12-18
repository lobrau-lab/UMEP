import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ArrowUpRight,
  Package,
  HelpCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ADVERSARIAL_SCHEMA_FIXTURES,
  DEFAULT_SEC001_POLICY,
  validatePluginSchemaIntake,
} from '../engine/security';
import type {
  EngineeringSubject,
  OperatorCapabilityBundle,
  TierPromotionRecord,
  UnknownCapabilityEntry,
} from '../engine/contracts';
import type { ClosedLoopIncidentRecord } from '../engine/closedLoop';

interface SecurityPromotionLabProps {
  promotions: TierPromotionRecord[];
  bundles: OperatorCapabilityBundle[];
  unknownCaps: UnknownCapabilityEntry[];
  onAdvancePromotion: (promotionId: string) => void;
  onAdvanceUnknownCapability: (id: string) => void;
  subjects?: EngineeringSubject[];
  quarantinedSubjectIds?: string[];
  activeIncidents?: ClosedLoopIncidentRecord[];
  onReleaseQuarantine?: (subjectId: string) => void;
  onResolveIncident?: (incidentId: string) => void;
}

const PROMO_STAGES: TierPromotionRecord['status'][] = [
  'EXPERIMENTAL',
  'CONTRACT_AUDIT',
  'ISOLATED_BENCHMARK',
  'SECURITY_REVIEW',
  'PROMOTION_REVIEW',
  'PROMOTED',
];

const UNKNOWN_STAGES: UnknownCapabilityEntry['stage'][] = [
  'UNKNOWN',
  'PRESERVED',
  'INSPECTED',
  'RESEARCHED',
  'EXPERIMENTAL',
  'VALIDATED',
  'APPROVED',
  'AVAILABLE',
];

export const SecurityPromotionLab: React.FC<SecurityPromotionLabProps> = ({
  promotions,
  bundles,
  unknownCaps,
  onAdvancePromotion,
  onAdvanceUnknownCapability,
  subjects = [],
  quarantinedSubjectIds = [],
  activeIncidents = [],
  onReleaseQuarantine,
  onResolveIncident,
}) => {
  const [rawSchema, setRawSchema] = useState(ADVERSARIAL_SCHEMA_FIXTURES[0].payload);
  const [activeFixtureId, setActiveFixtureId] = useState(ADVERSARIAL_SCHEMA_FIXTURES[0].id);

  const quarantinedSubjects = useMemo(
    () => subjects.filter((s) => quarantinedSubjectIds.includes(s.id)),
    [subjects, quarantinedSubjectIds]
  );
  const hasQuarantineHold = quarantinedSubjects.length > 0;

  const intakeResult = useMemo(
    () => validatePluginSchemaIntake(rawSchema, DEFAULT_SEC001_POLICY),
    [rawSchema]
  );

  const handleLoadFixture = (id: string) => {
    const f = ADVERSARIAL_SCHEMA_FIXTURES.find((x) => x.id === id);
    if (!f) return;
    setActiveFixtureId(id);
    setRawSchema(f.payload);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          11. Security &amp; Promotion · SEC-001 Bounded Schema Intake, Tier Promotion, BND-001 &amp; Unknown Capability Protocol
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Security Governance, Adversarial Intake &amp; Promotion Gates
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Test plugin schemas against the 5-stage SEC-001 bounded Draft 2020-12 pre-parser, manage
          human-gated Research Lab to Extensions promotions, inspect split operator/weight bundles,
          and progress unrecognized model formats safely.
        </p>
      </div>

      {/* Closed-Loop WAL Anomaly Quarantine Gate */}
      <section
        data-testid="security-quarantine-panel"
        className={`rounded-lg border overflow-hidden ${
          hasQuarantineHold
            ? 'border-rose-300 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/25'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
        }`}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {hasQuarantineHold ? (
              <ShieldAlert className="w-4 h-4 text-rose-700 dark:text-rose-400" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            )}
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              WAL Anomaly Subject Quarantine &amp; Promotion Freeze Gate
            </h2>
          </div>
          <span
            data-testid="security-quarantine-status"
            className={`text-xs font-mono font-semibold ${
              hasQuarantineHold
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {hasQuarantineHold
              ? `HOLD ACTIVE · ${quarantinedSubjects.length} QUARANTINED (PROMOTIONS LOCKED)`
              : 'NOMINAL · 0 QUARANTINED SUBJECTS'}
          </span>
        </div>

        {hasQuarantineHold ? (
          <div className="divide-y divide-rose-200/70 dark:divide-rose-900/50">
            {quarantinedSubjects.map((subj) => (
              <div
                key={subj.id}
                data-testid={`quarantined-subject-${subj.id}`}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {subj.identity.name}{' '}
                    <span className="font-mono text-[11px] text-rose-700 dark:text-rose-400">
                      · QUARANTINED
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {subj.id} · Maturity {subj.maturity} · Owner Hash{' '}
                    {subj.ownership.ownersHash.slice(0, 14)}…
                  </div>
                </div>
                {onReleaseQuarantine && (
                  <button
                    type="button"
                    data-testid={`security-release-quarantine-${subj.id}`}
                    onClick={() => onReleaseQuarantine(subj.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Human Sign-Off: Release Quarantine</span>
                  </button>
                )}
              </div>
            ))}
            {activeIncidents.length > 0 && onResolveIncident && (
              <div className="px-5 py-3 bg-white/70 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-rose-800 dark:text-rose-300">
                  Linked Incident: {activeIncidents[0].incidentId} · {activeIncidents[0].headline}
                </span>
                <button
                  type="button"
                  data-testid="security-resolve-incident-btn"
                  onClick={() => onResolveIncident(activeIncidents[0].incidentId)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-rose-700 hover:bg-rose-800 text-white whitespace-nowrap"
                >
                  Resolve Incident &amp; Resume Paused Jobs
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
            Zero subjects are currently quarantined by the SQLite WAL Anomaly Rule Engine. Tier promotions are unlocked for human sign-off.
          </div>
        )}
      </section>

      {/* SEC-001 Interactive Adversarial Schema Sandbox */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              SEC-001 Bounded JSON Schema Draft 2020-12 Intake Sandbox
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              256 KiB cap · depth ≤ 32 · numeric literal ≤ 64 chars · $ref depth ≤ 16 · remote $ref
              blocked · linear_dfa regex (no look-around/backrefs)
            </p>
          </div>
          <span
            className={`text-xs font-mono font-semibold ${
              intakeResult.accepted
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {intakeResult.accepted
              ? 'ACCEPTED · 5_VALIDATED_MANIFEST'
              : `REJECTED · ${intakeResult.errorCode}`}
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {ADVERSARIAL_SCHEMA_FIXTURES.map((fx) => (
                <button
                  key={fx.id}
                  type="button"
                  onClick={() => handleLoadFixture(fx.id)}
                  className={`px-2.5 py-1.5 text-xs rounded border transition-colors ${
                    activeFixtureId === fx.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                  }`}
                >
                  {fx.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="sec001-editor" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Untrusted Plugin Schema JSON Payload
              </label>
              <textarea
                id="sec001-editor"
                rows={10}
                value={rawSchema}
                onChange={(e) => {
                  setActiveFixtureId('custom');
                  setRawSchema(e.target.value);
                }}
                spellCheck={false}
                className="w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="xl:col-span-5 space-y-4">
            <div
              className={`p-4 rounded-lg border text-xs space-y-2 ${
                intakeResult.accepted
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {intakeResult.accepted ? (
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                )}
                <span>Stage Reached: {intakeResult.stageReached}</span>
              </div>
              {intakeResult.errorCode && (
                <div className="font-mono font-semibold">Code: {intakeResult.errorCode}</div>
              )}
              <p className="leading-relaxed">{intakeResult.message}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-slate-500 dark:text-slate-400">Bytes / Cap</div>
                <div className="mt-1 text-slate-900 dark:text-slate-100">
                  {intakeResult.telemetry.bytes} / 262,144
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-slate-500 dark:text-slate-400">Depth Observed</div>
                <div className="mt-1 text-slate-900 dark:text-slate-100">
                  {intakeResult.telemetry.maxDepthObserved} / 32
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-slate-500 dark:text-slate-400">AST Nodes / $refs</div>
                <div className="mt-1 text-slate-900 dark:text-slate-100">
                  {intakeResult.telemetry.nodesCounted} · {intakeResult.telemetry.refExpansions} refs
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="font-sans text-slate-500 dark:text-slate-400">Eval Steps</div>
                <div className="mt-1 text-slate-900 dark:text-slate-100">
                  {intakeResult.telemetry.evaluationSteps} / 50,000
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TierPromotionRecord (Research Lab -> Extensions) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              TierPromotionRecord Gate (Research Lab → Extensions)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Explicit Human Sign-Off Required for PROMOTED
          </span>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {promotions.map((promo) => {
            const idx = PROMO_STAGES.indexOf(promo.status);
            const isFinal = promo.status === 'PROMOTED';
            const nextLabel =
              idx >= 0 && idx < PROMO_STAGES.length - 1 ? PROMO_STAGES[idx + 1] : null;
            return (
              <div key={promo.promotionId} className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {promo.capabilityName}
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      {promo.promotionId} · {promo.capabilityId} v{promo.capabilityVersion} · Replay:{' '}
                      {promo.replayClass}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-mono font-semibold ${
                        isFinal
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {promo.status}
                    </span>
                    {nextLabel && (
                      <button
                        type="button"
                        data-testid={`advance-promotion-${promo.promotionId}`}
                        disabled={hasQuarantineHold}
                        title={
                          hasQuarantineHold
                            ? 'Promotion blocked while a WAL anomaly quarantine hold is active.'
                            : undefined
                        }
                        onClick={() => onAdvancePromotion(promo.promotionId)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:cursor-not-allowed rounded transition-colors whitespace-nowrap"
                      >
                        {hasQuarantineHold
                          ? 'Locked by Quarantine Hold'
                          : nextLabel === 'PROMOTED'
                          ? 'Human Sign-Off -> PROMOTED'
                          : `Advance -> ${nextLabel}`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Stage progress line */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px] font-mono">
                  {PROMO_STAGES.map((st, sIdx) => {
                    const completed = idx >= sIdx;
                    return (
                      <div
                        key={st}
                        className={`px-2 py-1.5 border rounded text-center truncate ${
                          completed
                            ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 font-medium'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400'
                        }`}
                      >
                        {st}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {promo.evidence.map((ev) => (
                    <span key={ev.evidenceId} className="inline-flex items-center gap-1 font-mono">
                      {ev.result === 'passed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      )}
                      {ev.category}: {ev.result}
                    </span>
                  ))}
                </div>
                {promo.approval && (
                  <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    Approved by {promo.approval.approvedBy} ({promo.approval.approvalRecordId}) at{' '}
                    {promo.approval.approvedAt}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-column split: BND-001 Split Bundles + Unknown Capability Protocol */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Package className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              BND-001 Split OperatorCapabilityBundle vs ModelWeightArtifact
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {bundles.map((b) => (
              <div key={b.bundleId} className="p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {b.capabilityId} v{b.version}
                  </span>
                  <span className="font-mono text-blue-700 dark:text-blue-400">{b.installStage}</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Ops: {b.customOps.map((o) => `${o.opName} (${o.inputShapesSchema})`).join(' · ')}
                </div>
                <div className="space-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  {b.runtimeTargets.map((rt) => (
                    <div key={rt.platformKey} className="flex items-center justify-between">
                      <span>
                        {rt.platformKey} · {rt.abiTag}
                      </span>
                      <span
                        className={
                          rt.available
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {rt.available ? 'installed' : 'pending_build'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  Referenced ModelWeightArtifacts (stored separately in CAS):{' '}
                  {b.linkedWeightArtifacts.map((w) => `${w.modelName} (${w.sizeGb} GB)`).join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Unknown Capability Protocol (Non-Destructive Onboarding)
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {unknownCaps.map((u) => {
              const idx = UNKNOWN_STAGES.indexOf(u.stage);
              const nextStage = idx < UNKNOWN_STAGES.length - 1 ? UNKNOWN_STAGES[idx + 1] : null;
              return (
                <div key={u.id} className="p-5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {u.subjectName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {u.detectedFormat} · sha256:{u.sha256}
                      </div>
                    </div>
                    <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                      {u.stage}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">{u.integrationNote}</div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Unrecognized keys preserved: {u.unrecognizedKeys.join(', ')}
                  </div>
                  {nextStage && (
                    <button
                      type="button"
                      onClick={() => onAdvanceUnknownCapability(u.id)}
                      className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded transition-colors"
                    >
                      Advance Stage → {nextStage}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
