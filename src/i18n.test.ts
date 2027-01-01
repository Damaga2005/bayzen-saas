import { describe, expect, it } from 'vitest';
import { LANGS, UI_STRINGS, translate, type UiKey } from './i18n';

describe('i18n', () => {
  it('every UI string is translated to es, en and ca', () => {
    for (const [key, dict] of Object.entries(UI_STRINGS)) {
      for (const lang of LANGS) {
        expect(dict[lang], `${key} missing ${lang}`).toBeTruthy();
      }
    }
  });

  it('translate returns the string for the requested language', () => {
    expect(translate('es', 'nav.studio3d')).toBe('Estudio 3D');
    expect(translate('en', 'nav.studio3d')).toBe('3D Studio');
    expect(translate('ca', 'nav.studio3d')).toBe('Estudi 3D');
  });

  it('main navigation keys exist for every tab', () => {
    const keys: UiKey[] = ['nav.overview', 'nav.boxes', 'nav.oem', 'nav.inventory', 'nav.schedule', 'nav.studio3d'];
    for (const k of keys) expect(UI_STRINGS[k]).toBeTruthy();
  });
});
