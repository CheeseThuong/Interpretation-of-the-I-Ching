/**
 * Offline-First Workspace Backup & Restore (Master Prompt V5 — Section 31).
 *
 * Exports and imports all local user artifacts cleanly as a single versioned JSON file:
 * - Birth profiles & saved natal chart inputs
 * - Saved V5 13-section Local Qwen / Rule-Engine reports
 * - Journal & divination reading history
 * - Historical verification / temporal feedback notes
 * - Favorite classical passages
 * - Local AI preferences (profile/model selection — NEVER exports any secrets)
 */

import { localRagEngine } from '../rag-local/localRagEngine';

export const WORKSPACE_BACKUP_SCHEMA_VERSION = '5.0.0';

const ALLOWED_BACKUP_PREFIXES = [
  'chudich_',
  'chu_dich_',
  'kinh_dich_',
  'ziwei_',
] as const;

const EXCLUDED_SECRET_KEYS = new Set([
  'chudich_cloud_ai_settings_v1',
  'chudich_ollama_custom_url',
]);

export interface WorkspaceBackupPayload {
  schemaVersion: string;
  exportedAt: string;
  app: 'Chu Dịch Thư Viện';
  storageEntries: Record<string, string>;
  installedKnowledgePacks: Array<{
    packId: string;
    version: string;
    chunkCount: number;
    sha256: string;
  }>;
}

function isExportableKey(key: string): boolean {
  if (EXCLUDED_SECRET_KEYS.has(key)) return false;
  return ALLOWED_BACKUP_PREFIXES.some((p) => key.startsWith(p));
}

export function buildWorkspaceBackup(): WorkspaceBackupPayload {
  const storageEntries: Record<string, string> = {};
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !isExportableKey(k)) continue;
      const val = localStorage.getItem(k);
      if (val !== null) storageEntries[k] = val;
    }
  }

  const installedKnowledgePacks = localRagEngine
    .getPackStatusList()
    .filter((p) => p.installed)
    .map((p) => ({
      packId: p.packId,
      version: p.version,
      chunkCount: p.chunkCount,
      sha256: p.sha256,
    }));

  return {
    schemaVersion: WORKSPACE_BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'Chu Dịch Thư Viện',
    storageEntries,
    installedKnowledgePacks,
  };
}

export function exportWorkspaceBackupJson(): string {
  return JSON.stringify(buildWorkspaceBackup(), null, 2);
}

export function downloadWorkspaceBackupFile(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const json = exportWorkspaceBackupJson();
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `chu-dich-thu-vien-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface RestoreBackupSummary {
  restoredKeys: number;
  skippedKeys: number;
  schemaVersion: string;
  exportedAt: string;
}

export function importWorkspaceBackupJson(rawJson: string): RestoreBackupSummary {
  const parsed = JSON.parse(rawJson) as Partial<WorkspaceBackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !parsed.storageEntries || typeof parsed.storageEntries !== 'object') {
    throw new Error('Tệp sao lưu không đúng định dạng Chu Dịch Thư Viện (thiếu storageEntries).');
  }

  let restoredKeys = 0;
  let skippedKeys = 0;

  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    for (const [k, v] of Object.entries(parsed.storageEntries)) {
      if (!isExportableKey(k) || typeof v !== 'string') {
        skippedKeys++;
        continue;
      }
      localStorage.setItem(k, v);
      restoredKeys++;
    }
    window.dispatchEvent(new CustomEvent('chudich-workspace-restored'));
  }

  return {
    restoredKeys,
    skippedKeys,
    schemaVersion: parsed.schemaVersion || 'unknown',
    exportedAt: parsed.exportedAt || 'unknown',
  };
}

