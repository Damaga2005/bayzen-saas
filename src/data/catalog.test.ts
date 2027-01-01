import { describe, expect, it } from 'vitest';
import { ALL_CAR_MODELS, BRAND_PACKS } from './carPacks';

describe('catalog invariants', () => {
  it('has 72 brands and 623 models', () => {
    expect(BRAND_PACKS.length).toBe(72);
    expect(ALL_CAR_MODELS.length).toBe(623);
  });
  it('has 443 exact GLB models and 180 silhouettes', () => {
    const exact = ALL_CAR_MODELS.filter((m) => m.hasExactGlb === true);
    const silhouettes = ALL_CAR_MODELS.filter((m) => m.hasExactGlb === false);
    expect(exact.length).toBe(443);
    expect(silhouettes.length).toBe(180);
  });
  it('has no duplicate model ids or exact GLB urls', () => {
    const ids = ALL_CAR_MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    const urls = ALL_CAR_MODELS.filter((m) => m.hasExactGlb).map((m) => m.glbUrl);
    expect(new Set(urls).size).toBe(urls.length);
  });
  it('every exact model has an https, bundled-asset or data GLB url', () => {
    for (const m of ALL_CAR_MODELS.filter((x) => x.hasExactGlb)) {
      expect(m.glbUrl.startsWith('https://') || m.glbUrl.startsWith('data:model/gltf-binary') || m.glbUrl.endsWith('.glb')).toBe(true);
    }
  });
  it('every model has series variants and OEM paints with valid hex', () => {
    const hexRe = /^#[0-9A-Fa-f]{6}$/;
    for (const m of ALL_CAR_MODELS) {
      expect(m.oem.variants?.length ?? 0, `${m.id} variants`).toBeGreaterThan(0);
      expect(m.oem.oemPaints.length, `${m.id} paints`).toBeGreaterThan(0);
      for (const p of m.oem.oemPaints) expect(hexRe.test(p.hex), `${m.id} paint ${p.hex}`).toBe(true);
    }
  });
  it('every brand pack has at least one official link', () => {
    for (const p of BRAND_PACKS) {
      expect(p.officialLinks?.length ?? 0, `${p.id} officialLinks`).toBeGreaterThan(0);
    }
  });
  it('every model carries a trim spec and a display brand name', () => {
    for (const m of ALL_CAR_MODELS) {
      expect(m.trim.trim().length, `${m.id} trim`).toBeGreaterThan(0);
      expect(m.brandName.trim().length, `${m.id} brandName`).toBeGreaterThan(0);
    }
  });
});
