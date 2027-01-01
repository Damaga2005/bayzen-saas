import { translate, type Lang, type UiKey } from '../i18n';
import type {
  CarModelSpec,
  CreditNote,
  LineItem,
  PaymentStatus,
  TrimVariantSpec,
  VehicleJob,
  WorkshopSettings,
} from '../types/workshop';
import { INITIAL_JOBS } from '../data/initialWorkshop';

export const DEFAULT_WORKSHOP_SETTINGS: WorkshopSettings = {
  shopName: 'Bayzen Performance & Detailing Hub',
  nif: 'B-88492014',
  address: 'Av. de la Industria 42, Alcobendas · Madrid',
  phone: '+34 910 884 200',
  hourlyRateEur: 78,
  currency: 'EUR',
  exchangeRate: 1,
  vatPct: 21,
  themeMode: 'darkstar',
  invoiceSeries: 'A',
  team: [
    { name: 'Carlos Vega', role: 'Jefe de taller / Diagnosis' },
    { name: 'Lucía Méndez', role: 'Mecánica / Frenos' },
  ],
  notes: '',
};

const WMI_MAP: Record<string, string> = {
  WVW: 'Volkswagen AG (Alemania)',
  WV1: 'Volkswagen Comerciales',
  WAU: 'Audi AG (Alemania)',
  WBA: 'BMW AG (Alemania)',
  WBS: 'BMW M GmbH',
  W1K: 'Mercedes-Benz AG',
  WDB: 'Mercedes-Benz AG',
  WP0: 'Porsche AG (Stuttgart)',
  WP1: 'Porsche SUV (Leipzig)',
  '5YJ': 'Tesla Inc. (Fremont)',
  LRW: 'Tesla Shanghái',
  XP7: 'Tesla Gigafactory Berlín',
  LGX: 'BYD Auto Co. (Shenzhen)',
  LC0: 'BYD Auto EV',
  LSJ: 'SAIC / MG Motor',
  VSS: 'SEAT / CUPRA (Martorell)',
  VF1: 'Renault SAS (Francia)',
  VF3: 'Peugeot (Stellantis)',
  VF7: 'Citroën (Stellantis)',
  VXK: 'Opel / Stellantis',
  W0L: 'Opel Automobile GmbH',
  TMB: 'Škoda Auto (Rep. Checa)',
  UU1: 'Dacia (Mioveni)',
  JTD: 'Toyota Motor Corp.',
  SB1: 'Toyota Motor Europe',
  KMH: 'Hyundai Motor Co.',
  TMA: 'Hyundai Europa',
  KNA: 'Kia Corporation',
  U5Y: 'Kia Eslovaquia',
  WF0: 'Ford-Werke Europa',
  YV1: 'Volvo Car Corp. (Suecia)',
  ZFA: 'Fiat / Stellantis Italia',
  SJN: 'Nissan Motor UK',
  JHM: 'Honda Motor Co.',
  JMZ: 'Mazda Motor Corp.',
  '1C4': 'Jeep / Stellantis',
  WMW: 'MINI (BMW Group)',
};

const VIN_TRANSLITERATION: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
};
const VIN_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export function hasValidVinCheckDigit(vinRaw: string): boolean {
  const vin = vinRaw.trim().toUpperCase();
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return false;
  let sum = 0;
  for (let i = 0; i < 17; i += 1) {
    const ch = vin[i];
    const value = /\d/.test(ch) ? Number(ch) : (VIN_TRANSLITERATION[ch] ?? 0);
    sum += value * VIN_WEIGHTS[i];
  }
  const remainder = sum % 11;
  return vin[8] === (remainder === 10 ? 'X' : String(remainder));
}

export function decodeVin(vinRaw: string): { valid: boolean; manufacturer: string } {
  const vin = vinRaw.trim().toUpperCase();
  if (vin.length < 17) return { valid: false, manufacturer: 'Formato VIN incompleto (17 caracteres)' };
  const valid = /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) && hasValidVinCheckDigit(vin);
  if (!valid) return { valid: false, manufacturer: 'VIN no válido (formato o dígito de control)' };
  const manufacturer = WMI_MAP[vin.slice(0, 3)] ?? 'Fabricante verificado (ISO 3779)';
  return { valid, manufacturer };
}

export function getItvStatus(nextItvDate?: string): { label: string; severity: 'ok' | 'warn' | 'critical' } {
  if (!nextItvDate) return { label: 'Sin fecha ITV', severity: 'warn' };
  const target = new Date(nextItvDate).getTime();
  const now = Date.now();
  const days = Math.round((target - now) / (1000 * 60 * 60 * 24));
  if (Number.isNaN(days)) return { label: 'Fecha inválida', severity: 'warn' };
  if (days < 0) return { label: `ITV Caducada (${Math.abs(days)}d)`, severity: 'critical' };
  if (days <= 45) return { label: `ITV vence en ${days}d`, severity: 'warn' };
  return { label: `ITV Vigente (${nextItvDate})`, severity: 'ok' };
}

export function computeVehicleHealthScore(job: VehicleJob): number {
  let score = 100;
  const activeDtcs = (job.dtcCodes ?? []).filter((d) => !d.cleared);
  score -= activeDtcs.length * 12;

  if (job.tiresMm) {
    const minTire = Math.min(job.tiresMm.fl, job.tiresMm.fr, job.tiresMm.rl, job.tiresMm.rr);
    if (minTire < 1.6) score -= 22;
    else if (minTire < 3.0) score -= 10;
  }
  if (job.brakesMm) {
    const minBrake = Math.min(job.brakesMm.frontMm, job.brakesMm.rearMm);
    if (minBrake < 3.0) score -= 18;
    else if (minBrake < 5.0) score -= 8;
  }
  job.dvi.forEach((d) => {
    if (d.severity === 'critical') score -= 12;
    else if (d.severity === 'warn') score -= 5;
  });
  return Math.max(15, Math.min(100, Math.round(score)));
}

function finiteClamped(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function computeOrderFinancials(job: VehicleJob, vatPct = 21) {
  const safeVatPct = finiteClamped(vatPct, 0, 100, 21);
  const subtotal = (job.items ?? []).reduce((sum, it) => {
    const qty = finiteClamped(it.qty, 0, 100000, 0);
    const unitPrice = finiteClamped(it.unitPrice, 0, 10000000, 0);
    return sum + qty * unitPrice;
  }, 0);
  const discountPct = finiteClamped(job.discountPct ?? 0, 0, 100, 0);
  const discountEur = subtotal * (discountPct / 100);
  const baseImponible = Math.max(0, subtotal - discountEur);
  const ivaEur = baseImponible * (safeVatPct / 100);
  const totalConIva = baseImponible + ivaEur;
  const partsCostEst = (job.items ?? [])
    .filter((i) => i.category === 'Piezas')
    .reduce(
      (sum, i) =>
        sum + finiteClamped(i.qty, 0, 100000, 0) * finiteClamped(i.unitPrice, 0, 10000000, 0) * 0.58,
      0
    );
  const netProfitEst = Math.max(0, baseImponible - partsCostEst);
  const marginPct = baseImponible > 0 ? Math.round((netProfitEst / baseImponible) * 100) : 0;

  return {
    subtotal,
    discountPct,
    discountEur,
    baseImponible,
    ivaEur,
    totalConIva,
    netProfitEst,
    marginPct,
  };
}

export function normalizeWhatsAppPhone(raw: string): string {
  let digits = (raw ?? '').replace(/[^\d]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  // Spanish national number without country code -> prepend 34
  if (/^[6-9]\d{8}$/.test(digits)) digits = `34${digits}`;
  if (!/^\d{8,15}$/.test(digits)) return '';
  return digits;
}

// --- Public client portal link (snapshot encoded in the URL hash, no backend) ---

export interface PortalSnapshot {
  job: VehicleJob;
  model: { brandName: string; modelName: string };
}

const MAX_PORTAL_HASH_CHARS = 1_800_000;

function stripJobForPortal(job: VehicleJob, includePhotos: boolean): VehicleJob {
  return {
    ...job,
    // idb: references live in this browser's IndexedDB and cannot travel in a link
    photos: includePhotos ? (job.photos ?? []).filter((p) => !p.url.startsWith('idb:')) : [],
    documents: [],
    auditLog: [],
    techSheet: job.techSheet
      ? { ...job.techSheet, signatureDataUrl: undefined }
      : job.techSheet,
  };
}

function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(data: string): string {
  const binary = atob(data.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Builds a shareable link that opens the client portal for this order on any device. */
export function buildPortalLink(job: VehicleJob, model: CarModelSpec, baseUrl: string): string {
  const snapshot: PortalSnapshot = {
    job: stripJobForPortal(job, true),
    model: { brandName: model.brandName, modelName: model.modelName },
  };
  let encoded = encodeBase64Url(JSON.stringify(snapshot));
  if (encoded.length > MAX_PORTAL_HASH_CHARS) {
    // Photos as data-URLs blow up the link: drop them and keep the rest of the portal
    snapshot.job = stripJobForPortal(job, false);
    encoded = encodeBase64Url(JSON.stringify(snapshot));
  }
  const base = baseUrl.split('#')[0];
  return `${base}#portal=${encoded}`;
}

export function decodePortalSnapshot(hash: string): PortalSnapshot | null {
  const match = hash.match(/#portal=([A-Za-z0-9_-]+)/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(decodeBase64Url(match[1])) as PortalSnapshot;
    if (!parsed || typeof parsed !== 'object' || !parsed.job || !parsed.model) return null;
    const j = parsed.job as unknown as Record<string, unknown>;
    if (!Array.isArray(j.items) || !Array.isArray(j.zones) || !Array.isArray(j.pins)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildWhatsAppLink(
  job: VehicleJob,
  model: CarModelSpec,
  vatPct = 21,
  shopName = 'Bayzen Taller',
  lang: Lang = 'es',
  template?: string,
  currency = 'EUR',
  exchangeRate = 1
): string {
  const phone = normalizeWhatsAppPhone(job.client.phone);
  const fin = computeOrderFinancials(job, vatPct);
  const total = formatEUR(fin.totalConIva, 2, lang, currency, exchangeRate);
  const docRef = job.invoiceNumber ?? job.quoteNumber ?? job.otNumber;
  const custom = template?.trim();
  const customText = custom
    ? custom
        .replaceAll('{nombre}', job.client.name)
        .replaceAll('{tienda}', shopName)
        .replaceAll('{marca}', model.brandName)
        .replaceAll('{modelo}', model.modelName)
        .replaceAll('{matricula}', job.plate)
        .replaceAll('{ot}', job.otNumber)
        .replaceAll('{box}', job.bay)
        .replaceAll('{estado}', job.bay)
        .replaceAll('{entrega}', job.etd)
        .replaceAll('{docRef}', docRef)
        .replaceAll('{total}', total)
    : null;
  const text =
    customText ??
    (lang === 'en'
      ? `Hello ${job.client.name}, writing from ${shopName} about your ${model.brandName} ${model.modelName} (${job.plate} · ${job.otNumber}). Current status: ${job.bay} (${job.etd}). Estimated total incl. VAT: ${total}. You can view photos and approve extras in your live portal.`
      : lang === 'ca'
        ? `Hola ${job.client.name}, t'escrivim de ${shopName} sobre el teu ${model.brandName} ${model.modelName} (${job.plate} · ${job.otNumber}). Estat actual: ${job.bay} (${job.etd}). Total estimat amb IVA: ${total}. Pots veure fotos i aprovar extres al teu portal en viu.`
        : `Hola ${job.client.name}, te escribimos de ${shopName} sobre tu ${model.brandName} ${model.modelName} (${job.plate} · ${job.otNumber}). Estado actual: ${job.bay} (${job.etd}). Total estimado IVA incl.: ${total}. Puedes ver fotos y aprobar extras en tu portal en vivo.`);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/** Quotes are valid for 30 days from issuance; returns expiry + flag. */
export function quoteExpiry(
  job: VehicleJob,
  now: Date = new Date()
): { expiresAt: Date; expired: boolean } | null {
  if (!job.quoteNumber || !job.quoteIssuedAt) return null;
  const m = job.quoteIssuedAt.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const issued = m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : new Date(job.quoteIssuedAt);
  if (Number.isNaN(issued.getTime())) return null;
  const expiresAt = new Date(issued);
  expiresAt.setDate(expiresAt.getDate() + 30);
  return { expiresAt, expired: now.getTime() > expiresAt.getTime() };
}

/** mailto link carrying a plain-text invoice/quote summary (subject + body).
 * Browsers cannot attach the PDF via mailto, so the body carries the total
 * and document reference; the PDF itself goes through the print action. */
export function buildInvoiceMailto(job: VehicleJob, settings: WorkshopSettings, lang: Lang = 'es'): string {
  const fin = computeOrderFinancials(job, settings.vatPct);
  const docRef = job.invoiceNumber ?? job.quoteNumber ?? job.otNumber;
  const kindWord =
    lang === 'en'
      ? job.invoiceNumber ? 'Invoice' : job.quoteNumber ? 'Quote' : 'Job'
      : lang === 'ca'
        ? job.invoiceNumber ? 'Factura' : job.quoteNumber ? 'Pressupost' : 'Ordre'
        : job.invoiceNumber ? 'Factura' : job.quoteNumber ? 'Presupuesto' : 'Orden';
  const subject = `${settings.shopName} — ${kindWord} ${docRef}`;
  const totalLabel = lang === 'en' ? 'Total' : lang === 'ca' ? 'Total' : 'Total';
  const statusLabel = lang === 'en' ? 'Payment status' : lang === 'ca' ? 'Estat de pagament' : 'Estado de pago';
  const lines =
    lang === 'en'
      ? [
          `Hello ${job.client.name},`,
          ``,
          `From ${settings.shopName}: your ${kindWord.toLowerCase()} ${docRef} (${job.plate}).`,
          `${totalLabel}: ${formatEUR(fin.totalConIva, 2, lang, settings.currency, settings.exchangeRate)}`,
          `${statusLabel}: ${job.paymentStatus ?? '—'}`,
        ]
      : lang === 'ca'
        ? [
            `Hola ${job.client.name},`,
            ``,
            `De ${settings.shopName}: ${kindWord} ${docRef} (${job.plate}).`,
            `${totalLabel}: ${formatEUR(fin.totalConIva, 2, lang, settings.currency, settings.exchangeRate)}`,
            `${statusLabel}: ${job.paymentStatus ?? '—'}`,
          ]
        : [
            `Hola ${job.client.name},`,
            ``,
            `De ${settings.shopName}: tu ${kindWord.toLowerCase()} ${docRef} (${job.plate}).`,
            `${totalLabel}: ${formatEUR(fin.totalConIva, 2, lang, settings.currency, settings.exchangeRate)}`,
            `${statusLabel}: ${job.paymentStatus ?? '—'}`,
          ];
  const to = job.techSheet?.clientEmail ? encodeURIComponent(job.techSheet.clientEmail) : '';
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildOrdersCsv(jobs: VehicleJob[], getModel: (id: string) => CarModelSpec, vatPct = 21): string {
  const headers = ['OT', 'Matricula', 'Marca', 'Modelo', 'Box', 'Estado', 'Cliente', 'Km', 'Base_EUR', 'IVA_EUR', 'Total_IVA_EUR', 'Pago', 'Factura', 'Fecha_factura', 'Rectificativas', 'Rectificado_EUR'];
  const rows = jobs.map((j) => {
    const m = getModel(j.modelId);
    const fin = computeOrderFinancials(j, vatPct);
    const notes = creditNotesOf(j);
    return [
      j.otNumber,
      j.plate,
      m.brandName,
      m.modelName,
      j.bay,
      j.status,
      j.client.name,
      j.km,
      fin.baseImponible.toFixed(2),
      fin.ivaEur.toFixed(2),
      fin.totalConIva.toFixed(2),
      j.paymentStatus ?? 'Pendiente',
      j.invoiceNumber ?? '',
      j.invoiceIssuedAt ?? '',
      notes.map((n) => n.number).join(';'),
      notes.length ? creditedTotalEur(j, fin.totalConIva).toFixed(2) : '',
    ]
      .map((v) => {
        let s = String(v);
        // Neutralize spreadsheet formula injection (=, +, -, @, tab/CR lead)
        if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
        return `"${s.replace(/"/g, '""')}"`;
      })
      .join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function exportOrdersToCsv(jobs: VehicleJob[], getModel: (id: string) => CarModelSpec, vatPct = 21) {
  const csv = buildOrdersCsv(jobs, getModel, vatPct);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bayzen-ordenes-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export const PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const DOC_MIME_TYPES = ['application/pdf', ...PHOTO_MIME_TYPES];
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_DOC_BYTES = 25 * 1024 * 1024;

export function isAllowedPhotoFile(file: File): boolean {
  return PHOTO_MIME_TYPES.includes(file.type) && /\.(jpe?g|png|webp)$/i.test(file.name) && file.size <= MAX_PHOTO_BYTES;
}

export function isAllowedDocFile(file: File): boolean {
  return DOC_MIME_TYPES.includes(file.type) && /\.(pdf|jpe?g|png|webp)$/i.test(file.name) && file.size <= MAX_DOC_BYTES;
}

export function revokeIfBlobUrl(url: string) {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url);
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

/** Downscale a photo to max 1280px and return it as a JPEG blob (for IndexedDB storage). */
export async function fileToPhotoBlob(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1280;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('canvas.toBlob failed'))),
        'image/jpeg',
        0.82
      );
    });
  } catch {
    return file;
  }
}

/** Downscale a photo to max 1280px and return a JPEG data URL so it survives reloads. */
export async function fileToPhotoDataUrl(file: File): Promise<string> {
  const blob = await fileToPhotoBlob(file);
  if (blob === file) return fileToDataUrl(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

// --- IndexedDB file references (`idb:<id>`), resolved to object URLs at render ---

export function isIdbUrl(url: string): boolean {
  return url.startsWith('idb:');
}

export function parseIdbUrl(url: string): string | null {
  return isIdbUrl(url) ? url.slice(4) : null;
}

/** Stores a file blob in IndexedDB and returns its `idb:` reference (null → caller falls back to data URL). */
export async function storeFileAsIdbRef(id: string, blob: Blob): Promise<string | null> {
  const { idbPutFile } = await import('./idbStore');
  return (await idbPutFile(id, blob)) ? `idb:${id}` : null;
}

/** Parse a euro/number input tolerating es-ES comma decimals. Returns NaN when invalid. */
export function parseLocalizedNumber(raw: string): number {
  let cleaned = raw.trim().replace(/\s/g, '');
  if (!cleaned) return Number.NaN;
  // Spanish format with thousands dots: '1.234,56' -> '1234.56'
  if (cleaned.includes(',') && cleaned.includes('.')) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    cleaned = cleaned.replace(',', '.');
  }
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NaN;
}

/** Shared EUR formatting (es-ES locale, tabular-friendly). Non-finite renders as 0. */
/** Human relative time ("hace 2 h", "2h ago", "fa 2 h") via Intl, falling
 * back to the raw value when the timestamp is not parseable. */
export function formatRelativeTime(ts: string | number | Date, lang: 'es' | 'en' | 'ca' = 'es', now: Date = new Date()): string {
  const date = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(date.getTime())) return String(ts);
  const locale = lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES';
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'narrow' });
  const diffMs = date.getTime() - now.getTime();
  const abs = Math.abs(diffMs);
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [1000 * 60 * 60 * 24 * 365, 'year'],
    [1000 * 60 * 60 * 24 * 30, 'month'],
    [1000 * 60 * 60 * 24 * 7, 'week'],
    [1000 * 60 * 60 * 24, 'day'],
    [1000 * 60 * 60, 'hour'],
    [1000 * 60, 'minute'],
    [1000, 'second'],
  ];
  for (const [unitMs, unit] of units) {
    if (abs >= unitMs) return rtf.format(Math.round(diffMs / unitMs), unit);
  }
  return rtf.format(0, 'second');
}

export function formatEUR(
  n: number,
  decimals = 2,
  lang: 'es' | 'en' | 'ca' = 'es',
  currency = 'EUR',
  exchangeRate = 1
): string {
  const v = Number.isFinite(n) ? n : 0;
  const locale = lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES';
  const cur = (currency || 'EUR').toUpperCase();
  const rate = Number.isFinite(exchangeRate) && exchangeRate > 0 ? exchangeRate : 1;
  if (cur === 'EUR' && rate === 1) {
    return `${v.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} €`;
  }
  try {
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: cur,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(v * rate);
    // Unknown codes render the generic ¤ symbol instead of throwing.
    if (formatted.includes('¤')) {
      return `${(v * rate).toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} ${cur}`;
    }
    return formatted;
  } catch {
    return `${(v * rate).toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} ${cur}`;
  }
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface InvoiceCounter {
  year: number;
  seq: number;
}

/** Per-series counters so invoice series (A) and credit-note series (AR) correlate independently. */
export type InvoiceCounters = Record<string, InvoiceCounter>;

/** Validates an untrusted counters record (backup/import), dropping malformed entries. */
export function sanitizeInvoiceCounters(raw: unknown): InvoiceCounters {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: InvoiceCounters = {};
  for (const [series, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const rec = v as Record<string, unknown>;
      if (typeof rec.year === 'number' && typeof rec.seq === 'number' && Number.isFinite(rec.seq) && rec.seq >= 0) {
        out[series] = { year: rec.year, seq: rec.seq };
      }
    }
  }
  return out;
}

/** Per-series maximum of two counter records (later year wins, then higher seq). */
export function mergeInvoiceCounters(a: InvoiceCounters, b: InvoiceCounters): InvoiceCounters {
  const out: InvoiceCounters = { ...a };
  for (const [series, entry] of Object.entries(b)) {
    const prev = out[series];
    if (!prev || entry.year > prev.year || (entry.year === prev.year && entry.seq > prev.seq)) {
      out[series] = entry;
    }
  }
  return out;
}

export function cleanInvoiceSeries(series: string): string {
  const cleaned = (series ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  return cleaned || 'A';
}

/** Paid-final statuses that trigger correlative invoice numbering (deposit 'Señal pagada' does not). */
export function isPaidPaymentStatus(status?: PaymentStatus): boolean {
  return status === 'Pagada TPV' || status === 'Transferencia';
}

/**
 * Next correlative invoice number: SERIES-YEAR-NNNN.
 * `maxSeqInJobs` (highest seq already present in existing jobs for this
 * series+year) prevents duplicate numbers when several PCs share data via
 * folder sync and each keeps its own counter.
 */
export function nextInvoiceNumber(
  counters: InvoiceCounters | null,
  series: string,
  now: Date,
  maxSeqInJobs = 0
): { number: string; counters: InvoiceCounters } {
  const clean = cleanInvoiceSeries(series);
  const year = now.getFullYear();
  const prev = counters?.[clean];
  const base = prev && prev.year === year ? prev.seq : 0;
  const seq = Math.max(base, maxSeqInJobs) + 1;
  return {
    number: `${clean}-${year}-${String(seq).padStart(4, '0')}`,
    counters: { ...(counters ?? {}), [clean]: { year, seq } },
  };
}

/** Missing correlative numbers per series-year (audit after imports/merges). */
export function findInvoiceGaps(jobs: VehicleJob[]): string[] {
  const bySeries = new Map<string, Set<number>>();
  const collect = (num?: string) => {
    const m = num?.match(/^([A-Z0-9]+)-(\d{4})-(\d+)$/);
    if (!m) return;
    const key = `${m[1]}-${m[2]}`;
    if (!bySeries.has(key)) bySeries.set(key, new Set());
    bySeries.get(key)!.add(parseInt(m[3], 10));
  };
  for (const j of jobs) {
    collect(j.invoiceNumber);
    collect(j.creditNoteNumber);
    for (const n of j.creditNotes ?? []) collect(n.number);
  }
  const gaps: string[] = [];
  for (const [key, seqs] of bySeries) {
    const max = Math.max(...seqs);
    for (let n = 1; n <= max; n++) {
      if (!seqs.has(n)) gaps.push(`${key}-${String(n).padStart(4, '0')}`);
    }
  }
  return gaps.sort();
}

/** Highest existing invoice seq for a series+year among jobs (for duplicate-safe numbering). */
export function maxInvoiceSeqInJobs(jobs: VehicleJob[], series: string, year: number): number {
  const prefix = `${cleanInvoiceSeries(series)}-${year}-`;
  let max = 0;
  for (const j of jobs) {
    const candidates = [j.invoiceNumber, j.creditNoteNumber, ...(j.creditNotes ?? []).map((c) => c.number)];
    for (const candidate of candidates) {
      if (candidate?.startsWith(prefix)) {
        const n = parseInt(candidate.slice(prefix.length), 10);
        if (Number.isFinite(n) && n > max) max = n;
      }
    }
  }
  return max;
}

/** All credit notes of a job, normalizing the legacy single-note fields. */
export function creditNotesOf(job: VehicleJob): CreditNote[] {
  if (job.creditNotes && job.creditNotes.length > 0) return job.creditNotes;
  if (job.creditNoteNumber) {
    return [
      {
        number: job.creditNoteNumber,
        forInvoice: job.creditNoteFor ?? job.invoiceNumber,
        issuedAt: job.creditNoteIssuedAt,
      },
    ];
  }
  return [];
}

/** Total credited amount (incl. VAT). Legacy notes without amount count as the full invoice total. */
export function creditedTotalEur(job: VehicleJob, invoiceTotalConIva: number): number {
  return creditNotesOf(job).reduce((s, n) => s + (n.amountEur ?? invoiceTotalConIva), 0);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates persisted/imported jobs. Corrupt individual entries are skipped
 * (never discarding the valid ones); returns null only when nothing usable remains.
 */
export function sanitizeJobs(raw: unknown): VehicleJob[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const jobs: VehicleJob[] = [];
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id) continue;
    const job = entry as unknown as VehicleJob;
    if (!Array.isArray(job.items) || !Array.isArray(job.pins) || !Array.isArray(job.zones) || !Array.isArray(job.dvi)) continue;
    if (!isRecord(job.client) || !isRecord(job.technician) || !isRecord(job.config3D)) continue;
    jobs.push({
      ...job,
      // Migrate legacy single credit-note fields into creditNotes[]
      creditNotes: creditNotesOf(job),
      warrantyUntilDate: typeof job.warrantyUntilDate === 'string' ? job.warrantyUntilDate : undefined,
      warrantyUntilKm: Number.isFinite(job.warrantyUntilKm) ? job.warrantyUntilKm : undefined,
      plate: typeof job.plate === 'string' ? job.plate : '—',
      otNumber: typeof job.otNumber === 'string' ? job.otNumber : 'OT-—',
      modelId: typeof job.modelId === 'string' && job.modelId ? job.modelId : INITIAL_JOBS[0].modelId,
      km: Number.isFinite(job.km) ? job.km : 0,
      hoursSpent: Number.isFinite(job.hoursSpent) ? job.hoursSpent : 0,
      timerElapsedSec: Number.isFinite(job.timerElapsedSec) ? job.timerElapsedSec : 0,
      timerRunning: false,
    });
  }
  return jobs.length > 0 ? jobs : null;
}

/**
 * Seals the legal repair warranty at invoice issuance: 3 months and +2.000 km
 * from the invoiced job's odometer. Returns ISO date + km limit.
 */
export function warrantyTermsAtIssuance(jobKm: number, now: Date): { warrantyUntilDate: string; warrantyUntilKm: number } {
  // +3 calendar months, clamping the day to the target month's last day (Jan 31 -> Apr 30)
  const until = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  const lastDay = new Date(until.getFullYear(), until.getMonth() + 1, 0).getDate();
  until.setDate(Math.min(now.getDate(), lastDay));
  const iso = `${until.getFullYear()}-${String(until.getMonth() + 1).padStart(2, '0')}-${String(until.getDate()).padStart(2, '0')}`;
  return { warrantyUntilDate: iso, warrantyUntilKm: Math.max(0, Number.isFinite(jobKm) ? jobKm : 0) + 2000 };
}

/**
 * Finds the covering invoiced job for a returning vehicle (same plate):
 * warranty still valid by date and odometer. Returns null when out of warranty.
 */
export function findWarrantyCover(
  job: VehicleJob,
  allJobs: VehicleJob[],
  now: Date = new Date()
): VehicleJob | null {
  const plate = job.plate?.trim().toUpperCase();
  if (!plate) return null;
  const today = now.getTime();
  for (const other of allJobs) {
    if (other.id === job.id) continue;
    if (other.plate?.trim().toUpperCase() !== plate) continue;
    if (!other.invoiceNumber || !other.warrantyUntilDate) continue;
    const until = new Date(other.warrantyUntilDate).getTime();
    if (Number.isNaN(until) || until < today) continue;
    if (typeof other.warrantyUntilKm === 'number' && Number.isFinite(other.warrantyUntilKm) && job.km > other.warrantyUntilKm) continue;
    return other;
  }
  return null;
}

/** Amount still creditable against this invoice (>= 0). */
export function remainingCreditableEur(job: VehicleJob, invoiceTotalConIva: number): number {
  return Math.max(0, invoiceTotalConIva - creditedTotalEur(job, invoiceTotalConIva));
}

/**
 * Net profit contribution of a job after credit notes: uninvoiced jobs count
 * their full estimate; invoiced jobs scale down by the credited fraction
 * (a fully rectified invoice contributes 0, not its original margin).
 */
export function adjustedNetProfit(
  job: VehicleJob,
  fin: { netProfitEst: number; totalConIva: number }
): number {
  if (!job.invoiceNumber || fin.totalConIva <= 0) return fin.netProfitEst;
  const credited = Math.min(1, creditedTotalEur(job, fin.totalConIva) / fin.totalConIva);
  return fin.netProfitEst * (1 - credited);
}

export function printOrderPdf(job: VehicleJob, model: CarModelSpec, settings: WorkshopSettings, variant?: TrimVariantSpec, lang: Lang = 'es', opts?: { docKindOverride?: string; docNumberOverride?: string }) {
  const t = (k: UiKey) => translate(lang, k);
  const locale = lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES';
  const fin = computeOrderFinancials(job, settings.vatPct);
  const notes = creditNotesOf(job);
  const credited = creditedTotalEur(job, fin.totalConIva);
  const creditVatDivisor = 1 + settings.vatPct / 100;
  const creditBase = credited / creditVatDivisor;
  const creditIva = credited - creditBase;
  const netTotal = fin.totalConIva - credited;
  const win = window.open('', '_blank', 'width=900,height=900');
  if (!win) return;
  const esc = escapeHtml;
  const safeNum = (n: number) => (Number.isFinite(n) ? n : 0);
  const money = (n: number) => formatEUR(safeNum(n), 2, lang, settings.currency, settings.exchangeRate);
  const today = new Date().toLocaleDateString(locale);
  const warrantyText = job.warrantyUntilDate
    ? `${t('pdf.sealedTo')} ${job.warrantyUntilDate}${job.warrantyUntilKm ? ` / ${safeNum(job.warrantyUntilKm).toLocaleString(locale)} km` : ''}.`
    : t('pdf.legalWarranty');
  const docKind = opts?.docKindOverride ?? (job.invoiceNumber ? t('pdf.invoice') : t('pdf.deposit'));

  const rowsHtml =
    job.items.length > 0
      ? job.items
          .map(
            (it) => `
      <tr>
        <td class="mono">${esc(it.sku)}</td>
        <td>${esc(it.name)}${it.category ? `<div class="sub">${esc(it.category)}${it.partStatus ? ` · ${esc(it.partStatus)}` : ''}</div>` : ''}</td>
        <td class="num">${esc(safeNum(it.qty))}</td>
        <td class="num">${money(it.unitPrice)}</td>
        <td class="num strong">${money(safeNum(it.qty) * safeNum(it.unitPrice))}</td>
      </tr>`
          )
          .join('')
      : `<tr><td colspan="5" style="padding:14px;text-align:center;color:#777;">${t('pdf.noItems')}</td></tr>`;

  const notesHtml =
    notes.length > 0
      ? `<div class="section-title">${t('pdf.creditNotes')}</div>
  <table class="notes">
    <thead><tr><th>${t('pdf.thCreditNo')}</th><th>${t('pdf.thOnInvoice')}</th><th>${t('pdf.thDate')}</th><th class="r">${t('pdf.thAmount')}</th></tr></thead>
    <tbody>${notes
      .map(
        (n) => `<tr><td class="mono">${esc(n.number)}</td><td>${esc(n.forInvoice ?? job.invoiceNumber ?? '—')}</td><td>${esc(n.issuedAt ?? '—')}</td><td class="num" style="color:#b91c1c;">-${money(n.amountEur ?? fin.totalConIva)}</td></tr>`
      )
      .join('')}</tbody>
  </table>`
      : '';

  const signature = job.techSheet?.signatureDataUrl;
  const signatureHtml =
    signature && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/.test(signature)
      ? `<img src="${esc(signature)}" decoding="async" alt="${t('pdf.signatureAlt')}"/>`
      : '';

  const infoRow = (label: string, value: string) =>
    value && value !== '—' ? `<div class="info-row"><span>${label}</span><strong>${value}</strong></div>` : '';

  win.document.write(`<!doctype html>
  <html lang="${lang}"><head><meta charset="utf-8"><title>${esc(job.otNumber)} - ${esc(job.plate)}</title>
  <style>
    @page{margin:12mm}
    *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    body{font-family:-apple-system,'Segoe UI',Arial,sans-serif;color:#161616;margin:0 auto;max-width:820px;font-size:12.5px;line-height:1.45}
    .topbar{height:6px;background:#c84b24;margin-bottom:18px}
    .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #161616;padding-bottom:14px}
    .brand{display:flex;gap:12px;align-items:flex-start}
    .logo{width:42px;height:42px;background:#c84b24;color:#fff;font-weight:800;font-size:22px;display:flex;align-items:center;justify-content:center;border-radius:8px;flex-shrink:0}
    .shop{font-size:21px;font-weight:800;margin:0;line-height:1.15}
    .shop-sub{font-size:11.5px;color:#555;margin-top:5px;line-height:1.5}
    .doc{text-align:right;flex-shrink:0}
    .doc-kind{font-size:10.5px;letter-spacing:.14em;color:#c84b24;font-weight:800}
    .doc-ot{font-size:21px;font-weight:800;margin-top:2px}
    .doc-sub{font-size:11px;color:#666;margin-top:3px;line-height:1.5}
    .doc-invoice{font-size:12.5px;font-weight:800;margin-top:6px;background:#161616;color:#fff;padding:4px 9px;border-radius:5px;display:inline-block}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px}
    .card{border:1px solid #e3e3e3;border-radius:10px;padding:13px 15px;background:#fbfbf9}
    .card-title{font-size:10.5px;letter-spacing:.12em;font-weight:800;color:#c84b24;margin-bottom:8px}
    .info-row{display:flex;justify-content:space-between;gap:14px;padding:3px 0;border-bottom:1px dotted #e7e7e7}
    .info-row:last-child{border-bottom:none}
    .info-row span{color:#666}
    .info-row strong{text-align:right;font-weight:600}
    .motivo{margin-top:14px;border-left:4px solid #c84b24;background:#fdf3ee;padding:10px 14px;border-radius:0 8px 8px 0}
    .motivo span{font-size:10.5px;letter-spacing:.1em;font-weight:800;color:#c84b24}
    table{width:100%;border-collapse:collapse;margin-top:18px;font-size:12.5px}
    thead th{background:#161616;color:#fff;padding:9px 10px;text-align:left;font-weight:600}
    tbody td{padding:8px 10px;border-bottom:1px solid #e8e8e8;vertical-align:top}
    tbody tr:nth-child(even) td{background:#fafaf8}
    tr{break-inside:avoid}
    .mono{font-family:ui-monospace,'SF Mono',Consolas,monospace;font-size:11.5px;white-space:nowrap}
    .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
    th.num,thead .r{text-align:right}
    .strong{font-weight:700}
    .sub{font-size:10.5px;color:#888;margin-top:2px}
    .section-title{font-size:11px;letter-spacing:.12em;font-weight:800;color:#b91c1c;margin-top:24px}
    .notes{margin-top:8px}
    .notes thead th{background:#b91c1c}
    .totals{margin-top:16px;margin-left:auto;width:300px;font-size:13px}
    .totals .trow{display:flex;justify-content:space-between;padding:4px 0}
    .totals .grand{border-top:2px solid #161616;font-size:17px;padding-top:9px;margin-top:4px}
    .totals .credit{color:#b91c1c}
    .totals .net{border-top:2px solid #b91c1c;color:#b91c1c;font-size:16px;padding-top:8px;margin-top:2px}
    .pay{margin-top:14px;font-size:12px;color:#444}
    .pay strong{color:#161616}
    .bottom{display:flex;justify-content:space-between;gap:28px;margin-top:30px;border-top:1px dashed #999;padding-top:16px}
    .sig-block{width:300px}
    .sig-label{font-size:11px;color:#555;margin-bottom:26px}
    .sig-line{border-top:1px solid #161616;padding-top:5px;font-size:10.5px;color:#666}
    .sig-block img{max-height:56px;max-width:280px;display:block}
    .warranty{font-size:11.5px;color:#444;text-align:right;line-height:1.6;max-width:330px}
    .warranty strong{color:#161616}
    .foot{margin-top:26px;border-top:1px solid #e3e3e3;padding-top:9px;font-size:10px;color:#999;display:flex;justify-content:space-between}
  </style>
  </head><body>
  <div class="topbar"></div>
  <div class="head">
    <div class="brand">
      <div class="logo">B</div>
      <div>
        <h1 class="shop">${esc(settings.shopName)}</h1>
        <div class="shop-sub">NIF: ${esc(settings.nif)}<br/>${esc(settings.address)}<br/>${esc(settings.phone)}</div>
      </div>
    </div>
    <div class="doc">
      <div class="doc-kind">${docKind}</div>
      <div class="doc-ot">${esc(opts?.docNumberOverride ?? job.otNumber)}</div>
      <div class="doc-sub">${t('pdf.receipt')}: ${esc(job.techSheet?.depositReceiptCode ?? job.sealCode)}<br/>${t('pdf.issued')}: ${today}</div>
      ${job.invoiceNumber ? `<div><span class="doc-invoice">${t('pdf.invoiceWord')} ${esc(job.invoiceNumber)}${job.invoiceIssuedAt ? ` · ${esc(job.invoiceIssuedAt)}` : ''}</span></div>` : ''}
    </div>
  </div>
  <div class="grid">
    <div class="card">
      <div class="card-title">${t('pdf.vehicle')}</div>
      ${infoRow(t('pdf.vehicle').charAt(0) + t('pdf.vehicle').slice(1).toLowerCase(), `${esc(model.brandName)} ${esc(model.modelName)}${model.trim ? ` ${esc(model.trim)}` : ''}`)}
      ${infoRow(t('pdf.variant'), variant ? `${esc(variant.name)} · ${esc(variant.power)} · ${esc(variant.torque)}` : '')}
      ${infoRow(t('pdf.plate'), esc(job.plate))}
      ${infoRow(t('pdf.mileage'), `${safeNum(job.km).toLocaleString(locale)} km`)}
      ${infoRow('VIN', esc(job.techSheet?.vin ?? '—'))}
      ${infoRow(t('ws.torque'), esc(model.oem.wheelTorqueNm))}
      ${infoRow(t('oem.oilCoolant'), esc(model.oem.oilOrCoolantSpec))}
      ${infoRow(t('pdf.nextMot'), esc(job.techSheet?.nextItvDate ?? '—'))}
      ${infoRow('Box', esc(job.bay))}
    </div>
    <div class="card">
      <div class="card-title">${t('pdf.client')}</div>
      ${infoRow(t('pdf.name'), esc(job.client.name))}
      ${infoRow('NIF/CIF', esc(job.techSheet?.nifCif ?? '—'))}
      ${infoRow(t('pdf.phone'), esc(job.client.phone))}
      ${infoRow('Email', esc(job.techSheet?.clientEmail ?? '—'))}
      ${infoRow(t('pdf.service'), esc(job.serviceType))}
      ${infoRow(t('pdf.technician'), esc(job.technician?.name ?? '—'))}
      ${infoRow(t('pdf.entry'), esc(job.techSheet?.entryTimestamp ?? '—'))}
      ${infoRow(t('pdf.eta'), esc(job.etd))}
    </div>
  </div>
  ${job.techSheet?.clientSymptom ? `<div class="motivo"><span>${t('pdf.reason')}</span><br/>${esc(job.techSheet.clientSymptom)}</div>` : ''}
  <table>
    <thead><tr><th style="width:118px;">Ref. OEM</th><th>${t('ws.thConcept')}</th><th class="num" style="width:52px;">${t('pdf.thQty')}</th><th class="num" style="width:96px;">${t('pdf.thPrice')}</th><th class="num" style="width:104px;">${t('pdf.thAmount')}</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  ${notesHtml}
  <div class="totals">
    <div class="trow"><span>${t('pdf.base')}</span><strong>${money(fin.baseImponible)}</strong></div>
    ${fin.discountPct > 0 ? `<div class="trow"><span>${t('pdf.discount')} (${esc(fin.discountPct)}%)</span><span>−${money(fin.discountEur)}</span></div>` : ''}
    <div class="trow"><span>${t('pdf.vat')} (${settings.vatPct}%)</span><strong>${money(fin.ivaEur)}</strong></div>
    <div class="trow grand"><span>TOTAL</span><strong>${money(fin.totalConIva)}</strong></div>
    ${notes.length > 0 ? `<div class="trow credit"><span>${t('pdf.creditBase')}</span><strong>−${money(creditBase)}</strong></div><div class="trow credit"><span>${t('pdf.creditVat')}</span><strong>−${money(creditIva)}</strong></div><div class="trow credit"><span>${t('pdf.creditTotal')}</span><strong>−${money(credited)}</strong></div><div class="trow net"><span>${t('pdf.netTotal')}</span><strong>${money(netTotal)}</strong></div>` : ''}
  </div>
  <div class="pay">${t('pdf.payStatus')} <strong>${esc(job.paymentStatus ?? t('ws.pending'))}</strong>${job.invoiceNumber && job.warrantyUntilDate ? ` · <strong>${t('pdf.warrantyInc')}</strong> ${t('pdf.until')} ${esc(job.warrantyUntilDate)}${job.warrantyUntilKm ? ` (${safeNum(job.warrantyUntilKm).toLocaleString(locale)} km)` : ''}` : ''}</div>
  <div class="bottom">
    <div class="sig-block">
      <div class="sig-label">${t('pdf.signature')}</div>
      ${signatureHtml}
      <div class="sig-line">${t('pdf.clientWord')}</div>
    </div>
    <div class="warranty"><strong>${t('pdf.warranty')}</strong><br/>${esc(warrantyText)}<br/>${t('pdf.oemParts')}</div>
  </div>
  <div class="foot"><span>${esc(settings.shopName)} · NIF ${esc(settings.nif)} · ${esc(settings.address)}</span><span>${esc(job.otNumber)} · ${esc(job.plate)} · ${t('pdf.page')} 1</span></div>
  <script>window.onload=()=>window.print();</script>
  </body></html>`);
  win.document.close();
}
export const SERVICE_PACK_TEMPLATES: {
  id: string;
  name: string;
  items: Omit<LineItem, 'id'>[];
}[] = [
  {
    id: 'pack-rev',
    name: 'Pack Revisión Oficial (Aceite + 3 Filtros)',
    items: [
      { sku: 'OIL-OEM-5L', name: 'Aceite Sintético Especificación Fabricante (5L)', category: 'Piezas', qty: 1, unitPrice: 82, zoneTag: 'A', partStatus: 'Recibida' },
      { sku: 'FLT-PACK-3', name: 'Kit Filtros Aceite + Aire + Habitáculo Carbón', category: 'Piezas', qty: 1, unitPrice: 74, zoneTag: 'A', partStatus: 'Recibida' },
      { sku: 'MO-REV-01', name: 'Mano de obra Revisión + Reset Servicio OBD', category: 'Mano de obra', qty: 1, unitPrice: 78, zoneTag: 'A' },
    ],
  },
  {
    id: 'pack-frenos',
    name: 'Pack Frenos Delanteros (Discos + Pastillas + Purgado)',
    items: [
      { sku: 'BRK-KIT-F', name: 'Kit 2 Discos Ventilados + Pastillas OEM Delanteras', category: 'Piezas', qty: 1, unitPrice: 295, zoneTag: 'B', partStatus: 'Pedida OEM' },
      { sku: 'BRK-DOT4', name: 'Sustitución y purgado Líquido Frenos DOT 4 LV', category: 'Mano de obra', qty: 1, unitPrice: 68, zoneTag: 'B' },
    ],
  },
  {
    id: 'pack-ev',
    name: 'Pack Mantenimiento EV / Híbrido (SoH + HEPA + Pinzas)',
    items: [
      { sku: 'EV-SOH-CERT', name: 'Test Certificado Salud Batería HV (SoH + Celdas)', category: 'Mano de obra', qty: 1, unitPrice: 95, zoneTag: 'A' },
      { sku: 'EV-BRK-LUB', name: 'Limpieza y lubricación guías pinzas freno EV', category: 'Mano de obra', qty: 1, unitPrice: 65, zoneTag: 'B' },
      { sku: 'EV-FLT-PM25', name: 'Filtro Habitáculo Antipartículas PM2.5 / HEPA', category: 'Piezas', qty: 1, unitPrice: 48, zoneTag: 'A', partStatus: 'Recibida' },
    ],
  },
  {
    id: 'pack-det',
    name: 'Pack Detailing + Pulido 2 Pasos + Cerámico 9H',
    items: [
      { sku: 'DET-COR-2P', name: 'Descontaminado + Corrección Pintura 2 Pasos', category: 'Detailing', qty: 1, unitPrice: 490, zoneTag: 'A' },
      { sku: 'DET-CER-9H', name: 'Recubrimiento Cerámico 9H Carrocería + Llantas', category: 'Detailing', qty: 1, unitPrice: 360, zoneTag: 'C' },
    ],
  },
];

export const COMMON_DTC_PRESETS = [
  { code: 'P0300', module: 'Motor ECM', description: 'Fallo de encendido múltiple/aleatorio detectado', severity: 'critical' as const },
  { code: 'P0420', module: 'Escape / CAT', description: 'Eficiencia del catalizador por debajo del umbral', severity: 'warn' as const },
  { code: 'P20EE', module: 'SCR / AdBlue', description: 'Eficiencia catalizador NOx SCR por debajo del límite', severity: 'warn' as const },
  { code: 'C1201', module: 'ABS / ESP', description: 'Sensor velocidad rueda delantera derecha señal irregular', severity: 'critical' as const },
  { code: 'P0A80', module: 'Batería HV', description: 'Desequilibrio de módulo de batería de alta tensión', severity: 'critical' as const },
  { code: 'U0100', module: 'CAN Gateway', description: 'Pérdida comunicación temporal con módulo ECM/PCM', severity: 'warn' as const },
];
