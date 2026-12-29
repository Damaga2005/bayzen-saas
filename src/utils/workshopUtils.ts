import type {
  CarModelSpec,
  LineItem,
  VehicleJob,
  WorkshopSettings,
} from '../types/workshop';

export const DEFAULT_WORKSHOP_SETTINGS: WorkshopSettings = {
  shopName: 'Bayzen Performance & Detailing Hub',
  nif: 'B-88492014',
  address: 'Av. de la Industria 42, Alcobendas · Madrid',
  phone: '+34 910 884 200',
  hourlyRateEur: 78,
  vatPct: 21,
  themeMode: 'darkstar',
};

const WMI_MAP: Record<string, string> = {
  WVW: 'Volkswagen AG (Alemania)',
  WV1: 'Volkswagen Comerciales',
  WAU: 'Audi AG (Alemania)',
  WBA: 'BMW AG (Alemania)',
  WBS: 'BMW M GmbH',
  W1K: 'Mercedes-Benz AG',
  WDB: 'Mercedes-Benz AG',
  WP0: 'Porsche AG (Stuttgart)',
  WP1: 'Porsche SUV (Leipzig)',
  '5YJ': 'Tesla Inc. (Fremont)',
  LRW: 'Tesla Shanghái',
  XP7: 'Tesla Gigafactory Berlín',
  LGX: 'BYD Auto Co. (Shenzhen)',
  LC0: 'BYD Auto EV',
  LSJ: 'SAIC / MG Motor',
  VSS: 'SEAT / CUPRA (Martorell)',
  VF1: 'Renault SAS (Francia)',
  VF3: 'Peugeot (Stellantis)',
  VF7: 'Citroën (Stellantis)',
  VXK: 'Opel / Stellantis',
  W0L: 'Opel Automobile GmbH',
  TMB: 'Škoda Auto (Rep. Checa)',
  UU1: 'Dacia (Mioveni)',
  JTD: 'Toyota Motor Corp.',
  SB1: 'Toyota Motor Europe',
  KMH: 'Hyundai Motor Co.',
  TMA: 'Hyundai Europa',
  KNA: 'Kia Corporation',
  U5Y: 'Kia Eslovaquia',
  WF0: 'Ford-Werke Europa',
  YV1: 'Volvo Car Corp. (Suecia)',
  ZFA: 'Fiat / Stellantis Italia',
  SJN: 'Nissan Motor UK',
  JHM: 'Honda Motor Co.',
  JMZ: 'Mazda Motor Corp.',
  '1C4': 'Jeep / Stellantis',
  WMW: 'MINI (BMW Group)',
};

export function decodeVin(vinRaw: string): { valid: boolean; manufacturer: string } {
  const vin = vinRaw.trim().toUpperCase();
  if (vin.length < 3) return { valid: false, manufacturer: 'Introduce 17 caracteres' };
  const wmi = vin.slice(0, 3);
  const valid = /^[A-HJ-NPR-Z0-9]{17}$/.test(vin);
  const manufacturer = WMI_MAP[wmi] ?? (valid ? 'Fabricante verificado (ISO 3779)' : 'Formato VIN incompleto');
  return { valid, manufacturer };
}

export function getItvStatus(nextItvDate?: string): { label: string; severity: 'ok' | 'warn' | 'critical' } {
  if (!nextItvDate) return { label: 'Sin fecha ITV', severity: 'warn' };
  const target = new Date(nextItvDate).getTime();
  const now = Date.now();
  const days = Math.round((target - now) / (1000 * 60 * 60 * 24));
  if (Number.isNaN(days)) return { label: 'Fecha inválida', severity: 'warn' };
  if (days < 0) return { label: `ITV Caducada (${Math.abs(days)}d)`, severity: 'critical' };
  if (days <= 45) return { label: `ITV vence en ${days}d`, severity: 'warn' };
  return { label: `ITV Vigente (${nextItvDate})`, severity: 'ok' };
}

export function computeVehicleHealthScore(job: VehicleJob): number {
  let score = 100;
  const activeDtcs = (job.dtcCodes ?? []).filter((d) => !d.cleared);
  score -= activeDtcs.length * 12;

  if (job.tiresMm) {
    const minTire = Math.min(job.tiresMm.fl, job.tiresMm.fr, job.tiresMm.rl, job.tiresMm.rr);
    if (minTire < 1.6) score -= 22;
    else if (minTire < 3.0) score -= 10;
  }
  if (job.brakesMm) {
    const minBrake = Math.min(job.brakesMm.frontMm, job.brakesMm.rearMm);
    if (minBrake < 3.0) score -= 18;
    else if (minBrake < 5.0) score -= 8;
  }
  job.dvi.forEach((d) => {
    if (d.severity === 'critical') score -= 12;
    else if (d.severity === 'warn') score -= 5;
  });
  return Math.max(15, Math.min(100, Math.round(score)));
}

export function computeOrderFinancials(job: VehicleJob, vatPct = 21) {
  const subtotal = job.items.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);
  const discountPct = job.discountPct ?? 0;
  const discountEur = subtotal * (discountPct / 100);
  const baseImponible = Math.max(0, subtotal - discountEur);
  const ivaEur = baseImponible * (vatPct / 100);
  const totalConIva = baseImponible + ivaEur;
  const partsCostEst = job.items
    .filter((i) => i.category === 'Piezas')
    .reduce((sum, i) => sum + i.qty * i.unitPrice * 0.58, 0);
  const netProfitEst = Math.max(0, baseImponible - partsCostEst);
  const marginPct = baseImponible > 0 ? Math.round((netProfitEst / baseImponible) * 100) : 0;

  return {
    subtotal,
    discountPct,
    discountEur,
    baseImponible,
    ivaEur,
    totalConIva,
    netProfitEst,
    marginPct,
  };
}

export function buildWhatsAppLink(job: VehicleJob, model: CarModelSpec, vatPct = 21): string {
  const phone = job.client.phone.replace(/[^\d]/g, '');
  const fin = computeOrderFinancials(job, vatPct);
  const text = `Hola ${job.client.name}, te escribimos de Bayzen Taller sobre tu ${model.brandName} ${model.modelName} (${job.plate} · ${job.otNumber}). Estado actual: ${job.bay} (${job.etd}). Total estimado IVA incl.: ${fin.totalConIva.toFixed(2)} €. Puedes ver fotos y aprobar extras en tu portal en vivo.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function exportOrdersToCsv(jobs: VehicleJob[], getModel: (id: string) => CarModelSpec, vatPct = 21) {
  const headers = ['OT', 'Matricula', 'Marca', 'Modelo', 'Box', 'Estado', 'Cliente', 'Km', 'Base_EUR', 'IVA_EUR', 'Total_IVA_EUR', 'Pago'];
  const rows = jobs.map((j) => {
    const m = getModel(j.modelId);
    const fin = computeOrderFinancials(j, vatPct);
    return [
      j.otNumber,
      j.plate,
      m.brandName,
      m.modelName,
      j.bay,
      j.status,
      j.client.name,
      j.km,
      fin.baseImponible.toFixed(2),
      fin.ivaEur.toFixed(2),
      fin.totalConIva.toFixed(2),
      j.paymentStatus ?? 'Pendiente',
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bayzen-ordenes-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printOrderPdf(job: VehicleJob, model: CarModelSpec, settings: WorkshopSettings) {
  const fin = computeOrderFinancials(job, settings.vatPct);
  const win = window.open('', '_blank', 'width=900,height=900');
  if (!win) return;
  const rowsHtml = job.items
    .map(
      (it) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e5e5e5;font-family:monospace;">${it.sku}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e5e5;">${it.name}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e5e5;text-align:center;">${it.qty}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e5e5;text-align:right;">${it.unitPrice.toFixed(2)} €</td>
        <td style="padding:8px;border-bottom:1px solid #e5e5e5;text-align:right;font-weight:600;">${(it.qty * it.unitPrice).toFixed(2)} €</td>
      </tr>`
    )
    .join('');

  win.document.write(`<!doctype html>
  <html lang="es"><head><meta charset="utf-8"><title>${job.otNumber} - ${job.plate}</title>
  <style>body{font-family:Inter,Arial,sans-serif;color:#111;padding:32px;max-width:820px;margin:0 auto;}h1{margin:0;font-size:22px;}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px;}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px;background:#f7f7f7;padding:14px;border-radius:10px;font-size:12px;}.totals{margin-top:18px;margin-left:auto;width:280px;font-size:13px;}.totals div{display:flex;justify-content:space-between;padding:4px 0;}.sig{margin-top:28px;border-top:1px dashed #999;padding-top:12px;display:flex;justify-content:space-between;font-size:11px;color:#555;}</style>
  </head><body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:12px;">
    <div><h1>${settings.shopName}</h1><div style="font-size:12px;color:#555;margin-top:4px;">NIF: ${settings.nif} · ${settings.address} · ${settings.phone}</div></div>
    <div style="text-align:right;"><div style="font-size:18px;font-weight:800;">${job.otNumber}</div><div style="font-size:11px;color:#666;">Resguardo: ${job.techSheet?.depositReceiptCode ?? job.sealCode}</div></div>
  </div>
  <div class="grid">
    <div><strong>Vehículo:</strong> ${model.brandName} ${model.modelName}<br/><strong>Matrícula:</strong> ${job.plate} · <strong>Km:</strong> ${job.km.toLocaleString('es-ES')} km<br/><strong>VIN:</strong> ${job.techSheet?.vin ?? '—'} · <strong>Par OEM:</strong> ${model.oem.wheelTorqueNm}</div>
    <div><strong>Cliente:</strong> ${job.client.name}<br/><strong>NIF/CIF:</strong> ${job.techSheet?.nifCif ?? '—'} · <strong>Tel:</strong> ${job.client.phone}<br/><strong>Box:</strong> ${job.bay} · <strong>Entrega:</strong> ${job.etd}</div>
  </div>
  <table>
    <thead><tr style="background:#111;color:#fff;"><th style="padding:8px;text-align:left;">Ref. OEM</th><th style="padding:8px;text-align:left;">Concepto</th><th style="padding:8px;">Ud.</th><th style="padding:8px;text-align:right;">Precio</th><th style="padding:8px;text-align:right;">Importe</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="totals">
    <div><span>Base imponible:</span><strong>${fin.baseImponible.toFixed(2)} €</strong></div>
    ${fin.discountPct > 0 ? `<div><span>Descuento (${fin.discountPct}%):</span><span>-${fin.discountEur.toFixed(2)} €</span></div>` : ''}
    <div><span>IVA (${settings.vatPct}%):</span><strong>${fin.ivaEur.toFixed(2)} €</strong></div>
    <div style="border-top:2px solid #111;font-size:16px;padding-top:8px;"><span>TOTAL:</span><strong>${fin.totalConIva.toFixed(2)} €</strong></div>
  </div>
  <div class="sig">
    <div>Firma conformidad cliente / Resguardo de depósito:${job.techSheet?.signatureDataUrl ? `<br/><img src="${job.techSheet.signatureDataUrl}" style="height:48px;margin-top:6px;"/>` : '<br/><br/>_______________________'}</div>
    <div style="text-align:right;">Garantía legal de reparación 3 meses / 2.000 km.<br/>Recambios originales OEM 2 años.</div>
  </div>
  <script>window.onload=()=>window.print();</script>
  </body></html>`);
  win.document.close();
}

export const SERVICE_PACK_TEMPLATES: {
  id: string;
  name: string;
  items: Omit<LineItem, 'id'>[];
}[] = [
  {
    id: 'pack-rev',
    name: 'Pack Revisión Oficial (Aceite + 3 Filtros)',
    items: [
      { sku: 'OIL-OEM-5L', name: 'Aceite Sintético Especificación Fabricante (5L)', category: 'Piezas', qty: 1, unitPrice: 82, zoneTag: 'A', partStatus: 'Recibida' },
      { sku: 'FLT-PACK-3', name: 'Kit Filtros Aceite + Aire + Habitáculo Carbón', category: 'Piezas', qty: 1, unitPrice: 74, zoneTag: 'A', partStatus: 'Recibida' },
      { sku: 'MO-REV-01', name: 'Mano de obra Revisión + Reset Servicio OBD', category: 'Mano de obra', qty: 1, unitPrice: 78, zoneTag: 'A' },
    ],
  },
  {
    id: 'pack-frenos',
    name: 'Pack Frenos Delanteros (Discos + Pastillas + Purgado)',
    items: [
      { sku: 'BRK-KIT-F', name: 'Kit 2 Discos Ventilados + Pastillas OEM Delanteras', category: 'Piezas', qty: 1, unitPrice: 295, zoneTag: 'B', partStatus: 'Pedida OEM' },
      { sku: 'BRK-DOT4', name: 'Sustitución y purgado Líquido Frenos DOT 4 LV', category: 'Mano de obra', qty: 1, unitPrice: 68, zoneTag: 'B' },
    ],
  },
  {
    id: 'pack-ev',
    name: 'Pack Mantenimiento EV / Híbrido (SoH + HEPA + Pinzas)',
    items: [
      { sku: 'EV-SOH-CERT', name: 'Test Certificado Salud Batería HV (SoH + Celdas)', category: 'Mano de obra', qty: 1, unitPrice: 95, zoneTag: 'A' },
      { sku: 'EV-BRK-LUB', name: 'Limpieza y lubricación guías pinzas freno EV', category: 'Mano de obra', qty: 1, unitPrice: 65, zoneTag: 'B' },
      { sku: 'EV-FLT-PM25', name: 'Filtro Habitáculo Antipartículas PM2.5 / HEPA', category: 'Piezas', qty: 1, unitPrice: 48, zoneTag: 'A', partStatus: 'Recibida' },
    ],
  },
  {
    id: 'pack-det',
    name: 'Pack Detailing + Pulido 2 Pasos + Cerámico 9H',
    items: [
      { sku: 'DET-COR-2P', name: 'Descontaminado + Corrección Pintura 2 Pasos', category: 'Detailing', qty: 1, unitPrice: 490, zoneTag: 'A' },
      { sku: 'DET-CER-9H', name: 'Recubrimiento Cerámico 9H Carrocería + Llantas', category: 'Detailing', qty: 1, unitPrice: 360, zoneTag: 'C' },
    ],
  },
];

export const COMMON_DTC_PRESETS = [
  { code: 'P0300', module: 'Motor ECM', description: 'Fallo de encendido múltiple/aleatorio detectado', severity: 'critical' as const },
  { code: 'P0420', module: 'Escape / CAT', description: 'Eficiencia del catalizador por debajo del umbral', severity: 'warn' as const },
  { code: 'P20EE', module: 'SCR / AdBlue', description: 'Eficiencia catalizador NOx SCR por debajo del límite', severity: 'warn' as const },
  { code: 'C1201', module: 'ABS / ESP', description: 'Sensor velocidad rueda delantera derecha señal irregular', severity: 'critical' as const },
  { code: 'P0A80', module: 'Batería HV', description: 'Desequilibrio de módulo de batería de alta tensión', severity: 'critical' as const },
  { code: 'U0100', module: 'CAN Gateway', description: 'Pérdida comunicación temporal con módulo ECM/PCM', severity: 'warn' as const },
];

export const IMPROVEMENTS_100_GROUPS = [
  {
    group: '1. Motor 3D Fotorrealista & Modelos HD (1–10)',
    items: [
      'Modelos .GLB HD de mayor poligonaje (S-Class 11MB, RS5 10MB, GT3 RS, GR Yaris)',
      'Estudio fotográfico procedural con softboxes LED en PMREMGenerator',
      'Sombra de contacto AO realista bajo chasis y neumáticos',
      'Mejora PBR automática (clearcoat, envMapIntensity, exposición fílmica)',
      'Iluminación 3 puntos + foco inferior de inspección bajo elevador',
      'Animación suave lerp del elevador hidráulico',
      'Enfoque automático de cámara 3D al hacer clic en un pin de daño',
      'Elevador hidráulico 3D realista con tacos de goma y pórtico',
      '3 presets de luz de cabina (Luz Día 5600K, Swirls 6500K, Showroom 3800K)',
      'Pausa automática WebGL en pestaña oculta + reset rápido cámara',
    ],
  },
  {
    group: '2. Gestión Real de Taller & Persistencia (11–20)',
    items: [
      'Persistencia real automática en localStorage',
      'Restauración 1-clic de datos de demostración en Ajustes',
      'Cronómetro real de mano de obra Play/Pausa por box',
      'Tarifa €/hora configurable por taller',
      'Desglose fiscal español (Base imponible, Descuento %, IVA 21%, Total)',
      'Impresión/Exportación PDF profesional de Orden y Presupuesto',
      'Exportación real de todas las órdenes a CSV/Excel',
      'Búsqueda global instantánea (Ctrl+K) por matrícula, VIN, cliente u OT',
      'Cambio rápido de estado de OT desde el box',
      'Reasignación en vivo de Box y Técnico sin recrear OT',
    ],
  },
  {
    group: '3. Recepción Legal y Ficha Técnica (21–30)',
    items: [
      'Validador VIN 17 caracteres + decodificador automático fabricante WMI',
      'Formateo y validación de matrícula en recepción',
      'Firma digital real dibujable en <canvas> por el cliente',
      'Semáforo automático de vigencia ITV (Vigente / Próxima / Caducada)',
      'Checklist inventario recepción (2ª llave, antirrobo, V16, documentación)',
      'Registro de testigos activos en cuadro vinculados al DVI',
      'Resguardo de Depósito automático RD-2026-XXXX',
      'Indicador de coche de sustitución asignado',
      'Edición de ficha técnica y notas dentro del box',
      'Bitácora cronológica de auditoría de eventos de la OT',
    ],
  },
  {
    group: '4. Diagnosis OBD-II, DVI y Seguridad HV/EV (31–40)',
    items: [
      'Registro y borrado de códigos DTC OBD-II (P0300, P0420, P0A80...)',
      'Medidor interactivo de dibujo de neumáticos (4 ruedas en mm)',
      'Medidor interactivo de desgaste de pastillas de freno (Del/Tras mm)',
      'Lectura de salud de batería 12V y HV (SoH %)',
      'Protocolo de seguridad Alta Tensión (MSD, guantes clase 0, zona balizada)',
      'Checklist de líquidos y niveles técnicos',
      'Verificación de par de apriete OEM exacto por modelo (Nm)',
      'Registro de espesor de laca en micrómetros (µm) por panel',
      'Conversión 1-clic de hallazgo en línea de presupuesto extra',
      'Índice global de Salud del Vehículo (0–100 pts) en tiempo real',
    ],
  },
  {
    group: '5. Catálogo OEM, Recambios y Packs (41–50)',
    items: [
      'Cálculo automático de margen neto en recambios (€ y %)',
      '26 marcas de taller y 221 modelos con 107 .GLB exactos',
      'Filtro de recambios por disponibilidad y categoría',
      'Seguimiento de estado por pieza (Pendiente → Pedida → Recibida → Montada)',
      'Alerta visual de piezas pendientes en el box',
      '4 Packs de Mantenimiento 1-clic (Revisión, Frenos, EV 30k, Detailing)',
      'Comparador de variantes Standard / Comfort / Premium / Sport',
      'Selector de variantes sincronizado entre Boxes, OEM y Estudio 3D',
      'Enlaces directos a portales oficiales OEM (PartsLink24, Tesla EPC, Service Box...)',
      'Garantía legal de recambios y mano de obra impresa en PDF',
    ],
  },
  {
    group: '6. Expediente Visual, Fotos Reales y Facturas (51–60)',
    items: [
      'Subida múltiple de fotos reales de piezas dañadas/nuevas',
      'Selector de categoría por foto y pie de foto editable',
      'Control de visibilidad por foto (Portal Cliente vs Interno)',
      'Lightbox de inspección fotográfica a pantalla completa',
      'Subida de facturas PDF / Albaranes / ITV con suma de costes',
      'Enlace directo de apertura/descarga de documentos adjuntos',
      'Botón "Guardar Captura 3D en Expediente" 1-clic desde el visor',
      'Pines de daño 3D con posicionamiento raycast y edición',
      'Contador de fotos y facturas en tiempo real',
      'Resguardo imprimible con firma digital incrustada',
    ],
  },
  {
    group: '7. Comunicación y Portal del Cliente WhatsApp (61–70)',
    items: [
      'Botón directo Abrir WhatsApp (wa.me) con mensaje personalizado',
      'Copia 1-clic de enlace del Portal Cliente al portapapeles',
      'Aprobación en 1 clic de extras desde el Portal Cliente',
      'Botón Rechazar extra (registro legal de declinación)',
      'Galería de fotos reales compartidas en vivo con el cliente',
      'Progreso visual por fases y ETD en el Portal Cliente',
      'Desglose fiscal con IVA visible para el cliente',
      'Valoración de satisfacción del cliente (1–5 estrellas)',
      'Etiqueta de cliente VIP prioritario',
      'Control de servicio Valet (dirección y km)',
    ],
  },
  {
    group: '8. Rentabilidad, KPIs y Control Financiero (71–80)',
    items: [
      'Panel financiero en vivo: Base imponible, IVA y Beneficio estimado',
      'Eficiencia de taller (horas facturadas vs reales)',
      'Desglose de ingresos por categoría (Piezas, Mano de obra, Detailing)',
      'Tasa de conversión y € extra generados por DVI',
      'Control de estado de pago por OT (Pendiente / Señal / TPV / Transferencia)',
      'Mapa de planta interactivo de ocupación de 6 boxes',
      'Carga de trabajo por técnico especialista',
      'Filtro por estado y exportación CSV en Órdenes',
      'Reapertura y edición directa de cualquier orden',
      'Ticket medio del taller calculado en vivo',
    ],
  },
  {
    group: '9. Agenda de Boxes y Planificación (81–90)',
    items: [
      'Alta rápida de nuevas citas en la Agenda diaria',
      'Conversión 1-clic de cita de Agenda a Entrada en Box',
      'Filtro de agenda por Box y Técnico',
      'Indicador de boxes libres en mapa de planta',
      'Cambio de estado de citas en vivo',
      'Selector multi-sede funcional (Madrid / Barcelona / Valencia)',
      'Recordatorio de intervalo oficial OEM por modelo',
      'Control visual de ETD y alertas de entrega',
      'Notas rápidas persistentes del Jefe de Taller por vehículo',
      'Centro de Notificaciones desplegable en la campana superior',
    ],
  },
  {
    group: '10. Experiencia Darkstar Pro, Atajos y Calidad (91–100)',
    items: [
      'Atajos de teclado reales (Ctrl+K buscar, Esc cerrar modales)',
      'Alternador en vivo Darkstar Black / Alabaster Light',
      'Estudio 3D dedicado con modificador de pintura, llantas y elevador',
      'Modal de Configuración del Taller (NIF, dirección, €/h, IVA %)',
      'Indicador de calidad 3D (3D Exacto vs Silueta a escala)',
      'Panel interactivo de auditoría de las 100 mejoras activas',
      'Confirmación inteligente al liberar box con checks pendientes',
      'Copia 1-clic de matrícula y VIN en cabecera',
      'Importador propio de archivos .GLB / .GLTF locales',
      'Cero errores de consola y build optimizado con Draco + Meshopt',
    ],
  },
];
