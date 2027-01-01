import { describe, expect, it } from 'vitest';
import { findInvoiceGaps, isRecord, sanitizeInvoiceCounters, sanitizeJobs } from './workshopUtils';

/** Deterministic PRNG so failures reproduce exactly. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KEYS = ['id', 'items', 'pins', 'zones', 'dvi', 'client', 'technician', 'config3D', 'plate', 'km', 'timerRunning', 'invoiceNumber', 'creditNotes', 'year', 'seq', 'A', 'AR'];
const WORDS = ['', 'x', 'OT-1', 'A-2026-0001', '1234ABC', '{}', 'null', '💥', 'a'.repeat(40)];

function randomValue(rnd: () => number, depth: number): unknown {
  const pick = rnd();
  if (depth <= 0 || pick < 0.35) {
    const opts: unknown[] = [null, undefined, 0, -1, 3.14, Number.NaN, Infinity, true, false, ...WORDS];
    return opts[Math.floor(rnd() * opts.length)];
  }
  if (pick < 0.6) {
    const len = Math.floor(rnd() * 5);
    return Array.from({ length: len }, () => randomValue(rnd, depth - 1));
  }
  const obj: Record<string, unknown> = {};
  const n = Math.floor(rnd() * 6);
  for (let i = 0; i < n; i++) obj[KEYS[Math.floor(rnd() * KEYS.length)]] = randomValue(rnd, depth - 1);
  return obj;
}

function validishJob(rnd: () => number): unknown {
  return {
    id: `job-${Math.floor(rnd() * 1000)}`,
    items: [],
    pins: [],
    zones: [],
    dvi: [],
    client: { name: 'Ana' },
    technician: { name: 'Carlos' },
    config3D: {},
    km: rnd() * 100000,
    invoiceNumber: `A-2026-${String(1 + Math.floor(rnd() * 4)).padStart(4, '0')}`,
  };
}

describe('sanitize fuzz (seeded)', () => {
  it('sanitizeJobs never throws and only returns structurally sound jobs', () => {
    const rnd = mulberry32(42);
    for (let i = 0; i < 300; i++) {
      const input = rnd() < 0.5 ? randomValue(rnd, 3) : [randomValue(rnd, 2), validishJob(rnd), randomValue(rnd, 2)];
      const out = sanitizeJobs(input);
      if (out === null) continue;
      expect(Array.isArray(out)).toBe(true);
      for (const job of out) {
        expect(typeof job.id).toBe('string');
        expect(job.id.length).toBeGreaterThan(0);
        expect(Array.isArray(job.items)).toBe(true);
        expect(Array.isArray(job.pins)).toBe(true);
        expect(Array.isArray(job.zones)).toBe(true);
        expect(Array.isArray(job.dvi)).toBe(true);
        expect(isRecord(job.client)).toBe(true);
        expect(isRecord(job.technician)).toBe(true);
        expect(isRecord(job.config3D)).toBe(true);
        expect(Number.isFinite(job.km)).toBe(true);
        expect(job.timerRunning).toBe(false);
      }
      // downstream consumers must also survive the sanitized output
      expect(() => findInvoiceGaps(out)).not.toThrow();
    }
  });

  it('sanitizeInvoiceCounters always returns a clean record', () => {
    const rnd = mulberry32(7);
    for (let i = 0; i < 300; i++) {
      const input = rnd() < 0.5 ? randomValue(rnd, 3) : { A: randomValue(rnd, 2), AR: { year: 2026, seq: 3 }, B: randomValue(rnd, 1) };
      const out = sanitizeInvoiceCounters(input);
      expect(isRecord(out)).toBe(true);
      for (const v of Object.values(out)) {
        expect(Number.isFinite(v.year)).toBe(true);
        expect(Number.isFinite(v.seq)).toBe(true);
        expect(v.seq).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('findInvoiceGaps is total and sorted on arbitrary inputs', () => {
    const rnd = mulberry32(99);
    for (let i = 0; i < 100; i++) {
      const jobs = sanitizeJobs([validishJob(rnd), validishJob(rnd)]) ?? [];
      const gaps = findInvoiceGaps(jobs);
      expect(gaps).toEqual([...gaps].sort());
      for (const g of gaps) expect(g).toMatch(/^[A-Z0-9]+-\d{4}-\d{4}$/);
    }
  });
});
