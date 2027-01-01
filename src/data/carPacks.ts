import type { BrandPack, CarModelSpec } from '../types/workshop';
import { MG_PACK, OPEL_PACK, VOLKSWAGEN_PACK } from './oemBrandsPart1';
import { BMW_PACK, BYD_PACK, TESLA_PACK } from './oemBrandsPart2';
import {
  AUDI_PACK,
  MERCEDES_PACK,
  PEUGEOT_PACK,
  RENAULT_PACK,
  TOYOTA_PACK,
} from './oemBrandsPart3';
import { EXTRA_MODELS_A } from './brandExpansionA';
import { EXTRA_MODELS_B } from './brandExpansionB';
import { buildVariantsForModel } from './variantGenerator';
import { resolveLocalGlbUrl } from './localGlbEmbeds';
import { mergeWithAllRealWorldGlbBrands } from './worldBrandsCatalog';
import { EXTRA_NEW_BRAND_PACKS } from './extraBrandsCatalog';
import {
  FIAT_PACK,
  FORD_PACK,
  HYUNDAI_PACK,
  KIA_PACK,
  VOLVO_PACK,
} from './oemBrandsPart4';
import {
  CITROEN_PACK,
  DACIA_PACK,
  NISSAN_PACK,
  SEAT_CUPRA_PACK,
  SKODA_PACK,
} from './oemBrandsPart5';
import {
  HONDA_PACK,
  JEEP_PACK,
  MAZDA_PACK,
  MINI_PACK,
  PORSCHE_PACK,
} from './oemBrandsPart6';

export const PAINT_SWATCHES = [
  { name: 'Blanco Puro / Pearl', hex: '#F1EFEA' },
  { name: 'Gris Indium / Stealth', hex: '#63686E' },
  { name: 'Negro Sapphire / Solid', hex: '#181A1E' },
  { name: 'Quicksilver / Reflex', hex: '#AEB4BC' },
  { name: 'Portimao / Surfing Blue', hex: '#1E468C' },
  { name: 'Atlantis Grey (BYD)', hex: '#4E677A' },
  { name: 'Ultra Red / Diamond Red', hex: '#B91C1C' },
  { name: 'Fizzy Orange (MG)', hex: '#D9531E' },
  { name: 'Amarillo Voltaik (Opel)', hex: '#D9A71A' },
  { name: 'Isle of Man Green (BMW)', hex: '#194333' },
  { name: 'Brooklyn Grey (BMW)', hex: '#8A9096' },
  { name: 'Experience Green (Kia)', hex: '#2F4D47' },
];

export const WHEEL_COLORS = [
  { name: 'Plata OEM', hex: '#D0D4D9' },
  { name: 'Negro Satinado', hex: '#1E1F22' },
  { name: 'Antracita', hex: '#4B4F56' },
  { name: 'Bronce', hex: '#A58550' },
  { name: 'Blanco', hex: '#ECEAE4' },
];

export const CALIPER_COLORS = [
  { name: 'Rojo Sport', hex: '#D32F2F' },
  { name: 'Azul M', hex: '#2563EB' },
  { name: 'Amarillo', hex: '#EAB308' },
  { name: 'Verde EV', hex: '#0F766E' },
  { name: 'Naranja MG', hex: '#D9531E' },
  { name: 'Gris OEM', hex: '#4B4F56' },
];

const RAW_BRAND_PACKS: BrandPack[] = [
  MG_PACK,
  OPEL_PACK,
  VOLKSWAGEN_PACK,
  BMW_PACK,
  TESLA_PACK,
  BYD_PACK,
  AUDI_PACK,
  MERCEDES_PACK,
  PEUGEOT_PACK,
  RENAULT_PACK,
  TOYOTA_PACK,
  HYUNDAI_PACK,
  KIA_PACK,
  FORD_PACK,
  VOLVO_PACK,
  FIAT_PACK,
  SEAT_CUPRA_PACK,
  DACIA_PACK,
  CITROEN_PACK,
  SKODA_PACK,
  NISSAN_PACK,
  HONDA_PACK,
  MAZDA_PACK,
  JEEP_PACK,
  MINI_PACK,
  PORSCHE_PACK,
];

// Explicitly block known model-to-GLB mismatches where no true 1:1 street GLB exists yet
const EXACT_MISMATCH_BLOCKLIST = new Set<string>([
  'opel-astra-l',      // was chevrolet-astra.glb (different brand/era)
  'renault-5-etech',   // was renault-twingo.glb (wrong model)
  'ford-mache',        // was ford-mustang.glb (2-door petrol coupe, not Mach-E SUV)
  'mb-clase-a',        // was mercedes-benz-c180.glb (C-Class, not A-Class)
  'toyota-yaris-cross',// was toyota-corolla-cross.glb (Corolla Cross, not Yaris Cross)
  'byd-dolphin-surf',  // was reusing byd-dolphin.glb
  'mini-cooper-ev',    // was reusing ICE mini-cooper.glb
  'audi-q4-etron',     // was audi-e-tron.glb (Q8 e-tron, not Q4)
  'jeep-avenger',      // was jeep-renegade.glb
  'mini-aceman',       // was mini-countryman.glb
  // 2026 regression pass: source GLB scenes verified broken/wrong in-browser
  'bmw-320i-g20',      // bmw-320i.glb is an exploded view (front clip detached)
  'renault-master',    // renault-master.glb backdrop slab swallows the van
  'porsche-macan',     // porsche-macan-kaban.glb is a cartoon chibi car, not a Macan
]);

// Externally sourced exact GLBs for hand-crafted models whose placeholder file in the
// main CDN repo is a different car. Attribution: Tesla Model Y 2025 by joyemeng
// (Sketchfab), CC BY 4.0, via omribenami/ha-tesla-dashboard (modified);
// Mazda RX-7 by IvOfficial (Poly Pizza), CC-BY 3.0, https://poly.pizza/m/SnIoWlh7S2
const GLB_OVERRIDES: Record<string, string> = {
  'tesla-model-y':
    'https://raw.githubusercontent.com/omribenami/ha-tesla-dashboard/main/dist/model_y_2025.glb',
  'glb-mazda-rx-7': 'https://static.poly.pizza/69f2fddf-f111-4baf-93be-24ba26111602.glb',
};

function computeExactGlbMatch(m: CarModelSpec): boolean {
  if (EXACT_MISMATCH_BLOCKLIST.has(m.id)) return false;
  if (m.hasExactGlb !== undefined) return m.hasExactGlb;
  if (m.glbUrl.startsWith('blob:')) return true;
  const file = (m.glbUrl.split('/').pop() ?? '').replace(/\.glb$/i, '').toLowerCase();

  // Brand prefix check (strictly forbid showing another brand's car)
  const brandAliases: Record<string, string[]> = {
    volkswagen: ['vw', 'volkswagen'],
    mercedes: ['mercedes'],
    opel: ['opel'],
    'seat-cupra': ['seat', 'cupra'],
  };
  const allowedPrefixes = brandAliases[m.brandId] ?? [m.brandId];
  const brandMatches = allowedPrefixes.some((p) => file.startsWith(p));
  if (!brandMatches) return false;

  // Model keyword check (forbid showing Tiguan when user picked T-Roc, etc.)
  const modelTokens = m.modelName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((t) => t.length >= 2 && !['de', 'el', 'la', 'ev', 'gt', 'rs', 'ii', 'iv', 'mk', 'cv', 'tdi', 'tsi', 'hev', 'phev', 'awd', 'rwd', 'fwd', 'clase', 'serie', 'model'].includes(t));

  // Special exact cases
  if (file === 'tesla-model' && m.id === 'tesla-model-3') return true;
  if (file === 'tesla-model' && m.id !== 'tesla-model-3') return false;
  if (file === 'bmw-320i' && m.id === 'bmw-320i-g20') return true;
  if (file === 'bmw-serie-1' && m.id === 'bmw-serie-1') return true;
  if (file === 'bmw-serie-7' && m.id === 'bmw-serie-7') return true;
  if (file === 'bmw-g82-m4' && m.id === 'bmw-serie-4') return true;
  if (file === 'mercedes-benz-c180' && m.id === 'mb-clase-c') return true;
  if (file === 'mercedes-benz-mersedes-e-class' && m.id === 'mb-clase-e') return true;
  if (file === 'mercedes-benz-mersedes-g63' && m.id === 'mb-g63') return true;
  if (file === 'mercedes-benz-mersedes-gls' && m.id === 'mb-gle-gls') return true;
  if (file === 'toyota-corolla-cross' && m.id === 'toyota-corolla-cross') return true;
  if (file === 'toyota-corolla' && m.id === 'toyota-corolla') return true;
  if (file === 'ford-ranger-next-gen' && m.id === 'ford-ranger') return true;
  if (file === 'vw-tcross' && m.id === 'vw-tcross') return true;
  if (file === 'vw-up' && m.id === 'vw-up') return true;
  if (file === 'mazda-miata-mx-5' && m.id === 'mazda-mx5') return true;
  if (file === 'honda-fit' && m.id === 'honda-jazz') return true;
  if (file === 'honda-civic-type' && m.id === 'honda-civic') return true;
  if (file === 'honda-hr-v' && m.id === 'honda-hrv') return true;
  if (file === 'honda-cr-v' && m.id === 'honda-crv') return true;

  // Check if at least one primary model token (first 2 tokens) appears in the GLB filename
  const primaryTokens = modelTokens.slice(0, 2);
  return primaryTokens.some((tok) => file.includes(tok));
}

const seenExactGlbUrls = new Set<string>();

const BASE_ENRICHED_PACKS: BrandPack[] = RAW_BRAND_PACKS.map((pack) => {
  const extras = [
    ...(EXTRA_MODELS_A[pack.id] ?? []),
    ...(EXTRA_MODELS_B[pack.id] ?? []),
  ];
  const merged = [...pack.models, ...extras]
    .filter((m, idx, arr) => arr.findIndex((x) => x.id === m.id) === idx)
    .map((rawM) => {
      const m = GLB_OVERRIDES[rawM.id]
        ? { ...rawM, glbUrl: GLB_OVERRIDES[rawM.id], hasExactGlb: true }
        : rawM;
      let exact = computeExactGlbMatch(m);
      if (exact) {
        if (seenExactGlbUrls.has(m.glbUrl)) {
          exact = false;
        } else {
          seenExactGlbUrls.add(m.glbUrl);
        }
      }
      return {
        ...m,
        hasExactGlb: exact,
        oem: {
          ...m.oem,
          variants: m.oem.variants ?? buildVariantsForModel(m),
        },
      };
    });
  return { ...pack, models: merged };
});

const ALL_PACKS_WITH_DUPES: BrandPack[] = [
  ...mergeWithAllRealWorldGlbBrands(BASE_ENRICHED_PACKS).map((pack) => ({
    ...pack,
    models: pack.models.map((m) => ({ ...m, glbUrl: resolveLocalGlbUrl(m.glbUrl) })),
  })),
  ...EXTRA_NEW_BRAND_PACKS,
];

/** Some brands exist both in the GLB manifest and in the extra catalog: merge their models. */
function dedupeBrandPacks(packs: BrandPack[]): BrandPack[] {
  const byId = new Map<string, BrandPack>();
  for (const pack of packs) {
    const existing = byId.get(pack.id);
    if (!existing) {
      byId.set(pack.id, pack);
    } else {
      const seen = new Set(existing.models.map((m) => m.id));
      existing.models = [...existing.models, ...pack.models.filter((m) => !seen.has(m.id))];
    }
  }
  return [...byId.values()];
}

const BRAND_PACKS_BASE: BrandPack[] = dedupeBrandPacks(ALL_PACKS_WITH_DUPES);

// GLB_OVERRIDES must also hit manifest auto-models (merged after the base pass),
// e.g. glb-mazda-rx-7 whose CDN file has broken grounding. Re-apply on the final list.
export const BRAND_PACKS: BrandPack[] = BRAND_PACKS_BASE.map((pack) => ({
  ...pack,
  models: pack.models.map((rawM) => {
    let m = GLB_OVERRIDES[rawM.id]
      ? { ...rawM, glbUrl: GLB_OVERRIDES[rawM.id], hasExactGlb: true }
      : rawM;
    // Some source entries carry an empty variants list (e.g. lotus-emira);
    // treat it as missing so every model offers its series variants.
    if (!m.oem.variants || m.oem.variants.length === 0) {
      m = { ...m, oem: { ...m.oem, variants: buildVariantsForModel(m) } };
    }
    return m;
  }),
}));

export const ALL_CAR_MODELS: CarModelSpec[] = BRAND_PACKS.flatMap((p) => p.models);

export function getCarModelById(id: string): CarModelSpec {
  return ALL_CAR_MODELS.find((m) => m.id === id) ?? ALL_CAR_MODELS[0];
}

export function getBrandPackById(id: string): BrandPack {
  return BRAND_PACKS.find((b) => b.id === id) ?? BRAND_PACKS[0];
}
