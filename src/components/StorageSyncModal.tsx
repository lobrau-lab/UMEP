import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Download,
  HardDrive,
  Upload,
  X,
} from 'lucide-react';
import type { EngineeringSubject, JobLeaseRecord } from '../engine/contracts';
import {
  buildOptionalCloudSyncArtifacts,
  type AppliedFoundryPreset,
  type ClosedLoopIncidentRecord,
} from '../engine/closedLoop';

export interface StorageSyncModalProps {
  open: boolean;
  onClose: () => void;
  lastAutosavedAt: string;
  subjects: EngineeringSubject[];
  jobs: JobLeaseRecord[];
  incidents: ClosedLoopIncidentRecord[];
  appliedPreset: AppliedFoundryPreset | null;
  quarantinedCount: number;
  onExportBackup: () => void;
  onTriggerImportBackup: () => void;
}

export const StorageSyncModal: React.FC<StorageSyncModalProps> = ({
  open,
  onClose,
  lastAutosavedAt,
  subjects,
  jobs,
  incidents,
  appliedPreset,
  quarantinedCount,
  onExportBackup,
  onTriggerImportBackup,
}) => {
  const [connectorNotice, setConnectorNotice] = useState<string | null>(null);

  if (!open) return null;

  const handleDownloadConnector = (target: 'firestore' | 'postgres') => {
    const artifacts = buildOptionalCloudSyncArtifacts({
      subjects,
      jobs,
      incidents,
      appliedPreset,
    });
    const item = target === 'firestore' ? artifacts.firestore : artifacts.postgres;
    const blob = new Blob([item.content], { type: item.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.filename;
    a.click();
    URL.revokeObjectURL(url);
    setConnectorNotice(
      `Exported ${item.filename} (SHA-256 ${item.sha256.slice(0, 12)}…) · Local-First mode remains active.`
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="storage-sync-modal-title"
      data-testid="storage-sync-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="storage-sync-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              Workspace Persistence &amp; Optional Cloud Connectors
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Local-First browser autosave plus SHA-256 signed JSON archives remain the default storage engine, with optional cloud export templates ready whenever needed.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close storage settings"
            data-testid="close-storage-sync-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
          {/* Active Mode: Local-First + Signed JSON Backup */}
          <section className="rounded-md border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/25 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                  Active Engine · LocalStorage Autosave + Signed JSON Backups
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                ACTIVE · Saved {lastAutosavedAt}Z
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums pt-1 border-t border-emerald-200/70 dark:border-emerald-900/50">
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Subjects / Quarantined</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {subjects.length} / {quarantinedCount}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Training Leases</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">{jobs.length}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">WAL Incidents</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {incidents.length} ({incidents.filter((i) => i.status === 'ACTIVE').length} active)
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Foundry Preset</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {appliedPreset ? appliedPreset.presetId : 'Not applied'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="storage-modal-export-backup-btn"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Signed JSON Backup</span>
              </button>
              <button
                type="button"
                data-testid="storage-modal-import-backup-btn"
                onClick={onTriggerImportBackup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Restore Verified JSON Archive</span>
              </button>
            </div>
          </section>

          {/* Optional Cloud Sync Export Connectors */}
          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Optional Cloud Persistence Blueprints (Offline-Safe Exports)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Keep your workbench local-first with zero required login, or export ready-to-deploy schemas for Firebase Firestore or Cloud SQL PostgreSQL at any time.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                    <Cloud className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Firebase Firestore Sync</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">OPTIONAL</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Exports a structured multi-collection JSON payload plus user-scoped security rules for subjects, jobs, WAL incidents, and active Foundry presets.
                </p>
                <button
                  type="button"
                  data-testid="export-optional-firestore-btn"
                  onClick={() => handleDownloadConnector('firestore')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Firestore Blueprint (.json)</span>
                </button>
              </div>

              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                    <Database className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Cloud SQL PostgreSQL</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">OPTIONAL</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Exports idempotent PostgreSQL 16+ DDL tables and seed upsert statements for relational WAL incident history, jobs, and Foundry presets.
                </p>
                <button
                  type="button"
                  data-testid="export-optional-postgres-btn"
                  onClick={() => handleDownloadConnector('postgres')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export PostgreSQL Schema (.sql)</span>
                </button>
              </div>
            </div>

            {connectorNotice && (
              <div
                data-testid="storage-connector-notice"
                className="px-3 py-2 rounded-md border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 font-mono text-[11px] text-emerald-800 dark:text-emerald-300"
              >
                {connectorNotice}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
