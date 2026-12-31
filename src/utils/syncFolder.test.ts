import { describe, expect, it } from 'vitest';
import {
  buildBackupPayload,
  dataDiffersFromBase,
  decideSyncAction,
  mergeBackupData,
  readBackupFromFolder,
  snapshotForBase,
  writeBackupToFolder,
  type BackupFileEntry,
  type MergeableData,
} from './syncFolder';
import type { InventoryItem, ScheduleSlot, VehicleJob, WorkshopSettings } from '../types/workshop';
import type { CarModelSpec } from '../types/workshop';

class FakeFileHandle {
  content: string | Blob = '';
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  async getFile(): Promise<File> {
    return new File([this.content], this.name);
  }
  createWritable = async () => ({
    write: async (data: string | Blob) => {
      this.content = data;
    },
    close: async () => {},
  });
}

class FakeDirHandle {
  files = new Map<string, FakeFileHandle>();
  dirs = new Map<string, FakeDirHandle>();
  kind = 'directory' as const;
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  async getFileHandle(name: string, opts?: { create?: boolean }) {
    let f = this.files.get(name);
    if (!f) {
      if (!opts?.create) throw new Error('not found: ' + name);
      f = new FakeFileHandle(name);
      this.files.set(name, f);
    }
    return f;
  }
  async getDirectoryHandle(name: string, opts?: { create?: boolean }) {
    let d = this.dirs.get(name);
    if (!d) {
      if (!opts?.create) throw new Error('not found: ' + name);
      d = new FakeDirHandle(name);
      this.dirs.set(name, d);
    }
    return d;
  }
  async *values() {
    for (const f of this.files.values()) yield { kind: 'file', name: f.name, getFile: () => f.getFile() };
  }
}

const asDir = (d: FakeDirHandle) => d as unknown as FileSystemDirectoryHandle;

const settings = {
  shopName: 'Taller',
  nif: 'B-1',
  address: 'Calle 1',
  phone: '+34 600 000 000',
  hourlyRateEur: 60,
  vatPct: 21,
  themeMode: 'darkstar',
} as WorkshopSettings;

const job = {
  id: 'job-1',
  otNumber: 'OT-1',
  plate: '1234 ABC',
  photos: [
    { id: 'ph-1', url: 'idb:ph-1', title: 'foto', category: 'Pieza Dañada', uploadedAt: 'Hoy', visibleToClient: true },
  ],
} as unknown as VehicleJob;

describe('folder sync backup', () => {
  it('builds payload and round-trips through a folder handle', async () => {
    const payload = await buildBackupPayload({
      jobs: [job],
      settings,
      schedule: [] as ScheduleSlot[],
      inventory: [] as InventoryItem[],
      customModels: {} as Record<string, CarModelSpec>,
    });
    expect(payload.data.app).toBe('bayzen');
    expect(payload.data.jobs[0].otNumber).toBe('OT-1');
    // IDB is unavailable in the test env, so blobs are skipped gracefully
    expect(payload.files).toEqual([]);

    const files: BackupFileEntry[] = [{ id: 'ph-1', blob: new Blob(['fake-photo']) }];
    const dir = asDir(new FakeDirHandle('sync'));
    await writeBackupToFolder(dir, { data: payload.data, files });

    const read = await readBackupFromFolder(dir);
    expect(read?.data.jobs[0].otNumber).toBe('OT-1');
    expect(read?.files).toHaveLength(1);
    expect(read?.files[0].id).toBe('ph-1');
    expect(await read!.files[0].blob.text()).toBe('fake-photo');
  });

  it('decideSyncAction: newer folder + clean local -> pull', () => {
    expect(
      decideSyncAction({ backupExportedAt: '2026-01-02T00:00:00Z', lastSyncAt: '2026-01-01T00:00:00Z', dirty: false })
    ).toBe('pull');
  });

  it('decideSyncAction: newer folder + dirty local -> conflict (never overwrite silently)', () => {
    expect(
      decideSyncAction({ backupExportedAt: '2026-01-02T00:00:00Z', lastSyncAt: '2026-01-01T00:00:00Z', dirty: true })
    ).toBe('conflict');
  });

  it('decideSyncAction: folder not newer -> skip regardless of dirty', () => {
    expect(
      decideSyncAction({ backupExportedAt: '2026-01-01T00:00:00Z', lastSyncAt: '2026-01-01T00:00:00Z', dirty: true })
    ).toBe('skip');
    expect(decideSyncAction({ backupExportedAt: null, lastSyncAt: null, dirty: false })).toBe('skip');
  });

  it('decideSyncAction: first sync (no lastSync) + clean -> pull', () => {
    expect(decideSyncAction({ backupExportedAt: '2026-01-02T00:00:00Z', lastSyncAt: null, dirty: false })).toBe('pull');
  });

  describe('mergeBackupData (entity 3-way merge)', () => {
    const job = (id: string, plate: string) => ({ id, plate }) as unknown as VehicleJob;
    const base: MergeableData = {
      jobs: [job('j1', '1111 AAA'), job('j2', '2222 BBB')],
      settings,
      schedule: [],
      inventory: [],
      customModels: {},
      invoiceCounters: { A: { year: 2026, seq: 3 }, AR: { year: 2026, seq: 1 } },
    };

    it('invoice counters merge by per-series maximum', () => {
      const local = { ...base, invoiceCounters: { A: { year: 2026, seq: 7 }, AR: { year: 2026, seq: 1 } } };
      const remote = { ...base, invoiceCounters: { A: { year: 2026, seq: 5 }, AR: { year: 2026, seq: 4 } } };
      const { data } = mergeBackupData(base, local, remote);
      expect(data.invoiceCounters).toEqual({ A: { year: 2026, seq: 7 }, AR: { year: 2026, seq: 4 } });
    });

    it('local-only change wins for its entity, remote-only for the other', () => {
      const local = { ...base, jobs: [job('j1', '1111 AAA'), job('j2', '2222 NEW')] };
      const remote = { ...base, jobs: [job('j1', '9999 REM'), job('j2', '2222 BBB')] };
      const { data, conflicts } = mergeBackupData(base, local, remote);
      expect(conflicts).toEqual([]);
      expect(data.jobs.map((j) => j.plate)).toEqual(['9999 REM', '2222 NEW']);
    });

    it('both sides changed the same entity differently -> conflict', () => {
      const local = { ...base, jobs: [job('j1', '1111 LOC'), job('j2', '2222 BBB')] };
      const remote = { ...base, jobs: [job('j1', '1111 REM'), job('j2', '2222 BBB')] };
      const { conflicts } = mergeBackupData(base, local, remote);
      expect(conflicts).toEqual(['job:j1']);
    });

    it('remote deletion of untouched entity propagates; delete vs edit conflicts', () => {
      const remote = { ...base, jobs: [job('j1', '1111 AAA')] }; // j2 deleted remotely
      const localClean = { ...base };
      const clean = mergeBackupData(base, localClean, remote);
      expect(clean.conflicts).toEqual([]);
      expect(clean.data.jobs.map((j) => j.id)).toEqual(['j1']);

      const localEdit = { ...base, jobs: [job('j1', '1111 AAA'), job('j2', '2222 EDIT')] };
      const clash = mergeBackupData(base, localEdit, remote);
      expect(clash.conflicts).toEqual(['job:j2']);
    });

    it('new entities from both sides are kept', () => {
      const local = { ...base, jobs: [...base.jobs, job('j3', '3333 CCC')] };
      const remote = { ...base, jobs: [...base.jobs, job('j4', '4444 DDD')] };
      const { data, conflicts } = mergeBackupData(base, local, remote);
      expect(conflicts).toEqual([]);
      expect(data.jobs.map((j) => j.id).sort()).toEqual(['j1', 'j2', 'j3', 'j4']);
    });

    it('duplicate invoice numbers across jobs surface as conflict (multi-PC issuance)', () => {
      const local = {
        ...base,
        jobs: [job('j1', '1111 AAA'), job('j2', '2222 BBB')],
      } as MergeableData;
      (local.jobs[0] as unknown as VehicleJob).invoiceNumber = 'A-2026-0001';
      const remote = {
        ...base,
        jobs: [job('j1', '1111 AAA'), job('j2', '2222 BBB')],
      } as MergeableData;
      (remote.jobs[1] as unknown as VehicleJob).invoiceNumber = 'A-2026-0001';
      const { conflicts } = mergeBackupData(base, local, remote);
      expect(conflicts).toContain('duplicate-invoice:A-2026-0001');
    });

    it('undefined-valued keys (dropped in JSON persistence) do not fake a conflict', () => {
      const localJob = { id: 'j1', plate: '1111 AAA', timerRunning: undefined, discountPct: undefined } as unknown as VehicleJob;
      const local = { ...base, jobs: [localJob, job('j2', '2222 BBB')] };
      const remote = { ...base, jobs: [job('j1', '9999 REM'), job('j2', '2222 BBB')] };
      const { data, conflicts } = mergeBackupData(base, local, remote);
      expect(conflicts).toEqual([]);
      expect(data.jobs[0].plate).toBe('9999 REM');
    });

    it('settings merge per field; same-field divergence conflicts', () => {
      const local = { ...base, settings: { ...settings, hourlyRateEur: 70 } };
      const remote = { ...base, settings: { ...settings, vatPct: 10 } };
      const ok = mergeBackupData(base, local, remote);
      expect(ok.conflicts).toEqual([]);
      expect(ok.data.settings.hourlyRateEur).toBe(70);
      expect(ok.data.settings.vatPct).toBe(10);

      const remoteBoth = { ...base, settings: { ...settings, hourlyRateEur: 80 } };
      expect(mergeBackupData(base, local, remoteBoth).conflicts).toEqual(['settings:hourlyRateEur']);
    });

    it('snapshotForBase fingerprints data: urls but keeps ids/refs', () => {
      const withPhoto = {
        ...base,
        jobs: [
          {
            id: 'j1',
            plate: '1111 AAA',
            photos: [{ id: 'p1', url: 'data:image/jpeg;base64,' + 'A'.repeat(500) }],
            documents: [],
          } as unknown as VehicleJob,
        ],
      };
      const snap = snapshotForBase(withPhoto);
      expect(snap.jobs[0].photos?.[0].url.length).toBeLessThan(80);
      // merge vs identical snapshot must not conflict (fingerprint comparison)
      const merged = mergeBackupData(snap, withPhoto, snap);
      expect(merged.conflicts).toEqual([]);
      expect(merged.data.jobs[0].photos?.[0].url.startsWith('data:')).toBe(true);
    });
  });

  it('dataDiffersFromBase ignores stopwatch volatility but detects real edits', () => {
    const mk = (plate: string, extra: Record<string, unknown> = {}) =>
      ({ id: 'j1', plate, ...extra }) as unknown as VehicleJob;
    const ref: MergeableData = {
      jobs: [mk('1111 AAA')],
      settings,
      schedule: [],
      inventory: [],
      customModels: {},
      invoiceCounters: {},
    };
    const timed: MergeableData = {
      ...ref,
      jobs: [mk('1111 AAA', { timerElapsedSec: 999, timerRunning: true })],
    };
    expect(dataDiffersFromBase(ref, timed)).toBe(false);
    const edited: MergeableData = { ...ref, jobs: [mk('9999 ZZZ')] };
    expect(dataDiffersFromBase(ref, edited)).toBe(true);
  });

  it('buildBackupPayload includes custom model GLB idb references without crashing', async () => {
    const payload = await buildBackupPayload({
      jobs: [],
      settings,
      schedule: [] as ScheduleSlot[],
      inventory: [] as InventoryItem[],
      customModels: {
        'custom-1': { id: 'custom-1', glbUrl: 'idb:glb-custom-1' } as unknown as CarModelSpec,
      },
    });
    // IDB unavailable in test env -> blob skipped gracefully, model spec preserved
    expect(payload.files).toEqual([]);
    expect(payload.data.customModels['custom-1']?.glbUrl).toBe('idb:glb-custom-1');
  });

  it('returns null when no backup file exists', async () => {
    const dir = asDir(new FakeDirHandle('empty'));
    expect(await readBackupFromFolder(dir)).toBeNull();
  });
});
