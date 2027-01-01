// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { printOrderPdf } from './workshopUtils';
import type { CarModelSpec, VehicleJob, WorkshopSettings } from '../types/workshop';

function captureHtml(
  lang: 'es' | 'en' | 'ca',
  withInvoice = true,
  opts?: { docKindOverride?: string; docNumberOverride?: string }
): string {
  let html = '';
  const fakeWin = {
    document: {
      write: (h: string) => {
        html = h;
      },
      close: () => undefined,
    },
  };
  vi.stubGlobal('open', () => fakeWin);
  const job = {
    items: [{ sku: 'SKU1', name: 'Filtro', category: 'Filtros & Aceite', qty: 1, unitPrice: 10 }],
    creditNotes: [],
    otNumber: 'OT-9',
    plate: '1234ABC',
    km: 45200,
    bay: 'Box 03',
    client: { name: 'Ana Pérez', phone: '+34 612345678', email: 'ana@example.com' },
    serviceType: 'Mecánica Avanzada',
    technician: { name: 'Carlos Vega' },
    etd: '2027-01-05',
    paymentStatus: 'Pagada TPV',
    invoiceNumber: withInvoice ? 'A-2026-0001' : undefined,
    invoiceIssuedAt: '2026-12-31',
    warrantyUntilDate: '2027-03-31',
    warrantyUntilKm: 47200,
    techSheet: { vin: 'WVWZZZCD6PW219844', nextItvDate: '2027-03-15', depositReceiptCode: 'RD-1' },
  } as unknown as VehicleJob;
  const model = {
    brandName: 'Volkswagen',
    modelName: 'Golf 8',
    trim: 'Life',
    oem: { wheelTorqueNm: '120 Nm', oilOrCoolantSpec: '0W-20', variants: [] },
  } as unknown as CarModelSpec;
  const settings = {
    shopName: 'Mi Taller',
    nif: 'B-12345678',
    address: 'Calle Uno 1',
    phone: '+34 910 000 000',
    vatPct: 21,
  } as unknown as WorkshopSettings;
  printOrderPdf(job, model, settings, undefined, lang, opts);
  return html;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('printOrderPdf by lang', () => {
  it('renders the Spanish invoice by default', () => {
    const html = captureHtml('es');
    expect(html).toContain('>FACTURA<');
    expect(html).toContain('VEHÍCULO');
    expect(html).toContain('Estado de pago:');
    expect(html).toContain('Garantía sellada hasta el 2027-03-31');
  });

  it('renders the English invoice when lang=en', () => {
    const html = captureHtml('en');
    expect(html).toContain('>INVOICE<');
    expect(html).toContain('VEHICLE');
    expect(html).toContain('Payment status:');
    expect(html).toContain('Warranty sealed until 2027-03-31');
    expect(html).not.toContain('>FACTURA<');
    expect(html).toContain('lang="en"');
  });

  it('renders the Catalan deposit receipt when there is no invoice', () => {
    const html = captureHtml('ca', false);
    expect(html).toContain('RESGUARD DE DIPÒSIT');
    expect(html).toContain('Estat de pagament:');
  });

  it('renders a quote document with its own correlative number when overridden', () => {
    const html = captureHtml('en', false, { docKindOverride: 'QUOTE', docNumberOverride: 'P-2026-0007' });
    expect(html).toContain('>QUOTE<');
    expect(html).toContain('P-2026-0007');
    expect(html).not.toContain('>DEPOSIT RECEIPT<');
  });
});
