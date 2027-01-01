// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { detectLang, saveLang } from './i18n';

describe('i18n persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
  });

  it('defaults to es when nothing is stored and the browser is neither en nor ca', () => {
    Object.defineProperty(window.navigator, 'language', { value: 'fr-FR', configurable: true });
    expect(detectLang()).toBe('es');
  });

  it('falls back to the browser language on first visit', () => {
    Object.defineProperty(window.navigator, 'language', { value: 'en-US', configurable: true });
    expect(detectLang()).toBe('en');
    Object.defineProperty(window.navigator, 'language', { value: 'ca-ES', configurable: true });
    expect(detectLang()).toBe('ca');
  });

  it('saveLang persists the choice and sets <html lang>', () => {
    saveLang('ca');
    expect(window.localStorage.getItem('bayzen-lang')).toBe('ca');
    expect(document.documentElement.lang).toBe('ca');
    expect(detectLang()).toBe('ca');
  });

  it('ignores an invalid stored value', () => {
    Object.defineProperty(window.navigator, 'language', { value: 'fr-FR', configurable: true });
    window.localStorage.setItem('bayzen-lang', 'xx');
    expect(detectLang()).toBe('es');
  });
});
