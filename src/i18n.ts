/** UI languages. 'es' is the reference; en/ca cover the app chrome
 * (main navigation, primary actions). Views still render in Spanish —
 * extending coverage is additive per string key. */

export type Lang = 'es' | 'en' | 'ca';
export const LANGS: Lang[] = ['es', 'en', 'ca'];
export const LANG_LABELS: Record<Lang, string> = { es: 'ES', en: 'EN', ca: 'CA' };

const STORAGE_KEY = 'bayzen-lang';

export const UI_STRINGS = {
  'nav.overview': { es: 'Panel', en: 'Dashboard', ca: 'Panell' },
  'nav.boxes': { es: 'Taller', en: 'Workshop', ca: 'Taller' },
  'nav.oem': { es: 'Recambios OEM', en: 'OEM Parts', ca: 'Recanvis OEM' },
  'nav.inventory': { es: 'Almacén', en: 'Inventory', ca: 'Magatzem' },
  'nav.schedule': { es: 'Agenda', en: 'Schedule', ca: 'Agenda' },
  'nav.studio3d': { es: 'Estudio 3D', en: '3D Studio', ca: 'Estudi 3D' },
  'nav.aria': { es: 'Navegación principal', en: 'Main navigation', ca: 'Navegació principal' },
  'action.newEntry': { es: 'Nueva entrada', en: 'New entry', ca: 'Nova entrada' },
  'action.settings': { es: 'Configuración del taller', en: 'Workshop settings', ca: 'Configuració del taller' },
  'action.language': { es: 'Idioma de la interfaz', en: 'Interface language', ca: "Idioma de la interfície" },
  'nav.back': { es: 'Volver a la pestaña anterior', en: 'Go back', ca: 'Torna a la pestanya anterior' },
  'nav.forward': { es: 'Avanzar a la pestaña siguiente', en: 'Go forward', ca: 'Avança a la pestanya següent' },
  'panel.flow': { es: 'Flujo del taller', en: 'Workshop flow', ca: 'Flux del taller' },
  'panel.inBays': { es: 'en boxes', en: 'in bays', ca: 'en boxes' },
  'panel.inWorkshop': { es: 'en taller', en: 'in workshop', ca: 'al taller' },
  'panel.ready': { es: 'listos', en: 'ready', ca: 'llestos' },
  'panel.empty': { es: 'Sin coches en el taller.', en: 'No cars in the workshop.', ca: 'Sense cotxes al taller.' },
  'panel.invoicing': { es: 'Facturación en curso', en: 'Ongoing invoicing', ca: 'Facturació en curs' },
  'panel.netProfit': { es: 'Beneficio neto', en: 'Net profit', ca: 'Benefici net' },
  'panel.unpaid': { es: 'Sin cobrar', en: 'Unpaid', ca: 'Per cobrar' },
  'panel.workshops': { es: 'Talleres', en: 'Workshops', ca: 'Tallers' },
  'panel.summary': { es: 'Resumen', en: 'Summary', ca: 'Resum' },
  'panel.brands': { es: 'Marcas', en: 'Brands', ca: 'Marques' },
  'panel.brandsAria': { es: 'Marcas del taller', en: 'Workshop brands', ca: 'Marques del taller' },
  'panel.inWarranty': { es: 'En garantía', en: 'Under warranty', ca: 'En garantia' },
  'panel.openOrder': { es: 'Abrir orden de', en: 'Open job for', ca: "Obre l'ordre de" },
  'act.deliver': { es: 'Entregar', en: 'Deliver', ca: 'Lliurar' },
  'act.reviewExtras': { es: 'Revisar extras', en: 'Review extras', ca: 'Revisar extres' },
  'act.viewParts': { es: 'Ver piezas', en: 'View parts', ca: 'Veure peces' },
  'act.continue': { es: 'Continuar', en: 'Continue', ca: 'Continuar' },
} as const;

export type UiKey = keyof typeof UI_STRINGS;

export function translate(lang: Lang, key: UiKey): string {
  return UI_STRINGS[key][lang];
}

export function detectLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'es' || saved === 'en' || saved === 'ca') return saved;
  } catch {
    /* storage unavailable (file/private mode) */
  }
  return 'es';
}

export function saveLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* non-persistent session */
  }
  try {
    document.documentElement.lang = lang;
  } catch {
    /* noop outside browser */
  }
}
