/**
 * Full Workspace JSON Snapshot Backup & Cryptographic Integrity Validation.
 * Produces deterministic SHA-256 signed JSON archives of UMEP Studio state
 * and strictly validates imported backups before hydrating application state.
 */

import { sha256HexSync } from './sia';

export const WORKSPACE_BACKUP_SCHEMA = 'UMEP-WORKSPACE-SNAPSHOT-v4';

export interface WorkspaceBackupSummary {
  subjectsCount: number;
  datasetsCount: number;
  jobsCount: number;
  commitsCount: number;
  specSamplesCount: number;
  pinnedLabsCount: number;
}

export interface WorkspaceBackupArtifact {
  schema: typeof WORKSPACE_BACKUP_SCHEMA;
  exportedAt: string;
  sha256: string;
  filename: string;
  summary: WorkspaceBackupSummary;
  jsonText: string;
}

export interface WorkspaceRestoreResult<T> {
  ok: true;
  workspace: T;
  checksum: string;
  exportedAt: string;
  summary: WorkspaceBackupSummary;
}

export interface WorkspaceRestoreError {
  ok: false;
  error: string;
}

function summarizeWorkspace(raw: Record<string, unknown>): WorkspaceBackupSummary {
  const spec =
    raw.specialization && typeof raw.specialization === 'object'
      ? (raw.specialization as Record<string, unknown>)
      : {};
  return {
    subjectsCount: Array.isArray(raw.subjects) ? raw.subjects.length : 0,
    datasetsCount: Array.isArray(raw.datasets) ? raw.datasets.length : 0,
    jobsCount: Array.isArray(raw.jobs) ? raw.jobs.length : 0,
    commitsCount: Array.isArray(raw.commits) ? raw.commits.length : 0,
    specSamplesCount: Array.isArray(spec.samples) ? spec.samples.length : 0,
    pinnedLabsCount: Array.isArray(raw.pinnedDomains) ? raw.pinnedDomains.length : 0,
  };
}

export function buildWorkspaceSnapshot<T extends object>(
  workspace: T,
  exportedAt = new Date().toISOString()
): WorkspaceBackupArtifact {
  const payloadRecord = workspace as unknown as Record<string, unknown>;
  const canonicalPayload = JSON.stringify(workspace);
  const sha256 = sha256HexSync(`${WORKSPACE_BACKUP_SCHEMA}|${canonicalPayload}`);
  const summary = summarizeWorkspace(payloadRecord);

  const envelope = {
    schema: WORKSPACE_BACKUP_SCHEMA,
    exportedAt,
    sha256,
    summary,
    workspace,
  };

  const jsonText = JSON.stringify(envelope, null, 2);
  const filename = `umep_workspace_backup_${sha256.slice(0, 8)}.json`;

  return {
    schema: WORKSPACE_BACKUP_SCHEMA,
    exportedAt,
    sha256,
    filename,
    summary,
    jsonText,
  };
}

export function validateWorkspaceSnapshotText<T>(
  rawText: string
): WorkspaceRestoreResult<T> | WorkspaceRestoreError {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'Backup file is empty.' };
  }
  if (rawText.length > 8 * 1024 * 1024) {
    return { ok: false, error: 'Backup file exceeds 8 MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in workspace backup file.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Workspace backup root must be a JSON object.' };
  }

  const env = parsed as Record<string, unknown>;
  if (env.schema !== WORKSPACE_BACKUP_SCHEMA) {
    return {
      ok: false,
      error: `Unsupported backup schema "${String(env.schema ?? 'missing')}". Expected ${WORKSPACE_BACKUP_SCHEMA}.`,
    };
  }

  if (!env.workspace || typeof env.workspace !== 'object' || Array.isArray(env.workspace)) {
    return { ok: false, error: 'Backup envelope is missing a valid "workspace" payload object.' };
  }

  const ws = env.workspace as Record<string, unknown>;
  if (
    !Array.isArray(ws.subjects) ||
    !Array.isArray(ws.datasets) ||
    !Array.isArray(ws.jobs) ||
    !ws.specialization ||
    typeof ws.specialization !== 'object'
  ) {
    return {
      ok: false,
      error: 'Workspace payload is missing required collections (subjects, datasets, jobs, specialization).',
    };
  }

  const expectedHash = sha256HexSync(`${WORKSPACE_BACKUP_SCHEMA}|${JSON.stringify(env.workspace)}`);
  if (typeof env.sha256 !== 'string' || env.sha256 !== expectedHash) {
    return {
      ok: false,
      error: 'SHA-256 integrity verification failed — backup file was modified or truncated.',
    };
  }

  return {
    ok: true,
    workspace: env.workspace as T,
    checksum: expectedHash,
    exportedAt: typeof env.exportedAt === 'string' ? env.exportedAt : new Date().toISOString(),
    summary: summarizeWorkspace(ws),
  };
}
