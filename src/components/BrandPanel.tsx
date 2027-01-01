import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Box, ChevronDown, ExternalLink, Plus, Trash2, Wrench, X } from './icons';
import type { BrandPack, CarModelSpec, OemSparePart, VehicleJob } from '../types/workshop';
import { formatEUR } from '../utils/workshopUtils';
import { BrandLogo } from './BrandLogo';
import { preloadCarGlb } from './Car3DViewport';
import { MODEL_PHOTO_OVERRIDES } from '../data/brandLogos';
import { CountUp } from './CountUp';
import { onSpotlightMove } from './spotlight';
import { translate, type Lang, type UiKey } from '../i18n';

interface BrandPanelProps {
  pack: BrandPack;
  jobs: VehicleJob[];
  onBack: () => void;
  onOpenJob: (jobId: string) => void;
  onOpenModel3D: (model: CarModelSpec) => void;
  onAddPartToOrder: (part: OemSparePart) => void;
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}

const statusLabel = (s: VehicleJob['status']) =>
  s === 'ready' ? 'Listo' : s === 'waiting_parts' ? 'Faltan piezas' : 'En box';

// Photo cache per model id (null = no real photo found for this model).
// Positive hits persist in localStorage so revisiting a brand does not
// re-hammer the photo APIs; nulls are never persisted (a transient 429
// must not condemn a model for good).
const PHOTO_CACHE_KEY = 'bayzen-photo-cache-v1';
const PHOTO_CACHE_MAX = 500;
const previewCache = new Map<string, string | null>();
try {
  const raw = window.localStorage.getItem(PHOTO_CACHE_KEY);
  const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  for (const [k, v] of Object.entries(parsed)) {
    if (typeof v === 'string') previewCache.set(k, v);
  }
} catch {
  /* first visit or storage unavailable */
}
function cachePreview(id: string, url: string | null): void {
  previewCache.set(id, url);
  if (!url) return;
  try {
    while (previewCache.size > PHOTO_CACHE_MAX) {
      const oldest = previewCache.keys().next().value;
      if (oldest === undefined) break;
      previewCache.delete(oldest);
    }
    const hits: Record<string, string> = {};
    for (const [k, v] of previewCache) if (v) hits[k] = v;
    window.localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(hits));
  } catch {
    /* storage full/unavailable: in-memory cache still applies */
  }
}

/**
 * Real photo of the exact model: Wikimedia Commons photo search with strict
 * model matching (brand + model code in the file title, recent years first,
 * logos/diagrams/interiors rejected), then a color tile with the badge.
 * No stock or GLB imagery is ever substituted.
 */
const CarPreviewImage: React.FC<{ model: CarModelSpec; priority?: boolean }> = ({ model, priority }) => {
  const [src, setSrc] = useState<string | null>(() => previewCache.get(model.id) ?? null);
  const [loaded, setLoaded] = useState(false);
  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const failedRef = React.useRef<Set<string>>(new Set());

  useEffect(() => {
    if (src) return;
    const el = wrapRef.current;
    if (!el) return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        loadRealPhoto(model)
          .then((url) => {
            // Never retry a URL that already failed in this mount (broken
            // cached hit would otherwise loop load→error→load forever).
            if (!cancelled && url && !failedRef.current.has(url)) setSrc(url);
          })
          .catch(() => undefined);
      },
      { rootMargin: '600px' }
    );
    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [model, src]);

  return (
    <div ref={wrapRef} className="h-full w-full">
      {src ? (
        <img
          src={src}
          alt={`${model.brandName} ${model.modelName}`}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (src) failedRef.current.add(src);
            setSrc(null);
          }}
          className={`h-full w-full object-cover object-center transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : (
        <div
          className="h-full w-full flex flex-col items-center justify-center gap-1 text-white"
          style={{ background: `linear-gradient(150deg, ${model.defaultColor} 0%, ${model.defaultColor}cc 55%, rgba(0,0,0,0.55) 130%)` }}
          aria-hidden="true"
        >
          <span className="text-3xl font-extrabold tracking-tight drop-shadow">{model.badgeText}</span>
          <span className="font-mono-num text-[11px] text-white/85">
            {model.lengthMm} × {model.widthMm} × {model.heightMm} mm
          </span>
        </div>
      )}
    </div>
  );
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '');

/** Decodes an image and rejects near-uniform placeholders (grey cube etc.). */
async function isMeaningfulImage(url: string): Promise<boolean> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 5000);
      img.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      img.onerror = () => {
        clearTimeout(timer);
        reject(new Error('load error'));
      };
      img.src = url;
    });
    const cv = document.createElement('canvas');
    cv.width = 48;
    cv.height = 27;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, 48, 27);
    const data = ctx.getImageData(0, 0, 48, 27).data;
    let sum = 0;
    const lum: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      const l = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      lum.push(l);
      sum += l;
    }
    const mean = sum / lum.length;
    const variance = lum.reduce((s, v) => s + (v - mean) ** 2, 0) / lum.length;
    return Math.sqrt(variance) > 18;
  } catch {
    return false;
  }
}

async function loadRealPhoto(model: CarModelSpec): Promise<string | null> {
  const cached = previewCache.get(model.id);
  if (cached !== undefined) return cached;
  const override = MODEL_PHOTO_OVERRIDES[model.id];
  if (override) {
    cachePreview(model.id, override);
    return override;
  }
  const core = model.modelName
    .split('(')[0]
    .trim()
    .replace(new RegExp(`^${model.brandName}\\s+`, 'i'), '')
    .trim();
  const generic = new Set(['electric', 'hybrid', 'familiar', 'phev', 'hev', 'ev', 'car', 'plus']);
  const codeWords = [
    ...new Set(
      core
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 1 && !generic.has(w))
    ),
  ];
  const brandNorm = norm(model.brandName);
  const combined = norm(codeWords.join(' '));
  // English naming variants used in photo titles ("Clase E" -> "E-Class",
  // "Serie 5" -> "5 Series"); the single distinguishing letter matters.
  const identityVariants = [combined];
  const claseMatch = core.match(/^clase\s+([a-z])/i);
  if (claseMatch) identityVariants.push(norm(`${claseMatch[1]}class`));
  const serieVarMatch = core.match(/^serie\s*(\d+)/i);
  if (serieVarMatch) identityVariants.push(norm(`${serieVarMatch[1]}series`), norm(`series${serieVarMatch[1]}`));
  const genTokens = (`${model.modelName} ${model.trim}`.match(/\b[a-z]\d{2,3}\b/gi) ?? []).map((g) => norm(g));
  const reject = /logo|badge|emblem|diagram|interior|engine bay|drift|police|race car|taxi/i;
  // Dealership/showroom/press shots (user's reference image 2) beat street grabs (image 1).
  const dealerRe = /showroom|dealership|concesionario|automesse|automobilausstellung|auto show|motor show|salon|IAA|geneva|frankfurt|paris|brussels|munich|presentation|premiere|press/i;
  const isDealer = (title: string) => dealerRe.test(title);

  // Identity (brand + model code + generation) gates acceptance; aesthetics
  // (dealership/showroom bonus) only ranks candidates that already match.
  const identityScore = (title: string): number => {
    const t = norm(title);
    let id = 0;
    if (identityVariants.some((v) => v && t.includes(v))) id += 4;
    else if (codeWords[0] && t.includes(codeWords[0])) id += 2;
    codeWords.slice(1).forEach((w) => {
      if (t.includes(norm(w))) id += 1;
    });
    if (brandNorm && t.includes(brandNorm)) id += 1;
    if (genTokens.some((g) => t.includes(g))) id += 4;
    return id;
  };
  const scoreTitle = (title: string): number => {
    let score = identityScore(title);
    if (isDealer(title)) score += 6;
    if (/street|parking lot|spotted|roadside|traffic/i.test(title)) score -= 3;
    const yearMatch = title.match(/(20\d\d|19\d\d)/);
    if (yearMatch) {
      const y = Number(yearMatch[1]);
      if (y >= 2020) score += 2;
      else if (y >= 2015) score += 1;
      else score -= 2;
    }
    return score;
  };

  const titleYear = (title: string): number => {
    const m = title.match(/(20\d\d|19\d\d)/);
    return m ? Number(m[1]) : 0;
  };

  type Cand = { score: number; thumb: string };
  const collector: { overall: Cand | null; dealer: Cand | null } = { overall: null, dealer: null };
  const consider = (c: Cand | null, dealer: boolean) => {
    if (!c) return;
    if (!collector.overall || c.score > collector.overall.score) collector.overall = c;
    if (dealer && (!collector.dealer || c.score > collector.dealer.score)) collector.dealer = c;
  };

  const fromCommons = async (query: string): Promise<void> => {
    const q = encodeURIComponent(query);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${q}&gsrlimit=12&prop=imageinfo&iiprop=url%7Csize%7Cmime&iiurlwidth=720&format=json&origin=*`;
    let r = await fetch(url);
    if (!r.ok) return;
    let j = (await r.json()) as {
      error?: { code?: string };
      query?: { pages?: Record<string, { title?: string; index?: number; imageinfo?: { mime?: string; width?: number; thumburl?: string }[] }> };
    };
    if (j.error) {
      await new Promise((res) => setTimeout(res, 2500));
      r = await fetch(url);
      if (!r.ok) return;
      j = (await r.json()) as typeof j;
      if (j.error) return;
    }
    const files = Object.values(j?.query?.pages ?? {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    for (const f of files) {
      const info = f.imageinfo?.[0];
      const title = f.title ?? '';
      if (!info?.thumburl || info.mime !== 'image/jpeg') continue;
      if (reject.test(title) || reject.test(info.thumburl)) continue;
      const tNorm = norm(title);
      const genOk =
        genTokens.length === 0 ||
        genTokens.some((g) => tNorm.includes(g)) ||
        titleYear(title) >= 2020 ||
        identityVariants.some((v) => v && tNorm.includes(v));
      if (!genOk) continue;
      const score = scoreTitle(title) + ((info.width ?? 0) >= 1000 ? 1 : 0);
      if (score < 4 || identityScore(title) < 3) continue;
      consider({ score, thumb: info.thumburl }, isDealer(title));
    }
  };

  const fromOpenverse = async (query: string): Promise<void> => {
    const q = encodeURIComponent(query);
    const r = await fetch(
      `https://api.openverse.org/v1/images/?q=${q}&page_size=10&fields=id,title,url,width,height,license`
    );
    if (!r.ok) return;
    const j = (await r.json()) as {
      results?: { title?: string; url?: string; width?: number }[];
    };
    for (const it of j.results ?? []) {
      const title = it.title ?? '';
      const url = it.url ?? '';
      if (!url || reject.test(title) || reject.test(url)) continue;
      if (!/\.(jpe?g|png)(\?|$)/i.test(url)) continue;
      const tNorm = norm(title);
      const genOk =
        genTokens.length === 0 ||
        genTokens.some((g) => tNorm.includes(g)) ||
        titleYear(title) >= 2020 ||
        identityVariants.some((v) => v && tNorm.includes(v));
      if (!genOk) continue;
      const score = scoreTitle(title) + ((it.width ?? 0) >= 1200 ? 1 : 0);
      if (score < 4 || identityScore(title) < 3) continue;
      consider({ score, thumb: url }, isDealer(title));
    }
  };

  const fromSketchfab = async (query: string): Promise<string | null> => {
    const q = encodeURIComponent(query);
    const r = await fetch(
      `https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=12&q=${q}`
    );
    if (!r.ok) return null;
    const j = (await r.json()) as {
      results?: {
        name?: string;
        license?: { label?: string };
        isDownloadable?: boolean;
        thumbnails?: { images?: { url?: string; width?: number }[] };
      }[];
    };
    const candidates: { score: number; thumb: string }[] = [];
    const sketchfabReject = /e30|id\.?\s*buzz|grandland x|insigna a sports|puma rally|kuga 2010|600 t|hoggar/i;
    for (const it of j.results ?? []) {
      const name = it.name ?? '';
      const lic = it.license?.label ?? '';
      if (!it.isDownloadable) continue;
      if (sketchfabReject.test(name)) continue;
      const licOk = /^CC Attribution$/i.test(lic) || /CC0|Public Domain/i.test(lic) || /^Free Standard$/i.test(lic);
      if (!licOk || /NC|ND/i.test(lic)) continue;
      if (reject.test(name)) continue;
      const tNorm = norm(name);
      const genOk =
        genTokens.length === 0 ||
        genTokens.some((g) => tNorm.includes(g)) ||
        identityVariants.some((v) => v && tNorm.includes(v));
      if (!genOk && genTokens.length > 0) continue;
      const score = scoreTitle(name);
      if (score < 4 || identityScore(name) < 3) continue;
      const imgs = [...(it.thumbnails?.images ?? [])].sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
      const thumb = imgs.find((im) => (im.width ?? 0) <= 1280)?.url ?? imgs[0]?.url;
      if (!thumb) continue;
      candidates.push({ score, thumb });
    }
    candidates.sort((x, y) => y.score - x.score);
    for (const c of candidates.slice(0, 3)) {
      if (await isMeaningfulImage(c.thumb)) return c.thumb;
    }
    return null;
  };

  const serieMatch = core.match(/^serie\s*(\d+)/i);
  const cleanCore = core.replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
  const genRaw = (model.modelName.match(/\b[A-Za-z]\d{2,3}\b/) ?? [null])[0];
  const genFromTrim = (model.trim.match(/\b[A-Za-z]\d{2,3}\b/) ?? [null])[0];
  const englishCore = claseMatch
    ? `${claseMatch[1].toUpperCase()}-Class`
    : serieMatch
      ? `${serieMatch[1]} Series`
      : cleanCore;
  const commonsQueries = [
    ...(genRaw ? [`${model.brandName} ${cleanCore} ${genRaw}`] : []),
    `${model.brandName} ${englishCore}${genFromTrim ? ` ${genFromTrim}` : ''}`,
    `${model.brandName} ${cleanCore}`,
    serieMatch ? `${model.brandName} ${serieMatch[1]} Series` : `${model.brandName} ${codeWords[0] ?? cleanCore}`,
  ];
  const openverseQueries = [
    `${model.brandName} ${englishCore}`,
    `${model.brandName} ${cleanCore}`,
    `${model.brandName} ${codeWords[0] ?? cleanCore}`,
  ];

  // Dealer-first hunt, but capped: at most 2 Commons queries once a photo
  // exists (extra queries only burn the search APIs' rate limits).
  let commonsTried = 0;
  for (const q of commonsQueries) {
    if (collector.dealer) break;
    if (collector.overall && commonsTried >= 2) break;
    commonsTried++;
    try {
      await fromCommons(q);
    } catch {
      /* try next source */
    }
  }
  if (!collector.dealer) {
    let ovTried = 0;
    for (const q of openverseQueries) {
      if (collector.dealer) break;
      if (collector.overall && ovTried >= 1) break;
      ovTried++;
      try {
        await throttleOpenverse(q, fromOpenverse);
      } catch {
        /* try next source */
      }
    }
  }

  let result: string | null = collector.dealer?.thumb ?? collector.overall?.thumb ?? null;

  if (!result) {
    // Exact-article image (REST summary) when the article title truly matches
    // brand + model (+ generation when present). Rejects off-model articles.
    const genRawForRest = (model.modelName.match(/\b[A-Za-z]\d{2,3}\b/) ?? [null])[0];
    const restTitles = [
      serieMatch ? `${model.brandName} ${serieMatch[1]} Series (${genRawForRest ?? ''})`.trim() : `${model.brandName} ${cleanCore}`,
      `${cleanCore} (${model.brandName})`,
      `${model.brandName} ${cleanCore}`,
    ];
    for (const t of [...new Set(restTitles)]) {
      try {
        const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, '_'))}`);
        if (!r.ok) continue;
        const j = (await r.json()) as { title?: string; originalimage?: { source?: string }; thumbnail?: { source?: string } };
        const thumb = j.originalimage?.source ?? j.thumbnail?.source;
        const pTitle = j.title ?? '';
        if (!thumb || reject.test(pTitle) || reject.test(thumb)) continue;
        const tNorm = norm(pTitle);
        if (
          genTokens.length > 0 &&
          !genTokens.some((g) => tNorm.includes(g)) &&
          !identityVariants.some((v) => v && tNorm.includes(v))
        )
          continue;
        if (scoreTitle(pTitle) < 4 || identityScore(pTitle) < 3) continue;
        result = thumb;
        break;
      } catch {
        result = null;
      }
    }
  }
  if (!result) {
    const sketchfabQueries = [
      `${model.brandName} ${cleanCore}`,
      `${model.brandName} ${codeWords[0] ?? cleanCore}${genRaw ? ` ${genRaw}` : ''}`,
    ];
    for (const q of sketchfabQueries) {
      if (result) break;
      try {
        result = await fromSketchfab(q);
      } catch {
        result = null;
      }
    }
  }

  if (result) cachePreview(model.id, result);
  return result;
}


// Openverse anonymous rate limits: space out the fallback calls.
let openverseChain: Promise<unknown> = Promise.resolve();
function throttleOpenverse<T>(query: string, fn: (q: string) => Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    await new Promise((r) => setTimeout(r, 350));
    return fn(query);
  };
  const result = openverseChain.then(run, run) as Promise<T>;
  openverseChain = result.catch(() => undefined);
  return result;
}


/** A part the workshop adds to a specific car's kit (kept per model, persisted locally). */
export interface CustomKitPart {
  id: string;
  name: string;
  oemCode: string;
  priceEur: number;
  category: OemSparePart['category'];
}

const LS_CUSTOM_KIT_KEY = 'bayzen_custom_kit_v1';
const KIT_CATEGORIES: OemSparePart['category'][] = [
  'Frenos',
  'Filtros & Aceite',
  'Suspensión',
  'Carrocería & Óptica',
  'Batería & EV',
  'Distribución & Motor',
];

function loadCustomKit(): Record<string, CustomKitPart[]> {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_KIT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CustomKitPart[]>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, CustomKitPart[]> = {};
    for (const [modelId, parts] of Object.entries(parsed)) {
      if (Array.isArray(parts)) {
        out[modelId] = parts.filter(
          (pt) => pt && typeof pt.name === 'string' && typeof pt.id === 'string'
        );
      }
    }
    return out;
  } catch {
    return {};
  }
}

function customKitPartToOem(p: CustomKitPart): OemSparePart {
  return {
    oemCode: p.oemCode || 'PERSONALIZADO',
    name: p.name,
    category: p.category,
    priceEur: p.priceEur,
    stockStatus: 'En stock OEM',
    officialBuyUrl: '',
    supplierLabel: '',
    zoneTag: 'A',
  };
}

const AddCustomKitPartForm: React.FC<{
  t: (k: UiKey) => string;
  onAdd: (p: CustomKitPart) => void;
}> = ({ t, onAdd }) => {
  const [name, setName] = useState('');
  const [refCode, setRefCode] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<OemSparePart['category']>('Frenos');
  const inputCls =
    'w-full px-2.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] text-xs text-[var(--ink-primary)] min-h-11';
  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const parsedPrice = Number(price.replace(',', '.'));
    onAdd({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmed,
      oemCode: refCode.trim() || 'PERSONALIZADO',
      category,
      priceEur: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0,
    });
    setName('');
    setRefCode('');
    setPrice('');
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="mt-3 rounded-xl border border-dashed border-[var(--border-strong)] p-3 space-y-2"
    >
      <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--ink-muted)]">{t('brand.kitAddOwn')}</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="col-span-2">
          <span className="sr-only">{t('brand.kitOwnName')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('brand.kitOwnName')} required className={inputCls} />
        </label>
        <label>
          <span className="sr-only">{t('brand.kitOwnRef')}</span>
          <input value={refCode} onChange={(e) => setRefCode(e.target.value)} placeholder={t('brand.kitOwnRef')} className={inputCls} />
        </label>
        <label>
          <span className="sr-only">{t('brand.kitOwnPrice')}</span>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder={t('brand.kitOwnPrice')} className={inputCls} />
        </label>
        <label className="col-span-2">
          <span className="sr-only">{t('brand.kitOwnCategory')}</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as OemSparePart['category'])} className={inputCls} aria-label={t('brand.kitOwnCategory')}>
            {KIT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="submit"
        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 rounded-lg bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs font-semibold transition-opacity hover:opacity-85 active:scale-[0.98]"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" /> {t('brand.kitAddBtn')}
      </button>
    </form>
  );
};

const CustomKitPartRow: React.FC<{
  part: CustomKitPart;
  t: (k: UiKey) => string;
  lang: Lang;
  currency: string;
  exchangeRate: number;
  onAddToOrder: (part: OemSparePart) => void;
  onRemove: (id: string) => void;
}> = ({ part, t, lang, currency, exchangeRate, onAddToOrder, onRemove }) => (
  <div className="flex items-center gap-2 py-1.5 text-xs">
    <span className="min-w-0 flex-1">
      <span className="font-medium text-[var(--ink-primary)] block truncate" title={part.name}>
        {part.name}{' '}
        <span className="ml-1 align-middle text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
          {t('brand.kitCustom')}
        </span>
      </span>
      <span className="font-mono-num text-[var(--ink-muted)]">
        {part.oemCode} · {part.category} · {formatEUR(part.priceEur, 2, lang, currency, exchangeRate)}
      </span>
    </span>
    <button
      type="button"
      onClick={() => onAddToOrder(customKitPartToOem(part))}
      aria-label={`${t('oem.addBtn')} ${part.oemCode} ${t('brand.toActiveOrder')}`}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[11px] font-semibold transition-opacity hover:opacity-85 active:scale-[0.98] shrink-0"
    >
      <Plus className="w-3 h-3" aria-hidden="true" /> {t('oem.addBtn')}
    </button>
    <button
      type="button"
      onClick={() => onRemove(part.id)}
      aria-label={`${t('brand.kitRemove')} ${part.name}`}
      title={t('brand.kitRemove')}
      className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:text-red-400 transition-colors shrink-0"
    >
      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
    </button>
  </div>
);

/** Global page for a brand: every model with photo, specs and its own repair kit. */
export const BrandPanel: React.FC<BrandPanelProps> = ({ pack, jobs, onBack, onOpenJob, onOpenModel3D, onAddPartToOrder, lang = 'es', currency = 'EUR', exchangeRate = 1 }) => {
  const t = (k: UiKey) => translate(lang, k);
  const modelIds = new Set(pack.models.map((m) => m.id));
  const brandJobs = jobs.filter((j) => modelIds.has(j.modelId));
  const totalExact = pack.models.filter((m) => m.hasExactGlb !== false).length;
  const [expandedKitId, setExpandedKitId] = useState<string | null>(null);
  const [customKit, setCustomKit] = useState<Record<string, CustomKitPart[]>>(loadCustomKit);
  useEffect(() => {
    try {
      localStorage.setItem(LS_CUSTOM_KIT_KEY, JSON.stringify(customKit));
    } catch {
      /* ignore */
    }
  }, [customKit]);
  const addCustomKitPart = (modelId: string, part: CustomKitPart) =>
    setCustomKit((prev) => ({ ...prev, [modelId]: [...(prev[modelId] ?? []), part] }));
  const removeCustomKitPart = (modelId: string, id: string) =>
    setCustomKit((prev) => ({ ...prev, [modelId]: (prev[modelId] ?? []).filter((p) => p.id !== id) }));
  const [specModelId, setSpecModelId] = useState<string | null>(null);
  const specModel = specModelId ? pack.models.find((m) => m.id === specModelId) ?? null : null;

  useEffect(() => {
    if (!specModelId) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSpecModelId(null);
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [specModelId]);

  return (
    <div className="space-y-10 view-enter">
      {/* Header */}
      <div className="animate-rise">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('brand.back')}
          title={t('brand.back')}
          className="group inline-flex items-center gap-2.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98] min-w-11 min-h-11 px-1 -ml-1 rounded-full"
        >
          <span className="w-9 h-9 rounded-full border border-[var(--border-strong)] bg-[var(--bg-layer-1)] inline-flex items-center justify-center transition-transform group-hover:-translate-x-0.5">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </span>
          {t('brand.back')}
        </button>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <span className="bg-white/90 rounded-2xl p-2 inline-flex">
            <BrandLogo packId={pack.id} packName={pack.name} className="w-14 h-14" />
          </span>
          <div>
            <h1 className="headline-tight text-2xl font-bold text-[var(--ink-primary)]">{pack.name.replace(' Pack', '')}</h1>
            <p className="text-sm text-[var(--ink-muted)] mt-0.5">
              {pack.country} · {pack.tagline}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--ink-secondary)]">
            <span>
              {t('brand.models')} <CountUp value={pack.models.length} format={(n) => `${Math.round(n)}`} className="font-semibold text-[var(--ink-primary)]" />
            </span>
            <span>
              {t('brand.with3d')} <CountUp value={totalExact} format={(n) => `${Math.round(n)}`} className="font-semibold text-[var(--ink-primary)]" />
            </span>
            <span>
              {t('brand.inWorkshop')}{' '}
              <CountUp value={brandJobs.length} format={(n) => `${Math.round(n)}`} className="font-semibold text-[var(--ink-primary)]" />
            </span>
          </div>
        </div>
        {pack.officialLinks.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {pack.officialLinks.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98]"
              >
                {link.label}
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Jobs of this brand currently in the workshop */}
      {brandJobs.length > 0 && (
        <section aria-label={`${t('brand.carsOf')} ${pack.name} ${t('brand.inTheWorkshop')}`} className="animate-rise" style={{ animationDelay: '60ms' }}>
          <h2 className="text-base font-semibold text-[var(--ink-primary)] border-b border-[var(--border-hairline)] pb-2">
            {t('brand.nowInWorkshop')}
          </h2>
          <ul className="divide-y divide-[var(--border-hairline)]">
            {brandJobs.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  onClick={() => onOpenJob(j.id)}
                  className="flex w-full items-center justify-between gap-3 py-3 px-1 text-left text-sm rounded-md transition-colors hover:bg-[var(--bg-layer-1)] active:scale-[0.99]"
                >
                  <span>
                    <strong className="font-mono-num font-semibold text-[var(--ink-primary)]">{j.plate}</strong>{' '}
                    <span className="text-[var(--ink-muted)]">
                      · {pack.models.find((m) => m.id === j.modelId)?.modelName ?? ''} · {j.client.name} · {j.bay}
                    </span>
                  </span>
                  <span className="text-xs text-[var(--ink-secondary)] shrink-0">{statusLabel(j.status)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Every model: real photo, name below centered, specs and its own kit */}
      <section aria-label={`Coches ${pack.name}`}>
        <h2 className="text-base font-semibold text-[var(--ink-primary)] border-b border-[var(--border-hairline)] pb-2 animate-rise">
          {t('brand.allCars')}
        </h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {pack.models.map((model, i) => {
            const kitOpen = expandedKitId === model.id;
            return (
              <article
                key={model.id}
                onMouseMove={onSpotlightMove}
                className="spotlight-card cv-card animate-rise rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] p-4 space-y-3 overflow-hidden"
                style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}
              >
                {/* Preview rendered from the model's own GLB (or its silhouette) */}
                <button
                  type="button"
                  onClick={() => setSpecModelId(model.id)}
                  aria-label={`${t('brand.specOpen')} ${model.brandName} ${model.modelName}`}
                  className="group/spec relative block w-full text-left -mx-4 -mt-4 mb-1 overflow-hidden rounded-t-2xl aspect-[16/9] bg-[var(--bg-layer-2)] cursor-pointer active:scale-[0.995] transition-transform"
                >
                  <CarPreviewImage model={model} priority={i < 2} />
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full bg-black/60 text-white backdrop-blur opacity-0 group-hover/spec:opacity-100 focus-visible:opacity-100 transition-opacity">
                    {t('brand.specSheet')}
                  </span>
                  <span
                    className={`absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      model.hasExactGlb !== false ? 'bg-emerald-500/90 text-white' : 'bg-black/50 text-white/85'
                    }`}
                  >
                    {model.hasExactGlb !== false ? '3D REAL' : 'SILUETA'}
                  </span>
                </button>

                <div className="text-center">
                  <h3 className="font-semibold text-[var(--ink-primary)]">
                    <button
                      type="button"
                      onClick={() => setSpecModelId(model.id)}
                      aria-label={`${t('brand.specOpen')} ${model.brandName} ${model.modelName}`}
                      className="hover:underline underline-offset-4 decoration-[var(--border-strong)] active:scale-[0.99] transition-transform"
                    >
                      {model.brandName} {model.modelName}
                    </button>
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    {model.year} · {model.trim} · {model.engine}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div>
                    <dt className="text-[var(--ink-muted)]">{t('st.cmpPower')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)] font-mono-num">{model.power}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">{t('st.cmpTorque')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)] font-mono-num">{model.torque}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">{t('st.cmpDrive')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{model.drivetrain}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">{t('st.cmpOil')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{model.oem.oilOrCoolantSpec}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">{t('brand.specTires')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)] font-mono-num">{model.oem.tireSizeOem}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">{t('st.cmpTorqueW')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)] font-mono-num">{model.oem.wheelTorqueNm}</dd>
                  </div>
                </dl>

                {model.oem.variants && model.oem.variants.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {model.oem.variants.slice(0, 4).map((v) => (
                      <span
                        key={v.id}
                        className="text-[10px] font-medium px-2 py-1 rounded-full bg-[var(--bg-layer-2)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                      >
                        {v.name} · {v.power}
                      </span>
                    ))}
                    {model.oem.variants.length > 4 && (
                      <span className="text-[10px] px-2 py-1 text-[var(--ink-muted)]">+{model.oem.variants.length - 4} {t('brand.more')}</span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenModel3D(model)}
                    onMouseEnter={() => { if (model.hasExactGlb !== false) preloadCarGlb(model.glbUrl); }}
                    onFocus={() => { if (model.hasExactGlb !== false) preloadCarGlb(model.glbUrl); }}
                    aria-label={`${t('brand.view')} ${model.brandName} ${model.modelName} ${t('brand.in3dStudio')}`}
                    className="px-3 py-1.5 min-h-11 rounded-lg bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors hover:opacity-85 active:scale-[0.98]"
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" /> {t('brand.view3d')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedKitId(kitOpen ? null : model.id)}
                    aria-expanded={kitOpen}
                    aria-controls={`car-kit-${model.id}`}
                    aria-label={`${kitOpen ? t('brand.close') : t('brand.open')} ${t('st.kitTitle')} ${model.brandName} ${model.modelName}`}
                    className="px-3 py-1.5 min-h-11 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors active:scale-[0.98]"
                  >
                    <Wrench className="w-3.5 h-3.5" aria-hidden="true" /> {t('brand.kitBtn')}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${kitOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                </div>

                {/* This car's own repair kit (animated expand/collapse) */}
                <div
                  id={`car-kit-${model.id}`}
                  className="grid transition-[grid-template-rows] duration-300 ease-out"
                  style={{ gridTemplateRows: kitOpen ? '1fr' : '0fr' }}
                >
                  <div className="overflow-hidden" inert={!kitOpen}>
                    <div className="border-t border-[var(--border-hairline)] pt-3 space-y-1 max-h-64 overflow-y-auto modal-scroll pr-1">
                      <p className="text-[11px] text-[var(--ink-muted)] pb-1">
                        {model.oem.serviceInterval} · {model.oem.batteryOrTank} {t('brand.kitSubSuffix')}
                      </p>
                      {model.oem.spareParts.length === 0 ? (
                        <p className="text-xs text-[var(--ink-muted)] py-1">{t('ws2.noKit')}</p>
                      ) : (
                        model.oem.spareParts.map((part) => (
                          <div key={part.oemCode} className="flex items-center gap-2 py-1.5 text-xs">
                            <span className="min-w-0 flex-1">
                              <span className="font-medium text-[var(--ink-primary)] block truncate" title={part.name}>
                                {part.name}
                              </span>
                              <span className="font-mono-num text-[var(--ink-muted)]">
                                {part.oemCode} · {formatEUR(part.priceEur, 2, lang, currency, exchangeRate)}
                              </span>
                            </span>
                            {part.officialBuyUrl && (
                              <a
                                href={part.officialBuyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${t('ws2.buy')} ${part.name} (${part.oemCode}) ${t('ws2.in')} ${part.supplierLabel}`}
                                title={`${t('ws2.buy')} ${t('ws2.in')} ${part.supplierLabel}`}
                                className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors shrink-0"
                              >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => onAddPartToOrder(part)}
                              aria-label={`${t('oem.addBtn')} ${part.oemCode} ${t('brand.toActiveOrder')}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[11px] font-semibold transition-opacity hover:opacity-85 active:scale-[0.98] shrink-0"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" /> {t('oem.addBtn')}
                            </button>
                          </div>
                        ))
                      )}
                      {(customKit[model.id] ?? []).map((part) => (
                        <CustomKitPartRow
                          key={part.id}
                          part={part}
                          t={t}
                          lang={lang}
                          currency={currency}
                          exchangeRate={exchangeRate}
                          onAddToOrder={onAddPartToOrder}
                          onRemove={(id) => removeCustomKitPart(model.id, id)}
                        />
                      ))}
                      <AddCustomKitPartForm t={t} onAdd={(part) => addCustomKitPart(model.id, part)} />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Advanced technical sheet — big popup with full OEM/manufacturer specs */}
      {specModel &&
        createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spec-sheet-title"
        >
          <button
            type="button"
            aria-label={t('brand.close')}
            onClick={() => setSpecModelId(null)}
            className="modal-backdrop-enter absolute inset-0 bg-black/70 backdrop-blur-sm cursor-default"
          />
          <div className="modal-enter relative flex max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] shadow-2xl">
            {/* Header photo */}
            <div className="spec-photo relative w-full aspect-[16/8] sm:aspect-[21/10] max-h-[300px] shrink-0 overflow-hidden bg-[var(--bg-layer-2)]">
              <CarPreviewImage model={specModel} priority />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 to-transparent pointer-events-none" />
              <button
                type="button"
                autoFocus
                onClick={() => setSpecModelId(null)}
                aria-label={t('brand.close')}
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/55 text-white inline-flex items-center justify-center backdrop-blur transition-colors hover:bg-black/75 active:scale-[0.96]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
              <span
                className={`absolute top-3 left-3 text-[10px] font-bold px-2 py-1 rounded ${
                  specModel.hasExactGlb !== false ? 'bg-emerald-500/90 text-white' : 'bg-black/50 text-white/85'
                }`}
              >
                {specModel.hasExactGlb !== false ? '3D REAL' : 'SILUETA'}
              </span>
              <div className="absolute bottom-3 left-4 right-4">
                <h2 id="spec-sheet-title" className="text-xl sm:text-2xl font-bold text-white headline-tight">
                  {specModel.brandName} {specModel.modelName}
                </h2>
                <p className="text-xs sm:text-sm text-white/75 mt-0.5">
                  {specModel.year} · {specModel.trim} · {specModel.engine}
                </p>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto modal-scroll p-4 sm:p-6 space-y-7">
              {/* Summary */}
              <section aria-label={t('brand.specSummary')}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">{t('brand.specSummary')}</h3>
                <dl className="mt-3 grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('st.cmpPower')}</dt>
                    <dd className="font-semibold font-mono-num text-[var(--ink-primary)]">{specModel.power}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('st.cmpTorque')}</dt>
                    <dd className="font-semibold font-mono-num text-[var(--ink-primary)]">{specModel.torque}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('st.cmpDrive')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{specModel.drivetrain}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('brand.specDims')}</dt>
                    <dd className="font-medium font-mono-num text-[var(--ink-primary)]">
                      {specModel.lengthMm.toLocaleString(lang === 'en' ? 'en-GB' : 'es-ES')} × {specModel.widthMm.toLocaleString(lang === 'en' ? 'en-GB' : 'es-ES')} × {specModel.heightMm.toLocaleString(lang === 'en' ? 'en-GB' : 'es-ES')} mm
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('brand.specTrims')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{specModel.oem.trims.join(' · ')}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('brand.specYearBody')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{specModel.year} · {specModel.archetype.replace(/-/g, ' ')}</dd>
                  </div>
                </dl>
              </section>

              {/* Workshop OEM data */}
              <section aria-label={t('brand.specWorkshop')}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">{t('brand.specWorkshop')}</h3>
                <dl className="mt-3 grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('oem.oilCoolant')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{specModel.oem.oilOrCoolantSpec}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('oem.tires')}</dt>
                    <dd className="font-medium font-mono-num text-[var(--ink-primary)]">{specModel.oem.tireSizeOem}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('oem.torque')}</dt>
                    <dd className="font-medium font-mono-num text-[var(--ink-primary)]">{specModel.oem.wheelTorqueNm}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('oem.interval')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{specModel.oem.serviceInterval}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)] text-xs">{t('brand.specBattery')}</dt>
                    <dd className="font-medium text-[var(--ink-primary)]">{specModel.oem.batteryOrTank}</dd>
                  </div>
                </dl>
              </section>

              {/* Full variant table */}
              {specModel.oem.variants && specModel.oem.variants.length > 0 && (
                <section aria-label={t('brand.specVariants')}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">{t('brand.specVariants')}</h3>
                  <div className="mt-3 overflow-x-auto modal-scroll rounded-xl border border-[var(--border-hairline)]">
                    <table className="w-full text-left text-xs border-collapse">
                      <caption className="sr-only">{t('brand.specVariants')} — {specModel.brandName} {specModel.modelName}</caption>
                      <thead>
                        <tr className="bg-[var(--bg-layer-2)] text-[var(--ink-muted)] border-b border-[var(--border-hairline)]">
                          <th scope="col" className="py-2.5 px-3 font-semibold">{t('oem.thVariant')}</th>
                          <th scope="col" className="py-2.5 px-3 font-semibold">{t('oem.thPower')}</th>
                          <th scope="col" className="py-2.5 px-3 font-semibold">{t('st.cmpTorque')}</th>
                          <th scope="col" className="py-2.5 px-3 font-semibold">{t('brand.specAccel')}</th>
                          <th scope="col" className="py-2.5 px-3 font-semibold">{t('brand.specTopSpeed')}</th>
                          <th scope="col" className="py-2.5 px-3 font-semibold">{t('oem.thWltp')}</th>
                          <th scope="col" className="py-2.5 px-3 font-semibold text-right">{t('oem.thPriceFrom')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {specModel.oem.variants.map((v) => (
                          <tr key={v.id} className="hover:bg-[var(--bg-layer-2)]/60 transition-colors">
                            <th scope="row" className="py-2.5 px-3 align-top">
                              <span className="block font-semibold text-[var(--ink-primary)]">{v.name}</span>
                              <span className="block font-normal text-[10px] text-[var(--ink-muted)] mt-0.5">{v.tier} · {v.drivetrain}</span>
                              <span className="block font-normal text-[10px] text-[var(--ink-muted)]">{t('brand.specWheels')}: {v.wheels} · {t('brand.specBrakes')}: {v.brakes}</span>
                            </th>
                            <td className="py-2.5 px-3 font-mono-num align-top whitespace-nowrap">{v.power}</td>
                            <td className="py-2.5 px-3 font-mono-num align-top whitespace-nowrap">{v.torque}</td>
                            <td className="py-2.5 px-3 font-mono-num align-top whitespace-nowrap">{v.accel0100}</td>
                            <td className="py-2.5 px-3 font-mono-num align-top whitespace-nowrap">{v.topSpeed}</td>
                            <td className="py-2.5 px-3 align-top">{v.consumptionOrRange}</td>
                            <td className="py-2.5 px-3 font-mono-num font-semibold text-[var(--ink-primary)] text-right align-top whitespace-nowrap">
                              {formatEUR(v.priceFromEur, 0, lang, currency, exchangeRate)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Equipment highlights (deduplicated across variants) */}
              {specModel.oem.variants && specModel.oem.variants.length > 0 && (
                <section aria-label={t('brand.specEquipment')}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">{t('brand.specEquipment')}</h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {Array.from(new Set(specModel.oem.variants.flatMap((v) => v.equipment))).slice(0, 16).map((eq) => (
                      <span key={eq} className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[var(--bg-layer-2)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
                        {eq}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* OEM paints */}
              {specModel.oem.oemPaints.length > 0 && (
                <section aria-label={t('brand.specPaints')}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">{t('brand.specPaints')}</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {specModel.oem.oemPaints.map((paint) => (
                      <span key={paint.code} title={`${paint.name} (${paint.code}) · ${paint.finish}`} className="inline-flex items-center gap-2 text-[11px] font-medium pl-1.5 pr-2.5 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] text-[var(--ink-secondary)]">
                        <span aria-hidden="true" className="w-4 h-4 rounded-full border border-white/25 shrink-0" style={{ backgroundColor: paint.hex || 'transparent' }} />
                        {paint.name}
                        <span className="font-mono-num text-[var(--ink-muted)]">{paint.code}</span>
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Repair kit parts */}
              <section aria-label={t('st.kitTitle')}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">{t('st.kitTitle')}</h3>
                {specModel.oem.spareParts.length === 0 ? (
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">{t('ws2.noKit')}</p>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--border-hairline)]">
                    {specModel.oem.spareParts.map((part) => (
                      <li key={part.oemCode} className="flex items-center gap-2 py-2 text-sm">
                        <span className="min-w-0 flex-1">
                          <span className="font-medium text-[var(--ink-primary)] block truncate" title={part.name}>{part.name}</span>
                          <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                            {part.oemCode} · {formatEUR(part.priceEur, 2, lang, currency, exchangeRate)}
                          </span>
                        </span>
                        {part.officialBuyUrl && (
                          <a
                            href={part.officialBuyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${t('ws2.buy')} ${part.name} (${part.oemCode}) ${t('ws2.in')} ${part.supplierLabel}`}
                            title={`${t('ws2.buy')} ${t('ws2.in')} ${part.supplierLabel}`}
                            className="p-2 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors shrink-0"
                          >
                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onAddPartToOrder(part)}
                          aria-label={`${t('oem.addBtn')} ${part.oemCode} ${t('brand.toActiveOrder')}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[11px] font-semibold transition-opacity hover:opacity-85 active:scale-[0.98] shrink-0"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" /> {t('oem.addBtn')}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {(customKit[specModel.id] ?? []).map((part) => (
                  <CustomKitPartRow
                    key={part.id}
                    part={part}
                    t={t}
                    lang={lang}
                    currency={currency}
                    exchangeRate={exchangeRate}
                    onAddToOrder={onAddPartToOrder}
                    onRemove={(id) => removeCustomKitPart(specModel.id, id)}
                  />
                ))}
                <AddCustomKitPartForm t={t} onAdd={(part) => addCustomKitPart(specModel.id, part)} />
              </section>

              {/* Official manufacturer source */}
              <section aria-label={t('brand.specOfficial')} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-layer-2)]/60 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] inline-flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /> {t('brand.specOfficial')}
                </h3>
                <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">{t('brand.specOfficialNote')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {pack.officialLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-strong)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-layer-3)] transition-colors active:scale-[0.98]"
                    >
                      {link.label}
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </section>

            </div>
            {/* Footer actions (always visible) */}
            <div className="shrink-0 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-layer-1)] px-4 py-3 sm:px-6">
                <button
                  type="button"
                  onClick={() => setSpecModelId(null)}
                  className="px-4 py-2 min-h-11 rounded-lg border border-[var(--border-hairline)] text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98]"
                >
                  {t('brand.close')}
                </button>
                <button
                  type="button"
                  onClick={() => { setSpecModelId(null); onOpenModel3D(specModel); }}
                  onMouseEnter={() => { if (specModel.hasExactGlb !== false) preloadCarGlb(specModel.glbUrl); }}
                  className="accent-btn px-4 py-2 min-h-11 rounded-lg bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-sm font-semibold inline-flex items-center gap-1.5 transition-opacity hover:opacity-85 active:scale-[0.98]"
                >
                  <Box className="w-4 h-4" aria-hidden="true" /> {t('brand.view3d')}
                </button>
            </div>
          </div>
        </div>
        , document.body)}
    </div>
  );
};
