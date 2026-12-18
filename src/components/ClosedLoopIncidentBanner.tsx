import React from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  buildIncidentDossierJson,
  type ClosedLoopIncidentRecord,
} from '../engine/closedLoop';

export interface ClosedLoopIncidentBannerProps {
  incidents: ClosedLoopIncidentRecord[];
  onResolveIncident: (incidentId: string) => void;
  onNavigateDomain: (domainId: string) => void;
}

export const ClosedLoopIncidentBanner: React.FC<ClosedLoopIncidentBannerProps> = ({
  incidents,
  onResolveIncident,
  onNavigateDomain,
}) => {
  const activeIncidents = incidents.filter((inc) => inc.status === 'ACTIVE');
  if (activeIncidents.length === 0) return null;

  const latest = activeIncidents[0];

  const handleDownloadDossier = () => {
    const artifact = buildIncidentDossierJson(latest);
    const blob = new Blob([artifact.content], { type: artifact.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="alert"
      data-testid="closed-loop-incident-banner"
      className="border-b border-rose-200 dark:border-rose-900/80 bg-rose-50/95 dark:bg-rose-950/60 px-4 sm:px-6 py-3"
    >
      <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <ShieldAlert className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-mono font-semibold text-rose-800 dark:text-rose-300">
                {latest.incidentId}
              </span>
              <span className="text-rose-400" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-rose-950 dark:text-rose-100">
                {latest.headline}
              </span>
              {activeIncidents.length > 1 && (
                <span className="font-mono text-[11px] text-rose-700 dark:text-rose-300">
                  (+{activeIncidents.length - 1} more active)
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-rose-800/90 dark:text-rose-200/90">
              <span>
                Quarantined:{' '}
                {latest.quarantinedSubjectNames.length > 0
                  ? latest.quarantinedSubjectNames.join(', ')
                  : 'None'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Paused Jobs:{' '}
                {latest.pausedJobIds.length > 0
                  ? `${latest.pausedJobIds.length} (${latest.pausedJobIds.join(', ')})`
                  : '0 active workers'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Dossier SHA-256: {latest.dossierSha256.slice(0, 12)}…</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="incident-banner-wal-btn"
            onClick={() => onNavigateDomain('uai1')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>WAL Ledger</span>
          </button>

          <button
            type="button"
            data-testid="incident-banner-security-btn"
            onClick={() => onNavigateDomain('security')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Security Quarantine</span>
          </button>

          <button
            type="button"
            data-testid="incident-banner-dossier-btn"
            onClick={handleDownloadDossier}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Dossier JSON</span>
          </button>

          <button
            type="button"
            data-testid="incident-banner-resolve-btn"
            onClick={() => onResolveIncident(latest.incidentId)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-rose-700 hover:bg-rose-800 text-white transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Resolve &amp; Resume</span>
          </button>
        </div>
      </div>
    </div>
  );
};
