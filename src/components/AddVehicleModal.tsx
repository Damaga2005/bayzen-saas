import React, { useMemo, useRef, useState } from 'react';
import { translate, type Lang, type UiKey } from '../i18n';
import {
  AlertTriangle,
  Camera,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Fuel,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { BRAND_PACKS, getBrandPackById, getCarModelById } from '../data/carPacks';
import { decodeVin, formatEUR } from '../utils/workshopUtils';
import { ResolvedImage } from './ResolvedImage';
import { useFocusTrap } from '../utils/useFocusTrap';
import type {
  BrandPackId,
  LineItem,
  UploadedDocument,
  UploadedPhoto,
  VehicleJob,
} from '../types/workshop';

interface AddVehicleModalProps {
  onClose: () => void;
  onAdd: (job: VehicleJob) => void;
  /** Default technician for the new job (first member of Settings → Personal). */
  defaultTechnician?: { name: string; role: string };
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}

const WARNING_LIGHTS = [
  'Check Engine',
  'ABS / ESP',
  'Airbag',
  'Desgaste Pastillas',
  'AdBlue / DPF',
  'Presión Neumáticos',
  'Aviso Servicio',
  'Batería HV / 12V',
];

const PHOTO_CATEGORIES: UploadedPhoto['category'][] = [
  'Recepción Exterior',
  'Pieza Dañada',
  'Pieza Nueva OEM',
  'Cuadro / Km',
  'Antes / Después',
];

const DOC_CATEGORIES: UploadedDocument['docCategory'][] = [
  'Factura Proveedor',
  'Albarán Recambios',
  'Ficha Técnica / ITV',
  'Presupuesto',
  'Parte Seguro',
];

export const AddVehicleModal: React.FC<AddVehicleModalProps> = ({ onClose, onAdd, defaultTechnician, lang = 'es', currency = 'EUR', exchangeRate = 1 }) => {
  const t = (k: UiKey) => translate(lang, k);
  const serviceTypeLabel = (v: string) =>
    v === 'Mecánica Avanzada' ? t('av.svc0') : v === 'Detailing & PPF' ? t('av.svc1') : v === 'Chapa & Pintura' ? t('av.svc2') : v === 'Preparación EV' ? t('av.svc3') : v;
  const warningLabel = (v: string) =>
    v === 'Desgaste Pastillas' ? t('av.wlPads') : v === 'Presión Neumáticos' ? t('av.wlTire') : v === 'Aviso Servicio' ? t('av.wlService') : v === 'Batería HV / 12V' ? t('av.wlBattery') : v;
  const photoCatLabel = (v: string) =>
    v === 'Pieza Dañada' ? t('dos.cat0') : v === 'Pieza Nueva OEM' ? t('dos.cat1') : v === 'Recepción Exterior' ? t('dos.cat2') : v === 'Cuadro / Km' ? t('dos.cat3') : v === 'Antes / Después' ? t('dos.cat4') : v;
  const docCatLabel = (v: string) =>
    v === 'Factura Proveedor' ? t('dos.docCat0') : v === 'Albarán Recambios' ? t('dos.docCat1') : v === 'Ficha Técnica / ITV' ? t('dos.docCat2') : v === 'Presupuesto' ? t('dos.docCat3') : v === 'Parte Seguro' ? t('dos.docCat4') : v;
  const inventoryLabel = (v: string) =>
    v === 'Documentación original' ? t('av.inv0') : v === 'Llave antirrobo ruedas' ? t('av.inv1') : v === '2ª Llave' ? t('av.inv2') : v === 'Baliza V16 / Triángulos' ? t('av.inv3') : v === 'Kit pinchazos / Rueda' ? t('av.inv4') : v;
  const trapRef = useFocusTrap<HTMLDivElement>(true, requestClose);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Vehicle & Technical Sheet
  const [brandId, setBrandId] = useState<BrandPackId>('volkswagen');
  const [modelId, setModelId] = useState('vw-golf-8');
  const [variantIdx, setVariantIdx] = useState(0);
  const [plate, setPlate] = useState('6814 MNP');
  const [plateTouched, setPlateTouched] = useState(false);
  const [vinTouched, setVinTouched] = useState(false);
  const [vin, setVin] = useState('WVWZZZCD6PW219844');
  const [km, setKm] = useState('45200');
  const [firstRegDate, setFirstRegDate] = useState('2023-03-15');
  const [nextItvDate, setNextItvDate] = useState('2027-03-15');
  const [fuelOrSocPct, setFuelOrSocPct] = useState(60);
  const [warningLights, setWarningLights] = useState<string[]>(['Aviso Servicio']);
  const [bay, setBay] = useState('Box 03');
  const [serviceType, setServiceType] = useState<VehicleJob['serviceType']>('Mecánica Avanzada');
  const [etd, setEtd] = useState('Hoy 18:30');

  // Step 2: Client & Legal Reception
  const [clientName, setClientName] = useState('Daniela Ortega');
  const [nifCif, setNifCif] = useState('48291033-M');
  const [clientPhone, setClientPhone] = useState('+34 633 912 400');
  const [clientEmail, setClientEmail] = useState('daniela.ortega@gmail.com');
  const [clientSymptom, setClientSymptom] = useState(
    'Revisión periódica oficial + ruido metálico leve en rueda delantera derecha al pasar baches.'
  );
  const [receptionNotes, setReceptionNotes] = useState(
    'Llave antirrobo en maletero. 1 llave entregada. Carrocería sin daños nuevos.'
  );
  const [courtesyCar, setCourtesyCar] = useState(false);
  const [roadTestAuthorized, setRoadTestAuthorized] = useState(true);
  const [quoteRequiredBeforeWork, setQuoteRequiredBeforeWork] = useState(true);
  const [signedByClient, setSignedByClient] = useState(true);
  const [inventoryChecks, setInventoryChecks] = useState<string[]>([
    'Documentación original',
    'Llave antirrobo ruedas',
  ]);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | undefined>(undefined);

  const vinInfo = useMemo(() => decodeVin(vin), [vin]);

  const startSig = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    drawingRef.current = true;
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const moveSig = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !sigCanvasRef.current) return;
    const ctx = sigCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = sigCanvasRef.current.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endSig = () => {
    if (!drawingRef.current || !sigCanvasRef.current) return;
    drawingRef.current = false;
    setSignatureDataUrl(sigCanvasRef.current.toDataURL('image/png'));
    setSignedByClient(true);
  };

  const clearSig = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureDataUrl(undefined);
  };

  // Step 3: Parts to Replace (OEM + custom)
  const [selectedOemCodes, setSelectedOemCodes] = useState<Record<string, number>>({});
  const [customParts, setCustomParts] = useState<LineItem[]>([]);
  const [newPartName, setNewPartName] = useState('');
  const [newPartPrice, setNewPartPrice] = useState('95');

  // Step 4: Real Photos & Invoices / Docs
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [photoCat, setPhotoCat] = useState<UploadedPhoto['category']>('Pieza Dañada');
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);

  // Guard against losing a half-filled reception sheet: every close path
  // (backdrop, X, Escape, Cancel) funnels through requestClose.
  const isDirty =
    plate !== '6814 MNP' ||
    vin !== 'WVWZZZCD6PW219844' ||
    clientName !== 'Daniela Ortega' ||
    photos.length > 0 ||
    documents.length > 0 ||
    customParts.length > 0 ||
    Object.values(selectedOemCodes).some(Boolean);
  function requestClose() {
    if (isDirty && !window.confirm(t('av.discardConfirm'))) return;
    onClose();
  }
  const [docCat, setDocCat] = useState<UploadedDocument['docCategory']>('Factura Proveedor');
  const [docAmount, setDocAmount] = useState('');

  const brandPack = useMemo(() => getBrandPackById(brandId), [brandId]);
  const selectedModel = useMemo(() => getCarModelById(modelId), [modelId]);
  const variants = selectedModel.oem.variants ?? [];
  const activeVariant = variants[variantIdx] ?? variants[0];

  const handleBrandChange = (nextBrand: BrandPackId) => {
    setBrandId(nextBrand);
    const pack = getBrandPackById(nextBrand);
    if (pack.models[0]) {
      setModelId(pack.models[0].id);
      setVariantIdx(0);
      setSelectedOemCodes({});
    }
  };

  const handleModelChange = (nextModelId: string) => {
    setModelId(nextModelId);
    setVariantIdx(0);
    setSelectedOemCodes({});
  };

  const toggleWarningLight = (light: string) => {
    setWarningLights((prev) =>
      prev.includes(light) ? prev.filter((l) => l !== light) : [...prev, light]
    );
  };

  const toggleOemPart = (oemCode: string) => {
    setSelectedOemCodes((prev) => {
      if (prev[oemCode]) {
        const copy = { ...prev };
        delete copy[oemCode];
        return copy;
      }
      return { ...prev, [oemCode]: 1 };
    });
  };

  const handleAddCustomPart = () => {
    if (!newPartName.trim()) return;
    setCustomParts((prev) => [
      ...prev,
      {
        id: `cust-${Date.now()}`,
        sku: `OT-${Math.floor(100 + Math.random() * 899)}`,
        name: newPartName.trim(),
        category: 'Piezas',
        qty: 1,
        unitPrice: Math.max(0, Number(newPartPrice) || 0),
        zoneTag: 'B',
        partStatus: 'Pendiente pedir',
      },
    ]);
    setNewPartName('');
  };

  const handleUploadPhotos = (files: FileList | null) => {
    if (!files) return;
    const now = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const next: UploadedPhoto[] = Array.from(files).map((file) => ({
      id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: URL.createObjectURL(file),
      title: file.name.replace(/\.[^.]+$/, ''),
      category: photoCat,
      uploadedAt: `Hoy ${now}`,
      visibleToClient: true,
    }));
    setPhotos((prev) => [...prev, ...next]);
  };

  const handleUploadDocs = (files: FileList | null) => {
    if (!files) return;
    const now = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const parsedAmount = Number(docAmount);
    const next: UploadedDocument[] = Array.from(files).map((file) => ({
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      url: URL.createObjectURL(file),
      fileType: file.type || 'application/pdf',
      docCategory: docCat,
      amountEur: parsedAmount > 0 ? parsedAmount : undefined,
      uploadedAt: `Hoy ${now}`,
    }));
    setDocuments((prev) => [...prev, ...next]);
    setDocAmount('');
  };

  const handleCreateOrder = () => {
    const otCode = Math.floor(8850 + Math.random() * 140);
    const otNum = `OT-${otCode}`;
    const now = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

    const oemItems: LineItem[] = selectedModel.oem.spareParts
      .filter((p) => selectedOemCodes[p.oemCode])
      .map((p) => ({
        id: `oem-${p.oemCode}-${Date.now()}`,
        sku: p.oemCode,
        name: p.name,
        category: 'Piezas',
        qty: selectedOemCodes[p.oemCode],
        unitPrice: p.priceEur,
        zoneTag: p.zoneTag,
        officialBuyUrl: p.officialBuyUrl,
        partStatus: 'Pendiente pedir',
      }));

    const allItems: LineItem[] = [
      ...oemItems,
      ...customParts,
      {
        id: `mo-base-${Date.now()}`,
        sku: 'MO-REC-01',
        name: `Mano de obra ${serviceType} (${selectedModel.brandName} ${selectedModel.modelName})`,
        category: 'Mano de obra',
        qty: 2,
        unitPrice: 78,
        zoneTag: 'A',
      },
    ];

    const newJob: VehicleJob = {
      id: `job-${Date.now()}`,
      otNumber: otNum,
      plate: plate.trim().toUpperCase() || '0000 BZN',
      bay,
      status: 'in_bay',
      serviceType,
      etd: etd || 'Hoy 18:30',
      modelId: selectedModel.id,
      km: Math.max(0, Number(km) || 0),
      hoursSpent: 0.5,
      hoursEst: Math.max(2, allItems.length * 1.2),
      coolantOrBatteryLabel:
        selectedModel.brandId === 'tesla' || selectedModel.brandId === 'byd'
          ? 'BATERÍA HV'
          : 'NIVEL DEPÓSITO',
      coolantOrBatteryValue: `${fuelOrSocPct}%`,
      coolantOrBatteryStatus: warningLights.length > 1 ? 'Revisar' : 'Óptimo',
      technician: {
        name: defaultTechnician?.name ?? 'Carlos Vega',
        role: defaultTechnician?.role ?? 'Jefe de Taller / Diagnosis',
        hoursLeft: '4h 20m disp.',
        cert: 'Multimarca OEM',
        avatarBg: '#1D4ED8',
        initials:
          (defaultTechnician?.name ?? 'Carlos Vega')
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase())
            .join('') || 'CV',
      },
      client: {
        name: clientName.trim() || 'Cliente Taller',
        phone: clientPhone.trim() || '+34 600 000 000',
        vip: true,
        valetAddress: 'Entrega en Taller',
        valetKm: 0,
      },
      config3D: {
        bodyColor: selectedModel.defaultColor,
        useOriginalPaint: true,
        finish: selectedModel.defaultFinish,
        wheelStyle: selectedModel.defaultWheelStyle,
        wheelColor: selectedModel.defaultWheelColor,
        caliperColor: selectedModel.defaultCaliperColor,
        spoiler: selectedModel.defaultSpoiler,
        rideHeight: 0,
        windowTint: 0.45,
        lightsOn: true,
        liftHeight: 0,
        wireframeChassis: false,
        autoRotate: false,
        environment: serviceType === 'Detailing & PPF' ? 'detailing-studio' : 'workshop',
      },
      zones: [
        { id: 'z-a', code: 'FASE A', name: 'Recepción & Diagnosis OBD', progress: 100, tasksDone: 4, tasksTotal: 4, hoursLabel: '0.5 h', costLabel: '65 €' },
        { id: 'z-b', code: 'FASE B', name: 'Sustitución Piezas OEM', progress: 10, tasksDone: 1, tasksTotal: Math.max(3, oemItems.length + 2), hoursLabel: '0.0 h', costLabel: formatEUR(oemItems.reduce((s, i) => s + i.qty * i.unitPrice, 0), 0, lang, currency, exchangeRate) },
        { id: 'z-c', code: 'FASE C', name: 'Control Calidad & Entrega', progress: 0, tasksDone: 0, tasksTotal: 3, hoursLabel: '0.0 h', costLabel: '90 €' },
      ],
      dvi: [
        {
          id: 'd1',
          label: 'Testigos en cuadro al entrar',
          detail: warningLights.length > 0 ? warningLights.join(', ') : 'Sin testigos activos',
          valuePct: warningLights.length > 0 ? 45 : 100,
          reading: warningLights.length > 0 ? `${warningLights.length} avisos` : 'Limpio',
          severity: warningLights.length > 0 ? 'warn' : 'ok',
        },
        {
          id: 'd2',
          label: 'Nivel combustible / Batería HV',
          detail: 'Registrado en hoja de recepción',
          valuePct: fuelOrSocPct,
          reading: `${fuelOrSocPct}%`,
          severity: fuelOrSocPct < 20 ? 'warn' : 'ok',
        },
        {
          id: 'd3',
          label: 'Documentación & ITV',
          detail: `Próxima ITV: ${nextItvDate}`,
          valuePct: 95,
          reading: 'Vigente',
          severity: 'ok',
        },
      ],
      preDelivery: [
        { id: 'p1', label: 'Resguardo de depósito firmado', value: signedByClient ? 'Firmado' : 'Pendiente', done: signedByClient },
        { id: 'p2', label: `Par de apriete OEM (${selectedModel.oem.wheelTorqueNm})`, value: selectedModel.oem.wheelTorqueNm, done: false },
        { id: 'p3', label: 'Prueba dinámica en carretera', value: roadTestAuthorized ? 'Autorizada' : 'No autorizada', done: false },
      ],
      items: allItems,
      pins: [],
      sealCode: `QC #BZ-${otCode - 8400}`,
      techSheet: {
        vin: vin.trim().toUpperCase(),
        variantName: activeVariant?.name ?? selectedModel.trim,
        firstRegDate,
        nextItvDate,
        fuelOrSocPct,
        warningLights,
        clientSymptom: clientSymptom.trim(),
        receptionNotes: receptionNotes.trim(),
        nifCif: nifCif.trim(),
        clientEmail: clientEmail.trim(),
        depositReceiptCode: `RD-2026-${otCode}`,
        courtesyCar,
        roadTestAuthorized,
        quoteRequiredBeforeWork,
        signedByClient,
        signatureDataUrl,
        inventoryChecks,
        entryTimestamp: `Hoy ${now}`,
      },
      photos,
      documents,
      auditLog: [
        {
          id: `aud-${Date.now()}`,
          timestamp: `Hoy ${now}`,
          actor: 'Recepción',
          message: `Entrada registrada (${plate.toUpperCase()} · ${vinInfo.manufacturer})`,
        },
      ],
    };

    onAdd(newJob);
  };

  const stepsMeta = [
    { num: 1 as const, label: t('av.step1'), icon: Car },
    { num: 2 as const, label: t('av.step2'), icon: User },
    { num: 3 as const, label: t('av.step3'), icon: Wrench },
    { num: 4 as const, label: t('av.step4'), icon: Camera },
  ];

  return (
    <div className="modal-backdrop-enter fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4" onClick={requestClose}>
      <div ref={trapRef} role="dialog" aria-modal="true" aria-label={t('av.aria')} onClick={(e) => e.stopPropagation()} className="modal-enter bg-white rounded-3xl border border-[#E9E4DC] shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAE5DC] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#C84B24] text-white flex items-center justify-center">
              <Car className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display font-extrabold text-base text-[#1A1918]">
                {t('av.title')}
              </h2>
              <p className="text-[11px] text-[#66625C]">
                {t('av.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={t('av.closeAria')}
            title={t('av.close')}
            onClick={requestClose}
            className="p-1.5 rounded-lg hover:bg-[#EAE5DC] text-[#66625C] min-w-11 min-h-11 inline-flex items-center justify-center transition-colors active:scale-[0.98]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="px-5 py-2.5 border-b border-[#EFECE6] bg-white grid grid-cols-4 gap-2">
          {stepsMeta.map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`active:scale-[0.98] flex items-center justify-center sm:justify-start gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition border ${
                  active
                    ? 'bg-[#FFF3EE] border-[#C84B24] text-[#B13E1B]'
                    : done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-[#FAF8F5] border-transparent text-[#66625C] hover:border-[#E6E0D6]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[#C84B24] text-white'
                      : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#E6E0D6] text-[#4A4640]'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" aria-hidden="true" /> : s.num}
                </span>
                <Icon className="w-3.5 h-3.5 hidden sm:block shrink-0" />
                <span className="truncate hidden sm:inline" title={s.label}>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Step Body */}
        <div tabIndex={0} className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* STEP 1: TECHNICAL SHEET */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.brand')} ({BRAND_PACKS.length} {t('av.available')})
                  </label>
                  <select name="marcadisponibles"
                    value={brandId}
                    onChange={(e) => handleBrandChange(e.target.value as BrandPackId)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]" aria-label={t('av.brand')}>
                    {BRAND_PACKS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.models.length})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.model3d')}
                  </label>
                  <select name="modelo3d"
                    value={modelId}
                    onChange={(e) => handleModelChange(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]" aria-label={t('av.model3d')}>
                    {brandPack.models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.modelName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.variant')}
                  </label>
                  <select name="varianteacabado"
                    value={variantIdx}
                    onChange={(e) => setVariantIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]" aria-label={t('av.variant')}>
                    {variants.map((v, idx) => (
                      <option key={v.id} value={idx}>
                        {v.name} ({v.power.split(' ')[0]} CV)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.plate')}
                  </label>
                  <input
                    type="text"
                    name="plate"
                    required
                    aria-required="true"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    value={plate}
                    onChange={(e) => setPlate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-num font-bold uppercase bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]" aria-label={t('av.plateShort')}
                    onBlur={() => setPlateTouched(true)}
                    aria-invalid={plateTouched && !plate.trim()}
                    aria-describedby={plateTouched && !plate.trim() ? 'av-plate-error' : undefined} />
                  {plateTouched && !plate.trim() && (
                    <p id="av-plate-error" role="alert" className="text-[10px] text-red-600 mt-1">
                      {t('av.plateRequired')}
                    </p>
                  )}
                </div>
                <div className="col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#66625C]">
                      {t('av.vin')}
                    </label>
                    <span
                      className={`text-[10px] font-semibold ${
                        vinInfo.valid ? 'text-emerald-500' : 'text-amber-500'
                      }`}
                    >
                      {vinInfo.valid ? '✓ ' : ''}
                      {vinInfo.manufacturer}
                    </span>
                  </div>
                  <input name="númerodebastidorvin"
                    type="text"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label={t('av.vinAria')}
                    maxLength={17}
                    value={vin}
                    onChange={(e) => setVin(e.target.value.toUpperCase())}
                    onBlur={() => setVinTouched(true)}
                    aria-invalid={vinTouched && !vinInfo.valid}
                    aria-describedby={vinTouched && !vinInfo.valid ? 'av-vin-error' : undefined}
                    className="w-full px-3 py-2 text-xs font-mono-num uppercase bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]"
                  />
                  {vinTouched && !vinInfo.valid && (
                    <p id="av-vin-error" role="alert" className="text-[10px] text-red-600 mt-1">
                      {t('av.vinInvalid')}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.kmIn')}
                  </label>
                  <input name="kilometrajeentrada"
                    type="number" min="0" inputMode="decimal"
                    value={km}
                    onChange={(e) => setKm(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]" aria-label={t('av.kmIn')} />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.firstReg')}
                  </label>
                  <input name="1matriculación"
                    type="date"
                    value={firstRegDate}
                    onChange={(e) => setFirstRegDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.firstReg')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.nextItv')}
                  </label>
                  <input name="próximaitv"
                    type="date"
                    value={nextItvDate}
                    onChange={(e) => setNextItvDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.nextItv')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.assignedBay')}
                  </label>
                  <select name="boxasignado"
                    value={bay}
                    onChange={(e) => setBay(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.assignedBay')}>
                    <option value="Box 03">Box 03 ({t('av.free')})</option>
                    <option value="Box 05">Box 05 ({t('av.free')})</option>
                    <option value="Box 01">Box 01</option>
                    <option value="Box 02">Box 02</option>
                    <option value="Box 04">Box 04</option>
                    <option value="Box 06">Box 06</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.eta')}
                  </label>
                  <input name="entregaestimada"
                    type="text"
                    value={etd}
                    onChange={(e) => setEtd(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.eta')} />
                </div>
              </div>

              {/* Fuel / SoC & Warning Lights */}
              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1A1918] flex items-center gap-1.5">
                    <Fuel className="w-3.5 h-3.5 text-[#B13E1B]" aria-hidden="true" />
                    {t('av.fuelTitle')}
                  </span>
                  <span className="font-mono-num font-bold text-[#B13E1B]">{fuelOrSocPct}%</span>
                </div>
                <input name="niveldecombustibleobateríaenporcentaje"
                  type="range"
                  aria-valuetext={`${fuelOrSocPct} ${t('av.percent')}`}
                  aria-label={t('av.fuelAria')}
                  min={0}
                  max={100}
                  step={5}
                  value={fuelOrSocPct}
                  onChange={(e) => setFuelOrSocPct(Number(e.target.value))}
                  className="w-full bayzen-slider"
                />

                <div>
                  <div className="text-[11px] font-semibold text-[#1A1918] mb-1.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                    {t('av.lightsTitle')}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {WARNING_LIGHTS.map((light) => {
                      const on = warningLights.includes(light);
                      return (
                        <button
                          key={light}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleWarningLight(light)}
                          className={`active:scale-[0.98] px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                            on
                              ? 'bg-amber-50 border-amber-400 text-amber-800 font-semibold'
                              : 'bg-white border-[#E6E0D6] text-[#6B665F] hover:border-amber-400'
                          }`}
                        >
                          {on ? '⚠ ' : ''}
                          {warningLabel(light)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: CLIENT & LEGAL */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.clientName')}
                  </label>
                  <input
                    type="text"
                    name="clientName"
                    required
                    aria-required="true"
                    autoComplete="name"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.clientName')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.nif')}
                  </label>
                  <input
                    type="text"
                    name="nifCif"
                    value={nifCif}
                    onChange={(e) => setNifCif(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-num uppercase bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.nif')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.phone')}
                  </label>
                  <input
                    type="tel"
                    name="clientPhone"
                    autoComplete="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.phone')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                    {t('av.email')}
                  </label>
                  <input
                    type="email"
                    name="clientEmail"
                    autoComplete="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('av.email')} />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                  {t('av.serviceTypeLbl')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(['Mecánica Avanzada', 'Detailing & PPF', 'Chapa & Pintura', 'Preparación EV'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={serviceType === st}
                        onClick={() => setServiceType(st)}
                        className={`active:scale-[0.98] py-2 px-2 rounded-xl text-[11px] font-semibold border transition ${
                          serviceType === st
                            ? 'bg-[#FFF3EE] border-[#C84B24] text-[#B13E1B]'
                            : 'bg-[#FAF8F5] border-[#E6E0D6] text-[#6B665F] hover:border-[#C84B24]'
                        }`}
                      >
                        {serviceTypeLabel(st)}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                  {t('av.symptom')}
                </label>
                <textarea name="motivodeentradasíntomareportadoporelclie"
                  rows={2}
                  value={clientSymptom}
                  onChange={(e) => setClientSymptom(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]" aria-label={t('av.symptom')} />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">
                  {t('av.receptionNotes')}
                </label>
                <textarea name="observacionesderecepciónllaveantirroboda"
                  rows={2}
                  value={receptionNotes}
                  onChange={(e) => setReceptionNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#C84B24]" aria-label={t('av.receptionNotes')} />
              </div>

              {/* Inventory + Drawable Digital Signature */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#ECE7DF] text-xs">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-[#66625C]">
                    {t('av.inventoryLbl')}
                  </div>
                  {['Documentación original', 'Llave antirrobo ruedas', '2ª Llave', 'Baliza V16 / Triángulos', 'Kit pinchazos / Rueda'].map((inv) => {
                    const checked = inventoryChecks.includes(inv);
                    return (
                      <label key={inv} className="flex items-center gap-2 cursor-pointer text-[11px]">
                        <input
                          type="checkbox"
                          name="inventoryCheck"
                          value={inv}
                          checked={checked}
                          onChange={() =>
                            setInventoryChecks((prev) =>
                              prev.includes(inv) ? prev.filter((x) => x !== inv) : [...prev, inv]
                            )
                          }
                          className="rounded accent-[#C84B24]"
                        />
                        <span className="text-[#1A1918]">{inventoryLabel(inv)}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-[#66625C]">
                      {t('av.signLbl')}
                    </span>
                    <button
                      type="button"
                      onClick={clearSig}
                      className="text-[10px] text-[#B13E1B] hover:underline transition-colors active:scale-[0.98]"
                    >
                      {t('av.clear')}
                    </button>
                  </div>
                  <canvas
                    ref={sigCanvasRef}
                    width={280}
                    height={92}
                    onPointerDown={startSig}
                    onPointerMove={moveSig}
                    onPointerUp={endSig}
                    onPointerLeave={endSig}
                    className="w-full h-[92px] rounded-xl border border-dashed border-[#363646] bg-white cursor-crosshair touch-none"
                  />
                </div>
              </div>

              {/* Legal Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#ECE7DF] text-xs">
                {[
                  { label: t('av.legal1'), val: roadTestAuthorized, set: setRoadTestAuthorized },
                  { label: t('av.legal2'), val: quoteRequiredBeforeWork, set: setQuoteRequiredBeforeWork },
                  { label: t('av.legal3'), val: courtesyCar, set: setCourtesyCar },
                  { label: t('av.legal4'), val: signedByClient, set: setSignedByClient },
                ].map((item) => (
                  <label key={item.label} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="receptionOption"
                      value={item.label}
                      checked={item.val}
                      onChange={(e) => item.set(e.target.checked)}
                      className="rounded accent-[#C84B24] w-4 h-4"
                    />
                    <span className="text-[#1A1918] font-medium">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: PARTS TO REPLACE (OEM) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-sm text-[#1A1918] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#B13E1B]" aria-hidden="true" />
                    {t('av.partsTitle')} ({selectedModel.brandName} {selectedModel.modelName})
                  </h3>
                  <p className="text-[11px] text-[#66625C]">
                    {t('av.partsSub')}
                  </p>
                </div>
                <span className="text-xs font-mono-num font-bold text-[#B13E1B]">
                  {Object.keys(selectedOemCodes).length + customParts.length} {t('av.selectedSuffix')}
                </span>
              </div>

              <div tabIndex={0} className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1">
                {selectedModel.oem.spareParts.map((part) => {
                  const checked = Boolean(selectedOemCodes[part.oemCode]);
                  return (
                    <button
                      key={part.oemCode}
                      type="button"
                      onClick={() => toggleOemPart(part.oemCode)}
                      className={`active:scale-[0.98] w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                        checked
                          ? 'bg-[#FFF7F4] border-[#C84B24]'
                          : 'bg-[#FAF9F6] border-[#ECE7DF] hover:border-[#D5CEC4]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 ${
                            checked
                              ? 'bg-[#C84B24] border-[#C84B24] text-white'
                              : 'bg-white border-[#CFC8BE]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1A1918] truncate" title={part.name}>
                            {part.name}
                          </div>
                          <div className="text-[10px] font-mono-num text-[#66625C]">
                            Ref. {part.oemCode} · {part.category} · {part.stockStatus}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num font-bold text-xs text-[#1A1918] shrink-0">
                        {formatEUR(part.priceEur, 0, lang, currency, exchangeRate)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Add custom part */}
              <div className="bg-[#FAF8F5] p-3 rounded-xl border border-[#ECE7DF] space-y-2">
                <div className="text-[11px] font-semibold text-[#1A1918]">
                  {t('av.addManualLbl')}
                </div>
                <div className="flex gap-2">
                  <input name="ejbrazosuspensióndelderbateríaagm70ah"
                    type="text"
                    value={newPartName}
                    onChange={(e) => setNewPartName(e.target.value)}
                    placeholder={t('av.partExamplePh')}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#E6E0D6] rounded-lg" aria-label={t('av.partExamplePh')} />
                  <input name="preciodelapiezaeneuros"
                    type="number" min="0" inputMode="decimal"
                    aria-label={t('av.partPriceAria')}
                    value={newPartPrice}
                    onChange={(e) => setNewPartPrice(e.target.value)}
                    className="w-24 px-2.5 py-1.5 text-xs font-mono-num bg-white border border-[#E6E0D6] rounded-lg"
                    placeholder="€"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomPart}
                    className="px-3 py-1.5 rounded-lg bg-[#1A1918] text-white text-xs font-semibold flex items-center gap-1 hover:bg-[var(--bg-layer-2)] transition-colors active:scale-[0.98]"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" /> {t('av.add')}
                  </button>
                </div>
                {customParts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {customParts.map((cp) => (
                      <span
                        key={cp.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#E6E0D6] text-[11px]"
                      >
                        <strong>{cp.name}</strong> ({formatEUR(cp.unitPrice, 0, lang, currency, exchangeRate)})
                        <button
                          type="button"
                          aria-label={`${t('av.remove')} ${cp.name}`}
                          title={t('av.removePartTitle')}
                          onClick={() => setCustomParts((prev) => prev.filter((x) => x.id !== cp.id))}
                          className="text-red-500 hover:text-red-700 transition-colors active:scale-[0.98]"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: REAL PHOTOS & INVOICES / DOCS */}
          {step === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Real Photos Uploader */}
              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1A1918] flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#B13E1B]" aria-hidden="true" />
                    {t('av.photosTitle')}
                  </span>
                  <span className="text-[10px] font-mono-num text-[#66625C]">{photos.length} {t('av.photosWord')}</span>
                </div>

                <select name="categoríadelafoto"
                  aria-label={t('dos.catAria')}
                  value={photoCat}
                  onChange={(e) => setPhotoCat(e.target.value as UploadedPhoto['category'])}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E6E0D6] rounded-lg"
                >
                  {PHOTO_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t('av.catWord')} {photoCatLabel(c)}
                    </option>
                  ))}
                </select>

                <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-[#D8CFC3] hover:border-[#C84B24] bg-white cursor-pointer transition text-center">
                  <Upload className="w-5 h-5 text-[#B13E1B]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#1A1918]">
                    {t('av.uploadPhotos')}
                  </span>
                  <span className="text-[10px] text-[#66625C]">{t('av.uploadHintPhotos')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      handleUploadPhotos(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                {photos.length > 0 && (
                  <div tabIndex={0} className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto">
                    {photos.map((ph) => (
                      <div key={ph.id} className="relative rounded-lg overflow-hidden border border-[#E6E0D6] bg-white">
                        <ResolvedImage src={ph.url} alt={ph.title} className="w-full h-20 object-cover" />
                        <div className="p-1.5 text-[10px] truncate font-medium text-[#1A1918]" title={ph.category}>
                          {ph.category}
                        </div>
                        <button
                          type="button"
                          aria-label={t('dos.deletePhoto')}
                          title={t('dos.deletePhoto')}
                          onClick={() => setPhotos((prev) => prev.filter((x) => x.id !== ph.id))}
                          className="absolute top-1 right-1 p-1 rounded-full bg-black/65 text-white hover:bg-red-600 min-w-11 min-h-11 inline-flex items-center justify-center transition-colors active:scale-[0.98]"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Invoices & Docs Uploader */}
              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1A1918] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#B13E1B]" aria-hidden="true" />
                    {t('av.docsTitle')}
                  </span>
                  <span className="text-[10px] font-mono-num text-[#66625C]">{documents.length} {t('av.docsWord')}</span>
                </div>

                <div className="flex gap-1.5">
                  <select name="categoríadeldocumento"
                    aria-label={t('dos.docCatAria')}
                    value={docCat}
                    onChange={(e) => setDocCat(e.target.value as UploadedDocument['docCategory'])}
                    className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#E6E0D6] rounded-lg"
                  >
                    {DOC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {docCatLabel(c)}
                      </option>
                    ))}
                  </select>
                  <input name="importe"
                    type="number" min="0" inputMode="decimal"
                    value={docAmount}
                    onChange={(e) => setDocAmount(e.target.value)}
                    placeholder={t('dos.amountPh')}
                    className="w-24 px-2 py-1.5 text-xs font-mono-num bg-white border border-[#E6E0D6] rounded-lg" aria-label={t('dos.amountPh')} />
                </div>

                <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-[#D8CFC3] hover:border-[#C84B24] bg-white cursor-pointer transition text-center">
                  <Upload className="w-5 h-5 text-[#1A1918]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#1A1918]">
                    {t('av.uploadDocs')}
                  </span>
                  <span className="text-[10px] text-[#66625C]">{t('av.uploadDocsHint')}</span>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      handleUploadDocs(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                {documents.length > 0 && (
                  <div tabIndex={0} className="space-y-1.5 max-h-[160px] overflow-y-auto">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-[#E6E0D6] text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1A1918] truncate" title={doc.name}>{doc.name}</div>
                          <div className="text-[10px] text-[#66625C]">
                            {doc.docCategory} {doc.amountEur ? `· ${formatEUR(doc.amountEur, 0, lang, currency, exchangeRate)}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={t('dos.deleteDoc')}
                          title={t('dos.deleteDoc')}
                          onClick={() => setDocuments((prev) => prev.filter((x) => x.id !== doc.id))}
                          className="text-red-500 hover:text-red-700 p-1 min-w-11 min-h-11 inline-flex items-center justify-center transition-colors active:scale-[0.98]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 bg-[#FAF8F5] border-t border-[#EAE5DC] flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((step - 1) as 1 | 2 | 3 | 4) : requestClose())}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#4A4640] hover:bg-[#EAE5DC] flex items-center gap-1 transition-colors active:scale-[0.98]"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            {step > 1 ? t('av.prev') : t('av.cancel')}
          </button>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((step + 1) as 1 | 2 | 3 | 4)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#1A1918] hover:bg-[#33312E] text-white flex items-center gap-1 transition-colors active:scale-[0.98]"
              >
                {t('av.next')}
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCreateOrder}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#C84B24] hover:bg-[#B13E1B] text-white flex items-center gap-1.5 shadow-xs transition-colors active:scale-[0.98]"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                {t('av.create')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
