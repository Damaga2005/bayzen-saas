import type { BrandPack } from '../types/workshop';
import { buildModelsForBrand } from './oemModelBuilder';

export const HONDA_PACK: BrandPack = {
  id: 'honda',
  name: 'Honda',
  country: 'Tokio, JP · Europa',
  tagline: 'Jazz e:HEV, Civic e:HEV, HR-V, ZR-V, CR-V & e:Ny1',
  accentColor: '#CC0000',
  officialLinks: [
    { label: 'Honda España Recambios Originales', url: 'https://www.honda.es/cars/owners/parts.html', type: 'portal' },
    { label: 'Honda MaRIS Europe (RMI Oficial)', url: 'https://www.techinfo.honda-eu.com', type: 'rmi' },
    { label: 'PartsLink24 Honda', url: 'https://www.partslink24.com', type: 'catalog' },
  ],
  models: buildModelsForBrand(
    'honda',
    'Honda',
    [
      { code: 'NH-883P', name: 'Blanco Platino Perlado', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'NH-877P', name: 'Gris Sonic Perlado', hex: '#7A838A', finish: 'gloss' },
      { code: 'R-565M', name: 'Rojo Cristal Premium', hex: '#B91C1C', finish: 'metallic' },
      { code: 'NH-731P', name: 'Negro Cristal', hex: '#18191C', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '15400-RBA-F01', name: 'Filtro de Aceite Original Honda e:HEV / i-VTEC', category: 'Filtros & Aceite', priceEur: 16, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.honda.es/cars/owners/parts.html', supplierLabel: 'Honda Original', zoneTag: 'A' },
        { oemCode: '45022-T43-E01', name: 'Pastillas Freno Delanteras Civic / ZR-V / CR-V', category: 'Frenos', priceEur: 112, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 Honda', zoneTag: 'B' },
        { oemCode: '80292-TGL-E01', name: 'Filtro Habitáculo Carbón Activo Honda', category: 'Filtros & Aceite', priceEur: 34, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.techinfo.honda-eu.com', supplierLabel: 'Honda MaRIS', zoneTag: 'A' },
      ],
      ev: [
        { oemCode: '80292-3V2-E01', name: 'Filtro Habitáculo Honda e:Ny1 EV', category: 'Filtros & Aceite', priceEur: 36, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.honda.es/cars/owners/parts.html', supplierLabel: 'Honda Original', zoneTag: 'A' },
        { oemCode: '45022-3V2-E01', name: 'Pastillas Freno Delanteras e:Ny1', category: 'Frenos', priceEur: 108, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Honda Original', zoneTag: 'B' },
      ],
    },
    [
      { id: 'honda-jazz', modelName: 'Jazz / Crosstar e:HEV (122 CV)', trim: 'Elegance / Advance / Sport', archetype: 'sport-sedan', dims: [4089, 1694, 1526], engine: '1.5 i-MMD e:HEV 122 CV', power: '122 CV', torque: '253 Nm', drivetrain: 'FWD · e-CVT Direct Drive', badgeText: 'JAZZ', glbFile: 'honda-fit.glb', trims: ['Elegance', 'Advance', 'Advance Sport', 'Crosstar'], oilOrCoolantSpec: 'Honda Type 2.0 0W-20 (3.5 L)', tireSizeOem: '185/55 R16', wheelTorqueNm: '108 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '40 L + Li-Ion HEV' },
      { id: 'honda-civic', modelName: 'Civic e:HEV (184 CV) / Type R (329 CV)', trim: 'Elegance / Sport / Advance / Type R', archetype: 'sport-sedan', dims: [4551, 1802, 1408], engine: '2.0 i-MMD e:HEV 184 CV / 2.0T 329 CV', power: '184 - 329 CV', torque: '315 - 420 Nm', drivetrain: 'FWD · e-CVT / Manual 6v', badgeText: 'CIV', glbFile: 'honda-civic-type.glb', trims: ['Elegance', 'Sport', 'Advance', 'Type R FL5'], oilOrCoolantSpec: 'Honda Type 2.0 0W-20 (4.0 L)', tireSizeOem: '235/40 R18 · 265/30 R19 (Type R)', wheelTorqueNm: '108 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '40 L' },
      { id: 'honda-hrv', modelName: 'HR-V e:HEV (131 CV)', trim: 'Elegance / Advance / Advance Style', archetype: 'suv-coupe', dims: [4340, 1790, 1582], engine: '1.5 i-MMD e:HEV 131 CV', power: '131 CV', torque: '253 Nm', drivetrain: 'FWD · e-CVT', badgeText: 'HR-V', glbFile: 'honda-hr-v.glb', trims: ['Elegance', 'Advance', 'Advance Style Plus'], oilOrCoolantSpec: 'Honda Type 2.0 0W-20 (3.5 L)', tireSizeOem: '225/50 R18', wheelTorqueNm: '108 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '40 L' },
      { id: 'honda-zrv', modelName: 'ZR-V e:HEV (184 CV)', trim: 'Sport / Advance', archetype: 'suv-coupe', dims: [4568, 1840, 1620], engine: '2.0 i-MMD e:HEV 184 CV', power: '184 CV', torque: '315 Nm', drivetrain: 'FWD · e-CVT', badgeText: 'ZR-V', glbFile: 'honda-wr-v.glb', trims: ['Elegance', 'Sport', 'Advance'], oilOrCoolantSpec: 'Honda Type 2.0 0W-20 (4.0 L)', tireSizeOem: '225/55 R18', wheelTorqueNm: '108 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '57 L' },
      { id: 'honda-crv', modelName: 'CR-V (e:HEV AWD / e:PHEV 184 CV)', trim: 'Elegance / Advance / Advance Tech', archetype: 'suv-coupe', dims: [4706, 1866, 1673], engine: '2.0 i-MMD e:HEV / e:PHEV 17.7 kWh', power: '184 CV', torque: '335 Nm', drivetrain: 'FWD / AWD', badgeText: 'CR-V', glbFile: 'honda-cr-v.glb', trims: ['Elegance 4x2', 'Advance 4x4', 'Advance Tech e:PHEV'], oilOrCoolantSpec: 'Honda Type 2.0 0W-20 (4.0 L)', tireSizeOem: '235/60 R18', wheelTorqueNm: '108 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '57 L / 17.7 kWh PHEV' },
      { id: 'honda-eny1', modelName: 'e:Ny1 (68.8 kWh · 204 CV EV)', trim: 'Elegance / Advance', archetype: 'suv-coupe', dims: [4387, 1790, 1584], engine: 'Eléctrico 204 CV · 68.8 kWh', power: '204 CV', torque: '310 Nm', drivetrain: 'FWD · e:N Architecture F', badgeText: 'eNy1', glbFile: 'honda-hr-v.glb', trims: ['Elegance', 'Advance'], oilOrCoolantSpec: 'Refrigerante EV Honda Type 2', tireSizeOem: '225/50 R18', wheelTorqueNm: '108 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '68.8 kWh · 412 km WLTP' },
    ]
  ),
};

export const MAZDA_PACK: BrandPack = {
  id: 'mazda',
  name: 'Mazda',
  country: 'Hiroshima, JP',
  tagline: 'Mazda2, Mazda3, CX-30, CX-5, CX-60, CX-80 & MX-5',
  accentColor: '#991B1B',
  officialLinks: [
    { label: 'Mazda España Recambios Originales', url: 'https://www.mazda.es/propietarios/recambios-originales/', type: 'portal' },
    { label: 'Mazda Europe Service Portal (MESI)', url: 'https://portal.mazdaeur.com', type: 'rmi' },
    { label: 'PartsLink24 Mazda', url: 'https://www.partslink24.com', type: 'catalog' },
  ],
  models: buildModelsForBrand(
    'mazda',
    'Mazda',
    [
      { code: '46V', name: 'Soul Red Crystal Metallic', hex: '#A91822', finish: 'metallic' },
      { code: '46G', name: 'Machine Grey Metallic', hex: '#5D6268', finish: 'metallic' },
      { code: '47C', name: 'Polymetal Grey', hex: '#6E7880', finish: 'gloss' },
      { code: '51K', name: 'Rhodium White Premium', hex: '#F1EFEA', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: 'PE01-14-302B', name: 'Filtro de Aceite Original Mazda Skyactiv-G / X', category: 'Filtros & Aceite', priceEur: 16, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.mazda.es/propietarios/recambios-originales/', supplierLabel: 'Mazda Original', zoneTag: 'A' },
        { oemCode: 'BDGF-33-28Z', name: 'Pastillas Freno Delanteras Mazda3 / CX-30 OEM', category: 'Frenos', priceEur: 108, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 Mazda', zoneTag: 'B' },
        { oemCode: 'BDTS-61-J6X', name: 'Filtro Habitáculo Carbón Activo Mazda', category: 'Filtros & Aceite', priceEur: 34, stockStatus: 'En stock OEM', officialBuyUrl: 'https://portal.mazdaeur.com', supplierLabel: 'Mazda MESI', zoneTag: 'A' },
      ],
      ev: [
        { oemCode: 'DGH9-61-J6X', name: 'Filtro Habitáculo Mazda MX-30 EV / R-EV', category: 'Filtros & Aceite', priceEur: 36, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.mazda.es/propietarios/recambios-originales/', supplierLabel: 'Mazda Original', zoneTag: 'A' },
      ],
    },
    [
      { id: 'mazda-2', modelName: 'Mazda2 / Mazda2 Hybrid (116 CV)', trim: 'Prime-Line / Centre-Line / Homura', archetype: 'sport-sedan', dims: [3940, 1745, 1500], engine: '1.5 Skyactiv-G 90 / 1.5 Hybrid 116 CV', power: '90 - 116 CV', torque: '141 - 151 Nm', drivetrain: 'FWD · e-CVT / Manual', badgeText: 'M2', glbFile: 'toyota-yaris.glb', trims: ['Prime-Line', 'Centre-Line', 'Homura Plus'], oilOrCoolantSpec: 'Mazda Supra-X 0W-20 / 0W-16 (3.6 L)', tireSizeOem: '195/55 R16 · 205/45 R17', wheelTorqueNm: '108 Nm', serviceInterval: '15.000 - 20.000 km / 12m', batteryOrTank: '36 - 44 L' },
      { id: 'mazda-3', modelName: 'Mazda3 (e-Skyactiv G 140 / X 186 CV)', trim: 'Prime-Line / Homura / Nagisa / Takumi', archetype: 'sport-sedan', dims: [4460, 1795, 1435], engine: '2.5 e-Skyactiv G 140 CV / 2.0 e-Skyactiv X 186 CV', power: '140 - 186 CV', torque: '238 - 240 Nm', drivetrain: 'FWD / AWD · Manual 6v / AT6', badgeText: 'M3', glbFile: 'honda-civic.glb', trims: ['Prime-Line', 'Centre-Line', 'Homura', 'Takumi'], oilOrCoolantSpec: 'Mazda Original Oil Supra-X 0W-20 (4.5 L)', tireSizeOem: '215/45 R18', wheelTorqueNm: '115 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '51 L + MHEV 24V' },
      { id: 'mazda-cx30', modelName: 'CX-30 (e-Skyactiv G 140 / X 186 CV)', trim: 'Prime-Line / Homura / Nagisa', archetype: 'suv-coupe', dims: [4395, 1795, 1540], engine: '2.5 G 140 CV / 2.0 X 186 CV MHEV', power: '140 - 186 CV', torque: '238 - 240 Nm', drivetrain: 'FWD / i-Activ AWD', badgeText: 'CX30', glbFile: 'toyota-corolla-cross.glb', trims: ['Prime-Line', 'Centre-Line', 'Nagisa', 'Exclusive-Line'], oilOrCoolantSpec: 'Mazda Supra-X 0W-20 (4.5 L)', tireSizeOem: '215/55 R18', wheelTorqueNm: '115 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '51 L' },
      { id: 'mazda-cx5', modelName: 'CX-5 (e-Skyactiv G / 2.2 Skyactiv-D)', trim: 'Centre-Line / Newground / Homura', archetype: 'suv-coupe', dims: [4575, 1845, 1685], engine: '2.0 G 165 CV / 2.5 G 194 CV / 2.2D 184 CV', power: '150 - 194 CV', torque: '213 - 445 Nm', drivetrain: 'FWD / AWD · AT6', badgeText: 'CX-5', glbFile: 'toyota-rav4.glb', trims: ['Centre-Line', 'Advantage', 'Homura', 'Takumi'], oilOrCoolantSpec: 'Mazda Supra-X 0W-20 / Supra DPF 0W-30', tireSizeOem: '225/55 R19', wheelTorqueNm: '115 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '56 - 58 L' },
      { id: 'mazda-cx60-cx80', modelName: 'CX-60 / CX-80 (3.3 e-Skyactiv D / PHEV 327 CV)', trim: 'Exclusive-Line / Homura / Takumi', archetype: 'boxy-suv', dims: [4745, 1890, 1680], engine: '3.3 I6 Diésel 200-254 CV / 2.5 PHEV 327 CV', power: '200 - 327 CV', torque: '450 - 550 Nm', drivetrain: 'RWD / AWD · AT8', badgeText: 'CX60', glbFile: 'volvo-xc60.glb', trims: ['CX-60 5p', 'CX-80 7 Plazas', 'Homura / Takumi'], oilOrCoolantSpec: 'Mazda 0W-20 (PHEV) / 0W-30 (3.3D)', tireSizeOem: '235/50 R20', wheelTorqueNm: '125 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '50 - 58 L / 17.8 kWh PHEV' },
      { id: 'mazda-mx5', modelName: 'MX-5 (1.5 / 2.0 Skyactiv-G Roadster & RF)', trim: 'Prime-Line / Kazari / Homura Recaro', archetype: 'gt-coupe', dims: [3915, 1735, 1225], engine: '1.5L 132 CV / 2.0L 184 CV Atm.', power: '132 - 184 CV', torque: '152 - 205 Nm', drivetrain: 'RWD · Manual 6v + Autoblocante', badgeText: 'MX-5', glbFile: 'mazda-miata-mx-5.glb', trims: ['Prime-Line', 'Exclusive-Line', 'Kazari', 'Homura Brembo'], oilOrCoolantSpec: 'Mazda Supra 0W-20 (4.3 L)', tireSizeOem: '195/50 R16 · 205/45 R17', wheelTorqueNm: '115 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '45 L' },
    ]
  ),
};

export const JEEP_PACK: BrandPack = {
  id: 'jeep',
  name: 'Jeep (Stellantis)',
  country: 'Toledo, US · Tychy, PL',
  tagline: 'Avenger, Renegade, Compass, Wrangler 4xe & Grand Cherokee',
  accentColor: '#3F6212',
  officialLinks: [
    { label: 'Jeep España Recambios Originales (Mopar)', url: 'https://www.jeep.es/mopar/recambios-originales', type: 'portal' },
    { label: 'Stellantis Service Box / Mopar', url: 'https://public.servicebox.peugeot.com', type: 'rmi' },
    { label: 'PartsLink24 Jeep / Mopar', url: 'https://www.partslink24.com', type: 'catalog' },
  ],
  models: buildModelsForBrand(
    'jeep',
    'Jeep',
    [
      { code: 'PW7', name: 'Snow White', hex: '#F1EFEA', finish: 'gloss' },
      { code: 'PGU', name: 'Granite Crystal', hex: '#5D6268', finish: 'metallic' },
      { code: 'PGG', name: 'Sarge / Lake Green', hex: '#3D5242', finish: 'gloss' },
      { code: 'PX8', name: 'Volcano Black', hex: '#18191C', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '9818914980', name: 'Filtro de Aceite Avenger e-Hybrid / Stellantis', category: 'Filtros & Aceite', priceEur: 18, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.jeep.es/mopar/recambios-originales', supplierLabel: 'Jeep / Mopar', zoneTag: 'A' },
        { oemCode: '77367640', name: 'Pastillas Freno Delanteras Renegade / Compass OEM', category: 'Frenos', priceEur: 114, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Mopar / PL24', zoneTag: 'B' },
      ],
      ev: [
        { oemCode: '9831674280', name: 'Filtro Habitáculo Jeep Avenger Electric', category: 'Filtros & Aceite', priceEur: 34, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.jeep.es/mopar/recambios-originales', supplierLabel: 'Jeep / Mopar', zoneTag: 'A' },
      ],
    },
    [
      { id: 'jeep-avenger', modelName: 'Avenger (e-Hybrid / 4xe / Electric 54 kWh)', trim: 'Longitude / Altitude / Summit', archetype: 'suv-coupe', dims: [4084, 1776, 1528], engine: '1.2 e-Hybrid 100-136 CV 4xe / EV 156 CV', power: '100 - 156 CV', torque: '205 - 260 Nm', drivetrain: 'FWD / 4xe AWD', badgeText: 'AVNG', glbFile: 'jeep-renegade.glb', trims: ['Longitude', 'Altitude', 'Summit', 'Avenger 4xe'], oilOrCoolantSpec: 'Stellantis FPW9.55535/03 5W-30', tireSizeOem: '215/60 R17 · 215/55 R18', wheelTorqueNm: '110 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '44 L / 54 kWh EV' },
      { id: 'jeep-renegade', modelName: 'Renegade (e-Hybrid 130 / 4xe PHEV)', trim: 'Altitude / Summit / Trailhawk', archetype: 'boxy-suv', dims: [4236, 1805, 1667], engine: '1.5 e-Hybrid 130 CV / 1.3T 4xe 190-240 CV', power: '130 - 240 CV', torque: '240 - 270 Nm', drivetrain: 'FWD / 4xe AWD', badgeText: 'RENG', glbFile: 'jeep-renegade.glb', trims: ['Altitude', 'Summit', 'North Star', 'Trailhawk 4xe'], oilOrCoolantSpec: 'Selenia Digitek 0W-30 (4.3 L)', tireSizeOem: '215/60 R17 · 225/55 R18', wheelTorqueNm: '120 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '48 L / 11.4 kWh PHEV' },
      { id: 'jeep-compass', modelName: 'Compass (e-Hybrid 130 / 4xe PHEV 240)', trim: 'Altitude / Summit / Overland', archetype: 'suv-coupe', dims: [4404, 1874, 1629], engine: '1.5 e-Hybrid 130 CV / 4xe PHEV 190-240 CV', power: '130 - 240 CV', torque: '240 - 270 Nm', drivetrain: 'FWD / 4xe AWD', badgeText: 'COMP', glbFile: 'jeep-compass.glb', trims: ['Altitude', 'North Star', 'Summit', 'Trailhawk 4xe'], oilOrCoolantSpec: 'Selenia Digitek 0W-30 (4.3 L)', tireSizeOem: '225/55 R18 · 235/45 R19', wheelTorqueNm: '120 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '55 L / 11.4 kWh PHEV' },
      { id: 'jeep-wrangler', modelName: 'Wrangler JL (2.0T / 4xe Plug-In 380 CV)', trim: 'Sahara / Rubicon 4x4', archetype: 'boxy-suv', dims: [4882, 1894, 1848], engine: '2.0T 272 CV / 4xe PHEV 380 CV', power: '272 - 380 CV', torque: '400 - 637 Nm', drivetrain: '4x4 Rock-Trac · Bloqueos Tru-Lok', badgeText: 'WRGL', glbFile: 'jeep-wrangler.glb', trims: ['Sahara 4xe', 'Rubicon 4xe'], oilOrCoolantSpec: 'Mopar MS-13340 5W-30 (4.7 L)', tireSizeOem: '255/75 R17 · 255/70 R18 All-Terrain', wheelTorqueNm: '176 Nm', serviceInterval: '12.000 km / 12m', batteryOrTank: '65 L + 17.3 kWh PHEV' },
      { id: 'jeep-grand-cherokee', modelName: 'Grand Cherokee (4xe PHEV 380 CV)', trim: 'Limited / Overland / Summit Reserve', archetype: 'boxy-suv', dims: [4914, 1968, 1799], engine: '2.0T + Dual EV 380 CV · 17.3 kWh', power: '380 CV', torque: '637 Nm', drivetrain: 'Quadra-Drive II 4x4 · Quadra-Lift', badgeText: 'GCHR', glbFile: 'jeep-grand-cherokee.glb', trims: ['Limited 4xe', 'Overland', 'Summit Reserve'], oilOrCoolantSpec: 'Mopar MS-13340 5W-30 (4.7 L)', tireSizeOem: '265/50 R20 · 275/45 R21', wheelTorqueNm: '176 Nm', serviceInterval: '12.000 km / 12m', batteryOrTank: '72 L + 17.3 kWh PHEV' },
    ]
  ),
};

export const MINI_PACK: BrandPack = {
  id: 'mini',
  name: 'MINI (BMW Group)',
  country: 'Oxford, UK · Leipzig, DE',
  tagline: 'Cooper 3p/5p, Cooper Electric, Aceman & Countryman',
  accentColor: '#15803D',
  officialLinks: [
    { label: 'MINI España Recambios Originales', url: 'https://www.mini.es/es_ES/home/services/parts-and-accessories.html', type: 'portal' },
    { label: 'Leebmann24 MINI OEM Shop', url: 'https://www.leebmann24.com/es/es/', type: 'catalog' },
    { label: 'RealOEM MINI Despiece Oficial', url: 'https://www.realoem.com/bmw/es/select', type: 'rmi' },
  ],
  models: buildModelsForBrand(
    'mini',
    'MINI',
    [
      { code: 'C3B', name: 'British Racing Green IV', hex: '#194333', finish: 'metallic' },
      { code: '851', name: 'Chili Red', hex: '#C62828', finish: 'gloss' },
      { code: 'C6A', name: 'Nanuq White', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'A94', name: 'Midnight Black II', hex: '#18191C', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '11 42 8 570 590', name: 'Kit Filtro de Aceite Original MINI B38 / B48', category: 'Filtros & Aceite', priceEur: 24, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.leebmann24.com/es/es/', supplierLabel: 'MINI / BMW OEM', zoneTag: 'A' },
        { oemCode: '34 10 6 884 492', name: 'Pastillas Freno Delanteras MINI Cooper / Countryman', category: 'Frenos', priceEur: 148, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.mini.es/es_ES/home/services/parts-and-accessories.html', supplierLabel: 'MINI Original', zoneTag: 'B' },
      ],
      ev: [
        { oemCode: '64 11 5 A1B 220', name: 'Microfiltro Carbón Activo MINI Cooper SE / Aceman', category: 'Filtros & Aceite', priceEur: 52, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.leebmann24.com/es/es/', supplierLabel: 'MINI / BMW OEM', zoneTag: 'A' },
      ],
    },
    [
      { id: 'mini-cooper', modelName: 'Cooper 3p / 5p / Cabrio (C / S / JCW)', trim: 'Essential / Classic / Favoured / JCW', archetype: 'sport-sedan', dims: [3876, 1744, 1432], engine: '1.5T 156 CV / 2.0T 204-231 CV', power: '156 - 231 CV', torque: '230 - 380 Nm', drivetrain: 'FWD · Steptronic 7v', badgeText: 'COOP', glbFile: 'mini-cooper.glb', trims: ['Cooper C 156 CV', 'Cooper S 204 CV', 'John Cooper Works 231 CV'], oilOrCoolantSpec: 'BMW LL-17 FE+ 0W-20 (4.25 - 5.25 L)', tireSizeOem: '215/45 R17 · 215/40 R18', wheelTorqueNm: '140 Nm', serviceInterval: 'CBS 25.000 km / 24m', batteryOrTank: '44 L' },
      { id: 'mini-cooper-ev', modelName: 'Cooper E / SE 100% Eléctrico (J01)', trim: '40.7 - 54.2 kWh · 184 - 258 CV', archetype: 'ev-sedan', dims: [3858, 1756, 1460], engine: 'Eléctrico 184 - 258 CV (JCW E)', power: '184 - 258 CV', torque: '290 - 350 Nm', drivetrain: 'FWD · EV', badgeText: 'M-EV', glbFile: 'mini-cooper.glb', trims: ['Cooper E 184 CV', 'Cooper SE 218 CV (402 km)', 'JCW Electric 258 CV'], oilOrCoolantSpec: 'Refrigerante EV BMW G48', tireSizeOem: '205/50 R17 · 225/40 R18', wheelTorqueNm: '140 Nm', serviceInterval: '24 meses sin límite km', batteryOrTank: '54.2 kWh · 402 km WLTP' },
      { id: 'mini-aceman', modelName: 'Aceman (E / SE / JCW Eléctrico)', trim: '42.5 - 54.2 kWh · Crossover EV', archetype: 'suv-coupe', dims: [4079, 1754, 1514], engine: 'Eléctrico 184 - 258 CV', power: '184 - 258 CV', torque: '290 - 350 Nm', drivetrain: 'FWD · EV', badgeText: 'ACE', glbFile: 'mini-countryman.glb', trims: ['Aceman E', 'Aceman SE (405 km)', 'Aceman JCW'], oilOrCoolantSpec: 'Refrigerante EV BMW', tireSizeOem: '225/45 R18 · 225/40 R19', wheelTorqueNm: '140 Nm', serviceInterval: '24 meses sin límite km', batteryOrTank: '54.2 kWh' },
      { id: 'mini-countryman', modelName: 'Countryman U25 (C / D / JCW / SE ALL4)', trim: 'Essential / Classic / Favoured / JCW', archetype: 'suv-coupe', dims: [4433, 1843, 1656], engine: '1.5 MHEV 170 CV / 2.0D / JCW 300 / SE EV 313 CV', power: '163 - 313 CV', torque: '280 - 494 Nm', drivetrain: 'FWD / ALL4 AWD', badgeText: 'CTRY', glbFile: 'mini-countryman.glb', trims: ['Countryman C', 'Countryman D', 'JCW ALL4 300 CV', 'SE ALL4 EV'], oilOrCoolantSpec: 'BMW LL-17 FE+ 0W-20 / LL-04', tireSizeOem: '225/55 R18 · 245/45 R19', wheelTorqueNm: '140 Nm', serviceInterval: 'CBS 30.000 km / 24m', batteryOrTank: '54 L / 66.5 kWh EV' },
    ]
  ),
};

export const PORSCHE_PACK: BrandPack = {
  id: 'porsche',
  name: 'Porsche',
  country: 'Stuttgart / Leipzig, DE',
  tagline: 'Macan Electric, Cayenne, Panamera, Taycan, 718 & 911 (992)',
  accentColor: '#B91C1C',
  officialLinks: [
    { label: 'Porsche España Recambios Originales', url: 'https://www.porsche.com/spain/accessoriesandservice/porscheservice/vehicleinformation/genuineparts/', type: 'portal' },
    { label: 'Porsche PET / PartsLink24', url: 'https://www.partslink24.com', type: 'catalog' },
    { label: 'Porsche PPN / Tech Info (RMI)', url: 'https://pcss-tsi.porsche.com', type: 'rmi' },
  ],
  models: buildModelsForBrand(
    'porsche',
    'Porsche',
    [
      { code: '3H', name: 'Crayón (Chalk)', hex: '#D8D6CF', finish: 'gloss' },
      { code: 'G1', name: 'Rojo Guardia (Guards Red)', hex: '#C62828', finish: 'gloss' },
      { code: '1A', name: 'Azul Genciana Metalizado', hex: '#1E3A6D', finish: 'metallic' },
      { code: '2T', name: 'Negro Jet Metalizado', hex: '#18191C', finish: 'metallic' },
      { code: 'U2', name: 'Plata GT Metalizado', hex: '#B9BEC4', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '0PB 115 466', name: 'Filtro de Aceite Original Porsche 992 / Macan / Cayenne', category: 'Filtros & Aceite', priceEur: 38, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Porsche PET OEM', zoneTag: 'A' },
        { oemCode: '9Y0 698 151 AG', name: 'Pastillas Freno Delanteras Porsche 6 Pistones', category: 'Frenos', priceEur: 365, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.porsche.com/spain/accessoriesandservice/porscheservice/vehicleinformation/genuineparts/', supplierLabel: 'Porsche Original', zoneTag: 'B' },
        { oemCode: '992 819 429', name: 'Filtro Habitáculo Carbón Activo Porsche', category: 'Filtros & Aceite', priceEur: 74, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Porsche PET OEM', zoneTag: 'A' },
      ],
      ev: [
        { oemCode: '9J1 819 439 A', name: 'Filtro Habitáculo Taycan / Macan Electric', category: 'Filtros & Aceite', priceEur: 82, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Porsche PET OEM', zoneTag: 'A' },
        { oemCode: '9J1 698 151 M', name: 'Pastillas Freno Delanteras PSCB / Estándar Taycan', category: 'Frenos', priceEur: 410, stockStatus: '24h Central', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Porsche Original', zoneTag: 'B' },
      ],
    },
    [
      { id: 'porsche-macan', modelName: 'Macan / Macan Electric (4 / Turbo)', trim: 'PPE 800V · 100 kWh / 2.0T-2.9 V6', archetype: 'suv-coupe', dims: [4784, 1938, 1622], engine: 'Eléctrico 800V 360 - 639 CV · 100 kWh', power: '360 - 639 CV', torque: '563 - 1.130 Nm', drivetrain: 'RWD / AWD PPE', badgeText: 'MAC', glbFile: 'porsche-macan-kaban.glb', trims: ['Macan RWD', 'Macan 4', 'Macan 4S', 'Macan Turbo 639 CV'], oilOrCoolantSpec: 'Refrigerante EV 800V / Mobil 1 C30 (ICE)', tireSizeOem: '255/55 R20 Del. · 295/45 R20 Tras.', wheelTorqueNm: '160 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '100 kWh · Carga 270 kW' },
      { id: 'porsche-cayenne', modelName: 'Cayenne / Coupé (E-Hybrid / S / Turbo GT)', trim: 'V6 / V8 · E-Hybrid 470-739 CV', archetype: 'suv-coupe', dims: [4930, 1983, 1698], engine: '3.0 V6 E-Hybrid 470 CV / 4.0 V8 500-739 CV', power: '353 - 739 CV', torque: '500 - 950 Nm', drivetrain: 'AWD · Tiptronic S 8v', badgeText: 'CAY', glbFile: 'porsche-cayenne.glb', trims: ['Cayenne', 'E-Hybrid (90 km EV)', 'Cayenne S V8', 'Turbo E-Hybrid'], oilOrCoolantSpec: 'Porsche C40 / Mobil 1 ESP X4 0W-40 (7.6 L)', tireSizeOem: '275/45 R20 Del. · 305/40 R20 Tras.', wheelTorqueNm: '160 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '75 L / 25.9 kWh PHEV' },
      { id: 'porsche-panamera', modelName: 'Panamera III (976 · E-Hybrid / Turbo)', trim: 'V6 / V8 · Porsche Active Ride', archetype: 'sport-sedan', dims: [5052, 1937, 1423], engine: '2.9 V6 E-Hybrid 470-544 CV / 4.0 V8 680-782 CV', power: '353 - 782 CV', torque: '500 - 1.000 Nm', drivetrain: 'RWD / AWD · PDK 8v', badgeText: 'PAN', glbFile: 'porsche-panamera.glb', trims: ['Panamera', '4 E-Hybrid', '4S E-Hybrid', 'Turbo E-Hybrid'], oilOrCoolantSpec: 'Porsche C40 0W-40 (7.5 L)', tireSizeOem: '275/40 R20 Del. · 315/35 R20 Tras.', wheelTorqueNm: '160 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '80 L / 25.9 kWh PHEV' },
      { id: 'porsche-taycan', modelName: 'Taycan II (4S / Turbo / Cross Turismo)', trim: '800V · 105 kWh · 678 km WLTP', archetype: 'ev-sedan', dims: [4963, 1966, 1378], engine: 'Dual EV 800V · 408 - 1.034 CV (Turbo GT)', power: '408 - 1.034 CV', torque: '410 - 1.240 Nm', drivetrain: 'RWD / AWD · 2-Speed', badgeText: 'TAYC', glbFile: 'porsche-taycan.glb', trims: ['Taycan', '4S', 'Turbo / Turbo S', 'Cross / Sport Turismo'], oilOrCoolantSpec: 'Refrigerante HV 800V · Aceite 2-Speed', tireSizeOem: '245/45 R20 Del. · 285/40 R20 Tras.', wheelTorqueNm: '160 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '105 kWh · Carga 320 kW' },
      { id: 'porsche-718', modelName: '718 Cayman / Boxster (S / GTS 4.0 / GT4 RS)', trim: 'Motor Central · Boxer 4 / Flat-6', archetype: 'gt-coupe', dims: [4379, 1801, 1295], engine: '2.0T 300 CV / 4.0 Flat-6 400-500 CV', power: '300 - 500 CV', torque: '380 - 450 Nm', drivetrain: 'RWD · PDK / Manual 6v', badgeText: '718', glbFile: 'porsche-718-cayman.glb', trims: ['Style Edition', 'S', 'GTS 4.0', 'GT4 RS / Spyder RS'], oilOrCoolantSpec: 'Porsche A40 / C40 0W-40 (7.5 L)', tireSizeOem: '235/35 R20 Del. · 265/35 R20 Tras.', wheelTorqueNm: '160 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '54 - 64 L' },
      { id: 'porsche-911', modelName: '911 (992.2 · Carrera / GTS T-Hybrid / GT3)', trim: 'Coupé / Cabrio / Targa / GT3 RS', archetype: 'gt-coupe', dims: [4542, 1852, 1302], engine: '3.0 BiTurbo 394 CV / 3.6 T-Hybrid 541 CV / 4.0 GT3', power: '394 - 650 CV', torque: '450 - 800 Nm', drivetrain: 'RWD / AWD · PDK 8v', badgeText: '911', glbFile: 'porsche-911-carrera.glb', trims: ['Carrera', 'Carrera GTS T-Hybrid', 'Turbo S', 'GT3 / GT3 RS'], oilOrCoolantSpec: 'Porsche C40 / C40 GT 0W-40 (8.3 L)', tireSizeOem: '245/35 R20 Del. · 305/30 R21 Tras.', wheelTorqueNm: '160 Nm (600 Nm Monotuerca GT3)', serviceInterval: '30.000 km / 24m', batteryOrTank: '64 - 84 L' },
    ]
  ),
};
