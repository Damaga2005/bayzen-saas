import type {
  BrandPack,
  CarBodyArchetype,
  CarModelSpec,
  OemPaintOption,
  OfficialBrandLink,
} from '../types/workshop';
import { REAL_GLB_MANIFEST, type RealGlbManifestEntry } from './generatedRealGlbManifest';
import { CARROS_CDN } from './oemModelBuilder';
import { buildVariantsForModel } from './variantGenerator';

interface ExtraBrandMeta {
  name: string;
  country: string;
  tagline: string;
  accentColor: string;
  officialLinks: OfficialBrandLink[];
  paints: OemPaintOption[];
  oilSpec: string;
  torqueNm: string;
}

const EXTRA_BRAND_META: Record<string, ExtraBrandMeta> = {
  'alfa-romeo': {
    name: 'Alfa Romeo',
    country: 'Milán / Turín, IT',
    tagline: 'Giulia, Stelvio, 4C & Quadrifoglio',
    accentColor: '#991B1B',
    officialLinks: [
      { label: 'Alfa Romeo Recambios Originales', url: 'https://www.alfaromeo.es/mopar/recambios-originales', type: 'portal' },
      { label: 'Stellantis Service Box / Mopar', url: 'https://public.servicebox.peugeot.com', type: 'rmi' },
      { label: 'PartsLink24 Alfa Romeo', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: '414', name: 'Rosso Alfa', hex: '#B91C1C', finish: 'gloss' },
      { code: '318', name: 'Bianco Alfa', hex: '#F1EFEA', finish: 'gloss' },
      { code: '408', name: 'Nero Vulcano', hex: '#18191C', finish: 'metallic' },
      { code: '756', name: 'Blu Misano', hex: '#1D5EA8', finish: 'metallic' },
    ],
    oilSpec: 'Selenia Digitek / Quadrifoglio 0W-30 / 5W-40',
    torqueNm: '120 Nm',
  },
  'aston-martin': {
    name: 'Aston Martin',
    country: 'Gaydon, UK',
    tagline: 'DB11, Vantage & Valour V12',
    accentColor: '#065F46',
    officialLinks: [
      { label: 'Aston Martin Genuine Parts', url: 'https://www.astonmartin.com/en/owners/parts', type: 'portal' },
      { label: 'PartsLink24 Aston Martin', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: 'AM-RG', name: 'Aston Martin Racing Green', hex: '#0F4336', finish: 'metallic' },
      { code: 'AM-SG', name: 'Silver Birch', hex: '#B9BEC4', finish: 'metallic' },
      { code: 'AM-JB', name: 'Jet Black', hex: '#18191C', finish: 'gloss' },
    ],
    oilSpec: 'Mobil 1 FS 0W-40 / MB 229.5',
    torqueNm: '160 Nm',
  },
  bugatti: {
    name: 'Bugatti',
    country: 'Molsheim, FR',
    tagline: 'Chiron, Veyron, Divo & Bolide W16',
    accentColor: '#1D4ED8',
    officialLinks: [
      { label: 'Bugatti Official Service', url: 'https://www.bugatti.com', type: 'portal' },
    ],
    paints: [
      { code: 'BUG-FB', name: 'French Racing Blue', hex: '#1D5EA8', finish: 'metallic' },
      { code: 'BUG-CB', name: 'Exposed Carbon Black', hex: '#18191C', finish: 'gloss' },
    ],
    oilSpec: 'Castrol Edge Supercar 10W-60 W16',
    torqueNm: '180 Nm',
  },
  cadillac: {
    name: 'Cadillac',
    country: 'Detroit, US',
    tagline: 'Escalade, CTS-V & Luxury US',
    accentColor: '#475569',
    officialLinks: [
      { label: 'GM / ACDelco Genuine Parts', url: 'https://parts.cadillac.com', type: 'portal' },
    ],
    paints: [
      { code: 'GBA', name: 'Black Raven', hex: '#18191C', finish: 'gloss' },
      { code: 'G1W', name: 'Crystal White Tricoat', hex: '#F1EFEA', finish: 'metallic' },
    ],
    oilSpec: 'GM dexos1 Gen 3 0W-20 / 5W-30',
    torqueNm: '190 Nm',
  },
  chevrolet: {
    name: 'Chevrolet',
    country: 'Detroit, US · Global',
    tagline: 'Camaro, Corvette, Silverado, Cruze, Onix & S10',
    accentColor: '#CA8A04',
    officialLinks: [
      { label: 'Chevrolet / GM Genuine Parts', url: 'https://parts.chevrolet.com', type: 'portal' },
      { label: 'PartsLink24 Chevrolet / GM', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: 'G7C', name: 'Red Hot', hex: '#C62828', finish: 'gloss' },
      { code: 'GAZ', name: 'Summit White', hex: '#F1EFEA', finish: 'gloss' },
      { code: 'GBA', name: 'Black', hex: '#18191C', finish: 'gloss' },
      { code: 'G7Q', name: 'Watkins Glen Gray', hex: '#63686E', finish: 'metallic' },
    ],
    oilSpec: 'GM dexos1 Gen 3 / dexos2 5W-30',
    torqueNm: '140 Nm',
  },
  dodge: {
    name: 'Dodge',
    country: 'Auburn Hills, US · Stellantis',
    tagline: 'Challenger, Charger, Viper & Durango',
    accentColor: '#DC2626',
    officialLinks: [
      { label: 'Mopar / Dodge Genuine Parts', url: 'https://store.mopar.com', type: 'portal' },
      { label: 'PartsLink24 Dodge / Mopar', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: 'PR3', name: 'TorRed', hex: '#C62828', finish: 'gloss' },
      { code: 'PX8', name: 'Pitch Black', hex: '#18191C', finish: 'gloss' },
      { code: 'PDN', name: 'Destroyer Grey', hex: '#6E737A', finish: 'gloss' },
    ],
    oilSpec: 'Pennzoil Ultra Platinum 0W-40 (HEMI SRT) / 5W-20',
    torqueNm: '176 Nm',
  },
  ferrari: {
    name: 'Ferrari',
    country: 'Maranello, IT',
    tagline: '488 Pista, SF90 XX, F8, LaFerrari, Roma, F40 & 288 GTO',
    accentColor: '#DC2626',
    officialLinks: [
      { label: 'Ferrari Genuine Parts & Service', url: 'https://www.ferrari.com/es-ES/auto/genuine', type: 'portal' },
      { label: 'Eurospares Ferrari OEM Diagrams', url: 'https://www.eurospares.co.uk/Ferrari', type: 'catalog' },
    ],
    paints: [
      { code: '322', name: 'Rosso Corsa', hex: '#C62828', finish: 'gloss' },
      { code: '4305', name: 'Giallo Modena', hex: '#E5B41B', finish: 'gloss' },
      { code: '1250', name: 'Nero Daytona', hex: '#18191C', finish: 'metallic' },
      { code: '740', name: 'Grigio Titanio', hex: '#8A9096', finish: 'metallic' },
    ],
    oilSpec: 'Shell Helix Ultra 5W-40 / 0W-40 Ferrari Approved',
    torqueNm: '100 Nm (Titanio)',
  },
  hummer: {
    name: 'Hummer',
    country: 'Detroit, US · GM',
    tagline: 'H1, H2 & Hummer EV',
    accentColor: '#4B5563',
    officialLinks: [
      { label: 'GM Genuine Parts Hummer', url: 'https://parts.gmc.com', type: 'portal' },
    ],
    paints: [
      { code: 'HUM-Y', name: 'Solar Flare Yellow', hex: '#D9A71A', finish: 'gloss' },
      { code: 'HUM-B', name: 'Void Black', hex: '#18191C', finish: 'gloss' },
    ],
    oilSpec: 'GM dexos2 5W-30 / EV Ultium',
    torqueNm: '190 Nm',
  },
  jaguar: {
    name: 'Jaguar',
    country: 'Coventry, UK · JLR',
    tagline: 'F-Type, F-Pace, XE, XF & XJ',
    accentColor: '#0F766E',
    officialLinks: [
      { label: 'Jaguar España Recambios Originales', url: 'https://www.jaguar.es/ownership/parts.html', type: 'portal' },
      { label: 'JLR TOPIx Technical Info (RMI)', url: 'https://topix.jaguar.jlrext.com', type: 'rmi' },
      { label: 'PartsLink24 Jaguar', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: '1AG', name: 'Santorini Black', hex: '#18191C', finish: 'metallic' },
      { code: '1AA', name: 'Fuji White', hex: '#F1EFEA', finish: 'gloss' },
      { code: '1DG', name: 'British Racing Green', hex: '#194333', finish: 'metallic' },
    ],
    oilSpec: 'Castrol EDGE Pro STJLR.03.5007 0W-30',
    torqueNm: '125 Nm',
  },
  koenigsegg: {
    name: 'Koenigsegg',
    country: 'Ängelholm, SE',
    tagline: 'Jesko, Regera, Agera RS & Gemera',
    accentColor: '#F59E0B',
    officialLinks: [
      { label: 'Koenigsegg Official', url: 'https://www.koenigsegg.com', type: 'portal' },
    ],
    paints: [
      { code: 'KNG-W', name: 'Crystal White', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'KNG-C', name: 'KNC Naked Carbon', hex: '#1A1B1E', finish: 'gloss' },
    ],
    oilSpec: 'Valvoline / Koenigsegg 5W-40 Full Synthetic',
    torqueNm: '600 Nm (Centerlock)',
  },
  lamborghini: {
    name: 'Lamborghini',
    country: 'Sant’Agata Bolognese, IT',
    tagline: 'Aventador SVJ, Revuelto, Huracán, Gallardo, Countach & Urus',
    accentColor: '#CA8A04',
    officialLinks: [
      { label: 'Lamborghini Genuine Parts', url: 'https://www.lamborghini.com/es-en/propiedad/recambios-originales', type: 'portal' },
      { label: 'PartsLink24 Lamborghini', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: '0058', name: 'Arancio Borealis', hex: '#E05A2B', finish: 'metallic' },
      { code: '0077', name: 'Verde Mantis', hex: '#65A30D', finish: 'metallic' },
      { code: '0095', name: 'Giallo Orion', hex: '#E5B41B', finish: 'metallic' },
      { code: '0046', name: 'Nero Nemesis', hex: '#18191C', finish: 'matte' },
    ],
    oilSpec: 'VW 504 00 / 5W-40 / 0W-40 Lamborghini Approved',
    torqueNm: '160 Nm (600 Nm Centerlock)',
  },
  'land-rover': {
    name: 'Land Rover',
    country: 'Solihull, UK · JLR',
    tagline: 'Defender, Range Rover, Sport, Velar, Evoque & Discovery',
    accentColor: '#15803D',
    officialLinks: [
      { label: 'Land Rover Recambios Originales', url: 'https://www.landrover.es/ownership/parts.html', type: 'portal' },
      { label: 'JLR TOPIx Technical Info (RMI)', url: 'https://topix.landrover.jlrext.com', type: 'rmi' },
      { label: 'PartsLink24 Land Rover', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: '1AG', name: 'Santorini Black', hex: '#18191C', finish: 'metallic' },
      { code: '1AA', name: 'Fuji White', hex: '#F1EFEA', finish: 'gloss' },
      { code: '1DF', name: 'Eiger Grey', hex: '#686D73', finish: 'metallic' },
      { code: '1DP', name: 'Pangea Green', hex: '#4B5E4F', finish: 'metallic' },
    ],
    oilSpec: 'Castrol EDGE Pro STJLR.03.5007 0W-30 / 0W-20',
    torqueNm: '140 Nm',
  },
  lexus: {
    name: 'Lexus',
    country: 'Nagoya, JP · Toyota Group',
    tagline: 'LFA, LC, RC, NX, RX & IS',
    accentColor: '#334155',
    officialLinks: [
      { label: 'Lexus España Recambios Originales', url: 'https://www.lexusauto.es/propietarios/recambios-originales', type: 'portal' },
      { label: 'Lexus TechDoc Europa (RMI)', url: 'https://www.lexus-tech.eu', type: 'rmi' },
    ],
    paints: [
      { code: '085', name: 'Blanco Sonic', hex: '#F1EFEA', finish: 'metallic' },
      { code: '1J7', name: 'Gris Sonic Titanium', hex: '#8A9096', finish: 'metallic' },
      { code: '223', name: 'Negro Graphite', hex: '#18191C', finish: 'metallic' },
    ],
    oilSpec: 'Toyota / Lexus Genuine 0W-16 / 0W-20 API SP',
    torqueNm: '103 Nm',
  },
  lotus: {
    name: 'Lotus',
    country: 'Hethel, UK',
    tagline: 'Emira, Evija, Elise & Exige',
    accentColor: '#CA8A04',
    officialLinks: [
      { label: 'Lotus Genuine Parts', url: 'https://www.lotuscars.com', type: 'portal' },
    ],
    paints: [
      { code: 'LOT-G', name: 'Dark Verdant Green', hex: '#194333', finish: 'metallic' },
      { code: 'LOT-Y', name: 'Hethel Yellow', hex: '#E5B41B', finish: 'gloss' },
    ],
    oilSpec: 'Mobil 1 / Petronas 5W-40',
    torqueNm: '105 Nm',
  },
  maserati: {
    name: 'Maserati',
    country: 'Módena, IT',
    tagline: 'MC20, GranTurismo, Grecale & Quattroporte',
    accentColor: '#1E3A8A',
    officialLinks: [
      { label: 'Maserati Genuine Parts', url: 'https://www.maserati.com/es/es/ownership/genuine-parts', type: 'portal' },
      { label: 'PartsLink24 Maserati', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: 'MAS-B', name: 'Blu Infinito', hex: '#1E468C', finish: 'metallic' },
      { code: 'MAS-W', name: 'Bianco Audace', hex: '#F1EFEA', finish: 'matte' },
    ],
    oilSpec: 'Shell Helix Ultra Maserati 5W-40 / 10W-60',
    torqueNm: '120 Nm',
  },
  mclaren: {
    name: 'McLaren',
    country: 'Woking, UK',
    tagline: '720S, Senna, P1, 570S & MP4-12C',
    accentColor: '#EA580C',
    officialLinks: [
      { label: 'McLaren Automotive Service', url: 'https://cars.mclaren.com/es-es/ownership', type: 'portal' },
    ],
    paints: [
      { code: 'MCL-PO', name: 'Papaya Spark Orange', hex: '#E05A2B', finish: 'metallic' },
      { code: 'MCL-OB', name: 'Onyx Black', hex: '#18191C', finish: 'metallic' },
      { code: 'MCL-SW', name: 'Silica White', hex: '#F1EFEA', finish: 'metallic' },
    ],
    oilSpec: 'Mobil 1 FS 0W-40',
    torqueNm: '140 Nm',
  },
  mitsubishi: {
    name: 'Mitsubishi',
    country: 'Tokio, JP',
    tagline: 'Lancer Evolution, Eclipse, Outlander, ASX & L200',
    accentColor: '#DC2626',
    officialLinks: [
      { label: 'Mitsubishi España Recambios Originales', url: 'https://www.mitsubishi-motors.es/propietarios/recambios-originales', type: 'portal' },
      { label: 'PartsLink24 Mitsubishi', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: 'W37', name: 'Wicked White', hex: '#F1EFEA', finish: 'gloss' },
      { code: 'P26', name: 'Rally Red', hex: '#C62828', finish: 'metallic' },
      { code: 'X42', name: 'Tarmac Black', hex: '#18191C', finish: 'metallic' },
    ],
    oilSpec: 'Mitsubishi Genuine 0W-20 / 5W-30 API SP',
    torqueNm: '108 Nm',
  },
  pagani: {
    name: 'Pagani',
    country: 'San Cesario sul Panaro, IT',
    tagline: 'Zonda, Huayra & Utopia V12',
    accentColor: '#64748B',
    officialLinks: [
      { label: 'Pagani Automobili', url: 'https://www.pagani.com', type: 'portal' },
    ],
    paints: [
      { code: 'PAG-C', name: 'Exposed Carbonium', hex: '#1F2126', finish: 'gloss' },
      { code: 'PAG-S', name: 'Grigio Rinascimento', hex: '#B9BEC4', finish: 'metallic' },
    ],
    oilSpec: 'Mobil 1 0W-40 AMG V12',
    torqueNm: '600 Nm (Centerlock)',
  },
  ram: {
    name: 'RAM',
    country: 'Auburn Hills, US · Stellantis',
    tagline: '1500 TRX, Rebel & Heavy Duty',
    accentColor: '#B91C1C',
    officialLinks: [
      { label: 'Mopar / RAM Genuine Parts', url: 'https://store.mopar.com', type: 'portal' },
    ],
    paints: [
      { code: 'PXJ', name: 'Diamond Black Crystal', hex: '#18191C', finish: 'metallic' },
      { code: 'PW7', name: 'Bright White', hex: '#F1EFEA', finish: 'gloss' },
    ],
    oilSpec: 'Mopar / Pennzoil 5W-20 / 0W-40',
    torqueNm: '176 Nm',
  },
  'rolls-royce': {
    name: 'Rolls-Royce',
    country: 'Goodwood, UK · BMW Group',
    tagline: 'Phantom, Ghost, Cullinan & Spectre',
    accentColor: '#4F46E5',
    officialLinks: [
      { label: 'Rolls-Royce Ownership & Parts', url: 'https://www.rolls-roycemotorcars.com', type: 'portal' },
      { label: 'RealOEM Rolls-Royce / BMW', url: 'https://www.realoem.com/bmw/es/select', type: 'rmi' },
    ],
    paints: [
      { code: 'RR-DB', name: 'Black Diamond', hex: '#18191C', finish: 'metallic' },
      { code: 'RR-EW', name: 'English White', hex: '#F1EFEA', finish: 'gloss' },
    ],
    oilSpec: 'BMW Longlife-01 / 04 5W-30 V12',
    torqueNm: '140 Nm',
  },
  subaru: {
    name: 'Subaru',
    country: 'Tokio, JP',
    tagline: 'Impreza, WRX STI, BRZ, Forester & Outback',
    accentColor: '#1D4ED8',
    officialLinks: [
      { label: 'Subaru España Recambios Originales', url: 'https://www.subaru.es/servicios/recambios-originales', type: 'portal' },
      { label: 'PartsLink24 Subaru', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: 'K7X', name: 'WR Blue Pearl', hex: '#1D4ED8', finish: 'metallic' },
      { code: 'K1X', name: 'Crystal White Pearl', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'D4S', name: 'Crystal Black Silica', hex: '#18191C', finish: 'metallic' },
    ],
    oilSpec: 'Subaru Boxer 0W-20 / 5W-30 API SP',
    torqueNm: '120 Nm',
  },
  suzuki: {
    name: 'Suzuki',
    country: 'Hamamatsu, JP',
    tagline: 'Swift, Jimny, Vitara, S-Cross & Ignis',
    accentColor: '#DC2626',
    officialLinks: [
      { label: 'Suzuki España Recambios Originales', url: 'https://auto.suzuki.es/servicios/recambios-originales', type: 'portal' },
      { label: 'PartsLink24 Suzuki', url: 'https://www.partslink24.com', type: 'catalog' },
    ],
    paints: [
      { code: 'ZVR', name: 'Pure White Pearl', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'ZWP', name: 'Burning Red', hex: '#C62828', finish: 'metallic' },
      { code: 'ZZB', name: 'Kinetic Yellow (Jimny)', hex: '#D9A71A', finish: 'gloss' },
    ],
    oilSpec: 'Ecstar 0W-20 / 5W-30 API SP',
    torqueNm: '100 Nm',
  },
};

function inferArchetype(label: string): CarBodyArchetype {
  const s = label.toLowerCase();
  if (/cybertruck/.test(s)) return 'cybertruck';
  if (/suv|x1|x3|x5|x6|x7|q3|q7|q8|xc60|xc90|rav4|tucson|sportage|tiguan|touareg|cayenne|macan|urus|defender|range|compass|cherokee|santa fe|duster|jimny|vitara|outlander|creta|ecosport|edge|bronco|hummer|escalade|g63|gls|gclass|stelvio|purosangue|hilux|ranger|amarok|frontier|ram|f 250|f150|silverado|s10|toro|strada|saveiro|sprinter|ducato|transporter|master|kangoo|partner|doblo|kombi|bus/.test(s)) {
    return /g63|gclass|defender|wrangler|jimny|hummer|sprinter|ducato|transporter|master|kangoo|partner|doblo|kombi|bus|hilux|ranger|amarok|ram|f 250|f150|silverado/.test(s)
      ? 'boxy-suv'
      : 'suv-coupe';
  }
  if (/ferrari|lamborghini|mclaren|bugatti|koenigsegg|pagani|r8|nsx|918|carrera gt|gt40|viper|corvette|gtr|gt r|lfa|4c|lotus/.test(s)) {
    return 'supercar';
  }
  if (/avant|variant|touring|v60|wagon|sw/.test(s)) return 'wagon';
  if (/coupe|911|718|cayman|m4|m2|z4|tt|mustang|camaro|challenger|supra|miata|mx 5|rx 7|350z|s15|s14|s13|brz|86|db11|vantage|roma|amg gt|sl/.test(s)) {
    return 'gt-coupe';
  }
  if (/taycan|e tron|seal|dolphin|tesla|prius|leaf|i8/.test(s)) return 'ev-sedan';
  return 'sport-sedan';
}

function buildAutoModel(
  entry: RealGlbManifestEntry,
  brandName: string,
  meta: ExtraBrandMeta
): CarModelSpec {
  const archetype = inferArchetype(`${entry.brand} ${entry.label}`);
  const isSuper = archetype === 'supercar';
  const isSuv = archetype === 'suv-coupe' || archetype === 'boxy-suv';
  const isEv = archetype === 'ev-sedan' || /tesla|byd|taycan|e tron|ev/i.test(`${entry.brand} ${entry.label}`);
  const cleanId = `glb-${entry.file.replace(/\.glb$/i, '')}`;
  const badgeText = entry.label.split(' ')[0].slice(0, 5).toUpperCase();

  const power = isSuper ? '620 - 830 CV' : isEv ? '204 - 480 CV' : isSuv ? '150 - 340 CV' : '125 - 280 CV';
  const torque = isSuper ? '650 - 900 Nm' : isEv ? '310 - 660 Nm' : isSuv ? '320 - 600 Nm' : '220 - 420 Nm';
  const trims = isSuper
    ? ['Base Coupé', 'Performance / Track', 'Carbon Pack']
    : isEv
    ? ['Standard Range', 'Long Range', 'Performance AWD']
    : ['Standard / Base', 'Comfort / Advance', 'Premium / Luxury', 'Sport / Performance'];

  const portalUrl = meta.officialLinks[0]?.url ?? 'https://www.partslink24.com';
  const prefixCode = entry.brand.slice(0, 3).toUpperCase();

  const spec: CarModelSpec = {
    id: cleanId,
    brandId: entry.brand,
    brandName,
    modelName: entry.label,
    trim: trims.slice(0, 2).join(' / '),
    year: 2025,
    archetype,
    lengthMm: isSuv ? 4720 : isSuper ? 4560 : 4480,
    widthMm: isSuper ? 1960 : isSuv ? 1910 : 1825,
    heightMm: isSuv ? 1680 : isSuper ? 1210 : 1450,
    engine: isEv ? 'Propulsión 100% Eléctrica HV' : isSuper ? 'V8 / V10 / V12 Performance' : 'Motorización OEM Serie',
    power,
    torque,
    drivetrain: isSuv ? 'AWD / 4x4' : isSuper ? 'RWD / AWD Sport' : 'FWD / RWD',
    defaultColor: meta.paints[0]?.hex ?? '#7A7F85',
    defaultFinish: meta.paints[0]?.finish ?? 'metallic',
    defaultWheelStyle: isEv ? 'turbine' : isSuper ? 'forged' : 'sport5',
    defaultWheelColor: '#1E1F22',
    defaultCaliperColor: isSuper ? '#D32F2F' : '#4B4F56',
    defaultSpoiler: 'none',
    badgeText,
    glbUrl: `${CARROS_CDN}/${entry.file}`,
    hasExactGlb: true,
    fileSizeMb: entry.sizeMb,
    oem: {
      trims,
      oilOrCoolantSpec: meta.oilSpec,
      tireSizeOem: isSuper ? '245/35 R20 · 305/30 R20' : isSuv ? '235/55 R19 · 255/45 R20' : '215/50 R17 · 225/45 R18',
      wheelTorqueNm: meta.torqueNm,
      serviceInterval: isEv ? '24 meses / 30.000 km' : '15.000 - 30.000 km / 12m',
      batteryOrTank: isEv ? '64 - 100 kWh HV' : '50 - 70 L',
      oemPaints: meta.paints,
      spareParts: [
        {
          oemCode: `${prefixCode}-115-001`,
          name: `Filtro de Aceite / Mantenimiento Original ${brandName} ${entry.label}`,
          category: 'Filtros & Aceite',
          priceEur: isSuper ? 42 : 19,
          stockStatus: 'En stock OEM',
          officialBuyUrl: portalUrl,
          supplierLabel: `${brandName} OEM`,
          zoneTag: 'A',
        },
        {
          oemCode: `${prefixCode}-698-151`,
          name: `Juego Pastillas Freno Delanteras OEM ${brandName} ${entry.label}`,
          category: 'Frenos',
          priceEur: isSuper ? 340 : 118,
          stockStatus: 'En stock OEM',
          officialBuyUrl: portalUrl,
          supplierLabel: `${brandName} OEM`,
          zoneTag: 'B',
        },
        {
          oemCode: `${prefixCode}-819-653`,
          name: `Filtro Habitáculo Carbón Activo ${brandName}`,
          category: 'Filtros & Aceite',
          priceEur: isSuper ? 68 : 34,
          stockStatus: 'En stock OEM',
          officialBuyUrl: portalUrl,
          supplierLabel: `${brandName} OEM`,
          zoneTag: 'A',
        },
        {
          oemCode: `${prefixCode}-615-301`,
          name: `Disco de Freno Ventilado Delantero OEM (ud.)`,
          category: 'Frenos',
          priceEur: isSuper ? 390 : 124,
          stockStatus: '24h Central',
          officialBuyUrl: 'https://www.partslink24.com',
          supplierLabel: 'PartsLink24 OEM',
          zoneTag: 'B',
        },
      ],
    },
  };

  spec.oem.variants = buildVariantsForModel(spec);
  return spec;
}

// GLBs verified in-browser to be broken scenes rather than a single framed car:
// mislabelled showcase (HB20 file is a Honda Civic wheel scene), abstract installation
// (Star Up), multi-car showroom/junkyard dioramas (Daimler XJ, Opala), an exploded
// parts dump (Hoggar), a backdrop wall swallowing the car (Terzo Millennio) and a
// scene with display sheets through the body (Symbol). Shown as scale silhouettes.
const BROKEN_SCENE_GLB_FILES = new Set<string>([
  'hyundai-hb20.glb',
  'lamborghini-star-up.glb',
  'jaguar-daimler-xj.glb',
  'peugeot-hoggar.glb',
  'chevrolet-opala.glb',
  'lamborghini-terzo-millennio.glb',
  'renault-symbol.glb',
  'chevrolet-chevette.glb', // engine cutaway close-up, not a framed car
  // Regression pass 2026: non-car / broken scenes verified in-browser
  'lamborghini-roger-dubuis.glb', // wristwatch product shot, not a car
  'volkswagen-variant.glb', // industrial silo/hopper, not a car
  'ford-maverick.glb', // low-poly diorama island with clay car
  'peugeot-306.glb', // featureless black blob (untextured)
  'renault-fluence.glb', // body shell floating above detached chassis
  'toyota-gr-yaris.glb', // exploded scene with giant floating wheels
  'mazda-rx-7-car.glb', // complete car but floating ~1m, grounding broken
  'mazda-rx-7-fd.glb',
  'mazda-rx-7.glb',
  'chevrolet-caravan.glb', // exploded into three scattered fragments
  'chevrolet-impala-undercarriage.glb', // underside-only view on a slab
  'lamborghini-countach-lp500s.glb', // floating ~1m above ground
  'land-rover-defender-110.glb', // car hidden under a black cover
  'land-rover-defender.glb',
  'mitsubishi-pajero.glb', // oversized detached tractor tyres
  'pontiac-firebird-formula.glb', // tiny floating car, framing broken
  'ford-del-rey.glb', // unfinished pink clay slab: no wheels, glass or detailing
]);

// Audited blacklist: non-cars (military IFV, Soviet trams), low-poly toys (<140KB / -low),
// race-only liveries, sci-fi concepts, and duplicate manifest filenames.
const EXCLUDED_MANIFEST_FILES = new Set<string>([
  'ram-soviet-tram.glb',
  'ram-tram-roller.glb',
  'jaguar-ebrc-infantry.glb',
  'hummer-ev-low.glb',
  'koenigsegg-one1-low.glb',
  'volkswagen-fox.glb',
  'land-rover-freelander.glb',
  'mercedes-benz-g-class-w263.glb',
  'simca-chambord.glb',
  'tesla-model.glb',
  'vw-fusca.glb',
  'vw-saveiro.glb',
  'mercedes-gclass.glb',
  'porsche-macan.glb',
  'porsche-718.glb',
  'porsche-911.glb',
  'honda-civic.glb',
  'ford-ranger.glb',
  'gmc-motorhome-reimagined.glb',
  'ferrari-vision-gt.glb',
  'lamborghini-v12-vision.glb',
  'volkswagen-i-d-r-with.glb',
  'porsche-917k-lm.glb',
  'audi-r18.glb',
  'bmw-f22-eurofighter.glb',
  // Hand-crafted models already present as silhouettes; auto-adding these files
  // would duplicate the model entry (2026 regression pass)
  'bmw-320i.glb',
  'renault-master.glb',
  'porsche-macan-kaban.glb',
]);

// Manifest files proven broken in-browser, swapped for a verified single-car file of the same model.
const GLB_FILE_REPLACEMENTS: Record<string, string> = {
  'lamborghini-terzo-millennio.glb': 'lamborghini-cyberpunk-terzo.glb',
  // carros Chevette file is an engine cutaway; OBD pack has a complete car (CC BY, Laerte.Hubaleque)
  'chevrolet-chevette.glb':
    'https://raw.githubusercontent.com/cadusr/obd-car-models/main/models/gm-chevette.glb',
};

export function mergeWithAllRealWorldGlbBrands(existingPacks: BrandPack[]): BrandPack[] {
  const packMap = new Map<string, BrandPack>();
  const usedGlbFiles = new Set<string>();

  // Clone existing hand-crafted packs and record their exact GLB filenames
  existingPacks.forEach((p) => {
    packMap.set(p.id, { ...p, models: [...p.models] });
    p.models.forEach((m) => {
      if (m.hasExactGlb !== false) {
        const fname = m.glbUrl.split('/').pop();
        if (fname) usedGlbFiles.add(fname);
      }
    });
  });

  // Add EVERY remaining audited real 3D GLB car from REAL_GLB_MANIFEST
  for (const entry of REAL_GLB_MANIFEST) {
    if (EXCLUDED_MANIFEST_FILES.has(entry.file)) continue;
    if (usedGlbFiles.has(entry.file)) continue;
    usedGlbFiles.add(entry.file);

    const existingPack = packMap.get(entry.brand);
    const fallbackName =
      entry.brand
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

    const meta: ExtraBrandMeta = EXTRA_BRAND_META[entry.brand] ?? {
      name: existingPack?.name ?? fallbackName,
      country: existingPack?.country ?? 'Global OEM',
      tagline: existingPack?.tagline ?? `Gama completa 3D ${fallbackName}`,
      accentColor: existingPack?.accentColor ?? '#3B82F6',
      officialLinks: existingPack?.officialLinks ?? [
        { label: `PartsLink24 ${fallbackName}`, url: 'https://www.partslink24.com', type: 'catalog' },
      ],
      paints: existingPack?.models[0]?.oem.oemPaints ?? [
        { code: 'OEM-W', name: 'Pearl White', hex: '#F1EFEA', finish: 'gloss' },
        { code: 'OEM-G', name: 'Metallic Grey', hex: '#63686E', finish: 'metallic' },
        { code: 'OEM-B', name: 'Obsidian Black', hex: '#18191C', finish: 'metallic' },
      ],
      oilSpec: existingPack?.models[0]?.oem.oilOrCoolantSpec ?? '5W-30 / 0W-20 API SP Fabricante',
      torqueNm: existingPack?.models[0]?.oem.wheelTorqueNm ?? '120 Nm',
    };

    const autoModel = buildAutoModel(entry, existingPack?.name.split(' (')[0] ?? meta.name, meta);
    // Verified replacement files for manifest entries whose own scene is broken.
    const replacementFile = GLB_FILE_REPLACEMENTS[entry.file];
    if (replacementFile) {
      autoModel.glbUrl = replacementFile.startsWith('http') ? replacementFile : `${CARROS_CDN}/${replacementFile}`;
    } else if (BROKEN_SCENE_GLB_FILES.has(entry.file)) {
      // Files whose scene is not a single framed car (wrong/mislabelled scene, multi-car
      // dioramas, exploded parts): keep the model but present it as an honest silhouette.
      autoModel.hasExactGlb = false;
    }

    if (existingPack) {
      existingPack.models.push(autoModel);
    } else {
      packMap.set(entry.brand, {
        id: entry.brand,
        name: meta.name,
        country: meta.country,
        tagline: meta.tagline,
        accentColor: meta.accentColor,
        officialLinks: meta.officialLinks,
        models: [autoModel],
      });
    }
  }

  return Array.from(packMap.values());
}
