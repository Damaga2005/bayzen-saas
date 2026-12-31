import { describe, expect, it } from 'vitest';
import {
  adjustedNetProfit,
  buildOrdersCsv,
  buildPortalLink,
  cleanInvoiceSeries,
  computeOrderFinancials,
  creditNotesOf,
  creditedTotalEur,
  decodePortalSnapshot,
  decodeVin,
  findWarrantyCover,
  formatEUR,
  getItvStatus,
  isIdbUrl,
  isPaidPaymentStatus,
  maxInvoiceSeqInJobs,
  mergeInvoiceCounters,
  nextInvoiceNumber,
  normalizeWhatsAppPhone,
  parseIdbUrl,
  parseLocalizedNumber,
  remainingCreditableEur,
  sanitizeInvoiceCounters,
  warrantyTermsAtIssuance,
} from './workshopUtils';
import type { CarModelSpec, VehicleJob } from '../types/workshop';

function job(partial: Partial<VehicleJob> = {}): VehicleJob {
  return {
    items: [],
    discountPct: 0,
    ...partial,
  } as unknown as VehicleJob;
}

describe('invoice counter utilities', () => {
  it('sanitizeInvoiceCounters drops malformed entries', () => {
    expect(
      sanitizeInvoiceCounters({
        A: { year: 2026, seq: 4 },
        B: { year: 'x', seq: 1 },
        C: { year: 2026, seq: Number.NaN },
        D: 'nope',
      })
    ).toEqual({ A: { year: 2026, seq: 4 } });
    expect(sanitizeInvoiceCounters(null)).toEqual({});
    expect(sanitizeInvoiceCounters([1, 2])).toEqual({});
  });
  it('mergeInvoiceCounters takes later year, then higher seq', () => {
    expect(
      mergeInvoiceCounters({ A: { year: 2025, seq: 99 } }, { A: { year: 2026, seq: 2 }, AR: { year: 2026, seq: 1 } })
    ).toEqual({ A: { year: 2026, seq: 2 }, AR: { year: 2026, seq: 1 } });
    expect(mergeInvoiceCounters({ A: { year: 2026, seq: 9 } }, { A: { year: 2026, seq: 3 } })).toEqual({
      A: { year: 2026, seq: 9 },
    });
  });
});

describe('buildOrdersCsv', () => {
  const fakeModel = { brandName: 'Toyota', modelName: 'Corolla' } as unknown as CarModelSpec;
  const getModel = () => fakeModel;

  it('includes invoice and credit-note columns with credited total', () => {
    const j = job({
      otNumber: 'OT-1',
      plate: '1234 ABC',
      bay: 'Box 01',
      status: 'ready',
      km: 80000,
      paymentStatus: 'Transferencia',
      invoiceNumber: 'A-2026-0001',
      invoiceIssuedAt: '15/01/2026',
      client: { name: 'Ana' },
      items: [{ qty: 1, unitPrice: 121 }],
      creditNotes: [
        { number: 'AR-2026-0001', amountEur: 60 },
        { number: 'AR-2026-0002', amountEur: 40 },
      ],
    } as unknown as Partial<VehicleJob>);
    const csv = buildOrdersCsv([j], getModel, 21);
    const [header, row] = csv.split('\n');
    expect(header).toContain('Factura');
    expect(header).toContain('Rectificado_EUR');
    expect(row).toContain('"A-2026-0001"');
    expect(row).toContain('"15/01/2026"');
    expect(row).toContain('"AR-2026-0001;AR-2026-0002"');
    expect(row).toContain('"100.00"');
  });

  it('neutralizes spreadsheet formula injection in text cells', () => {
    const j = job({
      otNumber: 'OT-3',
      client: { name: '=2+2+cmd' },
    } as unknown as Partial<VehicleJob>);
    const row = buildOrdersCsv([j], getModel, 21).split('\n')[1];
    expect(row).toContain('"\'=2+2+cmd"');
  });

  it('leaves invoice columns empty for uninvoiced jobs', () => {
    const csv = buildOrdersCsv([job({ otNumber: 'OT-2', client: { name: 'Luis' } } as unknown as Partial<VehicleJob>)], getModel, 21);
    const row = csv.split('\n')[1];
    expect(row.endsWith(',"","","",""')).toBe(true);
  });
});

describe('invoice numbering', () => {
  it('formats SERIES-YEAR-NNNN with zero padding', () => {
    const r = nextInvoiceNumber(null, 'A', new Date(2026, 5, 1));
    expect(r.number).toBe('A-2026-0001');
    expect(r.counters).toEqual({ A: { year: 2026, seq: 1 } });
  });
  it('increments within the year and resets on year change', () => {
    expect(nextInvoiceNumber({ A: { year: 2026, seq: 41 } }, 'A', new Date(2026, 0, 1)).number).toBe('A-2026-0042');
    expect(nextInvoiceNumber({ A: { year: 2026, seq: 41 } }, 'A', new Date(2027, 0, 1)).number).toBe('A-2027-0001');
  });
  it('series correlate independently (invoices vs credit notes)', () => {
    const afterInvoice = nextInvoiceNumber({ A: { year: 2026, seq: 5 } }, 'AR', new Date(2026, 3, 1));
    expect(afterInvoice.number).toBe('AR-2026-0001');
    expect(afterInvoice.counters).toEqual({ A: { year: 2026, seq: 5 }, AR: { year: 2026, seq: 1 } });
    const nextInvoice = nextInvoiceNumber(afterInvoice.counters, 'A', new Date(2026, 3, 2));
    expect(nextInvoice.number).toBe('A-2026-0006');
  });
  it('never reissues a number already present in jobs (multi-PC safety)', () => {
    const jobs = [
      job({ invoiceNumber: 'A-2026-0007' }),
      job({ invoiceNumber: 'B-2026-0099' }),
      job({ creditNoteNumber: 'AR-2026-0003' }),
    ];
    expect(maxInvoiceSeqInJobs(jobs, 'A', 2026)).toBe(7);
    expect(maxInvoiceSeqInJobs(jobs, 'AR', 2026)).toBe(3);
    expect(nextInvoiceNumber({ A: { year: 2026, seq: 3 } }, 'A', new Date(2026, 1, 1), 7).number).toBe('A-2026-0008');
  });
  it('cleans series prefixes and detects only final paid statuses', () => {
    expect(cleanInvoiceSeries(' ab-1 ')).toBe('AB1');
    expect(cleanInvoiceSeries('')).toBe('A');
    expect(cleanInvoiceSeries('toolongseries')).toBe('TOOL');
    expect(isPaidPaymentStatus('Pagada TPV')).toBe(true);
    expect(isPaidPaymentStatus('Transferencia')).toBe(true);
    expect(isPaidPaymentStatus('Señal pagada')).toBe(false);
    expect(isPaidPaymentStatus(undefined)).toBe(false);
  });
});

describe('adjustedNetProfit', () => {
  const fin = { netProfitEst: 200, totalConIva: 1000 };
  it('uninvoiced jobs keep their full estimated profit', () => {
    expect(adjustedNetProfit(job(), fin)).toBe(200);
  });
  it('fully rectified invoice contributes zero profit', () => {
    const j = job({
      invoiceNumber: 'A-2026-0001',
      creditNotes: [{ number: 'AR-2026-0001', amountEur: 1000 }],
    });
    expect(adjustedNetProfit(j, fin)).toBe(0);
  });
  it('partial credit scales profit down proportionally', () => {
    const j = job({
      invoiceNumber: 'A-2026-0001',
      creditNotes: [{ number: 'AR-2026-0001', amountEur: 250 }],
    });
    expect(adjustedNetProfit(j, fin)).toBe(150);
  });
  it('legacy full credit note zeroes the profit', () => {
    const j = job({ invoiceNumber: 'A-2026-0001', creditNoteNumber: 'AR-2026-0001' });
    expect(adjustedNetProfit(j, fin)).toBe(0);
  });
});

describe('repair warranty', () => {
  it('seals 3 months and +2000 km at issuance', () => {
    const t = warrantyTermsAtIssuance(61480, new Date(2026, 11, 31));
    expect(t.warrantyUntilKm).toBe(63480);
    expect(t.warrantyUntilDate).toBe('2027-03-31');
  });
  it('finds cover for same-plate return within date and km', () => {
    const invoiced = job({
      id: 'a',
      plate: '1234 ABC',
      invoiceNumber: 'A-2026-0001',
      warrantyUntilDate: '2027-03-31',
      warrantyUntilKm: 63480,
    } as unknown as Partial<VehicleJob>);
    const returning = job({ id: 'b', plate: '1234 abc', km: 62000 });
    expect(findWarrantyCover(returning, [invoiced, returning], new Date(2027, 0, 15))?.id).toBe('a');
  });
  it('no cover when expired by date, exceeded km, uninvoiced or different plate', () => {
    const invoiced = job({
      id: 'a',
      plate: '1234 ABC',
      invoiceNumber: 'A-2026-0001',
      warrantyUntilDate: '2027-03-31',
      warrantyUntilKm: 63480,
    } as unknown as Partial<VehicleJob>);
    const now = new Date(2027, 0, 15);
    expect(findWarrantyCover(job({ id: 'b', plate: '1234 ABC', km: 64000 }), [invoiced], now)).toBeNull();
    expect(findWarrantyCover(job({ id: 'b', plate: '1234 ABC', km: 62000 }), [invoiced], new Date(2027, 5, 1))).toBeNull();
    expect(findWarrantyCover(job({ id: 'b', plate: '9999 ZZZ', km: 1 }), [invoiced], now)).toBeNull();
    expect(findWarrantyCover(job({ id: 'b', plate: '1234 ABC', km: 1 }), [job({ id: 'c', plate: '1234 ABC' })], now)).toBeNull();
  });
});

describe('credit notes', () => {
  it('normalizes legacy single-note fields', () => {
    const legacy = job({ creditNoteNumber: 'AR-2026-0001', creditNoteFor: 'A-2026-0001', creditNoteIssuedAt: '01/01/2026' });
    expect(creditNotesOf(legacy)).toEqual([
      { number: 'AR-2026-0001', forInvoice: 'A-2026-0001', issuedAt: '01/01/2026' },
    ]);
    // legacy note without amount counts as full invoice total
    expect(creditedTotalEur(legacy, 500)).toBe(500);
    expect(remainingCreditableEur(legacy, 500)).toBe(0);
  });
  it('sums partial notes and clamps remaining at zero', () => {
    const partial = job({
      creditNotes: [
        { number: 'AR-2026-0001', amountEur: 120 },
        { number: 'AR-2026-0002', amountEur: 80 },
      ],
    });
    expect(creditedTotalEur(partial, 500)).toBe(200);
    expect(remainingCreditableEur(partial, 500)).toBe(300);
    const over = job({ creditNotes: [{ number: 'AR-2026-0003', amountEur: 600 }] });
    expect(remainingCreditableEur(over, 500)).toBe(0);
  });
  it('jobs without notes credit nothing', () => {
    expect(creditNotesOf(job())).toEqual([]);
    expect(creditedTotalEur(job(), 500)).toBe(0);
  });
});

describe('decodeVin', () => {
  it('accepts a VIN with correct ISO 3779 check digit', () => {
    expect(decodeVin('WVWZZZCD6PW219844').valid).toBe(true);
  });
  it('rejects wrong check digit', () => {
    expect(decodeVin('WVWZZZCDZPW219844').valid).toBe(false);
  });
  it('rejects short VINs and forbidden letters', () => {
    expect(decodeVin('WVW123').valid).toBe(false);
    expect(decodeVin('WVWZZZCD6PW21984O').valid).toBe(false);
    expect(decodeVin('').valid).toBe(false);
  });
  it('does not claim a manufacturer for invalid VINs', () => {
    expect(decodeVin('WVW123').manufacturer).not.toContain('Volkswagen');
  });
});

describe('normalizeWhatsAppPhone', () => {
  it('prepends 34 to Spanish national numbers', () => {
    expect(normalizeWhatsAppPhone('633 912 400')).toBe('34633912400');
  });
  it('strips international prefix 00', () => {
    expect(normalizeWhatsAppPhone('0034 633 912 400')).toBe('34633912400');
  });
  it('keeps full international numbers', () => {
    expect(normalizeWhatsAppPhone('+34 633 912 400')).toBe('34633912400');
    expect(normalizeWhatsAppPhone('+1 415 555 0132')).toBe('14155550132');
  });
  it('rejects empty/short numbers', () => {
    expect(normalizeWhatsAppPhone('')).toBe('');
    expect(normalizeWhatsAppPhone('abc')).toBe('');
    expect(normalizeWhatsAppPhone('123')).toBe('');
  });
});

describe('parseLocalizedNumber', () => {
  it('accepts comma decimals', () => {
    expect(parseLocalizedNumber('95,50')).toBe(95.5);
    expect(parseLocalizedNumber(' 12.5 ')).toBe(12.5);
  });
  it('returns NaN for invalid input', () => {
    expect(parseLocalizedNumber('')).toBeNaN();
    expect(parseLocalizedNumber('1e999')).toBeNaN();
    expect(parseLocalizedNumber('abc')).toBeNaN();
  });
});

describe('computeOrderFinancials', () => {
  it('computes base, discount and VAT', () => {
    const fin = computeOrderFinancials(
      job({
        items: [{ qty: 2, unitPrice: 50, category: 'Piezas' } as VehicleJob['items'][number]],
        discountPct: 10,
      }),
      21
    );
    expect(fin.subtotal).toBe(100);
    expect(fin.baseImponible).toBe(90);
    expect(fin.ivaEur).toBeCloseTo(18.9);
    expect(fin.totalConIva).toBeCloseTo(108.9);
  });
  it('clamps discount to 0..100 and ignores non-finite prices', () => {
    const fin = computeOrderFinancials(
      job({
        items: [
          { qty: 1, unitPrice: 100, category: 'Piezas' },
          { qty: 1, unitPrice: Infinity, category: 'Piezas' },
          { qty: -3, unitPrice: 50, category: 'Mano de obra' },
        ] as unknown as VehicleJob['items'],
        discountPct: 150,
      })
    );
    expect(fin.discountPct).toBe(100);
    expect(fin.baseImponible).toBe(0);
    expect(Number.isFinite(fin.totalConIva)).toBe(true);
  });
  it('clamps negative discount to 0', () => {
    const fin = computeOrderFinancials(
      job({
        items: [{ qty: 1, unitPrice: 10, category: 'Piezas' } as VehicleJob['items'][number]],
        discountPct: -50,
      })
    );
    expect(fin.discountPct).toBe(0);
    expect(fin.baseImponible).toBe(10);
  });
});

describe('portal link', () => {
  const fakeJob = job({
    otNumber: 'OT-9999',
    plate: '1234 ABC',
    zones: [],
    pins: [],
    items: [],
  });
  const fakeModel = { brandName: 'Toyota', modelName: 'Corolla' } as unknown as CarModelSpec;

  it('round-trips job and model through the hash', () => {
    const link = buildPortalLink(fakeJob, fakeModel, 'https://taller.example/bayzen.html');
    expect(link.startsWith('https://taller.example/bayzen.html#portal=')).toBe(true);
    const decoded = decodePortalSnapshot(new URL(link).hash);
    expect(decoded?.job.otNumber).toBe('OT-9999');
    expect(decoded?.model).toEqual({ brandName: 'Toyota', modelName: 'Corolla' });
  });

  it('rejects garbage hashes', () => {
    expect(decodePortalSnapshot('#portal=not-valid!!!')).toBeNull();
    expect(decodePortalSnapshot('#other')).toBeNull();
    expect(decodePortalSnapshot('')).toBeNull();
  });

  it('strips photos when the link would be too long', () => {
    const bigPhoto = 'data:image/jpeg;base64,' + 'A'.repeat(900_000);
    const withPhoto = job({
      otNumber: 'OT-1',
      zones: [],
      pins: [],
      items: [],
      photos: [
        { id: 'p1', url: bigPhoto, title: 'foto', category: 'Pieza Dañada', uploadedAt: 'Hoy', visibleToClient: true },
        { id: 'p2', url: bigPhoto, title: 'foto2', category: 'Pieza Dañada', uploadedAt: 'Hoy', visibleToClient: true },
        { id: 'p3', url: bigPhoto, title: 'foto3', category: 'Pieza Dañada', uploadedAt: 'Hoy', visibleToClient: true },
      ],
    });
    const link = buildPortalLink(withPhoto, fakeModel, 'https://taller.example/');
    expect(link.length).toBeLessThan(1_900_000);
    const decoded = decodePortalSnapshot(new URL(link).hash);
    expect(decoded?.job.photos).toEqual([]);
  });
});

describe('idb file references', () => {
  it('detects and parses idb: urls', () => {
    expect(isIdbUrl('idb:ph-123')).toBe(true);
    expect(isIdbUrl('data:image/jpeg;base64,x')).toBe(false);
    expect(parseIdbUrl('idb:ph-123')).toBe('ph-123');
    expect(parseIdbUrl('https://example.com/x.glb')).toBeNull();
  });

  it('portal link excludes idb: photos (they cannot travel to another device)', () => {
    const withPhotos = job({
      otNumber: 'OT-2',
      zones: [],
      pins: [],
      items: [],
      photos: [
        { id: 'p1', url: 'idb:ph-abc', title: 'idb', category: 'Pieza Dañada', uploadedAt: 'Hoy', visibleToClient: true },
        { id: 'p2', url: 'data:image/jpeg;base64,AAAA', title: 'data', category: 'Pieza Dañada', uploadedAt: 'Hoy', visibleToClient: true },
      ],
    });
    const link = buildPortalLink(
      withPhotos,
      { brandName: 'Toyota', modelName: 'Corolla' } as unknown as CarModelSpec,
      'https://taller.example/'
    );
    const decoded = decodePortalSnapshot(new URL(link).hash);
    expect(decoded?.job.photos?.map((p) => p.id)).toEqual(['p2']);
  });
});

describe('batch3 edges', () => {
  it('parseLocalizedNumber handles Spanish thousands format', () => {
    expect(parseLocalizedNumber('1.234,56')).toBe(1234.56);
    expect(parseLocalizedNumber('12.345.678,9')).toBe(12345678.9);
    expect(parseLocalizedNumber('0,5')).toBe(0.5);
  });
  it('buildOrdersCsv with no jobs returns only the header', () => {
    const csv = buildOrdersCsv([], () => ({ brandName: 'X', modelName: 'Y' } as unknown as CarModelSpec), 21);
    expect(csv.split('\n')).toHaveLength(1);
    expect(csv).toContain('Factura');
  });
  it('invoice sequence does not truncate beyond 4 digits', () => {
    const r = nextInvoiceNumber({ A: { year: 2026, seq: 9999 } }, 'A', new Date(2026, 5, 1));
    expect(r.number).toBe('A-2026-10000');
  });
  it('warranty terms clamp negative odometer to zero', () => {
    expect(warrantyTermsAtIssuance(-500, new Date(2026, 0, 15)).warrantyUntilKm).toBe(2000);
    expect(warrantyTermsAtIssuance(Number.NaN, new Date(2026, 0, 15)).warrantyUntilKm).toBe(2000);
  });
  it('warranty covers exactly at the km limit and not beyond', () => {
    const invoiced = job({
      id: 'a',
      plate: '1234 ABC',
      invoiceNumber: 'A-2026-0001',
      warrantyUntilDate: '2999-01-01',
      warrantyUntilKm: 63480,
    } as unknown as Partial<VehicleJob>);
    const now = new Date(2026, 0, 1);
    expect(findWarrantyCover(job({ id: 'b', plate: '1234 ABC', km: 63480 }), [invoiced], now)?.id).toBe('a');
    expect(findWarrantyCover(job({ id: 'b', plate: '1234 ABC', km: 63481 }), [invoiced], now)).toBeNull();
  });
});

describe('batch4 edges', () => {
  it('warranty terms clamp negative and NaN odometer to zero base', () => {
    expect(warrantyTermsAtIssuance(-500, new Date(2026, 0, 15)).warrantyUntilKm).toBe(2000);
    expect(warrantyTermsAtIssuance(Number.NaN, new Date(2026, 0, 15)).warrantyUntilKm).toBe(2000);
  });
  it('buildOrdersCsv escapes quotes and commas in names', () => {
    const j = job({
      otNumber: 'OT-9',
      client: { name: 'García, "Pepe"' },
    } as unknown as Partial<VehicleJob>);
    const row = buildOrdersCsv([j], () => ({ brandName: 'X', modelName: 'Y' } as unknown as CarModelSpec), 21).split('\n')[1];
    expect(row).toContain('"García, ""Pepe"""');
  });
  it('nextInvoiceNumber cleans the series inside the number', () => {
    expect(nextInvoiceNumber(null, ' a-b ', new Date(2026, 0, 1)).number).toBe('AB-2026-0001');
    expect(nextInvoiceNumber(null, '', new Date(2026, 0, 1)).number).toBe('A-2026-0001');
  });
  it('maxInvoiceSeqInJobs ignores other years and series', () => {
    const jobs = [
      job({ invoiceNumber: 'A-2026-0005' }),
      job({ invoiceNumber: 'A-2025-0099' }),
      job({ invoiceNumber: 'B-2026-0042' }),
    ];
    expect(maxInvoiceSeqInJobs(jobs, 'A', 2026)).toBe(5);
  });
  it('computeOrderFinancials falls back to 21% VAT on invalid pct', () => {
    const fin = computeOrderFinancials(
      job({ items: [{ qty: 1, unitPrice: 100, category: 'Piezas' } as VehicleJob['items'][number]] }),
      Number.NaN
    );
    expect(fin.ivaEur).toBeCloseTo(21);
  });
});

describe('getItvStatus', () => {
  const daysFromNow = (d: number) => {
    const dt = new Date(Date.now() + d * 86400000);
    return dt.toISOString().slice(0, 10);
  };
  it('classifies expired, due soon and valid', () => {
    expect(getItvStatus(daysFromNow(-3)).severity).toBe('critical');
    expect(getItvStatus(daysFromNow(10)).severity).toBe('warn');
    expect(getItvStatus(daysFromNow(400)).severity).toBe('ok');
  });
  it('handles missing/invalid dates', () => {
    expect(getItvStatus(undefined).severity).toBe('warn');
    expect(getItvStatus('not-a-date').severity).toBe('warn');
  });
  it('warns at 45 days and is ok well beyond the threshold', () => {
    expect(getItvStatus(daysFromNow(45)).severity).toBe('warn');
    expect(getItvStatus(daysFromNow(60)).severity).toBe('ok');
  });
});

describe('parseLocalizedNumber (Spanish formats)', () => {
  it('parses thousands separators with comma decimals', () => {
    expect(parseLocalizedNumber('1.234,56')).toBe(1234.56);
    expect(parseLocalizedNumber('12.345.678,9')).toBe(12345678.9);
    expect(parseLocalizedNumber(' 1.234 , 5 ')).toBe(1234.5);
  });
  it('keeps plain dot decimals and comma decimals working', () => {
    expect(parseLocalizedNumber('1234.56')).toBe(1234.56);
    expect(parseLocalizedNumber('0,5')).toBe(0.5);
  });
});

describe('formatEUR', () => {
  it('formats with es-ES grouping and requested decimals', () => {
    expect(formatEUR(1234.5, 0)).toBe('1235 €');
    expect(formatEUR(1234.567)).toBe('1234,57 €');
    expect(formatEUR(12345.6)).toBe('12.345,60 €');
    expect(formatEUR(0)).toBe('0,00 €');
  });
  it('renders non-finite values as 0', () => {
    expect(formatEUR(Number.NaN)).toBe('0,00 €');
    expect(formatEUR(Infinity, 0)).toBe('0 €');
  });
});

describe('warranty terms edge cases', () => {
  it('clamps month-end (Jan 31 + 3 months = Apr 30, not May 1)', () => {
    expect(warrantyTermsAtIssuance(10000, new Date(2026, 0, 31)).warrantyUntilDate).toBe('2026-04-30');
    expect(warrantyTermsAtIssuance(10000, new Date(2026, 11, 31)).warrantyUntilDate).toBe('2027-03-31');
  });
  it('findWarrantyCover never matches the job itself', () => {
    const self = job({
      id: 'self',
      plate: '1234 ABC',
      km: 50000,
      invoiceNumber: 'A-2026-0001',
      warrantyUntilDate: '2999-01-01',
      warrantyUntilKm: 999999,
    } as unknown as Partial<VehicleJob>);
    expect(findWarrantyCover(self, [self], new Date(2026, 0, 1))).toBeNull();
  });
  it('creditNotesOf prefers the array over legacy fields', () => {
    const j = job({
      creditNoteNumber: 'AR-2026-0099',
      creditNotes: [{ number: 'AR-2026-0001', amountEur: 10 }],
    } as unknown as Partial<VehicleJob>);
    expect(creditNotesOf(j).map((n) => n.number)).toEqual(['AR-2026-0001']);
  });
});
