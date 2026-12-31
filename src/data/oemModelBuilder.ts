import type {
  BrandPackId,
  CarBodyArchetype,
  CarModelSpec,
  OemPaintOption,
  OemSparePart,
  PaintFinish,
} from '../types/workshop';

export const CARROS_CDN = 'https://raw.githubusercontent.com/pedrosoandre/carros/main/assets';

export interface CompactModelDef {
  id: string;
  modelName: string;
  trim: string;
  year?: number;
  archetype: CarBodyArchetype;
  dims: [number, number, number]; // length, width, height mm
  engine: string;
  power: string;
  torque: string;
  drivetrain: string;
  badgeText: string;
  glbFile: string;
  trims: string[];
  oilOrCoolantSpec: string;
  tireSizeOem: string;
  wheelTorqueNm: string;
  serviceInterval: string;
  batteryOrTank: string;
  defaultColor?: string;
  defaultFinish?: PaintFinish;
  extraParts?: OemSparePart[];
}

export function buildModelsForBrand(
  brandId: BrandPackId,
  brandName: string,
  defaultPaints: OemPaintOption[],
  basePartsByType: {
    ice: OemSparePart[];
    ev: OemSparePart[];
    van?: OemSparePart[];
  },
  defs: CompactModelDef[]
): CarModelSpec[] {
  return defs.map((d) => {
    const isEv =
      /eléctrico|kwh|blade|plaid|cybertruck|ioniq|ex30|ex90|e-208|e-3008|500e|bz4x|(^|[^a-z])ev([^a-z]|$)|(^|[^a-z])id\.\d|(^|[^a-z])eq[^a-z]/i.test(
        `${d.modelName} ${d.engine}`
      ) && !/phev|hybrid|dm-i|e-tech|mhev|tsi|tdi|puretech|ecoboost|multiJet|dci|bluehdi|vti/i.test(d.engine);

    const isVan = d.archetype === 'boxy-suv' && /furgón|van|cargo|sprinter|ducato|transporter|master|kangoo|partner|boxer|expert|transit|caddy|vito|citan|doblò|scudo|proace|staria|movano|vivaro|combo/i.test(
      `${d.modelName} ${d.trim}`
    );

    const baseParts = isVan && basePartsByType.van
      ? basePartsByType.van
      : isEv
      ? basePartsByType.ev
      : basePartsByType.ice;

    const mergedParts = [...(d.extraParts ?? []), ...baseParts].filter(
      (part, idx, arr) => arr.findIndex((p) => p.oemCode === part.oemCode) === idx
    );

    const paint0 =
      defaultPaints[0] ?? { code: 'OEM', name: 'Blanco Perla', hex: '#F1EFEA', finish: 'gloss' as PaintFinish };
    const glbUrl =
      d.glbFile.startsWith('http') || d.glbFile.startsWith('./')
        ? d.glbFile
        : `${CARROS_CDN}/${d.glbFile}`;
    return {
      id: d.id,
      brandId,
      brandName,
      modelName: d.modelName,
      trim: d.trim,
      year: d.year ?? 2025,
      archetype: d.archetype,
      lengthMm: d.dims[0],
      widthMm: d.dims[1],
      heightMm: d.dims[2],
      engine: d.engine,
      power: d.power,
      torque: d.torque,
      drivetrain: d.drivetrain,
      defaultColor: d.defaultColor ?? paint0.hex,
      defaultFinish: d.defaultFinish ?? paint0.finish,
      defaultWheelStyle: isEv ? 'turbine' : 'sport5',
      defaultWheelColor: '#1E1F22',
      defaultCaliperColor: '#4B4F56',
      defaultSpoiler: 'none',
      badgeText: d.badgeText,
      glbUrl,
      hasExactGlb: d.glbFile.startsWith('http') || d.glbFile.startsWith('./') ? true : undefined,
      oem: {
        trims: d.trims,
        oilOrCoolantSpec: d.oilOrCoolantSpec,
        tireSizeOem: d.tireSizeOem,
        wheelTorqueNm: d.wheelTorqueNm,
        serviceInterval: d.serviceInterval,
        batteryOrTank: d.batteryOrTank,
        oemPaints: defaultPaints,
        spareParts: mergedParts,
      },
    };
  });
}
