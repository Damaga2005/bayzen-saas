// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { detectLang, saveLang } from './i18n';

describe('i18n persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
  });

  it('defaults to es when nothing is stored', () => {
    expect(detectLang()).toBe('es');
  });

  it('saveLang persists the choice and sets <html lang>', () => {
    saveLang('ca');
    expect(window.localStorage.getItem('bayzen-lang')).toBe('ca');
    expect(document.documentElement.lang).toBe('ca');
    expect(detectLang()).toBe('ca');
  });

  it('ignores an invalid stored value', () => {
    window.localStorage.setItem('bayzen-lang', 'xx');
    expect(detectLang()).toBe('es');
  });
});
