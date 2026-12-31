import type { BrandPack } from '../types/workshop';
import { buildModelsForBrand } from './oemModelBuilder';

export const SEAT_CUPRA_PACK: BrandPack = {
  id: 'seat-cupra',
  name: 'SEAT / CUPRA',
  country: 'Martorell, ES',
  tagline: 'Ibiza, Arona, León, Ateca, Formentor, Born, Tavascan & Terramar',
  accentColor: '#9A5B36',
  officialLinks: [
    { label: 'SEAT España Recambios Originales', url: 'https://www.seat.es/posventa/recambios-originales', type: 'portal' },
    { label: 'CUPRA Oficial Posventa', url: 'https://www.cupraofficial.es/posventa', type: 'portal' },
    { label: 'erWin SEAT / CUPRA (RMI)', url: 'https://erwin.seat.com', type: 'rmi' },
  ],
  models: buildModelsForBrand(
    'seat-cupra',
    'SEAT / CUPRA',
    [
      { code: 'LS7H', name: 'Gris Magnetic Tech', hex: '#5D6268', finish: 'metallic' },
      { code: 'LB9A', name: 'Blanco Nevada', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'LW5B', name: 'Azul Petrol Mate (CUPRA)', hex: '#283F4F', finish: 'matte' },
      { code: 'LR3H', name: 'Rojo Desire', hex: '#B91C1C', finish: 'metallic' },
      { code: 'LC9X', name: 'Negro Midnight', hex: '#18191C', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '04E 115 561 H', name: 'Filtro de Aceite Original 1.0 / 1.5 TSI / eTSI', category: 'Filtros & Aceite', priceEur: 17, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.seat.es/posventa/recambios-originales', supplierLabel: 'SEAT / CUPRA OEM', zoneTag: 'A' },
        { oemCode: '5Q0 698 151 AH', name: 'Pastillas Freno Delanteras MQB León / Formentor', category: 'Frenos', priceEur: 118, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 VAG', zoneTag: 'B' },
        { oemCode: '5Q0 819 653', name: 'Filtro Habitáculo Carbón Activo Martorell', category: 'Filtros & Aceite', priceEur: 32, stockStatus: 'En stock OEM', officialBuyUrl: 'https://erwin.seat.com', supplierLabel: 'SEAT / erWin', zoneTag: 'A' },
      ],
      ev: [
        { oemCode: '1EA 819 669', name: 'Filtro Habitáculo MEB CUPRA Born / Tavascan', category: 'Filtros & Aceite', priceEur: 38, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.cupraofficial.es/posventa', supplierLabel: 'CUPRA Original', zoneTag: 'A' },
        { oemCode: '1EA 698 151 C', name: 'Pastillas Freno Delanteras MEB Born', category: 'Frenos', priceEur: 125, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 VAG', zoneTag: 'B' },
      ],
    },
    [
      { id: 'seat-ibiza', modelName: 'SEAT Ibiza (1.0 / 1.5 TSI)', trim: 'Style / FR · Martorell', archetype: 'sport-sedan', dims: [4059, 1780, 1444], engine: '1.0 TSI 95-115 CV / 1.5 TSI 150 CV', power: '95 - 150 CV', torque: '175 - 250 Nm', drivetrain: 'FWD · DSG 7v / Manual', badgeText: 'IBZ', glbFile: './glb-es/seat-ibiza-iv-lod2.glb', trims: ['Reference', 'Style', 'FR 40 Aniversario'], oilOrCoolantSpec: 'VW 508 00 0W-20 (4.0 L)', tireSizeOem: '195/55 R16 · 215/45 R17', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '40 L' },
      { id: 'seat-arona', modelName: 'SEAT Arona (1.0 / 1.5 TSI)', trim: 'Style / X-Perience / FR', archetype: 'suv-coupe', dims: [4153, 1780, 1537], engine: '1.0 TSI 95-115 CV / 1.5 TSI 150 CV', power: '95 - 150 CV', torque: '175 - 250 Nm', drivetrain: 'FWD · DSG 7v', badgeText: 'ARO', glbFile: './glb-es/seat-arona-lod2.glb', trims: ['Style', 'X-Perience', 'FR'], oilOrCoolantSpec: 'VW 508 00 0W-20 (4.0 L)', tireSizeOem: '205/60 R16 · 215/45 R18', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '40 L' },
      { id: 'seat-leon', modelName: 'SEAT / CUPRA León (eTSI / TDI / e-HYBRID)', trim: 'Style / FR / CUPRA VZ 300-333 CV', archetype: 'sport-sedan', dims: [4398, 1799, 1442], engine: '1.5 eTSI 150 CV / 2.0 TDI / e-HYBRID 204-272 CV', power: '115 - 333 CV', torque: '250 - 420 Nm', drivetrain: 'FWD / 4Drive · DSG', badgeText: 'LEON', glbFile: './glb-es/seat-leon-iii-lod2.glb', trims: ['SEAT Style/FR', 'CUPRA 1.5 eTSI', 'CUPRA VZ e-HYBRID', 'Sportstourer'], oilOrCoolantSpec: 'VW 508 00 / 507 00 (4.3 L)', tireSizeOem: '225/45 R17 · 235/35 R19', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '50 L / 19.7 kWh PHEV' },
      { id: 'seat-ateca', modelName: 'SEAT / CUPRA Ateca (TSI / TDI / VZ)', trim: 'Style / FR / CUPRA 300 CV', archetype: 'suv-coupe', dims: [4381, 1841, 1615], engine: '1.5 TSI 150 CV / 2.0 TDI 150 / 2.0 TSI 300 CV', power: '115 - 300 CV', torque: '250 - 400 Nm', drivetrain: 'FWD / 4Drive · DSG', badgeText: 'ATEC', glbFile: './glb-es/seat-ateca-lod2.glb', trims: ['Style', 'X-Perience', 'FR', 'CUPRA Ateca VZ'], oilOrCoolantSpec: 'VW 508 00 / 507 00', tireSizeOem: '215/55 R17 · 245/40 R19', wheelTorqueNm: '140 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '50 - 55 L' },
      { id: 'cupra-formentor', modelName: 'CUPRA Formentor (eTSI / TDI / e-HYBRID / VZ5)', trim: 'Base / VZ 265-333 CV · Martorell', archetype: 'suv-coupe', dims: [4451, 1839, 1520], engine: '1.5 eTSI 150 CV / e-HYBRID 204-272 CV / VZ 333 CV', power: '150 - 333 CV', torque: '250 - 420 Nm', drivetrain: 'FWD / 4Drive Torque Splitter', badgeText: 'FORM', glbFile: 'volkswagen-tiguan.glb', trims: ['1.5 eTSI 150', '2.0 TDI 150', 'e-HYBRID 204/272', 'VZ 333 CV'], oilOrCoolantSpec: 'VW 508 00 0W-20 (4.3 L)', tireSizeOem: '245/45 R18 · 245/40 R19', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '50 L / 19.7 kWh PHEV' },
      { id: 'cupra-born', modelName: 'CUPRA Born (e-Boost / VZ 326 CV)', trim: '58 - 79 kWh · MEB', archetype: 'ev-sedan', dims: [4322, 1809, 1540], engine: 'Eléctrico 204 - 326 CV', power: '204 - 326 CV', torque: '310 - 545 Nm', drivetrain: 'RWD · MEB', badgeText: 'BORN', glbFile: 'vw-golf.glb', trims: ['204 CV 58 kWh', 'e-Boost 231 CV 77 kWh', 'Born VZ 326 CV'], oilOrCoolantSpec: 'Refrigerante G12evo', tireSizeOem: '215/55 R18 · 235/40 R20', wheelTorqueNm: '120 Nm', serviceInterval: '24 meses sin límite km', batteryOrTank: '79 kWh · 590 km WLTP' },
      { id: 'cupra-terramar', modelName: 'CUPRA Terramar (eTSI / e-HYBRID 272)', trim: 'Base / VZ / America’s Cup', archetype: 'suv-coupe', dims: [4519, 1863, 1584], engine: '1.5 eTSI 150 CV / e-HYBRID 204-272 CV / 2.0 TSI 265', power: '150 - 272 CV', torque: '250 - 400 Nm', drivetrain: 'FWD / 4Drive · DSG', badgeText: 'TERR', glbFile: 'volkswagen-tiguan.glb', trims: ['1.5 eTSI', 'e-HYBRID 204/272 (110 km EV)', 'VZ 265 CV'], oilOrCoolantSpec: 'VW 508 00 0W-20', tireSizeOem: '235/55 R18 · 255/40 R20', wheelTorqueNm: '140 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '55 L / 19.7 kWh PHEV' },
      { id: 'cupra-tavascan', modelName: 'CUPRA Tavascan (Endurance / VZ AWD)', trim: '77 kWh · 286 - 340 CV', archetype: 'suv-coupe', dims: [4644, 1861, 1597], engine: 'Eléctrico 286 CV RWD / 340 CV AWD', power: '286 - 340 CV', torque: '545 - 679 Nm', drivetrain: 'RWD / AWD MEB', badgeText: 'TAV', glbFile: 'audi-e-tron.glb', trims: ['Endurance 286 CV (568 km)', 'VZ AWD 340 CV'], oilOrCoolantSpec: 'Refrigerante G12evo', tireSizeOem: '235/55 R19 · 255/40 R21', wheelTorqueNm: '120 Nm', serviceInterval: '24 meses sin límite km', batteryOrTank: '77 kWh · Carga 135 kW' },
    ]
  ),
};

export const DACIA_PACK: BrandPack = {
  id: 'dacia',
  name: 'Dacia',
  country: 'Mioveni, RO · Grupo Renault',
  tagline: 'Sandero Stepway GLP, Duster, Jogger, Bigster & Spring',
  accentColor: '#3F6212',
  officialLinks: [
    { label: 'Dacia España Recambios Originales', url: 'https://www.dacia.es/mantenimiento/recambios-originales.html', type: 'portal' },
    { label: 'PartsLink24 Dacia / Renault', url: 'https://www.partslink24.com', type: 'catalog' },
    { label: 'Renault New Dialogys (RMI)', url: 'https://newdialogys.renault.com', type: 'rmi' },
  ],
  models: buildModelsForBrand(
    'dacia',
    'Dacia',
    [
      { code: 'KQA', name: 'Verde Liquen', hex: '#4F5D4E', finish: 'gloss' },
      { code: '369', name: 'Blanco Glaciar', hex: '#F1EFEA', finish: 'gloss' },
      { code: 'KNA', name: 'Gris Pizarra', hex: '#63686E', finish: 'metallic' },
      { code: 'CNG', name: 'Sandstone (Arena)', hex: '#A89F91', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '152095084R', name: 'Filtro de Aceite Original Dacia 1.0 ECO-G / TCe', category: 'Filtros & Aceite', priceEur: 14, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.dacia.es/mantenimiento/recambios-originales.html', supplierLabel: 'Dacia / Renault OEM', zoneTag: 'A' },
        { oemCode: '169194462R', name: 'Filtro Fase Gaseosa GLP Original ECO-G 100', category: 'Filtros & Aceite', priceEur: 32, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Dacia GLP OEM', zoneTag: 'A' },
        { oemCode: '410608481R', name: 'Pastillas Freno Delanteras CMF-B Sandero / Jogger', category: 'Frenos', priceEur: 74, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Dacia / Renault OEM', zoneTag: 'B' },
      ],
      ev: [
        { oemCode: '272771122R', name: 'Filtro Habitáculo Dacia Spring EV', category: 'Filtros & Aceite', priceEur: 26, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.dacia.es/mantenimiento/recambios-originales.html', supplierLabel: 'Dacia Original', zoneTag: 'A' },
        { oemCode: '410602190R', name: 'Pastillas Freno Delanteras Spring Electric', category: 'Frenos', priceEur: 66, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Dacia Original', zoneTag: 'B' },
      ],
    },
    [
      { id: 'dacia-sandero', modelName: 'Sandero / Stepway (1.0 ECO-G GLP)', trim: 'Essential / Expression / Extreme', archetype: 'sport-sedan', dims: [4099, 1848, 1535], engine: '1.0 TCe 90 / 1.0 ECO-G 100 GLP (Líder ventas ES)', power: '90 - 110 CV', torque: '160 - 200 Nm', drivetrain: 'FWD · Manual / CVT', badgeText: 'SAND', glbFile: './glb-es/dacia-sandero-ii-stepway-lod2.glb', trims: ['Essential', 'Expression', 'Stepway Extreme ECO-G'], oilOrCoolantSpec: 'Renault RN17 5W-30 (4.1 L)', tireSizeOem: '195/55 R16 · 205/60 R16 (Stepway)', wheelTorqueNm: '105 Nm', serviceInterval: '30.000 km / 12m (Filtro GLP cada 30k)', batteryOrTank: '50 L Gasolina + 40 L GLP' },
      { id: 'dacia-duster', modelName: 'Duster III (ECO-G / TCe 130 4x4 / Hybrid 140)', trim: 'Essential / Expression / Extreme / Journey', archetype: 'suv-coupe', dims: [4343, 1813, 1656], engine: '1.0 ECO-G 100 / 1.2 MHEV 130 4x4 / 1.6 Hybrid 140', power: '100 - 140 CV', torque: '170 - 230 Nm', drivetrain: 'FWD / 4x4 · Multimodo', badgeText: 'DUST', glbFile: 'https://media.githubusercontent.com/media/Persival-GmbH/asam-openx-assets/main/models/vehicles/dacia_duster_2010/dacia_duster_2010.glb', trims: ['Essential', 'Expression', 'Extreme 4x4', 'Journey Hybrid 140'], oilOrCoolantSpec: 'Renault RN17 FE 0W-20 (4.3 L)', tireSizeOem: '215/65 R17 · 215/60 R18', wheelTorqueNm: '110 Nm', serviceInterval: '30.000 km / 12m', batteryOrTank: '50 L + 50 L GLP / 1.2 kWh HEV' },
      { id: 'dacia-jogger', modelName: 'Jogger (5 ó 7 Plazas · ECO-G / Hybrid 140)', trim: 'Essential / Expression / Extreme', archetype: 'wagon', dims: [4547, 1784, 1632], engine: '1.0 ECO-G 100 GLP / 1.6 Hybrid 140 CV', power: '100 - 140 CV', torque: '170 - 205 Nm', drivetrain: 'FWD · Manual 6v / Multimodo', badgeText: 'JOGG', glbFile: 'renault-scenic.glb', trims: ['Essential 5p', 'Expression 7p', 'Extreme Hybrid 140'], oilOrCoolantSpec: 'Renault RN17 5W-30 / FE 0W-20', tireSizeOem: '205/60 R16', wheelTorqueNm: '105 Nm', serviceInterval: '30.000 km / 12m', batteryOrTank: '50 L + 40 L GLP' },
      { id: 'dacia-bigster', modelName: 'Bigster (Hybrid 155 / TCe 140 / 4x4)', trim: 'Essential / Expression / Extreme / Journey', archetype: 'suv-coupe', dims: [4570, 1813, 1711], engine: '1.8 Hybrid 155 CV / 1.2 MHEV 140 GLP', power: '130 - 155 CV', torque: '205 - 230 Nm', drivetrain: 'FWD / 4x4', badgeText: 'BIGS', glbFile: 'renault-duster.glb', trims: ['Expression', 'Extreme 4x4', 'Journey Hybrid 155'], oilOrCoolantSpec: 'Renault RN17 FE 0W-20', tireSizeOem: '215/65 R17 · 205/55 R19', wheelTorqueNm: '110 Nm', serviceInterval: '30.000 km / 12m', batteryOrTank: '50 L + 1.4 kWh HEV' },
      { id: 'dacia-spring', modelName: 'Spring Electric (45 / 65 CV · 26.8 kWh)', trim: 'Expression / Extreme · Urbano EV', archetype: 'ev-sedan', dims: [3701, 1583, 1519], engine: 'Eléctrico 45 - 65 CV · 26.8 kWh', power: '45 - 65 CV', torque: '113 - 125 Nm', drivetrain: 'FWD · V2L', badgeText: 'SPR', glbFile: 'renault-kwid.glb', trims: ['Expression 45/65', 'Extreme 65 CV'], oilOrCoolantSpec: 'Líquido frenos DOT 4 (Refrigeración aire batería)', tireSizeOem: '165/65 R15', wheelTorqueNm: '105 Nm', serviceInterval: '30.000 km / 12m', batteryOrTank: '26.8 kWh · 225 km WLTP' },
    ]
  ),
};

export const CITROEN_PACK: BrandPack = {
  id: 'citroen',
  name: 'Citroën',
  country: 'Poissy, FR · Vigo/Madrid, ES',
  tagline: 'C3 / ë-C3, C3 Aircross, C4 / C4 X, C5 Aircross, Berlingo, Jumpy & Jumper',
  accentColor: '#B91C1C',
  officialLinks: [
    { label: 'Citroën España Recambios Originales', url: 'https://www.citroen.es/mantenimiento/recambios-originales.html', type: 'portal' },
    { label: 'Stellantis Service Box Oficial', url: 'https://public.servicebox.peugeot.com', type: 'rmi' },
    { label: 'PartsLink24 Citroën', url: 'https://www.partslink24.com', type: 'catalog' },
  ],
  models: buildModelsForBrand(
    'citroen',
    'Citroën',
    [
      { code: 'EWP', name: 'Blanco Banquise', hex: '#F1EFEA', finish: 'gloss' },
      { code: 'M0F4', name: 'Gris Mercury', hex: '#7A7F85', finish: 'metallic' },
      { code: 'M06L', name: 'Azul Monte Carlo', hex: '#285F9E', finish: 'metallic' },
      { code: 'M04P', name: 'Rojo Elixir', hex: '#B91C1C', finish: 'metallic' },
      { code: 'M09V', name: 'Negro Perla Nera', hex: '#18191C', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '9818914980', name: 'Filtro de Aceite Original Stellantis 1.2 / 1.5 BlueHDi', category: 'Filtros & Aceite', priceEur: 18, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.citroen.es/mantenimiento/recambios-originales.html', supplierLabel: 'Citroën / Stellantis', zoneTag: 'A' },
        { oemCode: '1647868380', name: 'Kit Correa Distribución Reforzada 1.2 PureTech', category: 'Distribución & Motor', priceEur: 285, stockStatus: 'En stock OEM', officialBuyUrl: 'https://public.servicebox.peugeot.com', supplierLabel: 'Service Box OEM', zoneTag: 'B' },
        { oemCode: '1617265380', name: 'Pastillas Freno Delanteras Citroën CMP / EMP2', category: 'Frenos', priceEur: 88, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 PSA', zoneTag: 'B' },
      ],
      ev: [
        { oemCode: '9831674280', name: 'Filtro Habitáculo Carbón Activo ë-C3 / ë-C4', category: 'Filtros & Aceite', priceEur: 34, stockStatus: 'En stock OEM', officialBuyUrl: 'https://public.servicebox.peugeot.com', supplierLabel: 'Service Box OEM', zoneTag: 'A' },
        { oemCode: '1682245580', name: 'Discos Freno Delanteros ë-C4 OEM', category: 'Frenos', priceEur: 185, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Citroën Original', zoneTag: 'B' },
      ],
      van: [
        { oemCode: '1638159880', name: 'Kit Árboles Levas + Cadena 8mm 1.5 BlueHDi Berlingo', category: 'Distribución & Motor', priceEur: 690, stockStatus: 'En stock OEM', officialBuyUrl: 'https://public.servicebox.peugeot.com', supplierLabel: 'Citroën Pro OEM', zoneTag: 'C' },
        { oemCode: '77367090', name: 'Pastillas Freno Delanteras Jumper 35 Heavy', category: 'Frenos', priceEur: 146, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Citroën Pro OEM', zoneTag: 'B' },
      ],
    },
    [
      { id: 'citroen-c3', modelName: 'C3 / ë-C3 (Smart Car · Hybrid / 44 kWh)', trim: 'You / Plus / Max', archetype: 'sport-sedan', dims: [4015, 1755, 1577], engine: '1.2 Turbo 100 / Hybrid 100 / ë-C3 113 CV LFP', power: '100 - 113 CV', torque: '205 Nm', drivetrain: 'FWD · Suspensión PHC', badgeText: 'C3', glbFile: 'https://raw.githubusercontent.com/cadusr/obd-car-models/main/models/citroen-c3.glb', trims: ['You', 'Plus', 'Max Hybrid 100', 'ë-C3 44 kWh LFP'], oilOrCoolantSpec: 'Stellantis FPW9.55535/03 5W-30 (Cadena)', tireSizeOem: '205/55 R16 · 205/50 R17', wheelTorqueNm: '105 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '44 L / 44 kWh LFP' },
      { id: 'citroen-c3-aircross', modelName: 'C3 Aircross (5 ó 7 Plazas · Hybrid / EV)', trim: 'You / Plus / Max', archetype: 'suv-coupe', dims: [4395, 1795, 1660], engine: '1.2 Hybrid 136 CV / EV 113 CV 44 kWh', power: '100 - 136 CV', torque: '205 - 230 Nm', drivetrain: 'FWD · e-DCS6', badgeText: 'C3A', glbFile: 'citroen-aircross.glb', trims: ['You 5p', 'Plus 7p', 'Max Hybrid 136', 'ë-C3 Aircross'], oilOrCoolantSpec: 'Stellantis FPW9.55535/03 5W-30', tireSizeOem: '215/60 R17', wheelTorqueNm: '110 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '44 L / 44 kWh LFP' },
      { id: 'citroen-c4', modelName: 'C4 / C4 X (Hybrid 136 / ë-C4 · Villaverde)', trim: 'You / Plus / Max · Fábrica Madrid', archetype: 'sport-sedan', dims: [4360, 1800, 1525], engine: '1.2 Hybrid 100-136 CV / ë-C4 136-156 CV', power: '100 - 156 CV', torque: '230 - 260 Nm', drivetrain: 'FWD · Suspensión Advanced Comfort', badgeText: 'C4', glbFile: 'citroen-c4.glb', trims: ['You', 'Plus', 'Max Hybrid 136', 'ë-C4 54 kWh'], oilOrCoolantSpec: 'Stellantis FPW9.55535/03 5W-30', tireSizeOem: '195/60 R18', wheelTorqueNm: '110 Nm', serviceInterval: '25.000 km / 12m', batteryOrTank: '50 L / 54 kWh EV' },
      { id: 'citroen-c5-aircross', modelName: 'C5 Aircross (Hybrid 136 / PHEV 225)', trim: 'You / Plus / Max', archetype: 'suv-coupe', dims: [4500, 1840, 1689], engine: '1.2 Hybrid 136 CV / 1.5 BlueHDi 130 / PHEV 225', power: '130 - 225 CV', torque: '230 - 360 Nm', drivetrain: 'FWD · EAT8 / e-DCS6', badgeText: 'C5A', glbFile: 'peugeot-3008.glb', trims: ['You', 'Plus', 'Max PHEV 225'], oilOrCoolantSpec: 'Stellantis FPW9.55535/03 5W-30', tireSizeOem: '225/55 R18 · 205/55 R19', wheelTorqueNm: '115 Nm', serviceInterval: '25.000 km / 12m', batteryOrTank: '53 L / 14.2 kWh PHEV' },
      { id: 'citroen-berlingo', modelName: 'Berlingo (1.5 BlueHDi / ë-Berlingo · Vigo)', trim: 'Furgón M / XL · Multispace', archetype: 'boxy-suv', dims: [4403, 1848, 1840], engine: '1.5 BlueHDi 100-130 CV / EV 50 kWh LFP', power: '100 - 136 CV', torque: '250 - 300 Nm', drivetrain: 'FWD · Manual 6v / EAT8', badgeText: 'BERL', glbFile: './glb-es/citroen-berlingo-lod2.glb', trims: ['Furgón M', 'Furgón XL', 'Multispace Plus', 'ë-Berlingo'], oilOrCoolantSpec: 'Stellantis FPW9.55535/03 5W-30', tireSizeOem: '205/60 R16 XL', wheelTorqueNm: '110 Nm', serviceInterval: '25.000 km / 12m', batteryOrTank: '50 L / 50 kWh LFP' },
      { id: 'citroen-jumpy', modelName: 'Jumpy / SpaceTourer (2.0 BlueHDi / EV)', trim: 'M / XL · 9 Plazas', archetype: 'boxy-suv', dims: [4959, 1920, 1895], engine: '2.0 BlueHDi 145-180 CV / EV 75 kWh', power: '136 - 180 CV', torque: '340 - 400 Nm', drivetrain: 'FWD · Manual / EAT8', badgeText: 'JUMP', glbFile: 'citroen-van.glb', trims: ['Jumpy M', 'Jumpy XL', 'SpaceTourer 9p', 'ë-Jumpy 75 kWh'], oilOrCoolantSpec: 'Stellantis B71 2312 0W-30 (6.1 L)', tireSizeOem: '215/65 R16C', wheelTorqueNm: '125 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '69 L / 75 kWh EV' },
      { id: 'citroen-jumper', modelName: 'Jumper (2.2 BlueHDi 140-180 / ë-Jumper)', trim: 'L2H2 / L3H2 / L4H3', archetype: 'boxy-suv', dims: [5998, 2050, 2524], engine: '2.2 MultiJet3 140-180 CV / EV 110 kWh', power: '140 - 270 CV', torque: '380 - 450 Nm', drivetrain: 'FWD · Manual / AT8', badgeText: 'JPR', glbFile: './glb-es/citroen-jumper-camper-lod2.glb', trims: ['35 Light L2H2', '35 Heavy L3H2', 'ë-Jumper 110 kWh'], oilOrCoolantSpec: '0W-30 ACEA C2 (6.3 L)', tireSizeOem: '215/70 R15C · 225/75 R16C', wheelTorqueNm: '180 Nm', serviceInterval: '48.000 km / 24m', batteryOrTank: '90 L / 110 kWh EV' },
    ]
  ),
};

export const SKODA_PACK: BrandPack = {
  id: 'skoda',
  name: 'Škoda',
  country: 'Mladá Boleslav, CZ · VAG',
  tagline: 'Fabia, Kamiq, Scala, Octavia, Karoq, Kodiaq, Superb, Enyaq & Elroq',
  accentColor: '#15803D',
  officialLinks: [
    { label: 'Škoda España Recambios Originales', url: 'https://www.skoda.es/posventa/recambios-originales', type: 'portal' },
    { label: 'erWin Škoda (Manuales Oficiales)', url: 'https://erwin.skoda-auto.cz', type: 'rmi' },
    { label: 'PartsLink24 Škoda', url: 'https://www.partslink24.com', type: 'catalog' },
  ],
  models: buildModelsForBrand(
    'skoda',
    'Škoda',
    [
      { code: 'LF7A', name: 'Gris Grafito Metalizado', hex: '#5D6268', finish: 'metallic' },
      { code: 'LF9E', name: 'Blanco Luna Metalizado', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'LF5W', name: 'Azul Race Metalizado', hex: '#1B5E99', finish: 'metallic' },
      { code: 'LF9R', name: 'Negro Mágico Efecto Perla', hex: '#18191C', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '04E 115 561 H', name: 'Filtro de Aceite Original Škoda 1.0 / 1.5 TSI', category: 'Filtros & Aceite', priceEur: 17, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.skoda.es/posventa/recambios-originales', supplierLabel: 'Škoda Original', zoneTag: 'A' },
        { oemCode: '5Q0 698 151 AH', name: 'Pastillas Freno Delanteras Octavia / Karoq / Superb', category: 'Frenos', priceEur: 116, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 Škoda', zoneTag: 'B' },
        { oemCode: '04L 115 562', name: 'Cartucho Filtro Aceite 2.0 TDI Škoda', category: 'Filtros & Aceite', priceEur: 19, stockStatus: 'En stock OEM', officialBuyUrl: 'https://erwin.skoda-auto.cz', supplierLabel: 'Škoda / erWin', zoneTag: 'A' },
      ],
      ev: [
        { oemCode: '1EA 819 669', name: 'Filtro Habitáculo MEB Enyaq / Elroq', category: 'Filtros & Aceite', priceEur: 38, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.skoda.es/posventa/recambios-originales', supplierLabel: 'Škoda Original', zoneTag: 'A' },
        { oemCode: '1EA 698 151 C', name: 'Pastillas Freno Delanteras Enyaq iV', category: 'Frenos', priceEur: 128, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 Škoda', zoneTag: 'B' },
      ],
    },
    [
      { id: 'skoda-fabia', modelName: 'Fabia (1.0 MPI / 1.0 TSI / Monte Carlo)', trim: 'Essence / Selection / Monte Carlo', archetype: 'sport-sedan', dims: [4108, 1780, 1459], engine: '1.0 TSI 95-115 CV / 1.5 TSI 150 CV', power: '80 - 150 CV', torque: '175 - 250 Nm', drivetrain: 'FWD · DSG 7v / Manual', badgeText: 'FAB', glbFile: 'vw-polo.glb', trims: ['Essence', 'Selection', 'Design', 'Monte Carlo'], oilOrCoolantSpec: 'VW 508 00 0W-20 (4.0 L)', tireSizeOem: '195/55 R16 · 215/45 R17', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '40 - 50 L' },
      { id: 'skoda-kamiq-scala', modelName: 'Kamiq / Scala (1.0 / 1.5 TSI)', trim: 'Essence / Selection / Monte Carlo', archetype: 'suv-coupe', dims: [4241, 1793, 1553], engine: '1.0 TSI 95-115 CV / 1.5 TSI 150 CV', power: '95 - 150 CV', torque: '175 - 250 Nm', drivetrain: 'FWD · DSG 7v', badgeText: 'KAM', glbFile: 'vw-tcross.glb', trims: ['Kamiq Selection/MC', 'Scala Selection/MC'], oilOrCoolantSpec: 'VW 508 00 0W-20 (4.0 L)', tireSizeOem: '205/60 R16 · 215/45 R18', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '50 L' },
      { id: 'skoda-octavia', modelName: 'Octavia / Combi (1.5 TSI / 2.0 TDI / RS)', trim: 'Selection / Sportline / RS 265 CV', archetype: 'sport-sedan', dims: [4698, 1829, 1470], engine: '1.5 m-HEV 115-150 CV / 2.0 TDI 115-150 CV', power: '115 - 265 CV', torque: '250 - 370 Nm', drivetrain: 'FWD · DSG 7v', badgeText: 'OCT', glbFile: './glb-es/skoda-octavia-iv-lod2.glb', trims: ['Selection', 'Combi Taxi/Flota', 'Sportline', 'RS 265 CV'], oilOrCoolantSpec: 'VW 508 00 / 507 00', tireSizeOem: '205/55 R17 · 225/45 R18', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '45 - 50 L' },
      { id: 'skoda-karoq', modelName: 'Karoq (1.5 TSI / 2.0 TDI 4x4)', trim: 'Selection / Sportline', archetype: 'suv-coupe', dims: [4390, 1841, 1603], engine: '1.5 TSI 150 CV / 2.0 TDI 115-150 CV', power: '115 - 150 CV', torque: '250 - 360 Nm', drivetrain: 'FWD / 4x4 · DSG', badgeText: 'KAR', glbFile: 'skoda-karoq.glb', trims: ['Selection', 'Design', 'Sportline 4x4'], oilOrCoolantSpec: 'VW 508 00 / 507 00', tireSizeOem: '215/55 R17 · 225/50 R18', wheelTorqueNm: '140 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '50 - 55 L' },
      { id: 'skoda-kodiaq', modelName: 'Kodiaq II (2.0 TDI / iV PHEV · 7 Plazas)', trim: 'Selection / Sportline / RS', archetype: 'boxy-suv', dims: [4758, 1864, 1659], engine: '1.5 m-HEV / 2.0 TDI 150-193 CV / PHEV 204 CV', power: '150 - 265 CV', torque: '360 - 400 Nm', drivetrain: 'FWD / 4x4 · DSG', badgeText: 'KOD', glbFile: 'volkswagen-tiguan.glb', trims: ['Selection 5/7p', 'Sportline 4x4', 'iV PHEV (100 km EV)'], oilOrCoolantSpec: 'VW 507 00 / 508 00', tireSizeOem: '235/55 R18 · 235/50 R19', wheelTorqueNm: '140 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '58 L / 25.7 kWh PHEV' },
      { id: 'skoda-superb', modelName: 'Superb IV (Berlina & Combi · TDI / PHEV)', trim: 'Selection / L&K / Sportline', archetype: 'wagon', dims: [4912, 1849, 1481], engine: '2.0 TDI 150-193 CV / 1.5 iV PHEV 204 CV', power: '150 - 265 CV', torque: '360 - 400 Nm', drivetrain: 'FWD / 4x4 · DSG', badgeText: 'SUP', glbFile: 'skoda-superb.glb', trims: ['Selection', 'Laurin & Klement', 'Combi iV PHEV'], oilOrCoolantSpec: 'VW 507 00 / 508 00', tireSizeOem: '215/55 R17 · 235/45 R18', wheelTorqueNm: '120 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '66 L / 25.7 kWh PHEV' },
      { id: 'skoda-enyaq-elroq', modelName: 'Enyaq / Elroq (60 / 85 / RS AWD)', trim: '55 - 82 kWh · MEB', archetype: 'suv-coupe', dims: [4649, 1879, 1616], engine: 'Eléctrico 170 - 340 CV', power: '170 - 340 CV', torque: '310 - 545 Nm', drivetrain: 'RWD / 4x4 MEB', badgeText: 'ENYQ', glbFile: 'skoda-karoq.glb', trims: ['Elroq 50/85', 'Enyaq 85 (580 km)', 'Enyaq Coupé RS'], oilOrCoolantSpec: 'Refrigerante G12evo', tireSizeOem: '235/55 R19 · 255/45 R20', wheelTorqueNm: '120 Nm', serviceInterval: '24 meses sin límite km', batteryOrTank: '82 kWh · Carga 175 kW' },
    ]
  ),
};

export const NISSAN_PACK: BrandPack = {
  id: 'nissan',
  name: 'Nissan',
  country: 'Yokohama, JP · Sunderland, UK',
  tagline: 'Juke, Qashqai e-POWER, X-Trail e-4ORCE, Ariya, Leaf & Townstar',
  accentColor: '#C3002F',
  officialLinks: [
    { label: 'Nissan España Recambios Originales', url: 'https://www.nissan.es/propietarios/recambios-originales.html', type: 'portal' },
    { label: 'PartsLink24 Nissan', url: 'https://www.partslink24.com', type: 'catalog' },
    { label: 'Nissan Tech Info Europe (RMI)', url: 'https://www.nissan-techinfo.com', type: 'rmi' },
  ],
  models: buildModelsForBrand(
    'nissan',
    'Nissan',
    [
      { code: 'QAB', name: 'Blanco Perlado', hex: '#F1EFEA', finish: 'metallic' },
      { code: 'KBY', name: 'Gris Cerámico', hex: '#7A7F85', finish: 'gloss' },
      { code: 'NBF', name: 'Rojo Fuji', hex: '#B91C1C', finish: 'metallic' },
      { code: 'Z11', name: 'Negro Metalizado', hex: '#18191C', finish: 'metallic' },
    ],
    {
      ice: [
        { oemCode: '15208-00Q1K', name: 'Filtro de Aceite Original Nissan 1.3 MHEV / e-POWER', category: 'Filtros & Aceite', priceEur: 17, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.nissan.es/propietarios/recambios-originales.html', supplierLabel: 'Nissan Original', zoneTag: 'A' },
        { oemCode: 'D1060-6UA0A', name: 'Pastillas Freno Delanteras Qashqai J12 / X-Trail T33', category: 'Frenos', priceEur: 106, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'PartsLink24 Nissan', zoneTag: 'B' },
        { oemCode: '27277-6UA0A', name: 'Filtro Habitáculo Carbón Activo J12', category: 'Filtros & Aceite', priceEur: 34, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.nissan-techinfo.com', supplierLabel: 'Nissan RMI', zoneTag: 'A' },
      ],
      ev: [
        { oemCode: '27277-5MP0A', name: 'Filtro Habitáculo Nissan Ariya / Leaf', category: 'Filtros & Aceite', priceEur: 38, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.nissan.es/propietarios/recambios-originales.html', supplierLabel: 'Nissan Original', zoneTag: 'A' },
        { oemCode: 'D1060-5MP0A', name: 'Pastillas Freno Delanteras Ariya EV', category: 'Frenos', priceEur: 118, stockStatus: 'En stock OEM', officialBuyUrl: 'https://www.partslink24.com', supplierLabel: 'Nissan Original', zoneTag: 'B' },
      ],
    },
    [
      { id: 'nissan-juke', modelName: 'Juke (1.0 DIG-T / Hybrid 143 CV)', trim: 'Acenta / N-Connecta / N-Sport / Tekna', archetype: 'suv-coupe', dims: [4210, 1800, 1595], engine: '1.0 DIG-T 114 CV / 1.6 Hybrid 143 CV', power: '114 - 143 CV', torque: '200 - 205 Nm', drivetrain: 'FWD · DCT / Multimodo', badgeText: 'JUKE', glbFile: 'nissan-march.glb', trims: ['Acenta', 'N-Connecta', 'N-Sport', 'Tekna Hybrid'], oilOrCoolantSpec: '0W-20 API SP / RN17 (4.1 L)', tireSizeOem: '215/60 R17 · 225/45 R19', wheelTorqueNm: '113 Nm', serviceInterval: '20.000 km / 12m', batteryOrTank: '46 L + 1.2 kWh HEV' },
      { id: 'nissan-qashqai', modelName: 'Qashqai J12 (1.3 MHEV / e-POWER 190 CV)', trim: 'Acenta / N-Connecta / N-Design / Tekna+', archetype: 'suv-coupe', dims: [4425, 1835, 1625], engine: '1.3 DIG-T MHEV 140-158 CV / e-POWER 190 CV', power: '140 - 190 CV', torque: '260 - 330 Nm', drivetrain: 'FWD / 4x4 · Tracción Eléctrica e-POWER', badgeText: 'QASH', glbFile: 'nissan-x-trail.glb', trims: ['Acenta', 'N-Connecta', 'N-Design', 'Tekna+ e-POWER'], oilOrCoolantSpec: 'Nissan 0W-20 API SP (4.6 L · e-POWER 3-cil VC-Turbo)', tireSizeOem: '235/55 R18 · 235/45 R20', wheelTorqueNm: '113 Nm', serviceInterval: '15.000 km (e-POWER) / 20.000 km', batteryOrTank: '55 L + 2.1 kWh e-POWER' },
      { id: 'nissan-xtrail', modelName: 'X-Trail T33 (e-POWER / e-4ORCE 7 Plazas)', trim: 'Acenta / N-Connecta / Tekna', archetype: 'boxy-suv', dims: [4680, 1840, 1725], engine: '1.5 VC-Turbo e-POWER 204 - 213 CV', power: '163 - 213 CV', torque: '330 - 525 Nm', drivetrain: 'FWD / e-4ORCE AWD', badgeText: 'XTRL', glbFile: 'nissan-x-trail.glb', trims: ['N-Connecta 5/7p', 'Tekna e-4ORCE AWD'], oilOrCoolantSpec: 'Nissan 0W-20 API SP (4.6 L)', tireSizeOem: '235/60 R18 · 235/55 R19', wheelTorqueNm: '113 Nm', serviceInterval: '15.000 km / 12m', batteryOrTank: '55 L' },
      { id: 'nissan-ariya', modelName: 'Ariya (63 - 87 kWh · e-4ORCE / NISMO)', trim: 'Advance / Evolve / NISMO 435 CV', archetype: 'suv-coupe', dims: [4595, 1850, 1660], engine: 'Eléctrico 218 - 435 CV · 87 kWh', power: '218 - 435 CV', torque: '300 - 600 Nm', drivetrain: 'FWD / e-4ORCE AWD', badgeText: 'ARIY', glbFile: 'nissan-terra.glb', trims: ['Advance 63 kWh', 'Evolve 87 kWh (536 km)', 'Ariya NISMO'], oilOrCoolantSpec: 'Refrigerante EV Nissan Blue', tireSizeOem: '235/55 R19 · 255/45 R20', wheelTorqueNm: '113 Nm', serviceInterval: '30.000 km / 12m', batteryOrTank: '87 kWh · Carga AC 22 kW' },
      { id: 'nissan-leaf', modelName: 'Leaf (40 / 59 kWh e+)', trim: 'Acenta / N-Connecta / Tekna', archetype: 'ev-sedan', dims: [4490, 1788, 1540], engine: 'Eléctrico 150 - 217 CV', power: '150 - 217 CV', torque: '320 - 340 Nm', drivetrain: 'FWD · e-Pedal', badgeText: 'LEAF', glbFile: 'nissan-tiida.glb', trims: ['40 kWh Acenta', '59 kWh e+ Tekna'], oilOrCoolantSpec: 'Líquido frenos DOT 4 · Aceite reductora ATF Matic-S', tireSizeOem: '215/50 R17', wheelTorqueNm: '113 Nm', serviceInterval: '30.000 km / 12m', batteryOrTank: '40 / 59 kWh · CHAdeMO' },
      { id: 'nissan-townstar', modelName: 'Townstar / Navara (Combi / EV / Pick-up)', trim: 'Furgón L1/L2 · EV 45 kWh', archetype: 'boxy-suv', dims: [4486, 1860, 1838], engine: '1.3 DIG-T 130 CV / EV 122 CV', power: '122 - 130 CV', torque: '240 - 245 Nm', drivetrain: 'FWD · Manual / EV', badgeText: 'TOWN', glbFile: 'nissan-frontier.glb', trims: ['Townstar Van', 'Townstar EV 45 kWh', 'Townstar Combi'], oilOrCoolantSpec: 'RN17 5W-30 (5.4 L)', tireSizeOem: '205/60 R16', wheelTorqueNm: '110 Nm', serviceInterval: '30.000 km / 24m', batteryOrTank: '54 L / 45 kWh EV' },
    ]
  ),
};
