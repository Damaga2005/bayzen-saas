import type { BrandPack, CarBodyArchetype, OemPaintOption, OemSparePart, OfficialBrandLink } from '../types/workshop';
import { buildModelsForBrand, type CompactModelDef as CompactDef } from './oemModelBuilder';

// Additional mainstream brands (2025/26 lineups) not yet in the base catalog.
// Models have no exact GLB yet, so they render as scale silhouettes in the
// studio while their real photos load in the brand panel.
interface ExtraDef {
  id: string;
  modelName: string;
  trim: string;
  archetype: CarBodyArchetype;
  dims: [number, number, number];
  engine: string;
  power: string;
  torque: string;
  drivetrain: string;
  badgeText: string;
  oil: string;
  tires: string;
  torqueNm: string;
  isEv?: boolean;
}

function partsFor(prefix: string, portalUrl: string, supplier: string, ev: boolean): OemSparePart[] {
  return [
    {
      oemCode: `${prefix}-115-001`,
      name: ev ? `Filtro de habitáculo HEPA OEM ${supplier}` : `Filtro de Aceite OEM ${supplier}`,
      category: ev ? 'Batería & EV' : 'Filtros & Aceite',
      priceEur: 24,
      stockStatus: 'En stock OEM',
      officialBuyUrl: portalUrl,
      supplierLabel: supplier,
      zoneTag: 'A',
    },
    {
      oemCode: `${prefix}-698-151`,
      name: `Juego Pastillas Freno Delanteras OEM ${supplier}`,
      category: 'Frenos',
      priceEur: 118,
      stockStatus: 'En stock OEM',
      officialBuyUrl: portalUrl,
      supplierLabel: supplier,
      zoneTag: 'B',
    },
    {
      oemCode: `${prefix}-819-653`,
      name: `Filtro Habitáculo Carbón Activo ${supplier}`,
      category: 'Filtros & Aceite',
      priceEur: 34,
      stockStatus: 'En stock OEM',
      officialBuyUrl: portalUrl,
      supplierLabel: supplier,
      zoneTag: 'A',
    },
    {
      oemCode: `${prefix}-615-301`,
      name: 'Disco de Freno Ventilado Delantero OEM (ud.)',
      category: 'Frenos',
      priceEur: 124,
      stockStatus: '24h Central',
      officialBuyUrl: 'https://www.partslink24.com',
      supplierLabel: 'PartsLink24 OEM',
      zoneTag: 'B',
    },
  ];
}

function pack(
  id: string,
  name: string,
  country: string,
  tagline: string,
  accentColor: string,
  links: OfficialBrandLink[],
  paints: OemPaintOption[],
  defs: ExtraDef[]
): BrandPack {
  const supplier = `${name} OEM`;
  const portal = links[0]?.url ?? 'https://www.partslink24.com';
  const compact: CompactDef[] = defs.map((d) => ({
    id: d.id,
    modelName: d.modelName,
    trim: d.trim,
    year: 2025,
    archetype: d.archetype,
    dims: d.dims,
    engine: d.engine,
    power: d.power,
    torque: d.torque,
    drivetrain: d.drivetrain,
    badgeText: d.badgeText,
    glbFile: '',
    trims: d.trim.split(' / '),
    oilOrCoolantSpec: d.oil,
    tireSizeOem: d.tires,
    wheelTorqueNm: d.torqueNm,
    serviceInterval: d.isEv ? '24 meses / 30.000 km' : '15.000 - 20.000 km / 12m',
    batteryOrTank: d.isEv ? '50 - 100 kWh HV' : '45 - 65 L',
  }));
  const models = buildModelsForBrand(
    id,
    name,
    paints,
    { ice: partsFor(id.slice(0, 3).toUpperCase(), portal, supplier, false), ev: partsFor(id.slice(0, 3).toUpperCase(), portal, supplier, true) },
    compact
  ).map((m) => ({ ...m, hasExactGlb: false, glbUrl: '' }));
  return { id, name, country, tagline, accentColor, officialLinks: links, models };
}

const stdPaints = (brand: string, hex: string): OemPaintOption[] => [
  { code: 'WHT', name: `Blanco ${brand}`, hex: '#F1EFEA', finish: 'gloss' },
  { code: 'SLV', name: `Gris ${brand}`, hex: '#9AA0A8', finish: 'metallic' },
  { code: 'BLK', name: `Negro ${brand}`, hex: '#18191C', finish: 'metallic' },
  { code: 'BRD', name: `Color ${brand}`, hex, finish: 'metallic' },
];

const link = (label: string, url: string, type: OfficialBrandLink['type'] = 'portal'): OfficialBrandLink => ({ label, url, type });

export const EXTRA_NEW_BRAND_PACKS: BrandPack[] = [
  pack('alpine', 'Alpine', 'Dieppe, FR', 'A110, A290 & A390', '#1D5EA8',
    [link('Alpine Recambios Originales', 'https://www.alpinecars.com'), link('PartsLink24 Alpine', 'https://www.partslink24.com', 'catalog')],
    stdPaints('Alpine', '#1D5EA8'),
    [
      { id: 'alpine-a110', modelName: 'A110 (GT / R)', trim: 'GT / R', archetype: 'gt-coupe', dims: [4257, 1782, 1252], engine: '1.8 Turbo 252 CV', power: '252 - 300 CV', torque: '320 - 340 Nm', drivetrain: 'RWD · DCT 7v', badgeText: 'A110', oil: 'Alpine/Renault RN17 0W-40', tires: '215/45 R17 · 245/40 R18', torqueNm: '130 Nm' },
      { id: 'alpine-a290', modelName: 'A290 (GT / GTS)', trim: 'GT / GTS', archetype: 'ev-sedan', dims: [3999, 1820, 1520], engine: 'Eléctrico 52 kWh', power: '180 - 220 CV', torque: '285 - 300 Nm', drivetrain: 'FWD · EV', badgeText: 'A290', oil: 'Sin aceite motor (reductor EV)', tires: '225/45 R17', torqueNm: '120 Nm', isEv: true },
      { id: 'alpine-a390', modelName: 'A390 (GT / GTS)', trim: 'GT / GTS', archetype: 'suv-coupe', dims: [4615, 1885, 1532], engine: 'Eléctrico 89 kWh AWD', power: '400 - 470 CV', torque: '560 - 650 Nm', drivetrain: 'AWD · EV', badgeText: 'A390', oil: 'Sin aceite motor (reductor EV)', tires: '255/45 R19', torqueNm: '140 Nm', isEv: true },
    ]),
  pack('abarth', 'Abarth', 'Turín, IT', '500e & 600e Scorpion', '#DC2626',
    [link('Abarth / Mopar Recambios', 'https://www.abarth.com'), link('PartsLink24 Abarth', 'https://www.partslink24.com', 'catalog')],
    stdPaints('Abarth', '#DC2626'),
    [
      { id: 'abarth-500e', modelName: '500e (Turismo / Scorpion)', trim: 'Turismo / Scorpion', archetype: 'ev-sedan', dims: [3673, 1683, 1527], engine: 'Eléctrico 42 kWh', power: '155 - 240 CV', torque: '235 - 300 Nm', drivetrain: 'FWD · EV', badgeText: '500e', oil: 'Sin aceite motor (reductor EV)', tires: '205/45 R17', torqueNm: '120 Nm', isEv: true },
      { id: 'abarth-600e', modelName: '600e (Turismo / Scorpion)', trim: 'Turismo / Scorpion', archetype: 'suv-coupe', dims: [4178, 1781, 1523], engine: 'Eléctrico 54 kWh', power: '240 - 280 CV', torque: '345 Nm', drivetrain: 'FWD · EV', badgeText: '600e', oil: 'Sin aceite motor (reductor EV)', tires: '215/50 R17', torqueNm: '120 Nm', isEv: true },
    ]),
  pack('ds-automobiles', 'DS Automobiles', 'París, FR', 'DS 3, DS 4, DS 7 & N°8', '#7C2D12',
    [link('DS Automobiles Recambios', 'https://www.dsautomobiles.com'), link('Stellantis Service Box', 'https://public.servicebox.peugeot.com', 'rmi')],
    stdPaints('DS', '#7C2D12'),
    [
      { id: 'ds-3', modelName: 'DS 3 (Hybrid / E-Tense)', trim: 'Hybrid / E-Tense', archetype: 'suv-coupe', dims: [4112, 1763, 1534], engine: '1.2 Hybrid / Eléctrico 54 kWh', power: '136 - 197 CV', torque: '230 - 343 Nm', drivetrain: 'FWD', badgeText: 'DS3', oil: 'Stellantis 0W-20 / EV reductor', tires: '215/55 R17', torqueNm: '120 Nm' },
      { id: 'ds-4', modelName: 'DS 4 (Hybrid / PHEV)', trim: 'Hybrid / PHEV', archetype: 'sport-sedan', dims: [4400, 1866, 1477], engine: '1.6 PHEV 225 CV', power: '145 - 225 CV', torque: '230 - 360 Nm', drivetrain: 'FWD', badgeText: 'DS4', oil: 'Stellantis 0W-20', tires: '225/55 R17', torqueNm: '120 Nm' },
      { id: 'ds-7', modelName: 'DS 7 (Hybrid / PHEV)', trim: 'Hybrid / PHEV', archetype: 'boxy-suv', dims: [4619, 1906, 1671], engine: '1.6 PHEV AWD 300 CV', power: '195 - 300 CV', torque: '270 - 520 Nm', drivetrain: 'AWD', badgeText: 'DS7', oil: 'Stellantis 0W-20', tires: '235/55 R18', torqueNm: '130 Nm' },
      { id: 'ds-no8', modelName: 'DS N°8 (E-Tense)', trim: 'Pallas / Étoile', archetype: 'ev-sedan', dims: [4790, 1910, 1580], engine: 'Eléctrico 97 kWh', power: '350 - 353 CV', torque: '460 - 517 Nm', drivetrain: 'FWD / AWD · EV', badgeText: 'N°8', oil: 'Sin aceite motor (reductor EV)', tires: '255/45 R19', torqueNm: '140 Nm', isEv: true },
    ]),
  pack('lancia', 'Lancia', 'Turín, IT', 'Ypsilon & Gamma', '#1E3A8A',
    [link('Lancia España', 'https://www.lancia.es'), link('PartsLink24 Lancia', 'https://www.partslink24.com', 'catalog')],
    stdPaints('Lancia', '#1E3A8A'),
    [
      { id: 'lancia-ypsilon', modelName: 'Ypsilon (Hybrid / Electric)', trim: 'Hybrid / Electric', archetype: 'sport-sedan', dims: [4087, 1760, 1440], engine: '1.2 Hybrid / Eléctrico 51 kWh', power: '100 - 156 CV', torque: '205 - 260 Nm', drivetrain: 'FWD', badgeText: 'YPS', oil: 'Stellantis 0W-20', tires: '205/55 R16', torqueNm: '120 Nm' },
      { id: 'lancia-gamma', modelName: 'Gamma (2026)', trim: 'EV', archetype: 'suv-coupe', dims: [4900, 1900, 1550], engine: 'Eléctrico STLA Large', power: '262 CV', torque: '370 Nm', drivetrain: 'FWD · EV', badgeText: 'GAMMA', oil: 'Sin aceite motor (reductor EV)', tires: '235/55 R18', torqueNm: '130 Nm', isEv: true },
    ]),
  pack('lotus', 'Lotus', 'Hethel, UK', 'Emira, Eletre, Emeya & Evija', '#F59E0B',
    [link('Lotus Cars España', 'https://www.lotuscars.com')],
    stdPaints('Lotus', '#F59E0B'),
    [
      { id: 'lotus-emira', modelName: 'Emira (V6 / i4)', trim: 'V6 / i4', archetype: 'gt-coupe', dims: [4412, 1895, 1229], engine: '3.5 V6 / 2.0 AMG', power: '400 - 406 CV', torque: '420 - 430 Nm', drivetrain: 'RWD', badgeText: 'EMIRA', oil: 'Mobil 1 0W-40 / 5W-40', tires: '245/35 R20 · 295/30 R20', torqueNm: '140 Nm' },
      { id: 'lotus-eletre', modelName: 'Eletre (R / Carbon)', trim: 'R / Carbon', archetype: 'boxy-suv', dims: [5103, 2013, 1630], engine: 'Eléctrico 112 kWh', power: '612 - 918 CV', torque: '710 - 985 Nm', drivetrain: 'AWD · EV', badgeText: 'ELETRE', oil: 'Sin aceite motor (reductor EV)', tires: '265/45 R22', torqueNm: '160 Nm', isEv: true },
      { id: 'lotus-emeya', modelName: 'Emeya (S / R)', trim: 'S / R', archetype: 'ev-sedan', dims: [5139, 2005, 1470], engine: 'Eléctrico 102 kWh', power: '612 - 918 CV', torque: '710 - 985 Nm', drivetrain: 'AWD · EV', badgeText: 'EMEYA', oil: 'Sin aceite motor (reductor EV)', tires: '265/40 R22', torqueNm: '160 Nm', isEv: true },
      { id: 'lotus-evija', modelName: 'Evija (Hypercar)', trim: 'Hypercar', archetype: 'supercar', dims: [4459, 2000, 1129], engine: 'Eléctrico 70 kWh · 4 motores', power: '2000 CV', torque: '1700 Nm', drivetrain: 'AWD · EV', badgeText: 'EVIJA', oil: 'Sin aceite motor (reductor EV)', tires: '275/35 R21 · 315/30 R21', torqueNm: '180 Nm', isEv: true },
    ]),
  pack('mclaren', 'McLaren', 'Woking, UK', 'Artura, 750S & GTS', '#FF6A00',
    [link('McLaren Automotive', 'https://www.mclarencars.com')],
    stdPaints('McLaren', '#FF6A00'),
    [
      { id: 'mclaren-artura', modelName: 'Artura (Performance)', trim: 'Performance', archetype: 'supercar', dims: [4539, 1913, 1193], engine: '3.0 V6 Hybrid', power: '700 CV', torque: '720 Nm', drivetrain: 'RWD · PHEV', badgeText: 'ARTURA', oil: 'McLaren 0W-40', tires: '235/35 R19 · 295/30 R20', torqueNm: '160 Nm' },
      { id: 'mclaren-750s', modelName: '750S (Coupé / Spider)', trim: 'Coupé / Spider', archetype: 'supercar', dims: [4569, 1930, 1196], engine: '4.0 V8 Biturbo', power: '750 CV', torque: '800 Nm', drivetrain: 'RWD', badgeText: '750S', oil: 'McLaren 0W-40', tires: '245/35 R19 · 305/30 R20', torqueNm: '170 Nm' },
      { id: 'mclaren-gts', modelName: 'GTS', trim: 'GTS', archetype: 'gt-coupe', dims: [4568, 1913, 1218], engine: '4.0 V8 Biturbo', power: '635 CV', torque: '630 Nm', drivetrain: 'RWD', badgeText: 'GTS', oil: 'McLaren 0W-40', tires: '245/35 R19 · 295/30 R20', torqueNm: '160 Nm' },
    ]),
  pack('genesis', 'Genesis', 'Seúl, KR', 'GV60, GV70, G80 & GV80', '#334155',
    [link('Genesis España', 'https://www.genesis.com/es')],
    stdPaints('Genesis', '#334155'),
    [
      { id: 'genesis-gv60', modelName: 'GV60 (Premium AWD)', trim: 'Premium AWD', archetype: 'suv-coupe', dims: [4515, 1890, 1580], engine: 'Eléctrico 77 kWh', power: '490 CV', torque: '605 Nm', drivetrain: 'AWD · EV', badgeText: 'GV60', oil: 'Sin aceite motor (reductor EV)', tires: '235/55 R19', torqueNm: '140 Nm', isEv: true },
      { id: 'genesis-gv70', modelName: 'GV70 (Electrificado)', trim: 'Sport Electrificado', archetype: 'boxy-suv', dims: [4715, 1910, 1630], engine: 'Eléctrico 77 kWh', power: '490 CV', torque: '605 Nm', drivetrain: 'AWD · EV', badgeText: 'GV70', oil: 'Sin aceite motor (reductor EV)', tires: '255/50 R19', torqueNm: '140 Nm', isEv: true },
      { id: 'genesis-g80', modelName: 'G80 (Electrificado)', trim: 'Electrificado', archetype: 'ev-sedan', dims: [5005, 1910, 1465], engine: 'Eléctrico 95 kWh', power: '370 CV', torque: '509 Nm', drivetrain: 'AWD · EV', badgeText: 'G80', oil: 'Sin aceite motor (reductor EV)', tires: '255/45 R19', torqueNm: '140 Nm', isEv: true },
      { id: 'genesis-gv80', modelName: 'GV80 (3.5T / Hybrid)', trim: 'Luxury', archetype: 'boxy-suv', dims: [4945, 1975, 1715], engine: '3.5 V6 Biturbo', power: '380 CV', torque: '530 Nm', drivetrain: 'AWD', badgeText: 'GV80', oil: 'Hyundai/Kia 5W-30 API SP', tires: '265/50 R20', torqueNm: '150 Nm' },
    ]),
  pack('nio', 'NIO', 'Shanghái, CN', 'ET5, EL6, ET7 & ES8', '#0EA5E9',
    [link('NIO España', 'https://www.nio.com/es')],
    stdPaints('NIO', '#0EA5E9'),
    [
      { id: 'nio-et5', modelName: 'ET5 (Touring)', trim: 'Touring', archetype: 'ev-sedan', dims: [4790, 1960, 1499], engine: 'Eléctrico 75/100 kWh', power: '490 CV', torque: '700 Nm', drivetrain: 'AWD · EV', badgeText: 'ET5', oil: 'Sin aceite motor (reductor EV)', tires: '245/45 R19', torqueNm: '140 Nm', isEv: true },
      { id: 'nio-el6', modelName: 'EL6 (SUV)', trim: 'SUV', archetype: 'boxy-suv', dims: [4845, 1987, 1692], engine: 'Eléctrico 75/100 kWh', power: '490 CV', torque: '700 Nm', drivetrain: 'AWD · EV', badgeText: 'EL6', oil: 'Sin aceite motor (reductor EV)', tires: '255/50 R19', torqueNm: '140 Nm', isEv: true },
      { id: 'nio-et7', modelName: 'ET7 (Berlina)', trim: 'Berlina', archetype: 'ev-sedan', dims: [5101, 1987, 1509], engine: 'Eléctrico 75/100/150 kWh', power: '653 CV', torque: '850 Nm', drivetrain: 'AWD · EV', badgeText: 'ET7', oil: 'Sin aceite motor (reductor EV)', tires: '255/45 R20', torqueNm: '150 Nm', isEv: true },
      { id: 'nio-es8', modelName: 'ES8 (7 plazas)', trim: '7 plazas', archetype: 'boxy-suv', dims: [5150, 2010, 1730], engine: 'Eléctrico 100 kWh', power: '653 CV', torque: '850 Nm', drivetrain: 'AWD · EV', badgeText: 'ES8', oil: 'Sin aceite motor (reductor EV)', tires: '265/50 R20', torqueNm: '150 Nm', isEv: true },
    ]),
  pack('xpeng', 'XPeng', 'Guangzhou, CN', 'G6, G9, P7 & X9', '#0284C7',
    [link('XPeng España', 'https://www.xpeng.com/es')],
    stdPaints('XPeng', '#0284C7'),
    [
      { id: 'xpeng-g6', modelName: 'G6 (Long Range)', trim: 'Long Range', archetype: 'suv-coupe', dims: [4753, 1920, 1650], engine: 'Eléctrico 87.5 kWh', power: '296 CV', torque: '440 Nm', drivetrain: 'RWD · EV', badgeText: 'G6', oil: 'Sin aceite motor (reductor EV)', tires: '235/55 R18', torqueNm: '140 Nm', isEv: true },
      { id: 'xpeng-g9', modelName: 'G9 (Performance)', trim: 'Performance', archetype: 'boxy-suv', dims: [4891, 1937, 1670], engine: 'Eléctrico 98 kWh', power: '551 CV', torque: '717 Nm', drivetrain: 'AWD · EV', badgeText: 'G9', oil: 'Sin aceite motor (reductor EV)', tires: '255/50 R20', torqueNm: '150 Nm', isEv: true },
      { id: 'xpeng-p7', modelName: 'P7 (2025)', trim: 'Max', archetype: 'ev-sedan', dims: [4888, 1896, 1450], engine: 'Eléctrico 86.2 kWh', power: '276 CV', torque: '440 Nm', drivetrain: 'RWD · EV', badgeText: 'P7', oil: 'Sin aceite motor (reductor EV)', tires: '245/45 R18', torqueNm: '140 Nm', isEv: true },
      { id: 'xpeng-x9', modelName: 'X9 (Monovolumen EV)', trim: 'Max', archetype: 'boxy-suv', dims: [5316, 1988, 1785], engine: 'Eléctrico 101 kWh', power: '549 CV', torque: '700 Nm', drivetrain: 'AWD · EV', badgeText: 'X9', oil: 'Sin aceite motor (reductor EV)', tires: '255/50 R20', torqueNm: '150 Nm', isEv: true },
    ]),
  pack('leapmotor', 'Leapmotor', 'Hangzhou, CN', 'T03, B10 & C10', '#0F766E',
    [link('Leapmotor España (Stellantis)', 'https://www.leapmotor.es')],
    stdPaints('Leapmotor', '#0F766E'),
    [
      { id: 'leapmotor-t03', modelName: 'T03 (City Car EV)', trim: 'City Car', archetype: 'sport-sedan', dims: [3620, 1652, 1577], engine: 'Eléctrico 41.3 kWh', power: '95 CV', torque: '158 Nm', drivetrain: 'FWD · EV', badgeText: 'T03', oil: 'Sin aceite motor (reductor EV)', tires: '175/65 R15', torqueNm: '110 Nm', isEv: true },
      { id: 'leapmotor-b10', modelName: 'B10 (SUV EV)', trim: 'SUV EV', archetype: 'suv-coupe', dims: [4515, 1865, 1655], engine: 'Eléctrico 67.1 kWh', power: '218 CV', torque: '240 Nm', drivetrain: 'FWD · EV', badgeText: 'B10', oil: 'Sin aceite motor (reductor EV)', tires: '225/55 R18', torqueNm: '130 Nm', isEv: true },
      { id: 'leapmotor-c10', modelName: 'C10 (SUV EV / REEV)', trim: 'SUV EV', archetype: 'boxy-suv', dims: [4739, 1900, 1680], engine: 'Eléctrico 69.9 kWh / REEV', power: '215 - 218 CV', torque: '320 Nm', drivetrain: 'FWD / RWD · EV', badgeText: 'C10', oil: 'Sin aceite motor (reductor EV)', tires: '245/45 R18', torqueNm: '130 Nm', isEv: true },
    ]),
  pack('zeekr', 'Zeekr', 'Ningbo, CN', 'X, 001 & 7X', '#111827',
    [link('Zeekr Europa', 'https://www.zeekrlife.com')],
    stdPaints('Zeekr', '#111827'),
    [
      { id: 'zeekr-x', modelName: 'X (AWD Performance)', trim: 'AWD Performance', archetype: 'suv-coupe', dims: [4450, 1836, 1572], engine: 'Eléctrico 66 kWh', power: '428 CV', torque: '543 Nm', drivetrain: 'AWD · EV', badgeText: 'ZEKRX', oil: 'Sin aceite motor (reductor EV)', tires: '235/50 R18', torqueNm: '140 Nm', isEv: true },
      { id: 'zeekr-001', modelName: '001 (Long Range RWD)', trim: 'Long Range', archetype: 'ev-sedan', dims: [4977, 1999, 1500], engine: 'Eléctrico 100 kWh', power: '272 - 544 CV', torque: '343 - 686 Nm', drivetrain: 'RWD / AWD · EV', badgeText: '001', oil: 'Sin aceite motor (reductor EV)', tires: '255/45 R19', torqueNm: '150 Nm', isEv: true },
      { id: 'zeekr-7x', modelName: '7X (SUV)', trim: 'SUV', archetype: 'boxy-suv', dims: [4825, 1930, 1666], engine: 'Eléctrico 75/100 kWh', power: '422 - 633 CV', torque: '440 - 710 Nm', drivetrain: 'RWD / AWD · EV', badgeText: '7X', oil: 'Sin aceite motor (reductor EV)', tires: '255/50 R19', torqueNm: '150 Nm', isEv: true },
    ]),
  pack('jaecoo', 'Jaecoo', 'Wuhu, CN', 'Jaecoo 7 & Jaecoo 8 PHEV', '#B45309',
    [link('Jaecoo España', 'https://www.jaecoospaña.es')],
    stdPaints('Jaecoo', '#B45309'),
    [
      { id: 'jaecoo-7', modelName: '7 (PHEV / SHS)', trim: 'PHEV SHS', archetype: 'suv-coupe', dims: [4500, 1863, 1715], engine: '1.5T PHEV 34.5 kWh', power: '347 CV', torque: '510 Nm', drivetrain: 'FWD · PHEV', badgeText: 'J7', oil: 'Chery 0W-20 API SP', tires: '235/55 R19', torqueNm: '140 Nm' },
      { id: 'jaecoo-8', modelName: '8 (PHEV)', trim: 'PHEV', archetype: 'boxy-suv', dims: [4820, 1930, 1710], engine: '1.5T PHEV 44.5 kWh', power: '530 CV', torque: '650 Nm', drivetrain: 'AWD · PHEV', badgeText: 'J8', oil: 'Chery 0W-20 API SP', tires: '255/50 R20', torqueNm: '150 Nm' },
    ]),
  pack('omoda', 'Omoda', 'Wuhu, CN', 'Omoda 5 & Omoda 9', '#7C3AED',
    [link('Omoda España', 'https://www.omoda.es')],
    stdPaints('Omoda', '#7C3AED'),
    [
      { id: 'omoda-5', modelName: '5 EV (Premium)', trim: 'Premium EV', archetype: 'suv-coupe', dims: [4424, 1830, 1588], engine: 'Eléctrico 61 kWh', power: '204 CV', torque: '340 Nm', drivetrain: 'FWD · EV', badgeText: 'OMODA5', oil: 'Sin aceite motor (reductor EV)', tires: '215/55 R18', torqueNm: '130 Nm', isEv: true },
      { id: 'omoda-9', modelName: '9 (PHEV SHS)', trim: 'SHS PHEV', archetype: 'boxy-suv', dims: [5015, 1934, 1780], engine: '1.5T PHEV 34.5 kWh', power: '530 CV', torque: '650 Nm', drivetrain: 'AWD · PHEV', badgeText: 'OMODA9', oil: 'Chery 0W-20 API SP', tires: '255/50 R20', torqueNm: '150 Nm' },
    ]),
  pack('geely', 'Geely', 'Hangzhou, CN', 'EX5, Starray & Coolray', '#0369A1',
    [link('Geely España', 'https://www.geely.es')],
    stdPaints('Geely', '#0369A1'),
    [
      { id: 'geely-ex5', modelName: 'EX5 (EV)', trim: 'EV', archetype: 'boxy-suv', dims: [4615, 1901, 1670], engine: 'Eléctrico 60 kWh', power: '218 CV', torque: '320 Nm', drivetrain: 'FWD · EV', badgeText: 'EX5', oil: 'Sin aceite motor (reductor EV)', tires: '235/55 R18', torqueNm: '140 Nm', isEv: true },
      { id: 'geely-starray', modelName: 'Starray EM-i (PHEV)', trim: 'EM-i PHEV', archetype: 'boxy-suv', dims: [4742, 1900, 1720], engine: '1.5T PHEV (EM-i)', power: '262 CV', torque: '440 Nm', drivetrain: 'FWD · PHEV', badgeText: 'STARRAY', oil: 'Geely 0W-20 API SP', tires: '235/55 R19', torqueNm: '140 Nm' },
      { id: 'geely-coolray', modelName: 'Coolray (1.5T)', trim: '1.5T', archetype: 'suv-coupe', dims: [4380, 1810, 1615], engine: '1.5 Turbo 174 CV', power: '174 CV', torque: '290 Nm', drivetrain: 'FWD', badgeText: 'COOLRAY', oil: 'Geely 5W-30 API SP', tires: '215/60 R17', torqueNm: '130 Nm' },
    ]),
  pack('vinfast', 'VinFast', 'Haiphong, VN', 'VF 6, VF 8 & VF 9', '#0F766E',
    [link('VinFast Europa', 'https://vinfast.com/eu')],
    stdPaints('VinFast', '#0F766E'),
    [
      { id: 'vinfast-vf6', modelName: 'VF 6 (Eco / Plus)', trim: 'Eco / Plus', archetype: 'suv-coupe', dims: [4238, 1820, 1594], engine: 'Eléctrico 59.6 kWh', power: '174 - 204 CV', torque: '310 Nm', drivetrain: 'FWD · EV', badgeText: 'VF6', oil: 'Sin aceite motor (reductor EV)', tires: '215/55 R17', torqueNm: '130 Nm', isEv: true },
      { id: 'vinfast-vf8', modelName: 'VF 8 (Eco / Plus)', trim: 'Eco / Plus', archetype: 'boxy-suv', dims: [4750, 1934, 1673], engine: 'Eléctrico 87.7 kWh', power: '402 CV', torque: '620 Nm', drivetrain: 'AWD · EV', badgeText: 'VF8', oil: 'Sin aceite motor (reductor EV)', tires: '255/45 R20', torqueNm: '150 Nm', isEv: true },
      { id: 'vinfast-vf9', modelName: 'VF 9 (Plus)', trim: 'Plus', archetype: 'boxy-suv', dims: [5118, 2014, 1755], engine: 'Eléctrico 123 kWh', power: '402 CV', torque: '620 Nm', drivetrain: 'AWD · EV', badgeText: 'VF9', oil: 'Sin aceite motor (reductor EV)', tires: '275/45 R21', torqueNm: '160 Nm', isEv: true },
    ]),
  pack('kgm', 'KGM (SsangYong)', 'Pyeongtaek, KR', 'Torres EVX, Korando & Tivoli', '#065F46',
    [link('KGM España', 'https://www.kgm-mobility.com/es')],
    stdPaints('KGM', '#065F46'),
    [
      { id: 'kgm-torres-evx', modelName: 'Torres EVX (EV)', trim: 'EVX', archetype: 'boxy-suv', dims: [4700, 1895, 1725], engine: 'Eléctrico 73.4 kWh', power: '207 CV', torque: '339 Nm', drivetrain: 'FWD · EV', badgeText: 'TORRES', oil: 'Sin aceite motor (reductor EV)', tires: '225/60 R18', torqueNm: '140 Nm', isEv: true },
      { id: 'kgm-korando', modelName: 'Korando e-Motion', trim: 'e-Motion', archetype: 'suv-coupe', dims: [4455, 1870, 1620], engine: 'Eléctrico 61.5 kWh', power: '190 CV', torque: '360 Nm', drivetrain: 'FWD · EV', badgeText: 'KORANDO', oil: 'Sin aceite motor (reductor EV)', tires: '225/55 R18', torqueNm: '130 Nm', isEv: true },
      { id: 'kgm-tivoli', modelName: 'Tivoli (1.5 T-GDI)', trim: '1.5 T-GDI', archetype: 'suv-coupe', dims: [4225, 1798, 1614], engine: '1.5 Turbo 163 CV', power: '128 - 163 CV', torque: '280 Nm', drivetrain: 'FWD / AWD', badgeText: 'TIVOLI', oil: 'SsangYong 5W-30 API SP', tires: '215/60 R17', torqueNm: '130 Nm' },
    ]),
  pack('smart', 'Smart', 'Stuttgart, DE', '#1, #3 & #5', '#111827',
    [link('Smart España', 'https://es.smart.com')],
    stdPaints('Smart', '#111827'),
    [
      { id: 'smart-1', modelName: '#1 (Pro+ / Brabus)', trim: 'Pro+ / Brabus', archetype: 'suv-coupe', dims: [4270, 1822, 1636], engine: 'Eléctrico 66 kWh', power: '272 - 428 CV', torque: '343 - 543 Nm', drivetrain: 'RWD / AWD · EV', badgeText: '#1', oil: 'Sin aceite motor (reductor EV)', tires: '235/50 R18', torqueNm: '140 Nm', isEv: true },
      { id: 'smart-3', modelName: '#3 (Pro+ / Brabus)', trim: 'Pro+ / Brabus', archetype: 'suv-coupe', dims: [4400, 1844, 1556], engine: 'Eléctrico 66 kWh', power: '272 - 428 CV', torque: '343 - 543 Nm', drivetrain: 'RWD / AWD · EV', badgeText: '#3', oil: 'Sin aceite motor (reductor EV)', tires: '235/50 R18', torqueNm: '140 Nm', isEv: true },
      { id: 'smart-5', modelName: '#5 (SUV eléctrico)', trim: 'SUV eléctrico', archetype: 'boxy-suv', dims: [4705, 1920, 1705], engine: 'Eléctrico 100 kWh', power: '580 CV', torque: '710 Nm', drivetrain: 'AWD · EV', badgeText: '#5', oil: 'Sin aceite motor (reductor EV)', tires: '255/50 R20', torqueNm: '150 Nm', isEv: true },
    ]),
  pack('ineos', 'Ineos Grenadier', 'Gales, UK', 'Grenadier 4×4 & Quartermaster', '#7C2D12',
    [link('Ineos Automotive España', 'https://www.ineosgrenadier.com/es')],
    stdPaints('Ineos', '#7C2D12'),
    [
      { id: 'ineos-grenadier', modelName: 'Grenadier (Station Wagon)', trim: 'Station Wagon', archetype: 'boxy-suv', dims: [4896, 2110, 2036], engine: '3.0 I6 Turbo 285 CV', power: '285 CV', torque: '450 Nm', drivetrain: 'AWD · 4x4', badgeText: 'GRENADIER', oil: 'BMW 0W-30 LL-04', tires: '265/70 R17', torqueNm: '180 Nm' },
      { id: 'ineos-quartermaster', modelName: 'Grenadier Quartermaster (Pickup)', trim: 'Pickup', archetype: 'boxy-suv', dims: [5400, 2110, 2036], engine: '3.0 I6 Turbo 285 CV', power: '285 CV', torque: '450 Nm', drivetrain: 'AWD · 4x4', badgeText: 'QMSTER', oil: 'BMW 0W-30 LL-04', tires: '265/70 R17', torqueNm: '180 Nm' },
    ]),
];
