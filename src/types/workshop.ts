export type BrandPackId = string;

export type CarBodyArchetype =
  | 'gt-coupe'
  | 'sport-sedan'
  | 'supercar'
  | 'suv-coupe'
  | 'boxy-suv'
  | 'wagon'
  | 'ev-sedan'
  | 'cybertruck';

export type PaintFinish = 'gloss' | 'satin' | 'matte' | 'metallic' | 'chrome';
export type WheelStyle = 'sport5' | 'mesh' | 'turbine' | 'forged';
export type SpoilerType = 'none' | 'ducktail' | 'gt-wing';
export type BayEnvironment = 'workshop' | 'detailing-studio' | 'showroom';
export type CameraPreset = 'exterior34' | 'front' | 'side' | 'rear' | 'top' | 'chassis';

export interface OemPaintOption {
  code: string;
  name: string;
  hex: string;
  finish: PaintFinish;
}

export interface OemSparePart {
  oemCode: string;
  name: string;
  category: 'Frenos' | 'Filtros & Aceite' | 'Suspensión' | 'Carrocería & Óptica' | 'Batería & EV' | 'Distribución & Motor';
  priceEur: number;
  stockStatus: 'En stock OEM' | '24h Central' | '48h Fábrica';
  officialBuyUrl: string;
  supplierLabel: string;
  zoneTag: 'A' | 'B' | 'C';
}

export interface TrimVariantSpec {
  id: string;
  name: string;
  tier: 'Acceso / Standard' | 'Intermedio / Comfort' | 'Alto / Premium' | 'Deportivo / Performance';
  power: string;
  torque: string;
  accel0100: string;
  topSpeed: string;
  consumptionOrRange: string;
  drivetrain: string;
  wheels: string;
  brakes: string;
  priceFromEur: number;
  equipment: string[];
}

export interface OemFactorySpecs {
  trims: string[];
  variants?: TrimVariantSpec[];
  oilOrCoolantSpec: string;
  tireSizeOem: string;
  wheelTorqueNm: string;
  serviceInterval: string;
  batteryOrTank: string;
  oemPaints: OemPaintOption[];
  spareParts: OemSparePart[];
}

export interface OfficialBrandLink {
  label: string;
  url: string;
  type: 'portal' | 'catalog' | 'rmi';
}

export interface CarModelSpec {
  id: string;
  brandId: BrandPackId;
  brandName: string;
  modelName: string;
  trim: string;
  year: number;
  archetype: CarBodyArchetype;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  engine: string;
  power: string;
  torque: string;
  drivetrain: string;
  defaultColor: string;
  defaultFinish: PaintFinish;
  defaultWheelStyle: WheelStyle;
  defaultWheelColor: string;
  defaultCaliperColor: string;
  defaultSpoiler: SpoilerType;
  badgeText: string;
  glbUrl: string;
  hasExactGlb?: boolean;
  fileSizeMb?: string;
  oem: OemFactorySpecs;
}

export interface BrandPack {
  id: BrandPackId;
  name: string;
  country: string;
  tagline: string;
  accentColor: string;
  officialLinks: OfficialBrandLink[];
  models: CarModelSpec[];
}

export type LightingPreset = 'daylight' | 'swirls' | 'warm-showroom';
export type PaymentStatus = 'Pendiente' | 'Señal pagada' | 'Pagada TPV' | 'Transferencia';

export interface ObdDtcCode {
  id: string;
  code: string;
  module: string;
  description: string;
  severity: 'warn' | 'critical';
  cleared?: boolean;
}

export interface TireTreadDepth {
  fl: number;
  fr: number;
  rl: number;
  rr: number;
}

export interface BrakePadWear {
  frontMm: number;
  rearMm: number;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  message: string;
}

export interface WorkshopSettings {
  shopName: string;
  nif: string;
  address: string;
  phone: string;
  hourlyRateEur: number;
  vatPct: number;
  themeMode: 'darkstar' | 'alabaster';
  /** Invoice series prefix (e.g. 'A'); number = SERIES-YEAR-NNNN */
  invoiceSeries: string;
  currency?: string;
  exchangeRate?: number;
  whatsappTemplate?: string;
  /** Workshop staff (shown in Settings; first member is the default technician on new jobs). */
  team?: { name: string; role: string }[];
  /** Free-form internal workshop notes, saved with the settings. */
  notes?: string;
}

export interface ScheduleSlot {
  id: string;
  sedeId?: string;
  bay: string;
  time: string;
  car: string;
  plate: string;
  task: string;
  tech: string;
  status: 'active' | 'waiting' | 'upcoming' | 'done';
}

export interface Car3DConfig {
  bodyColor: string;
  useOriginalPaint: boolean;
  finish: PaintFinish;
  wheelStyle: WheelStyle;
  wheelColor: string;
  caliperColor: string;
  spoiler: SpoilerType;
  rideHeight: number;
  windowTint: number;
  lightsOn: boolean;
  liftHeight: number;
  wireframeChassis: boolean;
  autoRotate: boolean;
  environment: BayEnvironment;
  lightingPreset?: LightingPreset;
}

export interface DamagePin {
  id: string;
  label: string;
  area: string;
  severity: 'ok' | 'warn' | 'critical';
  position: [number, number, number];
  notes: string;
  extraCost: number;
  approvedByClient: boolean;
}

export interface WorkZone {
  id: string;
  code: string;
  name: string;
  progress: number;
  tasksDone: number;
  tasksTotal: number;
  hoursLabel: string;
  costLabel: string;
}

export interface UploadedPhoto {
  id: string;
  url: string;
  title: string;
  category: 'Recepción Exterior' | 'Pieza Dañada' | 'Pieza Nueva OEM' | 'Cuadro / Km' | 'Antes / Después';
  uploadedAt: string;
  visibleToClient: boolean;
  notes?: string;
}

export interface UploadedDocument {
  id: string;
  name: string;
  url: string;
  fileType: string;
  docCategory: 'Factura Proveedor' | 'Albarán Recambios' | 'Ficha Técnica / ITV' | 'Presupuesto' | 'Parte Seguro';
  amountEur?: number;
  uploadedAt: string;
}

export interface TechnicalSheet {
  vin: string;
  variantName: string;
  firstRegDate: string;
  nextItvDate: string;
  fuelOrSocPct: number;
  warningLights: string[];
  clientSymptom: string;
  receptionNotes: string;
  nifCif: string;
  clientEmail: string;
  depositReceiptCode: string;
  courtesyCar: boolean;
  roadTestAuthorized: boolean;
  quoteRequiredBeforeWork: boolean;
  signedByClient: boolean;
  signatureDataUrl?: string;
  entryTimestamp: string;
  inventoryChecks?: string[];
}

export interface LineItem {
  id: string;
  sku: string;
  name: string;
  category: 'Mano de obra' | 'Piezas' | 'Detailing' | 'Extras';
  qty: number;
  unitPrice: number;
  zoneTag: 'A' | 'B' | 'C';
  officialBuyUrl?: string;
  partStatus?: 'Pendiente pedir' | 'Pedida OEM' | 'Recibida' | 'Montada';
}

export interface DviMetric {
  id: string;
  label: string;
  detail: string;
  valuePct: number;
  reading: string;
  severity: 'ok' | 'warn' | 'critical';
}

export interface PreDeliveryCheck {
  id: string;
  label: string;
  value: string;
  done: boolean;
}

export interface CreditNote {
  number: string;
  forInvoice?: string;
  issuedAt?: string;
  /** Credited amount incl. VAT. Undefined on legacy notes = full invoice total. */
  amountEur?: number;
}

export interface VehicleJob {
  id: string;
  sedeId?: string;
  otNumber: string;
  plate: string;
  bay: string;
  status: 'in_bay' | 'waiting_parts' | 'ready';
  serviceType: 'Detailing & PPF' | 'Mecánica Avanzada' | 'Chapa & Pintura' | 'Preparación EV';
  etd: string;
  modelId: string;
  km: number;
  hoursSpent: number;
  hoursEst: number;
  coolantOrBatteryLabel: string;
  coolantOrBatteryValue: string;
  coolantOrBatteryStatus: 'Óptimo' | 'Revisar';
  technician: {
    name: string;
    role: string;
    hoursLeft: string;
    cert: string;
    avatarBg: string;
    initials: string;
  };
  client: {
    name: string;
    phone: string;
    vip: boolean;
    valetAddress: string;
    valetKm: number;
  };
  config3D: Car3DConfig;
  zones: WorkZone[];
  dvi: DviMetric[];
  preDelivery: PreDeliveryCheck[];
  items: LineItem[];
  pins: DamagePin[];
  sealCode: string;
  techSheet?: TechnicalSheet;
  photos?: UploadedPhoto[];
  documents?: UploadedDocument[];
  dtcCodes?: ObdDtcCode[];
  tiresMm?: TireTreadDepth;
  brakesMm?: BrakePadWear;
  hvSafety?: {
    msdDisconnected: boolean;
    glovesClass0: boolean;
    zeroVoltageVerified: boolean;
    areaCordoned: boolean;
  };
  paintMicrons?: {
    hood: number;
    roof: number;
    leftSide: number;
    rightSide: number;
    trunk: number;
  };
  discountPct?: number;
  paymentStatus?: PaymentStatus;
  /** Official correlative invoice number (SERIES-YEAR-NNNN), assigned once when first marked paid */
  invoiceNumber?: string;
  invoiceIssuedAt?: string;
  quoteNumber?: string;
  quoteIssuedAt?: string;
  quoteAcceptedAt?: string;
  /** Credit note (rectificativa) issued against this invoice, own correlative series (e.g. AR-2026-0001). Legacy single-note fields, superseded by creditNotes[]. */
  creditNoteNumber?: string;
  creditNoteFor?: string;
  creditNoteIssuedAt?: string;
  /** All credit notes issued against this invoice (partial or full rectifications) */
  creditNotes?: CreditNote[];
  /** Repair warranty sealed at invoice issuance: 3 months / +2.000 km (legal minimum) */
  warrantyUntilDate?: string;
  warrantyUntilKm?: number;
  clientRating?: number;
  rejectedPinIds?: string[];
  auditLog?: AuditEvent[];
  chiefNotes?: string;
  timerRunning?: boolean;
  timerElapsedSec?: number;
}

export type MainTab =
  | 'overview'
  | 'boxes'
  | 'orders'
  | 'quotes'
  | 'schedule'
  | 'inventory'
  | 'studio3d'
  | 'oem';

export interface InventoryMovement {
  id: string;
  timestamp: string;
  kind: 'entrada' | 'salida';
  qty: number;
  unitCostEur?: number;
  supplier?: string;
  note?: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: 'Frenos' | 'Filtros & Aceite' | 'Suspensión' | 'Carrocería & Óptica' | 'Batería & EV' | 'Distribución & Motor' | 'General';
  stock: number;
  minStock: number;
  unitCostEur: number;
  supplier: string;
  location: string;
  /** Labels "Brand Model" this part fits; ['Universal'] when it fits everything. */
  compatibleWith?: string[];
  movements: InventoryMovement[];
}
