import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppLink,
  cleanInvoiceSeries,
  findInvoiceGaps,
  isPaidPaymentStatus,
  maxInvoiceSeqInJobs,
  mergeInvoiceCounters,
  nextInvoiceNumber,
  sanitizeInvoiceCounters,
} from './workshopUtils';
import type { CarModelSpec, VehicleJob } from '../types/workshop';

describe('invoice series cleaning', () => {
  it('uppercases, strips non-alphanumerics and caps at 4 chars', () => {
    expect(cleanInvoiceSeries(' ar-2026 ')).toBe('AR20');
    expect(cleanInvoiceSeries('b')).toBe('B');
  });

  it('falls back to A when nothing usable remains', () => {
    expect(cleanInvoiceSeries('')).toBe('A');
    expect(cleanInvoiceSeries('---')).toBe('A');
  });
});

describe('paid statuses gating invoicing', () => {
  it('only TPV and transfer count as paid', () => {
    expect(isPaidPaymentStatus('Pagada TPV')).toBe(true);
    expect(isPaidPaymentStatus('Transferencia')).toBe(true);
    expect(isPaidPaymentStatus('Señal pagada')).toBe(false);
    expect(isPaidPaymentStatus(undefined)).toBe(false);
  });
});

describe('sanitize + merge counters', () => {
  it('drops malformed entries and keeps valid ones', () => {
    const out = sanitizeInvoiceCounters({
      A: { year: 2026, seq: 3 },
      B: { year: 'x', seq: 1 },
      C: { seq: -1 },
      D: 'nope',
    });
    expect(out).toEqual({ A: { year: 2026, seq: 3 } });
  });

  it('returns empty record for non-objects', () => {
    expect(sanitizeInvoiceCounters(null)).toEqual({});
    expect(sanitizeInvoiceCounters([1, 2])).toEqual({});
  });

  it('merge keeps the later year, then the higher seq', () => {
    const merged = mergeInvoiceCounters(
      { A: { year: 2025, seq: 99 }, B: { year: 2026, seq: 1 } },
      { A: { year: 2026, seq: 1 }, B: { year: 2026, seq: 5 } }
    );
    expect(merged.A).toEqual({ year: 2026, seq: 1 });
    expect(merged.B).toEqual({ year: 2026, seq: 5 });
  });
});

describe('nextInvoiceNumber correlation', () => {
  const now = new Date(2026, 5, 15);

  it('increments within the current year and zero-pads to 4', () => {
    const first = nextInvoiceNumber(null, 'A', now);
    expect(first.number).toBe('A-2026-0001');
    const second = nextInvoiceNumber(first.counters, 'A', now);
    expect(second.number).toBe('A-2026-0002');
  });

  it('resets the sequence when the year changes', () => {
    const out = nextInvoiceNumber({ A: { year: 2025, seq: 42 } }, 'A', now);
    expect(out.number).toBe('A-2026-0001');
    expect(out.counters.A).toEqual({ year: 2026, seq: 1 });
  });

  it('never goes below an already-issued seq found in jobs (shared-folder guard)', () => {
    const out = nextInvoiceNumber({ A: { year: 2026, seq: 1 } }, 'A', now, 7);
    expect(out.number).toBe('A-2026-0008');
  });

  it('keeps series independent (A vs AR)', () => {
    const out = nextInvoiceNumber({ A: { year: 2026, seq: 9 } }, 'AR', now);
    expect(out.number).toBe('AR-2026-0001');
    expect(out.counters.A).toEqual({ year: 2026, seq: 9 });
  });
});

describe('maxInvoiceSeqInJobs', () => {
  const job = (patch: Partial<VehicleJob>): VehicleJob =>
    ({ items: [], zones: [], pins: [], ...patch }) as unknown as VehicleJob;

  it('scans invoice, credit-note and linked rectificativa numbers', () => {
    const jobs = [
      job({ invoiceNumber: 'A-2026-0003' }),
      job({ invoiceNumber: 'A-2026-0010', creditNotes: [{ number: 'AR-2026-0004' }] } as Partial<VehicleJob>),
      job({ invoiceNumber: 'A-2025-0099' }),
    ];
    expect(maxInvoiceSeqInJobs(jobs, 'A', 2026)).toBe(10);
    expect(maxInvoiceSeqInJobs(jobs, 'AR', 2026)).toBe(4);
    expect(maxInvoiceSeqInJobs(jobs, 'A', 2027)).toBe(0);
  });
});

describe('buildWhatsAppLink', () => {
  it('builds a wa.me link with the shop name, plate and encoded message', () => {
    const job = {
      client: { name: 'Ana Pérez', phone: '+34 612 345 678' },
      plate: '1234ABC',
      otNumber: 'OT-7',
      bay: 'Box 2',
      etd: '2026-12-31',
      items: [{ qty: 2, unitPrice: 50, category: 'Mano de obra' }],
    } as unknown as VehicleJob;
    const model = { brandName: 'Toyota', modelName: 'Corolla' } as unknown as CarModelSpec;
    const link = buildWhatsAppLink(job, model, 21, 'Mi Taller');
    expect(link.startsWith('https://wa.me/')).toBe(true);
    const text = decodeURIComponent(link.split('?text=')[1] ?? '');
    expect(text).toContain('Ana Pérez');
    expect(text).toContain('Mi Taller');
    expect(text).toContain('1234ABC');
    expect(text).toContain('121,00 €');
  });
});

describe('findInvoiceGaps', () => {
  const job = (patch: Partial<VehicleJob>): VehicleJob =>
    ({ items: [], zones: [], pins: [], ...patch }) as unknown as VehicleJob;

  it('returns empty when the correlative sequence is complete', () => {
    const jobs = [job({ invoiceNumber: 'A-2026-0001' }), job({ invoiceNumber: 'A-2026-0002' }), job({ invoiceNumber: 'A-2026-0003' })];
    expect(findInvoiceGaps(jobs)).toEqual([]);
  });

  it('detects missing numbers per series-year, including credit notes', () => {
    const jobs = [
      job({ invoiceNumber: 'A-2026-0001' }),
      job({ invoiceNumber: 'A-2026-0004', creditNotes: [{ number: 'AR-2026-0002' }] }),
      job({ invoiceNumber: 'A-2025-0002' }),
    ];
    expect(findInvoiceGaps(jobs)).toEqual(['A-2025-0001', 'A-2026-0002', 'A-2026-0003', 'AR-2026-0001']);
  });

  it('ignores malformed numbers and empty input', () => {
    expect(findInvoiceGaps([])).toEqual([]);
    expect(findInvoiceGaps([job({ invoiceNumber: 'RAFT-9' }), job({ invoiceNumber: undefined })])).toEqual([]);
  });
});
