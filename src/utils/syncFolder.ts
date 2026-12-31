// Folder sync: periodically writes a full backup (data + photo/document blobs)
// into a user-picked folder, so several workshop PCs can share state through a
// synced folder (Dropbox/Drive/network share) without a server.

import { idbGetFile, idbPutFile } from './idbStore';
import type { InventoryItem, ScheduleSlot, VehicleJob, WorkshopSettings } from '../types/workshop';
import type { CarModelSpec } from '../types/workshop';
import { mergeInvoiceCounters, type InvoiceCounters } from './workshopUtils';

export interface BackupData {
  app: 'bayzen';
  version: 1;
  exportedAt: string;
  jobs: VehicleJob[];
  settings: WorkshopSettings;
  schedule: ScheduleSlot[];
  inventory: InventoryItem[];
  customModels: Record<string, CarModelSpec>;
  /** Correlative invoice counters per series (optional for older backups) */
  invoiceCounters?: InvoiceCounters;
}

export interface BackupFileEntry {
  id: string;
  blob: Blob;
}

const SYNC_DB = 'bayzen-sync-store';
const SYNC_VERSION = 1;
const HANDLE_KEY = 'dirHandle';
const BACKUP_NAME = 'bayzen-backup.json';
const FILES_DIR = 'files';

function openSyncDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SYNC_DB, SYNC_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('kv')) {
        req.result.createObjectStore('kv');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSyncHandle(handle: FileSystemDirectoryHandle): Promise<boolean> {
  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(handle, HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

export async function loadSyncHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openSyncDb();
    return await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const req = db.transaction('kv', 'readonly').objectStore('kv').get(HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export function isSyncSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function pickSyncDirectory(): Promise<FileSystemDirectoryHandle | null> {
  const picker = (window as unknown as Record<string, unknown>).showDirectoryPicker;
  if (typeof picker !== 'function') return null;
  try {
    const handle = await (picker as () => Promise<FileSystemDirectoryHandle>)();
    await saveSyncHandle(handle);
    return handle;
  } catch {
    return null; // user cancelled or unavailable
  }
}

export async function ensureSyncPermission(
  handle: FileSystemDirectoryHandle,
  request: boolean
): Promise<boolean> {
  const opts = { mode: 'readwrite' } as const;
  const query = (handle as unknown as { queryPermission: (o: typeof opts) => Promise<string> })
    .queryPermission;
  if (typeof query !== 'function') return true;
  if ((await query.call(handle, opts)) === 'granted') return true;
  if (!request) return false;
  const grant = (handle as unknown as { requestPermission: (o: typeof opts) => Promise<string> })
    .requestPermission;
  return typeof grant === 'function' && (await grant.call(handle, opts)) === 'granted';
}

function sanitizeFileName(id: string): string {
  return id.replace(/[^A-Za-z0-9_-]/g, '_');
}

function collectIdbIds(jobs: VehicleJob[], customModels: Record<string, CarModelSpec>): string[] {
  const ids = new Set<string>();
  for (const job of jobs) {
    for (const p of job.photos ?? []) if (p.url.startsWith('idb:')) ids.add(p.url.slice(4));
    for (const d of job.documents ?? []) if (d.url.startsWith('idb:')) ids.add(d.url.slice(4));
  }
  for (const spec of Object.values(customModels)) {
    if (spec.glbUrl.startsWith('idb:')) ids.add(spec.glbUrl.slice(4));
  }
  return [...ids];
}

export async function buildBackupPayload(state: {
  jobs: VehicleJob[];
  settings: WorkshopSettings;
  schedule: ScheduleSlot[];
  inventory: InventoryItem[];
  customModels: Record<string, CarModelSpec>;
  invoiceCounters?: InvoiceCounters;
}): Promise<{ data: BackupData; files: BackupFileEntry[] }> {
  const data: BackupData = {
    app: 'bayzen',
    version: 1,
    exportedAt: new Date().toISOString(),
    jobs: state.jobs,
    settings: state.settings,
    schedule: state.schedule,
    inventory: state.inventory,
    customModels: state.customModels,
    invoiceCounters: state.invoiceCounters ?? {},
  };
  const files: BackupFileEntry[] = [];
  for (const id of collectIdbIds(state.jobs, state.customModels)) {
    const blob = await idbGetFile(id);
    if (blob) files.push({ id, blob });
  }
  return { data, files };
}

async function writeTextFile(dir: FileSystemDirectoryHandle, name: string, content: string | Blob) {
  const fileHandle = await dir.getFileHandle(name, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

export async function writeBackupToFolder(
  handle: FileSystemDirectoryHandle,
  payload: { data: BackupData; files: BackupFileEntry[] }
): Promise<void> {
  await writeTextFile(handle, BACKUP_NAME, JSON.stringify(payload.data));
  if (payload.files.length > 0) {
    const dir = await handle.getDirectoryHandle(FILES_DIR, { create: true });
    for (const f of payload.files) {
      await writeTextFile(dir, sanitizeFileName(f.id), f.blob);
    }
  }
}

export async function readBackupFromFolder(
  handle: FileSystemDirectoryHandle
): Promise<{ data: BackupData; files: BackupFileEntry[] } | null> {
  try {
    const fileHandle = await handle.getFileHandle(BACKUP_NAME);
    const file = await fileHandle.getFile();
    const parsed = JSON.parse(await file.text()) as BackupData;
    if (!parsed || parsed.app !== 'bayzen' || !Array.isArray(parsed.jobs)) return null;
    const files: BackupFileEntry[] = [];
    try {
      const dir = await handle.getDirectoryHandle(FILES_DIR);
      for await (const entry of dir.values()) {
        if (entry.kind !== 'file') continue;
        const fh = entry as FileSystemFileHandle;
        files.push({ id: fh.name, blob: await fh.getFile() });
      }
    } catch {
      /* files dir optional */
    }
    return { data: parsed, files };
  } catch {
    return null;
  }
}

export type SyncDecision = 'pull' | 'skip' | 'conflict';

/**
 * Decides what to do when a shared-folder backup exists:
 * - 'skip'     folder copy is not newer than our last sync (or missing)
 * - 'pull'     folder copy is newer and this device has no unsynced local changes
 * - 'conflict' folder copy is newer BUT this device edited data after its last
 *              sync — overwriting either side silently would lose work, so the
 *              user must choose which copy wins.
 */
export function decideSyncAction(args: {
  backupExportedAt: string | null;
  lastSyncAt: string | null;
  dirty: boolean;
}): SyncDecision {
  if (!args.backupExportedAt) return 'skip';
  if (args.lastSyncAt && args.backupExportedAt <= args.lastSyncAt) return 'skip';
  return args.dirty ? 'conflict' : 'pull';
}

// --- Entity-level three-way merge -------------------------------------------
// base = last successfully synced snapshot (kept per device). For each entity:
//   local == base  -> take remote (incl. remote deletion)
//   remote == base -> take local
//   local == remote -> take it
//   otherwise      -> conflict (both sides changed the same entity differently)
// Settings merge field-by-field with the same rules. Any conflict aborts the
// automatic merge so the manual resolution UI decides — nothing is lost silently.

export interface MergeableData {
  jobs: VehicleJob[];
  settings: WorkshopSettings;
  schedule: ScheduleSlot[];
  inventory: InventoryItem[];
  customModels: Record<string, CarModelSpec>;
  invoiceCounters: InvoiceCounters;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  const rec = value as Record<string, unknown>;
  return (
    '{' +
    Object.keys(rec)
      .sort()
      // JSON persistence drops undefined-valued keys; ignore them so in-memory
      // objects (which may carry explicit undefined) compare equal to stored ones.
      .filter((k) => rec[k] !== undefined)
      .map((k) => JSON.stringify(k) + ':' + stableStringify(rec[k]))
      .join(',') +
    '}'
  );
}

const deepEqual = (a: unknown, b: unknown) => stableStringify(a) === stableStringify(b);

function fingerprintUrl(url: string): string {
  return url.startsWith('data:') ? `${url.slice(0, 48)}:~${url.length}` : url;
}

/**
 * Job view used only for equality checks: data: URLs replaced by fingerprints,
 * and volatile stopwatch fields neutralized — a running timer ticks every
 * second and would otherwise manufacture a conflict on every merge.
 */
function comparableJob(j: VehicleJob): VehicleJob {
  return {
    ...j,
    timerRunning: false,
    timerElapsedSec: 0,
    photos: (j.photos ?? []).map((p) => ({ ...p, url: fingerprintUrl(p.url) })),
    documents: (j.documents ?? []).map((d) => ({ ...d, url: fingerprintUrl(d.url) })),
  };
}

function mergeEntityList<T extends { id: string }>(
  base: T[],
  local: T[],
  remote: T[],
  label: string,
  conflicts: string[],
  comparable: (e: T) => unknown = (e) => e
): T[] {
  const byId = (arr: T[]) => new Map(arr.map((e) => [e.id, e]));
  const bMap = byId(base);
  const lMap = byId(local);
  const rMap = byId(remote);
  const orderedIds: string[] = [];
  const seen = new Set<string>();
  for (const e of [...remote, ...local, ...base]) {
    if (!seen.has(e.id)) {
      seen.add(e.id);
      orderedIds.push(e.id);
    }
  }
  const out: T[] = [];
  for (const id of orderedIds) {
    const b = bMap.get(id);
    const l = lMap.get(id);
    const r = rMap.get(id);
    const cb = b ? comparable(b) : undefined;
    const cl = l ? comparable(l) : undefined;
    const cr = r ? comparable(r) : undefined;
    if (deepEqual(cl, cb)) {
      if (r) out.push(r);
    } else if (deepEqual(cr, cb)) {
      if (l) out.push(l);
    } else if (deepEqual(cl, cr)) {
      if (l) out.push(l);
    } else {
      conflicts.push(`${label}:${id}`);
      if (l) out.push(l); // placeholder; caller aborts merge on any conflict
    }
  }
  return out;
}

export function mergeBackupData(
  base: MergeableData,
  local: MergeableData,
  remote: MergeableData
): { data: MergeableData; conflicts: string[] } {
  const conflicts: string[] = [];
  const jobs = mergeEntityList(base.jobs, local.jobs, remote.jobs, 'job', conflicts, comparableJob);
  const inventory = mergeEntityList(base.inventory, local.inventory, remote.inventory, 'inventory', conflicts);
  const schedule = mergeEntityList(base.schedule, local.schedule, remote.schedule, 'schedule', conflicts);

  const customModels: Record<string, CarModelSpec> = {};
  const modelKeys = new Set([
    ...Object.keys(base.customModels),
    ...Object.keys(local.customModels),
    ...Object.keys(remote.customModels),
  ]);
  for (const key of modelKeys) {
    const b = base.customModels[key];
    const l = local.customModels[key];
    const r = remote.customModels[key];
    if (deepEqual(l, b)) {
      if (r) customModels[key] = r;
    } else if (deepEqual(r, b)) {
      if (l) customModels[key] = l;
    } else if (deepEqual(l, r)) {
      if (l) customModels[key] = l;
    } else {
      conflicts.push(`model:${key}`);
      if (l) customModels[key] = l;
    }
  }

  const settings = { ...local.settings };
  const settingKeys = new Set([
    ...Object.keys(base.settings),
    ...Object.keys(local.settings),
    ...Object.keys(remote.settings),
  ]) as Set<keyof WorkshopSettings>;
  for (const key of settingKeys) {
    const b = base.settings[key];
    const l = local.settings[key];
    const r = remote.settings[key];
    const target = settings as unknown as Record<string, unknown>;
    if (deepEqual(l, b)) {
      if (r !== undefined) target[key] = r;
    } else if (deepEqual(r, b)) {
      if (l !== undefined) target[key] = l;
    } else if (!deepEqual(l, r)) {
      conflicts.push(`settings:${key}`);
    }
  }

  // Duplicate correlative numbers across different jobs (two PCs issuing the
  // same invoice/credit-note number while offline) must surface as a conflict,
  // never merge silently — renumbering silently would break legal correlativity.
  const seenNumbers = new Map<string, string>();
  const checkDuplicate = (number: string | undefined, jobId: string) => {
    if (!number) return;
    const prev = seenNumbers.get(number);
    if (prev && prev !== jobId) conflicts.push(`duplicate-invoice:${number}`);
    else seenNumbers.set(number, jobId);
  };
  for (const j of jobs) {
    checkDuplicate(j.invoiceNumber, j.id);
    for (const n of j.creditNotes ?? []) checkDuplicate(n.number, j.id);
    if (j.creditNoteNumber) checkDuplicate(j.creditNoteNumber, j.id);
  }

  // Counters only move forward: take the per-series maximum of both sides.
  // (Duplicate numbers already issued are caught by the duplicate check above.)
  const invoiceCounters = mergeInvoiceCounters(local.invoiceCounters ?? {}, remote.invoiceCounters ?? {});

  return { data: { jobs, settings, schedule, inventory, customModels, invoiceCounters }, conflicts };
}

/**
 * Snapshot stored as the merge base. Photo/document data: URLs are replaced by
 * a short fingerprint (prefix + length) so localStorage quota stays sane; the
 * fingerprint still distinguishes different contents well enough for merging.
 */
export function snapshotForBase(data: MergeableData): MergeableData {
  return {
    ...data,
    jobs: data.jobs.map(comparableJob),
  };
}

/**
 * True when local data differs from the last-synced base snapshot (ignoring
 * volatile stopwatch fields). Used at startup so a lost dirty flag (e.g. the
 * browser was killed before flushing localStorage) cannot cause a silent
 * overwrite pull over unsynced local edits.
 */
export function dataDiffersFromBase(base: MergeableData, local: MergeableData): boolean {
  const norm = (d: MergeableData) => ({
    jobs: d.jobs.map(comparableJob),
    settings: d.settings,
    schedule: d.schedule,
    inventory: d.inventory,
    customModels: d.customModels,
  });
  return !deepEqual(norm(base), norm(local));
}

export async function restoreBackupFiles(files: BackupFileEntry[]): Promise<number> {
  let restored = 0;
  for (const f of files) {
    if (await idbPutFile(f.id, f.blob)) restored++;
  }
  return restored;
}
