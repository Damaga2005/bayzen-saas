import { describe, expect, it } from 'vitest';
import { ALL_CAR_MODELS, BRAND_PACKS } from './carPacks';

describe('catalog invariants', () => {
  it('has 72 brands and 623 models', () => {
    expect(BRAND_PACKS.length).toBe(72);
    expect(ALL_CAR_MODELS.length).toBe(623);
  });
  it('has 442 exact GLB models and 181 silhouettes', () => {
    const exact = ALL_CAR_MODELS.filter((m) => m.hasExactGlb === true);
    const silhouettes = ALL_CAR_MODELS.filter((m) => m.hasExactGlb === false);
    expect(exact.length).toBe(442);
    expect(silhouettes.length).toBe(181);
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
});
