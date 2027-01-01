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
  'sched.title': { es: 'Agenda Diaria de Boxes · Hoy', en: 'Daily Bay Schedule · Today', ca: 'Agenda diària de boxes · Avui' },
  'sched.subtitle': { es: 'Planificación por elevador y técnico especialista', en: 'Planning by lift and specialist technician', ca: 'Planificació per elevador i tècnic especialista' },
  'sched.new': { es: 'Nueva Cita', en: 'New Appointment', ca: 'Nova Cita' },
  'sched.save': { es: 'Guardar cita', en: 'Save appointment', ca: 'Desa la cita' },
  'sched.active': { es: 'En curso', en: 'In progress', ca: 'En curs' },
  'sched.waiting': { es: 'Esperando pieza', en: 'Waiting for part', ca: 'Esperant peça' },
  'sched.confirmed': { es: 'Confirmado', en: 'Confirmed', ca: 'Confirmat' },
  'sched.lbBox': { es: 'Box', en: 'Bay', ca: 'Box' },
  'sched.lbTime': { es: 'Hora', en: 'Time', ca: 'Hora' },
  'sched.lbVehicle': { es: 'Vehículo', en: 'Vehicle', ca: 'Vehicle' },
  'sched.lbPlate': { es: 'Matrícula', en: 'Plate', ca: 'Matrícula' },
  'sched.lbTask': { es: 'Trabajo', en: 'Task', ca: 'Treball' },
  'inv.title': { es: 'Almacén', en: 'Inventory', ca: 'Magatzem' },
  'inv.subtitle': { es: 'Para qué coches sirve cada pieza, stock y movimientos.', en: 'Which cars each part fits, stock and movements.', ca: 'Per a quins cotxes serveix cada peça, estoc i moviments.' },
  'inv.newRef': { es: 'Nueva referencia', en: 'New reference', ca: 'Nova referència' },
  'inv.refsCount': { es: 'Referencias', en: 'References', ca: 'Referències' },
  'inv.lowStock': { es: 'Bajo stock mínimo', en: 'Low stock', ca: 'Estoc baix' },
  'inv.restock': { es: 'reponer', en: 'restock', ca: 'reposar' },
  'inv.stockValue': { es: 'Valor en stock', en: 'Stock value', ca: 'Valor en estoc' },
  'inv.lowStockBanner': { es: 'Stock mínimo:', en: 'Minimum stock:', ca: 'Estoc mínim:' },
  'inv.searchPh': { es: 'Buscar por ref., nombre, proveedor o ubicación', en: 'Search by ref., name, supplier or location', ca: 'Cerca per ref., nom, proveïdor o ubicació' },
  'inv.searchAria': { es: 'Buscar en el almacén', en: 'Search inventory', ca: 'Cerca al magatzem' },
  'inv.forCar': { es: 'Para qué coche', en: 'For which car', ca: 'Per a quin cotxe' },
  'inv.allCars': { es: 'Todos los coches', en: 'All cars', ca: 'Tots els cotxes' },
  'inv.unassigned': { es: 'Sin asignar', en: 'Unassigned', ca: 'Sense assignar' },
  'inv.refsSuffix': { es: 'referencias', en: 'references', ca: 'referències' },
  'inv.empty': { es: 'Sin referencias para este criterio.', en: 'No references match these criteria.', ca: 'Sense referències per a aquest criteri.' },
  'inv.noCompat': { es: 'Sin asignar a ningún coche', en: 'Not assigned to any car', ca: 'Sense assignar a cap cotxe' },
  'inv.units': { es: 'uds.', en: 'pcs.', ca: 'unitats' },
  'inv.perUnit': { es: '/ud.', en: '/pc.', ca: '/unitat' },
  'inv.qtyFor': { es: 'Cantidad para', en: 'Quantity for', ca: 'Quantitat per a' },
  'inv.inBtn': { es: 'Entrada', en: 'In', ca: 'Entrada' },
  'inv.outBtn': { es: 'Salida', en: 'Out', ca: 'Sortida' },
  'inv.inAria': { es: 'Registrar entrada de', en: 'Register entry for', ca: "Registra l'entrada de" },
  'inv.outAria': { es: 'Registrar salida de', en: 'Register exit for', ca: 'Registra la sortida de' },
  'inv.deleteQ': { es: '¿Eliminar', en: 'Delete', ca: 'Voleu eliminar' },
  'inv.deleteFrom': { es: 'del almacén?', en: 'from inventory?', ca: 'del magatzem?' },
  'inv.deletedNotify': { es: 'Referencia eliminada del almacén', en: 'Reference deleted from inventory', ca: 'Referència eliminada del magatzem' },
  'inv.nameRequired': { es: 'Escribe el nombre de la referencia', en: 'Enter the reference name', ca: 'Escriu el nom de la referència' },
  'inv.noStock': { es: 'No hay', en: 'Not enough', ca: 'No hi ha' },
  'inv.noStockAvail': { es: 'disponibles de', en: 'available for', ca: 'disponibles de' },
  'inv.registeredSuffix': { es: 'registrada:', en: 'registered:', ca: 'registrada:' },
  'inv.noMovements': { es: 'Sin movimientos registrados.', en: 'No movements recorded.', ca: 'Sense moviments registrats.' },
  'inv.saveRef': { es: 'Guardar referencia', en: 'Save reference', ca: 'Desa la referència' },
  'inv.fName': { es: 'Nombre', en: 'Name', ca: 'Nom' },
  'inv.fCategory': { es: 'Categoría', en: 'Category', ca: 'Categoria' },
  'inv.fStock': { es: 'Stock inicial', en: 'Initial stock', ca: 'Estoc inicial' },
  'inv.fMinStock': { es: 'Stock mínimo', en: 'Minimum stock', ca: 'Estoc mínim' },
  'inv.fCost': { es: 'Coste unitario (€)', en: 'Unit cost (€)', ca: 'Cost unitari (€)' },
  'inv.fSupplier': { es: 'Proveedor', en: 'Supplier', ca: 'Proveïdor' },
  'inv.fLocation': { es: 'Ubicación', en: 'Location', ca: 'Ubicació' },
  'inv.fCompat': { es: 'Para qué coches sirve', en: 'Which cars it fits', ca: 'Per a quins cotxes serveix' },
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
