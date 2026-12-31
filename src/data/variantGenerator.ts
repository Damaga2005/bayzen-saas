import type { CarModelSpec, TrimVariantSpec } from '../types/workshop';

function extractNumbers(text: string): number[] {
  const matches = text.replace(/\./g, '').match(/\d+/g);
  return matches ? matches.map((n) => parseInt(n, 10)) : [];
}

function getTierForIndex(
  trimName: string,
  index: number,
  total: number
): TrimVariantSpec['tier'] {
  if (/gt|gti|rs|vz|xpower|plaid|performance|amg|m50|m60|m70|m3|m4|jcw|raptor|type r|polestar|nismo|5 n|turbo|cyberbeast|4x4|rubicon/i.test(trimName)) {
    return 'Deportivo / Performance';
  }
  if (/luxury|ultra|iconic|tekna|calligraphy|excellence|summit|la prima|takumi|exclusive|premiere|l&k|flagship|aventura|long range|gran autonomía/i.test(trimName)) {
    return 'Alto / Premium';
  }
  if (/comfort|allure|techno|advance|drive|style|selection|maxx|core|plus|expression|altitude|business|life|más|design/i.test(trimName)) {
    return 'Intermedio / Comfort';
  }
  if (index === 0) return 'Acceso / Standard';
  if (index === total - 1 && total >= 3) return 'Alto / Premium';
  return 'Intermedio / Comfort';
}

function getBaseMsrp(model: CarModelSpec): number {
  switch (model.brandId) {
    case 'porsche':
      return /911|panamera|taycan|cayenne/i.test(model.modelName) ? 102000 : 84000;
    case 'mercedes':
      return /clase s|gls|clase g/i.test(model.modelName) ? 112000 : /clase e|glc|vito/i.test(model.modelName) ? 58000 : 38500;
    case 'bmw':
      return /serie 7|x7|m3/i.test(model.modelName) ? 108000 : /serie 5|x5|x6/i.test(model.modelName) ? 64000 : /serie 3|x3|serie 4/i.test(model.modelName) ? 47500 : 36500;
    case 'audi':
      return /r8|a8|q8|q7/i.test(model.modelName) ? 89000 : /a6|a7|q5|q6/i.test(model.modelName) ? 59000 : /a4|a5|q4/i.test(model.modelName) ? 46000 : 31500;
    case 'tesla':
      return /model s|model x|cybertruck|roadster|semi/i.test(model.modelName) ? 94990 : 39990;
    case 'volvo':
      return /xc90|ex90/i.test(model.modelName) ? 81000 : /xc60|v60|s60/i.test(model.modelName) ? 54500 : 37900;
    case 'byd':
      return /han|tang|sealion/i.test(model.modelName) ? 48990 : /seal/i.test(model.modelName) ? 41990 : /dolphin surf/i.test(model.modelName) ? 19990 : 31990;
    case 'dacia':
      return /bigster/i.test(model.modelName) ? 24590 : /duster|jogger/i.test(model.modelName) ? 18990 : 13490;
    case 'mg':
      return /cyberster|marvel/i.test(model.modelName) ? 54990 : /hs/i.test(model.modelName) ? 29990 : /mg4/i.test(model.modelName) ? 26990 : 19990;
    case 'volkswagen':
      return /touareg|id\.7|id\. buzz|multivan/i.test(model.modelName) ? 56000 : /tiguan|passat|id\.4|amarok/i.test(model.modelName) ? 39500 : /golf|id\.3|t-roc/i.test(model.modelName) ? 29500 : 21900;
    case 'toyota':
      return /land cruiser|hilux/i.test(model.modelName) ? 49500 : /rav4|bz4x|camry|prius/i.test(model.modelName) ? 39900 : /corolla|c-hr/i.test(model.modelName) ? 27900 : 21500;
    case 'fiat':
      return /ducato|scudo/i.test(model.modelName) ? 34500 : /600|tipo|doblò/i.test(model.modelName) ? 22900 : 16900;
    default:
      return model.lengthMm > 4750 ? 41500 : model.lengthMm > 4350 ? 31900 : 22900;
  }
}

function getEquipmentForTier(tier: TrimVariantSpec['tier'], isEv: boolean, isPhev: boolean): string[] {
  const baseEv = isEv ? ['Bomba de calor / Preacondicionamiento', 'Carga rápida DC + App remota'] : isPhev ? ['Cable carga Modo 2/3', 'Modos EV / Hybrid / Sport'] : ['Climatizador automático', 'Start&Stop + Control crucero'];
  switch (tier) {
    case 'Acceso / Standard':
      return [...baseEv, 'Faros LED de serie', 'Pantalla táctil + Apple CarPlay / Android Auto', 'Frenada emergencia AEB + Carril'];
    case 'Intermedio / Comfort':
      return [...baseEv, 'Cámara trasera + Sensores 360°', 'Acceso y arranque sin llave', 'Llantas aleación + Cristales tintados', 'Control crucero adaptativo ACC'];
    case 'Alto / Premium':
      return [...baseEv, 'Asientos eléctricos calefactables', 'Faros Matrix LED adaptativos', 'Portón eléctrico manos libres + Techo panorámico', 'Equipo audio Hi-Fi + Head-Up Display'];
    case 'Deportivo / Performance':
      return [...baseEv, 'Suspensión deportiva / adaptativa', 'Frenos sobredimensionados Sport', 'Asientos tipo bucket / piel-alcántara', 'Selector modos Track / Launch Control'];
  }
}

export function buildVariantsForModel(model: CarModelSpec): TrimVariantSpec[] {
  const rawTrims = model.oem.trims.length > 0 ? model.oem.trims : ['Standard', 'Comfort', 'Premium'];
  const powerClean = model.power.replace(/\([^)]*\)/g, '');
  const powerNums = extractNumbers(powerClean).filter((n) => n >= 45 && n <= 1600);
  const minCv = powerNums.length > 0 ? Math.min(...powerNums) : 130;
  const maxCv = powerNums.length > 1 ? Math.max(...powerNums) : Math.round(minCv * 1.25);

  const torqueClean = model.torque.replace(/\([^)]*\)/g, '');
  const torqueNums = extractNumbers(torqueClean).filter((n) => n >= 80 && n <= 2000);
  const minNm = torqueNums.length > 0 ? Math.min(...torqueNums) : 220;
  const maxNm = torqueNums.length > 1 ? Math.max(...torqueNums) : Math.round(minNm * 1.25);

  const basePrice = getBaseMsrp(model);
  const isModelEv =
    /eléctrico|kwh|blade|plaid|cybertruck|ioniq|ex30|ex90|e-208|e-3008|500e|bz4x|(^|[^a-z])ev([^a-z]|$)|(^|[^a-z])id\.\d|(^|[^a-z])eq[^a-z]/i.test(
      `${model.modelName} ${model.engine}`
    ) && !/phev|hybrid|dm-i|e-tech|mhev|tsi|tdi|puretech|ecoboost|multijet|dci|bluehdi|vti/i.test(model.engine);

  return rawTrims.map((trimName, idx) => {
    const ratio = rawTrims.length <= 1 ? 0 : idx / (rawTrims.length - 1);
    const tier = getTierForIndex(trimName, idx, rawTrims.length);
    const isTrimPhev = /phev|plug-in|e-hybrid|ehybrid|4xe|recharge|t6|t8|300e|300de|50e|225e|250e|330e|220ph|300ph|dm-i/i.test(trimName);
    const isTrimEv =
      !isTrimPhev &&
      !/mhev/i.test(trimName) &&
      (isModelEv || /\bev\b|electric|eléctric|kwh|e-\d|ë-|i[457x]/i.test(trimName));

    // Extract explicit CV in trim name if mentioned (e.g. "GTI 265 CV" or "XPower 435 CV")
    const explicitCvMatch = trimName.match(/(\d{2,4})\s*CV/i);
    const explicitCv = explicitCvMatch ? parseInt(explicitCvMatch[1], 10) : Number.NaN;
    const cv =
      Number.isFinite(explicitCv) && explicitCv >= 45 && explicitCv <= 1600
        ? explicitCv
        : Math.round(minCv + (maxCv - minCv) * ratio);
    const kw = Math.round(cv * 0.7355);
    const nm = Math.round(minNm + (maxNm - minNm) * ratio);

    // Realistic 0-100 km/h & Top Speed estimation based on power & archetype
    const weightFactor = model.archetype === 'boxy-suv' ? 1.25 : model.archetype === 'suv-coupe' ? 1.12 : model.archetype === 'supercar' ? 0.8 : 1.0;
    const rawAccel = Math.max(2.3, Math.min(13.8, (1450 / Math.max(60, cv)) * weightFactor));
    const accel0100 = `${rawAccel.toFixed(1)} s`;

    const topSpeedNum = isTrimEv
      ? Math.min(260, Math.max(150, Math.round(145 + cv * 0.16)))
      : Math.min(315, Math.max(165, Math.round(158 + cv * 0.28)));
    const topSpeed = `${topSpeedNum} km/h`;

    let consumptionOrRange = '';
    if (isTrimEv) {
      const kwhMatch = `${trimName} ${model.oem.batteryOrTank}`
        .replace(/(\d),(\d)/g, '$1.$2')
        .match(/(\d{2,3}(?:\.\d)?)\s*kWh/i);
      const kwh = kwhMatch ? parseFloat(kwhMatch[1]) : 64;
      const wltpKm = Math.round(kwh * (tier === 'Deportivo / Performance' ? 5.6 : 6.6));
      consumptionOrRange = `${wltpKm} km WLTP · ${(100 * kwh / Math.max(1, wltpKm)).toFixed(1)} kWh/100`;
    } else if (isTrimPhev) {
      consumptionOrRange = `1.1 - 1.6 L/100 · 80-105 km EV`;
    } else if (/hybrid|hev|e-tech|e:hev/i.test(`${trimName} ${model.engine}`)) {
      consumptionOrRange = `${(4.3 + ratio * 0.9).toFixed(1)} L/100 km WLTP (ECO)`;
    } else if (/tdi|dci|bluehdi|d-4d|crdi|multijet|ecoblue|\bd\b/i.test(`${trimName} ${model.engine}`)) {
      consumptionOrRange = `${(4.9 + ratio * 1.1).toFixed(1)} L/100 km Diésel`;
    } else {
      consumptionOrRange = `${(5.5 + ratio * 1.6).toFixed(1)} L/100 km Gasolina`;
    }

    const wheelBase = model.oem.tireSizeOem.split('·')[0]?.trim() || '17"';
    const wheelUpgrade = model.oem.tireSizeOem.split('·')[1]?.trim() || wheelBase;
    const wheels = idx === 0 ? wheelBase : wheelUpgrade;

    const brakes =
      tier === 'Deportivo / Performance'
        ? 'Discos ventilados perforados Sport / 4-6 pistones'
        : tier === 'Alto / Premium'
        ? 'Discos ventilados ampliados + EPB Auto-Hold'
        : 'Discos ventilados delanteros + ABS / ESP';

    const priceStep =
      tier === 'Deportivo / Performance'
        ? Math.round(basePrice * (0.28 + ratio * 0.14))
        : Math.round(basePrice * (idx * 0.095));
    const priceFromEur = Math.round((basePrice + priceStep) / 100) * 100;

    return {
      id: `${model.id}-v-${idx}`,
      name: trimName,
      tier,
      power: `${cv} CV (${kw} kW)`,
      torque: `${nm} Nm`,
      accel0100,
      topSpeed,
      consumptionOrRange,
      drivetrain: /awd|4x4|4matic|quattro|xdrive|4motion|all4|4drive|4xe|e-4orce/i.test(trimName)
        ? 'Tracción Total AWD / 4x4'
        : model.drivetrain,
      wheels,
      brakes,
      priceFromEur,
      equipment: getEquipmentForTier(tier, isTrimEv, isTrimPhev),
    };
  });
}
