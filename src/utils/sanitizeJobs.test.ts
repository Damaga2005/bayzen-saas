import { describe, expect, it } from 'vitest';
import { sanitizeJobs } from './workshopUtils';

const validJob = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  plate: '1234 ABC',
  otNumber: 'OT-1',
  modelId: 'vw-golf-8',
  km: 50000,
  items: [],
  pins: [],
  zones: [],
  dvi: [],
  client: { name: 'Ana' },
  technician: { name: 'Luis' },
  config3D: {},
  ...extra,
});

describe('sanitizeJobs', () => {
  it('keeps valid jobs and normalizes fields', () => {
    const out = sanitizeJobs([validJob('job-1', { timerRunning: true, hoursSpent: 'x', km: 'lots' })]);
    expect(out).toHaveLength(1);
    expect(out![0].timerRunning).toBe(false);
    expect(out![0].hoursSpent).toBe(0);
    expect(out![0].km).toBe(0);
  });

  it('skips corrupt entries instead of discarding everything', () => {
    const out = sanitizeJobs([
      validJob('ok-1'),
      { id: 42 },
      { id: 'bad-2', items: 'nope' },
      validJob('ok-2'),
      null,
      'garbage',
    ]);
    expect(out?.map((j) => j.id)).toEqual(['ok-1', 'ok-2']);
  });

  it('returns null when nothing usable remains', () => {
    expect(sanitizeJobs([{ id: 1 }, null])).toBeNull();
    expect(sanitizeJobs([])).toBeNull();
    expect(sanitizeJobs('nope')).toBeNull();
    expect(sanitizeJobs(null)).toBeNull();
  });

  it('migrates legacy single credit-note fields into creditNotes[]', () => {
    const out = sanitizeJobs([
      validJob('job-1', {
        creditNoteNumber: 'AR-2026-0003',
        creditNoteFor: 'A-2026-0007',
        creditNoteIssuedAt: '10/01/2026',
      }),
    ]);
    expect(out![0].creditNotes).toEqual([
      { number: 'AR-2026-0003', forInvoice: 'A-2026-0007', issuedAt: '10/01/2026' },
    ]);
  });

  it('drops malformed warranty fields', () => {
    const out = sanitizeJobs([validJob('job-1', { warrantyUntilDate: 42, warrantyUntilKm: 'soon' })]);
    expect(out![0].warrantyUntilDate).toBeUndefined();
    expect(out![0].warrantyUntilKm).toBeUndefined();
  });
});
