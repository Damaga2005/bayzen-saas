// Official-domain mapping for brand logos (favicon service, see BrandLogo).
// Unknown packs fall back to a slug guess and finally to a monogram tile.
export const BRAND_LOGO_DOMAINS: Record<string, string> = {
  audi: 'audi.com',
  bmw: 'bmw.com',
  byd: 'byd.com',
  citroen: 'citroen.com',
  dacia: 'dacia.com',
  fiat: 'fiat.com',
  ford: 'ford.com',
  honda: 'honda.com',
  hyundai: 'hyundai.com',
  jeep: 'jeep.com',
  kia: 'kia.com',
  mazda: 'mazda.com',
  mercedes: 'mercedes-benz.com',
  mg: 'mg.co.uk',
  mini: 'mini.com',
  nissan: 'nissan-global.com',
  opel: 'opel.com',
  peugeot: 'peugeot.com',
  porsche: 'porsche.com',
  renault: 'renault.com',
  seat: 'seat.com',
  'seat-cupra': 'cupraofficial.com',
  cupra: 'cupraofficial.com',
  skoda: 'skoda-auto.com',
  tesla: 'tesla.com',
  toyota: 'toyota.com',
  volkswagen: 'vw.com',
  volvo: 'volvo.com',
  ferrari: 'ferrari.com',
  lamborghini: 'lamborghini.com',
  maserati: 'maserati.com',
  bentley: 'bentley.com',
  lexus: 'lexus.com',
  polestar: 'polestar.com',
  'land-rover': 'landrover.com',
  landrover: 'landrover.com',
  jaguar: 'jaguar.com',
  subaru: 'subaru.com',
  suzuki: 'suzuki.com',
  mitsubishi: 'mitsubishi-motors.com',
  chevrolet: 'chevrolet.com',
  smart: 'smart.com',
  genesis: 'genesis.com',
  cadillac: 'cadillac.com',
  dodge: 'dodge.com',
  ram: 'ram.com',
  acura: 'acura.com',
  infiniti: 'infiniti.com',
  alpine: 'alpinecars.com',
  abarth: 'abarth.com',
  ds: 'dsautomobiles.com',
  lancia: 'lancia.com',
  lotus: 'lotuscars.com',
  mclaren: 'mclaren.com',
  'rolls-royce': 'rolls-roycemotorcars.com',
  rivian: 'rivian.com',
  lucid: 'lucidmotors.com',
  gmc: 'gmc.com',
  ssangyong: 'kg-mobility.com',
  kgm: 'kg-mobility.com',
  'ds-automobiles': 'dsautomobiles.com',
  nio: 'nio.com',
  xpeng: 'xpeng.com',
  leapmotor: 'leapmotor.com',
  zeekr: 'zeekrlife.com',
  jaecoo: 'jaecoo.com',
  omoda: 'omodaauto.com',
  geely: 'geely.com',
  vinfast: 'vinfast.com',
  ineos: 'ineosgrenadier.com',
};

/** Direct logo image URLs for brands whose official favicon is missing/tiny. */
export const BRAND_LOGO_URLS: Record<string, string> = {
  bmw: 'https://cdn.simpleicons.org/bmw',
  'seat-cupra': 'https://cdn.simpleicons.org/seat',
  jeep: 'https://cdn.simpleicons.org/jeep',
  'aston-martin': 'https://cdn.simpleicons.org/astonmartin',
  koenigsegg: 'https://cdn.simpleicons.org/koenigsegg',
  mitsubishi: 'https://cdn.simpleicons.org/mitsubishi',
  chery: 'https://icons.duckduckgo.com/ip3/www.chery.cn.ico',
  mclaren: 'https://cdn.simpleicons.org/mclaren',
  smart: 'https://cdn.simpleicons.org/smart',
  'ds-automobiles': 'https://cdn.simpleicons.org/dsautomobiles',
  genesis:
    'https://thumb.wikimedia.org/wikipedia/en/thumb/8/83/Genesis_division_emblem.svg/960px-Genesis_division_emblem.svg.png',
  jaecoo: 'https://icons.duckduckgo.com/ip3/jaecoo.com.ico',
  kgm: 'https://icons.duckduckgo.com/ip3/ssangyongmotor.com.ico',
};

/**
 * Verified real-photo URLs per model id (matched by exact article/generation
 * and visually spot-checked). Consulted before any live search.
 */
export const MODEL_PHOTO_OVERRIDES: Record<string, string> = {
  'bmw-serie-5':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/BMW_G60_520i_1X7A2443.jpg/960px-BMW_G60_520i_1X7A2443.jpg',
  'mb-clase-s':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Mercedes-Benz_W223_IMG_3951.jpg/960px-Mercedes-Benz_W223_IMG_3951.jpg',
};

export function logoUrlFor(packId: string, packName?: string): string {
  const direct = BRAND_LOGO_URLS[packId];
  if (direct) return direct;
  const slug = (packName ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '');
  const byName = slug ? BRAND_LOGO_URLS[slug] : undefined;
  if (byName) return byName;
  return `https://www.google.com/s2/favicons?domain=${logoDomainFor(packId, packName)}&sz=128`;
}

export function logoDomainFor(packId: string, packName?: string): string {
  const direct = BRAND_LOGO_DOMAINS[packId];
  if (direct) return direct;
  const slug = (packName ?? packId)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '');
  return slug ? `${slug}.com` : 'example.com';
}
