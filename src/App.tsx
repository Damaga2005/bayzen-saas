import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  Printer,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { AddVehicleModal } from './components/AddVehicleModal';
import { ClientPortalModal } from './components/ClientPortalModal';
import { DiagnosticsProPanel } from './components/DiagnosticsProPanel';
import { OemPartsWorkspace } from './components/OemPartsWorkspace';
import { SecondaryViews } from './components/SecondaryViews';
import { Studio3DWorkspace } from './components/Studio3DWorkspace';
import { VehicleDossierPanel } from './components/VehicleDossierPanel';
import { WorkshopSettingsModal } from './components/WorkshopSettingsModal';
import { getCarModelById } from './data/carPacks';
import { INITIAL_JOBS, SCHEDULE_SLOTS, SEDES } from './data/initialWorkshop';
import type {
  Car3DConfig,
  CarModelSpec,
  DamagePin,
  LineItem,
  MainTab,
  OemPaintOption,
  OemSparePart,
  PaymentStatus,
  ScheduleSlot,
  VehicleJob,
  WorkshopSettings,
} from './types/workshop';
import {
  buildWhatsAppLink,
  computeOrderFinancials,
  computeVehicleHealthScore,
  decodeVin,
  DEFAULT_WORKSHOP_SETTINGS,
  exportOrdersToCsv,
  getItvStatus,
  printOrderPdf,
  SERVICE_PACK_TEMPLATES,
} from './utils/workshopUtils';

const BAY_OPTIONS = ['Box 01', 'Box 02', 'Box 03', 'Box 04', 'Box 05', 'Box 06', 'Entrega A1', 'Entrega B2'];
const PART_STATUS_FLOW: NonNullable<LineItem['partStatus']>[] = [
  'Pendiente pedir',
  'Pedida OEM',
  'Recibida',
  'Montada',
];

const LS_JOBS_KEY = 'bayzen_jobs_v2';
const LS_SETTINGS_KEY = 'bayzen_settings_v2';
const LS_SCHEDULE_KEY = 'bayzen_schedule_v2';
const LS_THEME_KEY = 'bayzen_surface_theme_v1';
const LS_ACCENT_KEY = 'bayzen_accent_color_v1';

type SurfaceThemeId = 'obsidian' | 'graphite' | 'daylight';
type AccentColorId = 'cobalt' | 'emerald' | 'cyan' | 'crimson' | 'titanium';

const SURFACE_THEMES: { id: SurfaceThemeId; label: string; preview: string }[] = [
  { id: 'obsidian', label: 'Obsidiana', preview: '#0B0E14' },
  { id: 'graphite', label: 'Grafito', preview: '#1D222E' },
  { id: 'daylight', label: 'Taller Día', preview: '#EEF2F7' },
];

const COLOR_ACCENTS: { id: AccentColorId; label: string; swatch: string }[] = [
  { id: 'cobalt', label: 'Azul Cobalto', swatch: '#3B82F6' },
  { id: 'emerald', label: 'Verde Motorsport', swatch: '#10B981' },
  { id: 'cyan', label: 'Cian Eléctrico', swatch: '#06B6D4' },
  { id: 'crimson', label: 'Rojo Brembo', swatch: '#EF4444' },
  { id: 'titanium', label: 'Plata Titanio', swatch: '#94A3B8' },
];

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [jobs, setJobs] = useState<VehicleJob[]>(() => loadFromStorage(LS_JOBS_KEY, INITIAL_JOBS));
  const [settings, setSettings] = useState<WorkshopSettings>(() =>
    loadFromStorage(LS_SETTINGS_KEY, DEFAULT_WORKSHOP_SETTINGS)
  );
  const [schedule, setSchedule] = useState<ScheduleSlot[]>(() =>
    loadFromStorage(LS_SCHEDULE_KEY, SCHEDULE_SLOTS as ScheduleSlot[])
  );
  const [activeJobId, setActiveJobId] = useState<string>(INITIAL_JOBS[0].id);
  const [activeTab, setActiveTab] = useState<MainTab>('boxes');
  const [sedeId, setSedeId] = useState<string>(SEDES[0].id);
  const [fleetFilter, setFleetFilter] = useState<'all' | 'in_bay' | 'ready'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sheetTab, setSheetTab] = useState<'work' | 'files' | 'tech'>('work');
  const [boxVariantIdx, setBoxVariantIdx] = useState<number>(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [portalJobId, setPortalJobId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [surfaceTheme, setSurfaceTheme] = useState<SurfaceThemeId>(() =>
    loadFromStorage<SurfaceThemeId>(LS_THEME_KEY, 'obsidian')
  );
  const [accentColor, setAccentColor] = useState<AccentColorId>(() =>
    loadFromStorage<AccentColorId>(LS_ACCENT_KEY, 'cobalt')
  );
  const [addingItem, setAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('95');
  const [toast, setToast] = useState<string | null>(null);
  const [customModels, setCustomModels] = useState<Record<string, CarModelSpec>>({});
  const stageRef = useRef<HTMLElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  useEffect(() => {
    try {
      localStorage.setItem(LS_JOBS_KEY, JSON.stringify(jobs));
    } catch {
      /* ignore */
    }
  }, [jobs]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [settings]);

  useEffect(() => {
    document.documentElement.dataset.theme = surfaceTheme;
    document.documentElement.dataset.accent = accentColor;
    try {
      localStorage.setItem(LS_THEME_KEY, JSON.stringify(surfaceTheme));
      localStorage.setItem(LS_ACCENT_KEY, JSON.stringify(accentColor));
    } catch {
      /* ignore */
    }
  }, [surfaceTheme, accentColor]);

  useEffect(() => {
    const onScroll = () => {
      if (stageRef.current) {
        stageRef.current.style.setProperty('--scroll-y', `${Math.min(window.scrollY, 320)}px`);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(schedule));
    } catch {
      /* ignore */
    }
  }, [schedule]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setShowAddVehicle(false);
        setPortalJobId(null);
        setShowSettings(false);
        setShowThemeMenu(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const hasRunning = jobs.some((j) => j.timerRunning);
    if (!hasRunning) return;
    const id = window.setInterval(() => {
      setJobs((prev) =>
        prev.map((j) =>
          j.timerRunning ? { ...j, timerElapsedSec: (j.timerElapsedSec ?? 0) + 1 } : j
        )
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [jobs]);

  const activeJob = useMemo(
    () => jobs.find((j) => j.id === activeJobId) ?? jobs[0],
    [jobs, activeJobId]
  );
  const activeModel = useMemo(
    () => customModels[activeJob.modelId] ?? getCarModelById(activeJob.modelId),
    [activeJob.modelId, customModels]
  );
  const boxVariants = activeModel.oem.variants ?? [];
  const activeBoxVariant = boxVariants[boxVariantIdx] ?? boxVariants[0];

  const updateActiveJob = (updater: (job: VehicleJob) => VehicleJob) => {
    setJobs((prev) => prev.map((j) => (j.id === activeJob.id ? updater(j) : j)));
  };

  const handleUpdate3DConfig = (patch: Partial<Car3DConfig>) => {
    updateActiveJob((j) => ({ ...j, config3D: { ...j.config3D, ...patch } }));
  };

  const handleSelectModelInStudio = (model: CarModelSpec, applyDefaults = true) => {
    setBoxVariantIdx(0);
    updateActiveJob((j) => ({
      ...j,
      modelId: model.id,
      config3D: applyDefaults
        ? {
            ...j.config3D,
            bodyColor: model.defaultColor,
            useOriginalPaint: true,
            finish: model.defaultFinish,
            wheelStyle: model.defaultWheelStyle,
            wheelColor: model.defaultWheelColor,
            caliperColor: model.defaultCaliperColor,
            spoiler: model.defaultSpoiler,
          }
        : j.config3D,
    }));
  };

  const handleImportCustomGlb = (file: File) => {
    const url = URL.createObjectURL(file);
    const id = `custom-${Date.now()}`;
    const cleanName = file.name.replace(/\.(glb|gltf)$/i, '');
    const customSpec: CarModelSpec = {
      id,
      brandId: 'volkswagen',
      brandName: 'GLB Local',
      modelName: cleanName,
      trim: 'Modelo 3D propio',
      year: 2026,
      archetype: 'gt-coupe',
      lengthMm: 4600,
      widthMm: 1920,
      heightMm: 1320,
      engine: 'Personalizado',
      power: 'Custom GLB',
      torque: '—',
      drivetrain: '3D Local',
      defaultColor: '#7A7F85',
      defaultFinish: 'gloss',
      defaultWheelStyle: 'forged',
      defaultWheelColor: '#1E1F22',
      defaultCaliperColor: '#3B82F6',
      defaultSpoiler: 'none',
      badgeText: 'GLB',
      glbUrl: url,
      hasExactGlb: true,
      oem: activeModel.oem,
    };
    setCustomModels((prev) => ({ ...prev, [id]: customSpec }));
    handleSelectModelInStudio(customSpec, true);
    notify(`Modelo 3D cargado: ${file.name}`);
  };

  const handleAddPinAt = (position: [number, number, number]) => {
    const newPin: DamagePin = {
      id: `pin-${Date.now()}`,
      label: `Marca inspección #${activeJob.pins.length + 1}`,
      area: position[2] > 0.7 ? 'Zona Frontal' : position[2] < -0.7 ? 'Zona Trasera' : 'Lateral',
      severity: 'warn',
      position,
      notes: 'Punto marcado en el modelo 3D.',
      extraCost: 165,
      approvedByClient: false,
    };
    updateActiveJob((j) => ({ ...j, pins: [...j.pins, newPin] }));
    notify(`Marca añadida en ${newPin.area}`);
  };

  const handleApprovePin = (jobId: string, pinId: string) => {
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id !== jobId) return j;
        const targetPin = j.pins.find((p) => p.id === pinId);
        if (!targetPin || targetPin.approvedByClient) return j;
        const extraItem: LineItem = {
          id: `extra-${pinId}`,
          sku: 'EXT-DVI',
          name: `Extra aprobado: ${targetPin.label}`,
          category: 'Extras',
          qty: 1,
          unitPrice: targetPin.extraCost,
          zoneTag: 'C',
          partStatus: 'Pendiente pedir',
        };
        return {
          ...j,
          pins: j.pins.map((p) =>
            p.id === pinId ? { ...p, approvedByClient: true, severity: 'ok' } : p
          ),
          items: [...j.items, extraItem],
        };
      })
    );
    notify('Extra aprobado por el cliente y sumado a la orden');
  };

  const handleAddOemPartToActiveOrder = (part: OemSparePart) => {
    const newItem: LineItem = {
      id: `oem-${part.oemCode}-${Date.now()}`,
      sku: part.oemCode,
      name: part.name,
      category: 'Piezas',
      qty: 1,
      unitPrice: part.priceEur,
      zoneTag: part.zoneTag,
      officialBuyUrl: part.officialBuyUrl,
      partStatus: 'Pendiente pedir',
    };
    updateActiveJob((j) => ({ ...j, items: [...j.items, newItem] }));
    notify(`Añadido ${part.oemCode} a ${activeJob.plate}`);
  };

  const handleApplyOemPaint = (paint: OemPaintOption) => {
    handleUpdate3DConfig({
      bodyColor: paint.hex,
      finish: paint.finish,
      useOriginalPaint: false,
    });
    notify(`Color OEM aplicado en Estudio 3D: ${paint.code} ${paint.name}`);
  };

  const handleApplyServicePack = (packId: string) => {
    const pack = SERVICE_PACK_TEMPLATES.find((p) => p.id === packId);
    if (!pack) return;
    const added: LineItem[] = pack.items.map((it, idx) => ({
      ...it,
      id: `pack-${packId}-${Date.now()}-${idx}`,
    }));
    updateActiveJob((j) => ({ ...j, items: [...j.items, ...added] }));
    notify(`Añadido: ${pack.name}`);
  };

  const handleToggleStopwatch = () => {
    const running = Boolean(activeJob.timerRunning);
    if (running) {
      const secs = activeJob.timerElapsedSec ?? 0;
      const addedHours = Number((secs / 3600).toFixed(2));
      updateActiveJob((j) => ({
        ...j,
        timerRunning: false,
        hoursSpent: Number((j.hoursSpent + addedHours).toFixed(2)),
      }));
      notify(`Cronómetro pausado (${Math.floor(secs / 60)}m ${secs % 60}s)`);
    } else {
      updateActiveJob((j) => ({ ...j, timerRunning: true }));
      notify(`Cronómetro en marcha (${settings.hourlyRateEur} €/h)`);
    }
  };

  const handleQtyChange = (itemId: string, delta: number) => {
    updateActiveJob((j) => ({
      ...j,
      items: j.items
        .map((it) => (it.id === itemId ? { ...it, qty: Math.max(0, it.qty + delta) } : it))
        .filter((it) => it.qty > 0),
    }));
  };

  const handleCyclePartStatus = (itemId: string) => {
    updateActiveJob((j) => ({
      ...j,
      items: j.items.map((it) => {
        if (it.id !== itemId) return it;
        const currIdx = PART_STATUS_FLOW.indexOf(it.partStatus ?? 'Pendiente pedir');
        return { ...it, partStatus: PART_STATUS_FLOW[(currIdx + 1) % PART_STATUS_FLOW.length] };
      }),
    }));
  };

  const handleQuickAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const price = Math.max(0, Number(newItemPrice) || 0);
    const item: LineItem = {
      id: `item-${Date.now()}`,
      sku: `OT-${Math.floor(100 + Math.random() * 899)}`,
      name: newItemName.trim(),
      category: 'Piezas',
      qty: 1,
      unitPrice: price,
      zoneTag: 'B',
      partStatus: 'Pendiente pedir',
    };
    updateActiveJob((j) => ({ ...j, items: [...j.items, item] }));
    setNewItemName('');
    setAddingItem(false);
    notify(`Partida añadida: ${item.name}`);
  };

  const handleMarkReady = () => {
    updateActiveJob((j) => ({
      ...j,
      status: 'ready',
      etd: 'Listo para recoger',
    }));
    notify(`${activeJob.plate} marcado como listo para entrega`);
  };

  const activeFinancials = computeOrderFinancials(activeJob, settings.vatPct);
  const healthScore = computeVehicleHealthScore(activeJob);
  const itvInfo = getItvStatus(activeJob.techSheet?.nextItvDate);
  const vinInfo = decodeVin(activeJob.techSheet?.vin ?? '');
  const elapsedSec = activeJob.timerElapsedSec ?? 0;
  const formattedTimer = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(
    elapsedSec % 60
  ).padStart(2, '0')}`;

  const filteredJobs = jobs.filter((j) => {
    const model = getCarModelById(j.modelId);
    const matchesSearch = `${j.plate} ${j.otNumber} ${j.bay} ${model.brandName} ${model.modelName} ${j.client.name} ${j.techSheet?.vin ?? ''}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (fleetFilter === 'in_bay') return j.status !== 'ready';
    if (fleetFilter === 'ready') return j.status === 'ready';
    return true;
  });

  const portalJob = portalJobId ? jobs.find((j) => j.id === portalJobId) ?? null : null;
  const waUrl = buildWhatsAppLink(activeJob, activeModel, settings.vatPct);

  const statusLabel = (st: VehicleJob['status']) =>
    st === 'ready' ? 'Listo' : st === 'waiting_parts' ? 'Faltan piezas' : 'En box';

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex flex-col relative">
      {/* 10. 2% FILM GRAIN OVERLAY */}
      <div className="film-grain-overlay" aria-hidden="true" />

      {/* TOP NAVIGATION BAR (8pt grid, tonal layer-1, specular bottom hairline) */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-layer-1)] border-b border-[var(--border-hairline)] px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 h-full min-w-0">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('boxes')}
              className="headline-tight font-bold text-base text-[var(--ink-primary)] flex items-center gap-2"
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: 'var(--accent)' }}
              />
              Bayzen
            </button>
            <span className="text-[var(--border-strong)]">/</span>
            <select
              value={sedeId}
              onChange={(e) => setSedeId(e.target.value)}
              className="bg-transparent text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] focus:outline-none cursor-pointer"
            >
              {SEDES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <nav className="flex items-center gap-1 h-full overflow-x-auto">
            {(
              [
                { id: 'boxes', label: 'Taller' },
                { id: 'oem', label: 'Recambios OEM' },
                { id: 'schedule', label: 'Agenda' },
                { id: 'studio3d', label: 'Estudio 3D' },
              ] as const
            ).map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={`h-full px-3 text-xs font-medium border-b-2 transition whitespace-nowrap ${
                    active
                      ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                      : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {nav.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative">
          {/* LIVE THEME & COLOR PICKER */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowThemeMenu((v) => !v)}
              className="spring-btn px-2.5 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-2"
              title="Cambiar tema y color"
            >
              <Palette className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span className="hidden sm:inline">Tema</span>
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/25"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            </button>

            {showThemeMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowThemeMenu(false)}
                />
                <div className="bento-tile absolute right-0 top-11 z-50 w-64 p-4 space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-[var(--ink-secondary)]">
                      Superficie y luz
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SURFACE_THEMES.map((t) => {
                        const isSelected = surfaceTheme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSurfaceTheme(t.id)}
                            className={`spring-btn px-2 py-2 rounded-[8px] border text-[11px] font-medium flex flex-col items-center gap-1.5 ${
                              isSelected
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink-primary)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-layer-2)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                            }`}
                          >
                            <span
                              className="w-5 h-3 rounded-[3px] border border-white/20"
                              style={{ backgroundColor: t.preview }}
                            />
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
                    <div className="text-[11px] font-medium text-[var(--ink-secondary)]">
                      Color de acento
                    </div>
                    <div className="space-y-1">
                      {COLOR_ACCENTS.map((c) => {
                        const isSelected = accentColor === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setAccentColor(c.id)}
                            className={`spring-btn w-full px-2.5 py-1.5 rounded-[7px] text-xs font-medium flex items-center justify-between ${
                              isSelected
                                ? 'bg-[var(--accent-soft)] text-[var(--ink-primary)] border border-[var(--accent-border)]'
                                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-layer-2)] hover:text-[var(--ink-primary)] border border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: c.swatch }}
                              />
                              {c.label}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAddVehicle(true)}
            className="spring-btn accent-btn px-3.5 py-1.5 rounded-[8px] text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva entrada
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="spring-btn p-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            title="Configuración del taller"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      {activeTab === 'studio3d' ? (
        <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 lg:p-6">
          <Studio3DWorkspace
            activeModel={activeModel}
            config={activeJob.config3D}
            pins={activeJob.pins}
            activeBayLabel={`${activeJob.bay} (${activeJob.plate})`}
            onSelectModel={handleSelectModelInStudio}
            onImportCustomGlb={handleImportCustomGlb}
            onChangeConfig={handleUpdate3DConfig}
            onAddPinAt={handleAddPinAt}
            onApplyToBay={() => {
              setActiveTab('boxes');
              notify(`Configuración aplicada a ${activeJob.plate}`);
            }}
            onNotify={notify}
          />
        </main>
      ) : activeTab === 'oem' ? (
        <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 lg:p-6">
          <OemPartsWorkspace
            activeModel={activeModel}
            activeBayLabel={`${activeJob.plate} (${activeJob.bay})`}
            onSelectModel={(m) => handleSelectModelInStudio(m, true)}
            onApplyOemPaint={handleApplyOemPaint}
            onAddPartToOrder={handleAddOemPartToActiveOrder}
            onOpenIn3D={(m) => {
              handleSelectModelInStudio(m, true);
              setActiveTab('studio3d');
            }}
          />
        </main>
      ) : activeTab === 'schedule' ? (
        <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 lg:p-6">
          <SecondaryViews
            tab="schedule"
            jobs={jobs}
            schedule={schedule}
            vatPct={settings.vatPct}
            onAddScheduleSlot={(slot) => {
              setSchedule((prev) => [slot, ...prev]);
              notify(`Cita guardada: ${slot.car}`);
            }}
            onOpenJobInBoxes={(id) => {
              setActiveJobId(id);
              setActiveTab('boxes');
            }}
            onOpenClientPortal={(id) => setPortalJobId(id)}
            onOpenStudio3D={() => setActiveTab('studio3d')}
          />
        </main>
      ) : (
        /* CLEAN 2-COLUMN WORKSHOP VIEW (8pt grid · Tonal Layering · Bento · Parallax) */
        <div className="flex-1 flex flex-col lg:flex-row max-w-[1520px] w-full mx-auto">
          {/* LEFT QUEUE (296px, Layer 1) */}
          <aside className="w-full lg:w-[296px] shrink-0 bg-[var(--bg-layer-1)] border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] flex flex-col">
            <div className="p-4 border-b border-[var(--border-hairline)] space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Matrícula, cliente o VIN (Ctrl+K)"
                  className="w-full pl-8 pr-3 py-2 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="flex items-center justify-between text-xs border-b border-[var(--border-hairline)] -mx-4 px-4">
                {(
                  [
                    { id: 'all', label: `Todos (${jobs.length})` },
                    { id: 'in_bay', label: `En taller (${jobs.filter((j) => j.status !== 'ready').length})` },
                    { id: 'ready', label: `Listos (${jobs.filter((j) => j.status === 'ready').length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFleetFilter(f.id)}
                    className={`pb-2 text-[11px] font-medium border-b-2 transition ${
                      fleetFilter === f.id
                        ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[var(--border-hairline)] overflow-y-auto flex-1">
              {filteredJobs.map((job) => {
                const m = getCarModelById(job.modelId);
                const selected = job.id === activeJob.id;
                const statusColor =
                  job.status === 'ready'
                    ? 'text-emerald-500'
                    : job.status === 'waiting_parts'
                    ? 'text-amber-500'
                    : 'text-[var(--ink-secondary)]';

                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => {
                      setActiveJobId(job.id);
                      setBoxVariantIdx(0);
                    }}
                    className={`w-full text-left px-4 py-3.5 transition-all duration-200 border-l-2 ${
                      selected
                        ? 'bg-[var(--bg-layer-2)] border-[var(--accent)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--bg-layer-2)]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num font-semibold text-sm text-[var(--ink-primary)] tracking-tight">
                        {job.plate}
                      </span>
                      <span className="text-[11px] font-mono-num text-[var(--ink-muted)]">{job.bay}</span>
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)] truncate mt-0.5">
                      {m.brandName} {m.modelName}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
                      <span className="text-[var(--ink-muted)] truncate">{job.client.name}</span>
                      <span className={`font-medium shrink-0 ${statusColor}`}>
                        {statusLabel(job.status)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span>{jobs.filter((j) => j.status !== 'ready').length} coches activos</span>
              <button
                type="button"
                onClick={() => exportOrdersToCsv(jobs, getCarModelById, settings.vatPct)}
                className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Exportar CSV
              </button>
            </div>
          </aside>

          {/* MAIN WORKSHEET (Radial Lighting + Scroll Parallax + 8pt Grid + Bento) */}
          <main
            ref={stageRef}
            className="hero-radial-stage flex-1 min-w-0 bg-[var(--bg-canvas)] p-6 lg:p-8 pb-16 space-y-6"
          >
            {/* 5. RADIAL LIGHTING + 9. SCROLL PARALLAX */}
            <div className="hero-parallax-glow" aria-hidden="true" />

            {/* VEHICLE HEADER */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className="font-mono-num font-bold text-sm px-2.5 py-1 rounded-[6px] tracking-wide"
                    style={{
                      backgroundColor: 'var(--plate-bg)',
                      color: 'var(--plate-ink)',
                    }}
                  >
                    {activeJob.plate}
                  </span>
                  <h1 className="headline-tight text-2xl sm:text-[26px] font-bold text-[var(--ink-primary)]">
                    {activeModel.brandName} {activeModel.modelName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${activeJob.plate} ${activeJob.techSheet?.vin ?? ''}`.trim()
                      );
                      notify(`Copiado ${activeJob.plate}`);
                    }}
                    className="spring-btn p-1.5 rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-layer-2)]"
                    title="Copiar matrícula y VIN"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--ink-secondary)]">
                  <span className="font-mono-num font-medium text-[var(--ink-primary)]">
                    {activeJob.otNumber}
                  </span>
                  <span>
                    {activeJob.client.name} ({activeJob.client.phone})
                  </span>
                  <span className="font-mono-num">{activeJob.km.toLocaleString('es-ES')} km</span>
                  <select
                    value={activeJob.bay}
                    onChange={(e) => updateActiveJob((j) => ({ ...j, bay: e.target.value }))}
                    className="bg-[var(--bg-layer-2)] border border-[var(--border-hairline)] rounded-[6px] px-2.5 py-1 text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    {BAY_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                  <select
                    value={activeJob.status}
                    onChange={(e) =>
                      updateActiveJob((j) => ({
                        ...j,
                        status: e.target.value as VehicleJob['status'],
                      }))
                    }
                    className="bg-[var(--bg-layer-2)] border border-[var(--border-hairline)] rounded-[6px] px-2.5 py-1 text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="in_bay">En box</option>
                    <option value="waiting_parts">Faltan piezas</option>
                    <option value="ready">Listo entrega</option>
                  </select>
                  {boxVariants.length > 0 && (
                    <select
                      value={boxVariantIdx}
                      onChange={(e) => setBoxVariantIdx(Number(e.target.value))}
                      className="bg-[var(--bg-layer-2)] border border-[var(--border-hairline)] rounded-[6px] px-2.5 py-1 text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      {boxVariants.map((v, idx) => (
                        <option key={v.id} value={idx}>
                          {v.name} ({v.power.split(' ')[0]} CV)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Action Controls: Spring-physics secondary buttons + ONE primary accent button */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => printOrderPdf(activeJob, activeModel, settings)}
                  className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPortalJobId(activeJob.id)}
                  className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)]"
                >
                  Portal cliente
                </button>
                {activeJob.status === 'ready' ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="spring-btn accent-btn px-4 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    Avisar por WhatsApp
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleMarkReady}
                    className="spring-btn accent-btn px-4 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Marcar listo
                  </button>
                )}
              </div>
            </div>

            {/* 3 FLAT TABS */}
            <div className="relative z-10 flex items-center gap-6 border-b border-[var(--border-hairline)]">
              {(
                [
                  { id: 'work', label: `Orden y piezas (${activeJob.items.length})` },
                  {
                    id: 'files',
                    label: `Fotos y facturas (${(activeJob.photos?.length ?? 0) + (activeJob.documents?.length ?? 0)})`,
                  },
                  { id: 'tech', label: `Ficha técnica, ITV y diagnosis` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSheetTab(t.id)}
                  className={`pb-3 text-sm font-medium border-b-2 transition ${
                    sheetTab === t.id
                      ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                      : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: ORDEN Y PIEZAS */}
            {sheetTab === 'work' && (
              <div className="relative z-10 space-y-6">
                {/* 7. ASYMMETRIC BENTO GRID (Specular top borders + Ambient shadows + Spring hover + 8pt grid) */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Wide Bento Cell: Motivo de entrada */}
                  <div className="bento-tile bento-tile-interactive md:col-span-6 p-4 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-secondary)]">
                      <span>Motivo de entrada del cliente</span>
                      <span className="font-mono-num text-[var(--ink-muted)]">
                        Par OEM {activeModel.oem.wheelTorqueNm}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--ink-primary)] leading-relaxed">
                      {activeJob.techSheet?.clientSymptom ??
                        'Revisión general y comprobación de niveles y frenos.'}
                    </p>
                  </div>

                  {/* Bento Cell: Cronómetro de box */}
                  <button
                    type="button"
                    onClick={handleToggleStopwatch}
                    className="bento-tile bento-tile-interactive md:col-span-3 p-4 text-left flex flex-col justify-between gap-2"
                    style={
                      activeJob.timerRunning
                        ? {
                            borderColor: 'var(--accent-border)',
                            backgroundColor: 'var(--accent-soft)',
                          }
                        : undefined
                    }
                    title="Clic para iniciar o pausar el cronómetro"
                  >
                    <div className="flex items-center justify-between w-full text-[11px] font-medium text-[var(--ink-secondary)]">
                      <span>Tiempo en box</span>
                      {activeJob.timerRunning ? (
                        <Pause className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                      ) : (
                        <Play className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      )}
                    </div>
                    <div
                      className="headline-tight font-mono-num text-2xl font-bold"
                      style={{
                        color: activeJob.timerRunning ? 'var(--accent)' : 'var(--ink-primary)',
                      }}
                    >
                      {formattedTimer}
                    </div>
                  </button>

                  {/* Bento Cell: Total factura */}
                  <div className="bento-tile bento-tile-interactive md:col-span-3 p-4 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-secondary)]">
                      <span>Total IVA incl.</span>
                      <span className="text-[var(--ink-muted)]">
                        {activeJob.paymentStatus ?? 'Pendiente'}
                      </span>
                    </div>
                    <div className="headline-tight font-mono-num text-2xl font-bold text-[var(--ink-primary)]">
                      {activeFinancials.totalConIva.toFixed(2)} €
                    </div>
                  </div>
                </div>

                {/* Toolbar above parts table */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingItem((v) => !v)}
                      className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Añadir pieza o trabajo
                    </button>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleApplyServicePack(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] text-xs text-[var(--ink-secondary)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="">Añadir pack de mantenimiento...</option>
                      {SERVICE_PACK_TEMPLATES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('oem')}
                    className="text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] underline underline-offset-4"
                  >
                    Buscar en catálogo OEM ({activeModel.brandName} {activeModel.modelName})
                  </button>
                </div>

                {/* Inline Add Form */}
                {addingItem && (
                  <form
                    onSubmit={handleQuickAddItem}
                    className="bento-tile flex flex-wrap items-center gap-2 p-4"
                  >
                    <input
                      type="text"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      placeholder="Descripción de la pieza o mano de obra..."
                      className="flex-1 min-w-[220px] px-3 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                      autoFocus
                    />
                    <input
                      type="number"
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(e.target.value)}
                      placeholder="Precio €"
                      className="w-28 px-3 py-1.5 text-xs font-mono-num bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)]"
                    />
                    <button
                      type="submit"
                      className="spring-btn accent-btn px-3.5 py-1.5 rounded-[8px] text-xs font-semibold"
                    >
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingItem(false)}
                      className="px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      Cancelar
                    </button>
                  </form>
                )}

                {/* Clean Parts & Labor Table (Bento surface with specular top border & ambient shadow) */}
                <div className="bento-tile overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)] font-medium bg-[var(--bg-layer-2)]/60">
                          <th className="py-3 px-4">Ref. OEM</th>
                          <th className="py-3 px-4">Concepto</th>
                          <th className="py-3 px-4">Estado pieza</th>
                          <th className="py-3 px-4 text-center">Ud.</th>
                          <th className="py-3 px-4 text-right">Precio</th>
                          <th className="py-3 px-4 text-right">Importe</th>
                          <th className="py-3 px-3"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {activeJob.items.map((item) => {
                          const st = item.partStatus ?? 'Recibida';
                          const isPart = item.category === 'Piezas' || item.category === 'Extras';
                          return (
                            <tr
                              key={item.id}
                              className="hover:bg-[var(--bg-layer-2)]/70 transition"
                            >
                              <td className="py-3.5 px-4 font-mono-num text-[var(--ink-secondary)] whitespace-nowrap">
                                {item.officialBuyUrl ? (
                                  <a
                                    href={item.officialBuyUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-[var(--ink-primary)] inline-flex items-center gap-1"
                                  >
                                    {item.sku}
                                    <ExternalLink className="w-3 h-3 text-[var(--ink-muted)]" />
                                  </a>
                                ) : (
                                  item.sku
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-[var(--ink-primary)]">
                                {item.name}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                {isPart ? (
                                  <button
                                    type="button"
                                    onClick={() => handleCyclePartStatus(item.id)}
                                    className={`text-xs font-medium hover:underline ${
                                      st === 'Montada'
                                        ? 'text-emerald-500'
                                        : st === 'Pendiente pedir'
                                        ? 'text-amber-500'
                                        : 'text-[var(--ink-secondary)]'
                                    }`}
                                    title="Clic para cambiar estado"
                                  >
                                    {st}
                                  </button>
                                ) : (
                                  <span className="text-[var(--ink-muted)]">{item.category}</span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5 border border-[var(--border-hairline)] rounded-[6px] px-1.5 py-0.5 bg-[var(--bg-input)]">
                                  <button
                                    type="button"
                                    onClick={() => handleQtyChange(item.id, -1)}
                                    className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-5 text-center font-mono-num text-[var(--ink-primary)]">
                                    {item.qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleQtyChange(item.id, 1)}
                                    className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono-num text-[var(--ink-secondary)]">
                                {item.unitPrice.toFixed(2)} €
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[var(--ink-primary)]">
                                {(item.qty * item.unitPrice).toFixed(2)} €
                              </td>
                              <td className="py-3.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleQtyChange(item.id, -item.qty)}
                                  className="text-[var(--ink-muted)] hover:text-red-500"
                                  title="Eliminar línea"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Fiscal Totals Footer */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
                    <label className="flex items-center gap-2">
                      <span>Estado de cobro:</span>
                      <select
                        value={activeJob.paymentStatus ?? 'Pendiente'}
                        onChange={(e) =>
                          updateActiveJob((j) => ({
                            ...j,
                            paymentStatus: e.target.value as PaymentStatus,
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-[8px] bg-[var(--bg-layer-1)] border border-[var(--border-hairline)] text-[var(--ink-primary)] text-xs focus:outline-none focus:border-[var(--accent)]"
                      >
                        <option value="Pendiente">Pendiente</option>
                        <option value="Señal pagada">Señal pagada</option>
                        <option value="Pagada TPV">Pagada Tarjeta / TPV</option>
                        <option value="Transferencia">Transferencia</option>
                      </select>
                    </label>
                  </div>

                  <div className="bento-tile w-full sm:w-80 p-4 space-y-1.5 text-xs">
                    <div className="flex justify-between text-[var(--ink-secondary)]">
                      <span>Base imponible</span>
                      <span className="font-mono-num text-[var(--ink-primary)]">
                        {activeFinancials.baseImponible.toFixed(2)} €
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--ink-secondary)]">
                      <span>IVA ({settings.vatPct}%)</span>
                      <span className="font-mono-num text-[var(--ink-primary)]">
                        {activeFinancials.ivaEur.toFixed(2)} €
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[var(--border-hairline)] text-base font-bold text-[var(--ink-primary)]">
                      <span>Total factura</span>
                      <span className="font-mono-num" style={{ color: 'var(--accent)' }}>
                        {activeFinancials.totalConIva.toFixed(2)} €
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: FOTOS Y FACTURAS */}
            {sheetTab === 'files' && (
              <div className="relative z-10">
                <VehicleDossierPanel
                  job={activeJob}
                  onUpdateJob={updateActiveJob}
                  onNotify={notify}
                />
              </div>
            )}

            {/* TAB 3: FICHA TÉCNICA, ITV Y DIAGNOSIS */}
            {sheetTab === 'tech' && (
              <div className="relative z-10 space-y-6">
                {/* Bento Technical Specs Grid */}
                <div className="bento-tile p-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 text-xs">
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">Bastidor (VIN)</span>
                    <span className="font-mono-num font-medium text-[var(--ink-primary)]">
                      {activeJob.techSheet?.vin ?? 'No registrado'}{' '}
                      {vinInfo.valid && (
                        <span className="text-[var(--ink-muted)]">
                          ({vinInfo.manufacturer.split(' ')[0]})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">Estado ITV</span>
                    <span
                      className={`font-medium ${
                        itvInfo.severity === 'critical'
                          ? 'text-red-500'
                          : itvInfo.severity === 'warn'
                          ? 'text-amber-500'
                          : 'text-emerald-500'
                      }`}
                    >
                      {itvInfo.label}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">Aceite / Refrigerante OEM</span>
                    <span className="text-[var(--ink-primary)] text-right">
                      {activeModel.oem.oilOrCoolantSpec}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">Par apriete / Neumáticos</span>
                    <span className="font-mono-num text-[var(--ink-primary)]">
                      {activeModel.oem.wheelTorqueNm} ({activeModel.oem.tireSizeOem.split('·')[0].trim()})
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">Resguardo de depósito</span>
                    <span className="font-mono-num text-[var(--ink-primary)]">
                      {activeJob.techSheet?.depositReceiptCode ?? activeJob.sealCode}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">Salud general / Variante</span>
                    <span className="font-mono-num text-[var(--ink-primary)]">
                      {healthScore}/100 · {activeBoxVariant ? `${activeBoxVariant.power}` : activeModel.power}
                    </span>
                  </div>
                </div>

                {/* Diagnostics Pro (Tires, Brakes, DTCs, HV, Notes) */}
                <DiagnosticsProPanel
                  job={activeJob}
                  model={activeModel}
                  onUpdateJob={updateActiveJob}
                  onNotify={notify}
                />
              </div>
            )}
          </main>
        </div>
      )}

      {/* MODALS */}
      {showAddVehicle && (
        <AddVehicleModal
          onClose={() => setShowAddVehicle(false)}
          onAdd={(newJob) => {
            setJobs((prev) => [newJob, ...prev]);
            setActiveJobId(newJob.id);
            setActiveTab('boxes');
            setSheetTab('work');
            setShowAddVehicle(false);
            notify(`Entrada registrada: ${newJob.plate} en ${newJob.bay}`);
          }}
        />
      )}

      {portalJob && (
        <ClientPortalModal
          job={portalJob}
          model={getCarModelById(portalJob.modelId)}
          vatPct={settings.vatPct}
          onClose={() => setPortalJobId(null)}
          onApprovePin={(pinId) => handleApprovePin(portalJob.id, pinId)}
          onRejectPin={(pinId) => {
            setJobs((prev) =>
              prev.map((j) =>
                j.id === portalJob.id
                  ? { ...j, rejectedPinIds: [...(j.rejectedPinIds ?? []), pinId] }
                  : j
              )
            );
            notify('Extra rechazado por el cliente');
          }}
          onRate={(stars) => {
            setJobs((prev) =>
              prev.map((j) => (j.id === portalJob.id ? { ...j, clientRating: stars } : j))
            );
            notify(`Valoración guardada: ${stars}/5`);
          }}
          onCopyLink={() => {
            navigator.clipboard?.writeText(window.location.href);
            notify('Enlace copiado');
          }}
        />
      )}

      {showSettings && (
        <WorkshopSettingsModal
          settings={settings}
          onSave={(next) => {
            setSettings(next);
            notify('Configuración guardada');
          }}
          onResetDemo={() => {
            localStorage.removeItem(LS_JOBS_KEY);
            localStorage.removeItem(LS_SCHEDULE_KEY);
            setJobs(INITIAL_JOBS);
            setSchedule(SCHEDULE_SLOTS as ScheduleSlot[]);
            setActiveJobId(INITIAL_JOBS[0].id);
            setShowSettings(false);
            notify('Datos restaurados');
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {toast && (
        <div className="bento-tile fixed bottom-5 right-5 z-50 text-xs font-medium px-4 py-2.5 text-[var(--ink-primary)]">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
