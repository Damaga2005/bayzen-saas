import { describe, expect, it } from 'vitest';
import { buildInvoiceMailto, buildWhatsAppLink, formatEUR, formatRelativeTime, quoteExpiry } from './workshopUtils';
import type { CarModelSpec, VehicleJob, WorkshopSettings } from '../types/workshop';

const job = {
  client: { name: 'Ana Pérez', phone: '+34 612 345 678' },
  plate: '1234ABC',
  otNumber: 'OT-7',
  bay: 'Box 2',
  etd: '2026-12-31',
  items: [{ qty: 2, unitPrice: 50, category: 'Mano de obra' }],
} as unknown as VehicleJob;
const model = { brandName: 'Toyota', modelName: 'Corolla' } as unknown as CarModelSpec;

describe('formatEUR by lang', () => {
  it('formats es-ES by default (dot thousands, comma decimals)', () => {
    expect(formatEUR(3633.2)).toBe('3633,20 €');
  });
  it('formats en-GB grouping when lang=en', () => {
    expect(formatEUR(3633.2, 2, 'en')).toBe('3,633.20 €');
  });
  it('formats ca-ES when lang=ca', () => {
    expect(formatEUR(3633.2, 2, 'ca')).toBe('3.633,20 €');
  });
});

describe('buildWhatsAppLink by lang', () => {
  const textOf = (l: 'es' | 'en' | 'ca') =>
    decodeURIComponent(buildWhatsAppLink(job, model, 21, 'Mi Taller', l).split('?text=')[1] ?? '');

  it('writes the Spanish template by default', () => {
    const text = textOf('es');
    expect(text).toContain('te escribimos de Mi Taller');
    expect(text).toContain('Total estimado IVA incl.: 121,00 €');
  });
  it('writes the English template when lang=en', () => {
    const text = textOf('en');
    expect(text).toContain('writing from Mi Taller');
    expect(text).toContain('Estimated total incl. VAT: 121.00 €');
  });
  it('writes the Catalan template when lang=ca', () => {
    const text = textOf('ca');
    expect(text).toContain("t'escrivim de Mi Taller");
    expect(text).toContain('Total estimat amb IVA: 121,00 €');
  });

  it('uses the shop WhatsApp template with token substitution when provided', () => {
    const tpl = 'Hola {nombre}, tu coche ({matricula}) está en {box}. Total: {total}. Doc: {docRef}.';
    const text = decodeURIComponent(buildWhatsAppLink(job, model, 21, 'Mi Taller', 'es', tpl).split('?text=')[1] ?? '');
    expect(text).toBe('Hola Ana Pérez, tu coche (1234ABC) está en Box 2. Total: 121,00 €. Doc: OT-7.');
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2027-01-01T15:40:00');
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();

  it('formats hours ago per language', () => {
    expect(formatRelativeTime(hoursAgo(2), 'es', now)).toContain('2 h');
    expect(formatRelativeTime(hoursAgo(2), 'en', now)).toContain('2 hr ago');
    expect(formatRelativeTime(hoursAgo(2), 'ca', now)).toContain('2 h');
  });

  it('uses words for yesterday/tomorrow with numeric:auto', () => {
    expect(formatRelativeTime(hoursAgo(26), 'es', now).toLowerCase()).toContain('ayer');
    expect(formatRelativeTime(hoursAgo(-26), 'en', now).toLowerCase()).toContain('tomorrow');
  });

  it('falls back to the raw value for unparseable input', () => {
    expect(formatRelativeTime('not-a-date', 'es', now)).toBe('not-a-date');
  });
});

describe('buildInvoiceMailto', () => {
  const settings = { shopName: 'Mi Taller', vatPct: 21 } as unknown as WorkshopSettings;
  const mailJob = {
    client: { name: 'Ana Pérez' },
    techSheet: { clientEmail: 'ana@example.com' },
    plate: '1234ABC',
    otNumber: 'OT-7',
    items: [{ qty: 2, unitPrice: 50, category: 'Mano de obra' }],
    invoiceNumber: 'A-2026-0003',
    paymentStatus: 'Pagada TPV',
  } as unknown as VehicleJob;

  it('builds a localized mailto with subject, total and recipient', () => {
    const url = buildInvoiceMailto(mailJob, settings, 'en');
    expect(url.startsWith('mailto:ana%40example.com?subject=')).toBe(true);
    const decoded = decodeURIComponent(url);
    expect(decoded).toContain('Mi Taller — Invoice A-2026-0003');
    expect(decoded).toContain('Total: 121.00 €');
  });

  it('falls back to the quote reference when there is no invoice yet', () => {
    const quoteJob = { ...mailJob, invoiceNumber: undefined, quoteNumber: 'P-2027-0002' } as unknown as VehicleJob;
    const decoded = decodeURIComponent(buildInvoiceMailto(quoteJob, settings, 'es'));
    expect(decoded).toContain('Presupuesto P-2027-0002');
  });

  it('leaves the recipient empty when the client has no email', () => {
    const noMail = { ...mailJob, techSheet: {} } as unknown as VehicleJob;
    expect(buildInvoiceMailto(noMail, settings, 'es').startsWith('mailto:?subject=')).toBe(true);
  });
});

describe('quoteExpiry (30-day validity)', () => {
  const quoted = { quoteNumber: 'P-2027-0001', quoteIssuedAt: '01/01/2027' } as unknown as VehicleJob;

  it('is valid within 30 days of issuance', () => {
    const r = quoteExpiry(quoted, new Date(2027, 0, 15));
    expect(r?.expired).toBe(false);
    expect(r?.expiresAt.getFullYear()).toBe(2027);
    expect(r?.expiresAt.getMonth()).toBe(0);
    expect(r?.expiresAt.getDate()).toBe(31);
  });

  it('is expired after 30 days', () => {
    expect(quoteExpiry(quoted, new Date(2027, 1, 15))?.expired).toBe(true);
  });

  it('returns null without a quote or with an unparseable date', () => {
    expect(quoteExpiry({} as VehicleJob, new Date())).toBeNull();
    expect(quoteExpiry({ quoteNumber: 'P-2027-0001', quoteIssuedAt: 'nope' } as unknown as VehicleJob, new Date())).toBeNull();
  });
});

describe('formatEUR multi-currency', () => {
  it('keeps legacy EUR behaviour by default', () => {
    expect(formatEUR(3633.2, 2, 'es')).toBe('3633,20 €');
    expect(formatEUR(3633.2, 2, 'en')).toBe('3,633.20 €');
  });

  it('converts with Intl currency formatting when a rate is given', () => {
    expect(formatEUR(100, 2, 'en', 'USD', 1.1)).toContain('110.00');
    expect(formatEUR(100, 2, 'en', 'USD', 1.1)).toContain('$');
    expect(formatEUR(100, 2, 'es', 'EUR', 1.1)).toContain('110,00');
    expect(formatEUR(100, 2, 'es', 'EUR', 1.1)).toContain('€');
  });

  it('falls back to a code suffix for unknown currency codes', () => {
    expect(formatEUR(100, 2, 'es', 'XXX', 1)).toContain('XXX');
  });

  it('applies currency+rate inside the WhatsApp total', () => {
    const text = decodeURIComponent(
      buildWhatsAppLink(job, model, 21, 'Mi Taller', 'en', undefined, 'USD', 1.1).split('?text=')[1] ?? ''
    );
    expect(text).toContain('133.10');
    expect(text).toContain('$');
  });
});
