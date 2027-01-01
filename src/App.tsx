import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Minus,
  Pause,
  Play,
  Plus,
  Printer,
  Mail,
  Search,
  Settings,
  Tags,
  Trash2,
  Wrench,
  X,
} from './components/icons';
import { AddVehicleModal } from './components/AddVehicleModal';
import { ClientPortalModal } from './components/ClientPortalModal';
const DiagnosticsProPanel = React.lazy(() =>
  import('./components/DiagnosticsProPanel').then((m) => ({ default: m.DiagnosticsProPanel }))
);
import { OemPartsWorkspace } from './components/OemPartsWorkspace';
import { SecondaryViews } from './components/SecondaryViews';
const BrandPanel = React.lazy(() =>
  import('./components/BrandPanel').then((m) => ({ default: m.BrandPanel }))
);
import { Studio3DWorkspace } from './components/Studio3DWorkspace';
import { VehicleDossierPanel } from './components/VehicleDossierPanel';
import { WorkshopSettingsModal } from './components/WorkshopSettingsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LANGS, LANG_LABELS, detectLang, saveLang, translate, type Lang, type UiKey } from './i18n';
const InventoryWorkspace = React.lazy(() =>
  import('./components/InventoryWorkspace').then((m) => ({ default: m.InventoryWorkspace }))
);
import { BRAND_PACKS, getCarModelById } from './data/carPacks';
import { INITIAL_INVENTORY } from './data/inventory';
import { INITIAL_JOBS, SCHEDULE_SLOTS, SEDES } from './data/initialWorkshop';
import type {
  Car3DConfig,
  CarModelSpec,
  DamagePin,
  InventoryItem,
  InventoryMovement,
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
  cleanInvoiceSeries,
  computeOrderFinancials, findInvoiceGaps, buildInvoiceMailto, quoteExpiry,
  computeVehicleHealthScore,
  creditNotesOf,
  decodeVin,
  DEFAULT_WORKSHOP_SETTINGS,
  exportOrdersToCsv,
  formatEUR,
  getItvStatus,
  isPaidPaymentStatus,
  maxInvoiceSeqInJobs,
  mergeInvoiceCounters,
  nextInvoiceNumber,
  parseLocalizedNumber,
  printOrderPdf,
  remainingCreditableEur,
  sanitizeInvoiceCounters,
  sanitizeJobs,
  SERVICE_PACK_TEMPLATES,
  warrantyTermsAtIssuance,
  type InvoiceCounters,
} from './utils/workshopUtils';
import {
  buildBackupPayload,
  dataDiffersFromBase,
  decideSyncAction,
  ensureSyncPermission,
  isSyncSupported,
  loadSyncHandle,
  mergeBackupData,
  pickSyncDirectory,
  readBackupFromFolder,
  restoreBackupFiles,
  snapshotForBase,
  writeBackupToFolder,
  type BackupData,
  type MergeableData,
} from './utils/syncFolder';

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
const LS_INVENTORY_KEY = 'bayzen_inventory_v1';
const LS_CUSTOM_MODELS_KEY = 'bayzen_custom_models_v1';
const LS_LAST_SYNC_KEY = 'bayzen_last_sync_v1';
const LS_SYNC_DIRTY_KEY = 'bayzen_sync_dirty_v1';
const LS_SYNC_BASE_KEY = 'bayzen_sync_base_v1';
const LS_INVOICE_COUNTER_KEY = 'bayzen_invoice_counter_v1';

/** Correlative counters live in localStorage (read fresh at every issuance). */
function getInvoiceCounters(seriesForLegacy: string): InvoiceCounters {
  const raw = loadFromStorage<unknown>(LS_INVOICE_COUNTER_KEY, null);
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    // Legacy single-counter format { year, seq }
    if (typeof rec.year === 'number' && typeof rec.seq === 'number') {
      return { [cleanInvoiceSeries(seriesForLegacy)]: { year: rec.year, seq: rec.seq } };
    }
  }
  return sanitizeInvoiceCounters(raw);
}

function storeInvoiceCounters(next: InvoiceCounters, seriesForLegacy: string) {
  try {
    const merged = mergeInvoiceCounters(getInvoiceCounters(seriesForLegacy), sanitizeInvoiceCounters(next));
    localStorage.setItem(LS_INVOICE_COUNTER_KEY, JSON.stringify(merged));
  } catch {
    /* ignore */
  }
}

/** Drops blob: GLB urls (session-only) and malformed custom model entries. */
function sanitizeCustomModels(raw: unknown): Record<string, CarModelSpec> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, CarModelSpec> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const spec = value as CarModelSpec;
    if (typeof spec.modelName !== 'string' || typeof spec.glbUrl !== 'string') continue;
    const isBlob = spec.glbUrl.startsWith('blob:');
    out[id] = {
      ...spec,
      glbUrl: isBlob ? '' : spec.glbUrl,
      hasExactGlb: isBlob || !spec.glbUrl ? false : spec.hasExactGlb ?? true,
    };
  }
  return out;
}


function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export /** One workshop-queue row. Memoized: the stopwatch tick and worksheet edits
 * re-render App constantly, but untouched queue rows keep their identity
 * (job refs are stable; only the edited job gets a new object). */
const QueueJobRow = React.memo(function QueueJobRow({
  job,
  selected,
  statusText,
  onSelect,
}: {
  job: VehicleJob;
  selected: boolean;
  statusText: string;
  onSelect: (id: string) => void;
}) {
  const m = getCarModelById(job.modelId);
  const statusColor =
    job.status === 'ready'
      ? 'text-emerald-500'
      : job.status === 'waiting_parts'
        ? 'text-amber-500'
        : 'text-[var(--ink-secondary)]';
  return (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      onClick={() => onSelect(job.id)}
      className={`cv-auto active:scale-[0.98] w-full text-left px-4 py-3.5 transition-all duration-200 border-l-2 ${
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
      <div className="text-xs text-[var(--ink-secondary)] truncate mt-0.5" title={`${m.brandName} ${m.modelName}`}>
        {m.brandName} {m.modelName}
      </div>
      <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
        <span className="text-[var(--ink-muted)] truncate" title={job.client.name}>{job.client.name}</span>
        <span className={`font-medium shrink-0 ${statusColor}`}>{statusText}</span>
      </div>
    </button>
  );
});

/** One parts-table row. Memoized: App re-renders on every keystroke of the
 * quick-add form and on each stopwatch tick, but untouched rows keep their
 * identity (item objects are immutable per edit, callbacks are stable). */
const ItemsTableRow = React.memo(function ItemsTableRow({
  item,
  lang,
  currency,
  exchangeRate,
  onCycleStatus,
  onQtyChange,
  onDeleteLine,
}: {
  item: LineItem;
  lang: Lang;
  currency: string;
  exchangeRate: number;
  onCycleStatus: (id: string) => void;
  onQtyChange: (id: string, delta: number) => void;
  onDeleteLine: (item: LineItem) => void;
}) {
  const t = (k: UiKey) => translate(lang, k);
  const st = item.partStatus ?? 'Recibida';
  const isPart = item.category === 'Piezas' || item.category === 'Extras';
  return (
    <tr className="hover:bg-[var(--bg-layer-2)]/70 transition">
      <td className="py-3.5 px-4 font-mono-num text-[var(--ink-secondary)] whitespace-nowrap hidden min-[560px]:table-cell">
        {item.officialBuyUrl ? (
          <a
            href={item.officialBuyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--ink-primary)] inline-flex items-center gap-1"
          >
            {item.sku}
            <ExternalLink className="w-3 h-3 text-[var(--ink-muted)]" aria-hidden="true" />
          </a>
        ) : (
          item.sku
        )}
      </td>
      <td className="py-3.5 px-4 font-medium text-[var(--ink-primary)] max-w-[160px] truncate sm:max-w-none" title={item.name}>
        {item.name}
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        {isPart ? (
          <button
            type="button"
            onClick={() => onCycleStatus(item.id)}
            className={`transition-colors active:scale-[0.98] text-xs font-medium hover:underline ${
              st === 'Montada'
                ? 'text-emerald-500'
                : st === 'Pendiente pedir'
                ? 'text-amber-500'
                : 'text-[var(--ink-secondary)]'
            }`}
            title={t('ws3.cycleStatus')}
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
            aria-label={t('ws3.decQty')}
            title={t('ws3.decQty')}
            onClick={() => onQtyChange(item.id, -1)}
            className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98] min-w-11 min-h-11 inline-flex items-center justify-center rounded"
          >
            <Minus className="w-3 h-3" aria-hidden="true" />
          </button>
          <span className="w-5 text-center font-mono-num text-[var(--ink-primary)]">
            {item.qty}
          </span>
          <button
            type="button"
            aria-label={t('ws3.incQty')}
            title={t('ws3.incQty')}
            onClick={() => onQtyChange(item.id, 1)}
            className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98] min-w-11 min-h-11 inline-flex items-center justify-center rounded"
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </td>
      <td className="py-3.5 px-4 text-right font-mono-num text-[var(--ink-secondary)]">
        {formatEUR(item.unitPrice, 2, lang, currency, exchangeRate)}
      </td>
      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[var(--ink-primary)]">
        {formatEUR(item.qty * item.unitPrice, 2, lang, currency, exchangeRate)}
      </td>
      <td className="py-3.5 px-3 text-right">
        <button
          type="button"
          aria-label={t('ws3.deleteLine')}
          onClick={() => onDeleteLine(item)}
          className="text-[var(--ink-muted)] hover:text-red-500 transition-colors active:scale-[0.98] min-w-11 min-h-11 inline-flex items-center justify-center"
          title={t('ws3.deleteLine')}
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
});

function App() {
  const [jobs, setJobs] = useState<VehicleJob[]>(() => sanitizeJobs(loadFromStorage(LS_JOBS_KEY, INITIAL_JOBS)) ?? INITIAL_JOBS);
  const [settings, setSettings] = useState<WorkshopSettings>(() =>
    loadFromStorage(LS_SETTINGS_KEY, DEFAULT_WORKSHOP_SETTINGS)
  );
  const [schedule, setSchedule] = useState<ScheduleSlot[]>(() =>
    loadFromStorage(LS_SCHEDULE_KEY, SCHEDULE_SLOTS as ScheduleSlot[])
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(() =>
    loadFromStorage(LS_INVENTORY_KEY, INITIAL_INVENTORY)
  );
  const [activeJobId, setActiveJobId] = useState<string>(INITIAL_JOBS[0].id);
  const [activeTab, setActiveTab] = useState<MainTab>('boxes');
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  // Browser-style back/forward across tabs and brand pages.
  const [navHist, setNavHist] = useState<{ stack: { tab: MainTab; brandId: string | null }[]; index: number }>({
    stack: [{ tab: 'boxes', brandId: null }],
    index: 0,
  });
  const navHistSkipRef = useRef(false);
  useEffect(() => {
    if (navHistSkipRef.current) {
      navHistSkipRef.current = false;
      return;
    }
    setNavHist((prev) => {
      const cur = prev.stack[prev.index];
      if (cur && cur.tab === activeTab && cur.brandId === selectedBrandId) return prev;
      const stack = [...prev.stack.slice(0, prev.index + 1), { tab: activeTab, brandId: selectedBrandId }].slice(-30);
      return { stack, index: stack.length - 1 };
    });
  }, [activeTab, selectedBrandId]);
  const goNav = useCallback(
    (delta: number) => {
      const target = navHist.stack[navHist.index + delta];
      if (!target) return;
      navHistSkipRef.current = true;
      setNavHist((prev) => ({ ...prev, index: prev.index + delta }));
      setActiveTab(target.tab);
      setSelectedBrandId(target.brandId);
    },
    [navHist]
  );
  // Keyboard shortcuts: Alt+N new check-in, Alt+←/→ travel the app history.
  // Skipped while typing in a field (Alt+arrows would move the caret there).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      )
        return;
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setShowAddVehicle(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goNav(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNav(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNav]);
  const [sedeId, setSedeId] = useState<string>(SEDES[0].id);
  const [fleetFilter, setFleetFilter] = useState<'all' | 'in_bay' | 'ready'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  // Virtualized workshop queue: pitch is measured from the first mounted
  // row (+1px divide border) so it tracks the responsive root font scale.
  const queueScrollRef = useRef<HTMLDivElement>(null);
  const [queueScrollTop, setQueueScrollTop] = useState(0);
  const [queueViewportH, setQueueViewportH] = useState(600);
  const [queueRowH, setQueueRowH] = useState(85);
  useEffect(() => {
    const el = queueScrollRef.current;
    if (!el) return;
    const measure = () => {
      setQueueViewportH(el.clientHeight || 600);
      const first = el.querySelector(':scope > div > button');
      if (first) setQueueRowH((first as HTMLElement).offsetHeight + 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    queueScrollRef.current?.scrollTo(0, 0);
  }, [fleetFilter, searchQuery]);
  const [sheetTab, setSheetTab] = useState<'work' | 'files' | 'tech'>('work');
  const [boxVariantIdx, setBoxVariantIdx] = useState<number>(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [portalJobId, setPortalJobId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [lang, setLang] = useState<Lang>(() => detectLang());
  const t = (key: UiKey) => translate(lang, key);
  useEffect(() => {
    saveLang(lang);
  }, [lang]);
  const [addingItem, setAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('95');
  const [toast, setToast] = useState<string | null>(null);
  const [customModels, setCustomModels] = useState<Record<string, CarModelSpec>>(() =>
    sanitizeCustomModels(loadFromStorage(LS_CUSTOM_MODELS_KEY, {}))
  );
  const [creditAmount, setCreditAmount] = useState('');
  // --- Folder sync state (handle only lives in a ref; state mirrors it for UI) ---
  const [syncHandle, setSyncHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [syncLastAt, setSyncLastAt] = useState<string | null>(() => loadFromStorage(LS_LAST_SYNC_KEY, null));
  const [syncDirty, setSyncDirty] = useState(false);
  const [syncConflict, setSyncConflict] = useState(false);
  const syncHandleRef = useRef<FileSystemDirectoryHandle | null>(null);
  const syncLastAtRef = useRef<string | null>(syncLastAt);
  const syncConflictRef = useRef(false);
  const syncFirstRunRef = useRef(true);
  const jobsRef = useRef(jobs);
  const settingsRef = useRef(settings);
  const scheduleRef = useRef(schedule);
  const inventoryRef = useRef(inventory);
  const customModelsRef = useRef(customModels);
  useEffect(() => {
    jobsRef.current = jobs;
    settingsRef.current = settings;
    scheduleRef.current = schedule;
    inventoryRef.current = inventory;
    customModelsRef.current = customModels;
  });
  const stageRef = useRef<HTMLElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // --- Correlative invoicing -------------------------------------------------
  // Issuing a paid invoice (or a partial credit note) allocates the next
  // SERIE-AÑO-NNNN number and seals the repair warranty on invoices.
  const issueDocument = (job: VehicleJob, kind: 'invoice' | 'credit' = 'invoice', amountEur?: number): Partial<VehicleJob> => {
    if (kind === 'invoice' && job.invoiceNumber) return {};
    if (kind === 'credit' && !job.invoiceNumber) return {};
    const now = new Date();
    const series = kind === 'credit' ? `${cleanInvoiceSeries(settingsRef.current.invoiceSeries ?? 'A')}R` : settingsRef.current.invoiceSeries;
    const { number, counters } = nextInvoiceNumber(
      getInvoiceCounters(series),
      series,
      now,
      maxInvoiceSeqInJobs(jobsRef.current, series, now.getFullYear())
    );
    storeInvoiceCounters(counters, series);
    const seqNow = counters[cleanInvoiceSeries(series)]?.seq ?? 0;
    if (seqNow >= 9990 && seqNow < 10000) {
      queueMicrotask(() => notify(`${t('nt.counterNearPre')} ${cleanInvoiceSeries(series)} (${seqNow})${t('nt.counterNearPost')}`));
    }
    const issuedAt = now.toLocaleDateString('es-ES');
    if (kind === 'credit') {
      const amount = amountEur ?? remainingCreditableEur(job, computeOrderFinancials(job, settingsRef.current.vatPct).totalConIva);
      return {
        creditNotes: [...creditNotesOf(job), { number, forInvoice: job.invoiceNumber, issuedAt, amountEur: amount }],
        creditNoteNumber: number,
        creditNoteFor: job.invoiceNumber,
        creditNoteIssuedAt: issuedAt,
      };
    }
    return { invoiceNumber: number, invoiceIssuedAt: issuedAt, ...warrantyTermsAtIssuance(job.km, now) };
  };

  // --- Folder sync -------------------------------------------------------------
  const localSnapshot = (): MergeableData => ({
    jobs: jobsRef.current,
    settings: settingsRef.current,
    schedule: scheduleRef.current,
    inventory: inventoryRef.current,
    customModels: sanitizeCustomModels(customModelsRef.current),
    invoiceCounters: getInvoiceCounters(settingsRef.current.invoiceSeries ?? 'A'),
  });

  const sanitizeRemoteData = (data: BackupData): MergeableData => ({
    jobs: sanitizeJobs(data.jobs) ?? [],
    settings: {
      ...DEFAULT_WORKSHOP_SETTINGS,
      ...(data.settings ?? {}),
      invoiceSeries: cleanInvoiceSeries(data.settings?.invoiceSeries ?? 'A'),
    },
    schedule: Array.isArray(data.schedule) ? data.schedule : [],
    inventory: Array.isArray(data.inventory) ? data.inventory : [],
    customModels: sanitizeCustomModels(data.customModels),
    invoiceCounters: sanitizeInvoiceCounters(data.invoiceCounters),
  });

  const loadSyncBase = (): MergeableData | null => {
    const raw = loadFromStorage<MergeableData | null>(LS_SYNC_BASE_KEY, null);
    if (!raw || !Array.isArray(raw.jobs) || !raw.settings || typeof raw.settings !== 'object') return null;
    return {
      jobs: raw.jobs,
      settings: raw.settings,
      schedule: Array.isArray(raw.schedule) ? raw.schedule : [],
      inventory: Array.isArray(raw.inventory) ? raw.inventory : [],
      customModels: raw.customModels && typeof raw.customModels === 'object' ? raw.customModels : {},
      invoiceCounters: sanitizeInvoiceCounters(raw.invoiceCounters),
    };
  };

  const persistSyncBase = (data: MergeableData) => {
    try {
      localStorage.setItem(LS_SYNC_BASE_KEY, JSON.stringify(snapshotForBase({ ...data, invoiceCounters: sanitizeInvoiceCounters(data.invoiceCounters) })));
    } catch {
      /* ignore */
    }
  };

  const markSyncDirty = (dirty: boolean) => {
    setSyncDirty(dirty);
    try {
      localStorage.setItem(LS_SYNC_DIRTY_KEY, JSON.stringify(dirty));
    } catch {
      /* ignore */
    }
  };

  const setLastSync = (iso: string | null) => {
    syncLastAtRef.current = iso;
    setSyncLastAt(iso);
    try {
      localStorage.setItem(LS_LAST_SYNC_KEY, JSON.stringify(iso));
    } catch {
      /* ignore */
    }
  };

  const setConflict = (v: boolean) => {
    syncConflictRef.current = v;
    setSyncConflict(v);
  };

  const raiseSyncConflict = () => {
    setConflict(true);
    markSyncDirty(true);
    notify(t('nt.syncConflict'));
  };

  const applySyncData = (data: MergeableData) => {
    setJobs(data.jobs);
    setSettings(data.settings);
    setSchedule(data.schedule);
    setInventory(data.inventory);
    setCustomModels(data.customModels);
    storeInvoiceCounters(data.invoiceCounters, data.settings.invoiceSeries ?? 'A');
    setActiveJobId((prev) => (data.jobs.some((j) => j.id === prev) ? prev : data.jobs[0]?.id ?? prev));
  };

  const pushSyncData = async (
    handle: FileSystemDirectoryHandle,
    data: MergeableData,
    remoteFiles: { id: string; blob: Blob }[] = []
  ) => {
    const payload = await buildBackupPayload({ ...data, invoiceCounters: sanitizeInvoiceCounters(data.invoiceCounters) });
    const fileMap = new Map(remoteFiles.map((f) => [f.id, f.blob]));
    for (const f of payload.files) fileMap.set(f.id, f.blob);
    await writeBackupToFolder(handle, {
      data: payload.data,
      files: [...fileMap.entries()].map(([id, blob]) => ({ id, blob })),
    });
    setLastSync(payload.data.exportedAt);
    persistSyncBase({ ...payload.data, invoiceCounters: payload.data.invoiceCounters ?? {} });
    markSyncDirty(false);
    setConflict(false);
    return payload;
  };

  const applyRemoteBackup = async (backup: { data: BackupData; files: { id: string; blob: Blob }[] }): Promise<boolean> => {
    const jobs = sanitizeJobs(backup.data.jobs);
    if (!jobs) return false;
    const data = { ...sanitizeRemoteData(backup.data), jobs };
    await restoreBackupFiles(backup.files);
    applySyncData(data);
    setLastSync(backup.data.exportedAt);
    persistSyncBase(data);
    markSyncDirty(false);
    setConflict(false);
    return true;
  };

  const handleLinkSyncFolder = async () => {
    const handle = await pickSyncDirectory();
    if (!handle) {
      notify(t('nt.linkFail'));
      return;
    }
    syncHandleRef.current = handle;
    setSyncHandle(handle);
    try {
      const payload = await pushSyncData(handle, localSnapshot());
      notify(`${t('nt.syncedPre')}${payload.files.length} ${t('nt.filesIncluded')}`);
    } catch {
      notify(t('nt.writeErr'));
    }
  };

  const handleSyncNow = async () => {
    const handle = syncHandleRef.current;
    if (!handle) {
      notify(t('nt.linkFirst'));
      return;
    }
    if (!(await ensureSyncPermission(handle, true))) {
      notify(t('nt.permDenied'));
      return;
    }
    try {
      const backup = await readBackupFromFolder(handle);
      if (!backup) {
        notify(t('nt.noBackupFolder'));
        return;
      }
      if (await applyRemoteBackup(backup)) {
        notify(t('nt.folderApplied'));
      } else {
        notify(t('nt.invalidBackup'));
      }
    } catch {
      notify(t('nt.readErr'));
    }
  };

  const handleResolveSyncLocal = async () => {
    const handle = syncHandleRef.current;
    if (!handle) return;
    setConflict(false);
    if (!(await ensureSyncPermission(handle, true))) {
      notify(t('nt.permDenied'));
      return;
    }
    try {
      const payload = await pushSyncData(handle, localSnapshot());
      notify(`${t('nt.syncedPre')}${payload.files.length} ${t('nt.filesIncluded')}`);
    } catch {
      notify(t('nt.writeErr'));
    }
  };

  const handleResolveSyncRemote = async () => {
    setConflict(false);
    await handleSyncNow();
  };

  const handleExportBackupJson = async () => {
    const payload = await buildBackupPayload(localSnapshot());
    const blob = new Blob([JSON.stringify(payload.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bayzen-copia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(t('nt.exported'));
  };

  const handleImportBackupJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as BackupData;
      if (!parsed || parsed.app !== 'bayzen' || !Array.isArray(parsed.jobs)) {
        notify(t('nt.invalidFile'));
        return;
      }
      const data = sanitizeRemoteData(parsed);
      if (data.jobs.length === 0) {
        notify(t('nt.invalidFile'));
        return;
      }
      applySyncData(data);
      persistSyncBase(data);
      markSyncDirty(true);
      notify(t('nt.imported'));
      const gaps = findInvoiceGaps(data.jobs);
      if (gaps.length > 0) {
        notify(`${t('nt.invoiceGaps')} ${gaps.slice(0, 5).join(', ')}${gaps.length > 5 ? ` (+${gaps.length - 5})` : ''}`);
      }
    } catch {
      notify(t('nt.unreadable'));
    }
  };

  // Startup: pull/merge once from the linked folder (never overwrites silently).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const handle = await loadSyncHandle();
      if (cancelled || !handle) return;
      syncHandleRef.current = handle;
      setSyncHandle(handle);
      if (!(await ensureSyncPermission(handle, false))) return;
      const backup = await readBackupFromFolder(handle);
      if (cancelled || !backup) return;
      const base = loadSyncBase();
      const dirty =
        loadFromStorage<boolean>(LS_SYNC_DIRTY_KEY, false) === true || (base ? dataDiffersFromBase(base, localSnapshot()) : false);
      const decision = decideSyncAction({
        backupExportedAt: backup.data.exportedAt,
        lastSyncAt: loadFromStorage(LS_LAST_SYNC_KEY, null),
        dirty,
      });
      if (decision === 'skip') return;
      if (base) {
        const merged = mergeBackupData(base, localSnapshot(), sanitizeRemoteData(backup.data));
        if (!merged.conflicts.length) {
          await restoreBackupFiles(backup.files);
          if (cancelled) return;
          applySyncData(merged.data);
          await pushSyncData(handle, merged.data, backup.files);
          if (!cancelled) notify(t('nt.mergedFolder'));
          return;
        }
      }
      if (decision === 'conflict') {
        raiseSyncConflict();
      } else if (await applyRemoteBackup(backup)) {
        notify(t('nt.syncedFromFolder'));
      }
    })();
    return () => {
      cancelled = true;
    };
    // Runs once on mount by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-write: push local changes a few seconds after they happen.
  useEffect(() => {
    if (syncFirstRunRef.current) {
      syncFirstRunRef.current = false;
      return;
    }
    const handle = syncHandleRef.current;
    if (!handle) return;
    if (jobs.some((j) => j.timerRunning)) return;
    if (!syncConflictRef.current) markSyncDirty(true);
    const timer = window.setTimeout(async () => {
      if (syncConflictRef.current) return;
      if (!(await ensureSyncPermission(handle, false))) return;
      try {
        const remote = await readBackupFromFolder(handle);
        if (
          remote &&
          decideSyncAction({ backupExportedAt: remote.data.exportedAt, lastSyncAt: syncLastAtRef.current, dirty: true }) === 'conflict'
        ) {
          const base = loadSyncBase();
          if (base) {
            const merged = mergeBackupData(base, localSnapshot(), sanitizeRemoteData(remote.data));
            if (!merged.conflicts.length) {
              await restoreBackupFiles(remote.files);
              applySyncData(merged.data);
              await pushSyncData(handle, merged.data, remote.files);
              notify(t('nt.changesMerged'));
              return;
            }
          }
          raiseSyncConflict();
          return;
        }
        await pushSyncData(handle, localSnapshot());
      } catch {
        /* ignore: next change retries */
      }
    }, 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, settings, schedule, inventory, customModels]);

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
    try {
      localStorage.setItem(LS_INVENTORY_KEY, JSON.stringify(inventory));
    } catch {
      /* ignore */
    }
  }, [inventory]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_CUSTOM_MODELS_KEY, JSON.stringify(sanitizeCustomModels(customModels)));
    } catch {
      /* ignore */
    }
  }, [customModels]);

  useEffect(() => {
    document.documentElement.dataset.theme = 'obsidian';
    document.documentElement.dataset.accent = 'cobalt';
    document.documentElement.dataset.variant = 'shadcn';
  }, []);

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
  const selectedBrandPack = selectedBrandId ? BRAND_PACKS.find((p) => p.id === selectedBrandId) : undefined;
  const boxVariants = activeModel.oem.variants ?? [];
  const activeBoxVariant = boxVariants[boxVariantIdx] ?? boxVariants[0];

  const updateActiveJob = (updater: (job: VehicleJob) => VehicleJob) => {
    setJobs((prev) => prev.map((j) => (j.id === activeJob.id ? updater(j) : j)));
  };

  // Coalesce 3D config patches to one state update per frame: slider drags
  // fire dozens of events per second, and each one used to re-render the
  // whole workshop shell behind the Studio.
  const configRafRef = useRef<number | null>(null);
  const configPatchRef = useRef<Partial<Car3DConfig>>({});
  const handleUpdate3DConfig = (patch: Partial<Car3DConfig>) => {
    configPatchRef.current = { ...configPatchRef.current, ...patch };
    if (configRafRef.current !== null) return;
    configRafRef.current = requestAnimationFrame(() => {
      configRafRef.current = null;
      const merged = configPatchRef.current;
      configPatchRef.current = {};
      updateActiveJob((j) => ({ ...j, config3D: { ...j.config3D, ...merged } }));
    });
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
    notify(`${t('nt.modelLoaded')} ${file.name}`);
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
    notify(`${t('nt.pinAdded')} ${newPin.area}`);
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
    notify(t('nt.extraApproved'));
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
    notify(`${t('nt.addedPre')} ${part.oemCode} ${t('nt.to')} ${activeJob.plate}`);
  };

  const handleApplyOemPaint = (paint: OemPaintOption) => {
    handleUpdate3DConfig({
      bodyColor: paint.hex,
      finish: paint.finish,
      useOriginalPaint: false,
    });
    notify(`${t('nt.paintApplied')} ${paint.code} ${paint.name}`);
  };

  const handleApplyServicePack = (packId: string) => {
    const pack = SERVICE_PACK_TEMPLATES.find((p) => p.id === packId);
    if (!pack) return;
    const added: LineItem[] = pack.items.map((it, idx) => ({
      ...it,
      id: `pack-${packId}-${Date.now()}-${idx}`,
    }));
    updateActiveJob((j) => ({ ...j, items: [...j.items, ...added] }));
    notify(`${t('nt.addedColon')} ${pack.name}`);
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
      notify(`${t('nt.timerPaused')} (${Math.floor(secs / 60)}m ${secs % 60}s)`);
    } else {
      updateActiveJob((j) => ({ ...j, timerRunning: true }));
      notify(`${t('nt.timerRun')} (${formatEUR(settings.hourlyRateEur, 0, lang, settings.currency, settings.exchangeRate)}/h)`);
    }
  };

  const deletedLineRef = useRef<{ jobId: string; item: LineItem; index: number } | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      const del = deletedLineRef.current;
      if (!del) return;
      e.preventDefault();
      deletedLineRef.current = null;
      setJobs((prev) =>
        prev.map((j) => {
          if (j.id !== del.jobId) return j;
          const items = [...j.items];
          items.splice(Math.min(del.index, items.length), 0, del.item);
          return { ...j, items };
        })
      );
      notify(`${translate(lang, 'nt.lineRestored')} ${del.item.name}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lang]);

  // Stable callbacks (refs) so memoized ItemsTableRow rows don't re-render
  // when unrelated App state changes (e.g. typing in the quick-add form).
  const activeJobIdRef = useRef(activeJob.id);
  useEffect(() => {
    activeJobIdRef.current = activeJob.id;
  }, [activeJob.id]);
  const notifyRef = useRef(notify);
  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const handleQtyChange = useCallback((itemId: string, delta: number) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id !== activeJobIdRef.current
          ? j
          : {
              ...j,
              items: j.items
                .map((it) => (it.id === itemId ? { ...it, qty: Math.max(0, it.qty + delta) } : it))
                .filter((it) => it.qty > 0),
            }
      )
    );
  }, []);
  const handleCyclePartStatus = useCallback((itemId: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id !== activeJobIdRef.current
          ? j
          : {
              ...j,
              items: j.items.map((it) => {
                if (it.id !== itemId) return it;
                const currIdx = PART_STATUS_FLOW.indexOf(it.partStatus ?? 'Pendiente pedir');
                return { ...it, partStatus: PART_STATUS_FLOW[(currIdx + 1) % PART_STATUS_FLOW.length] };
              }),
            }
      )
    );
  }, []);
  const handleDeleteLine = useCallback((item: LineItem) => {
    if (!window.confirm(tRef.current('ws3.confirmDeleteLine'))) return;
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id !== activeJobIdRef.current) return j;
        deletedLineRef.current = {
          jobId: j.id,
          item,
          index: j.items.findIndex((x) => x.id === item.id),
        };
        return { ...j, items: j.items.filter((x) => x.id !== item.id) };
      })
    );
    notifyRef.current(`${tRef.current('nt.lineDeleted')} ${item.name}`);
  }, []);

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
    notify(`${t('nt.itemAdded')} ${item.name}`);
  };

  const handleMarkReady = () => {
    updateActiveJob((j) => ({
      ...j,
      status: 'ready',
      etd: 'Listo para recoger',
    }));
    notify(`${activeJob.plate} ${t('nt.markedReadySuffix')}`);
  };

  const activeFinancials = computeOrderFinancials(activeJob, settings.vatPct);
  const healthScore = computeVehicleHealthScore(activeJob);
  const itvInfo = getItvStatus(activeJob.techSheet?.nextItvDate);
  const vinInfo = decodeVin(activeJob.techSheet?.vin ?? '');
  const elapsedSec = activeJob.timerElapsedSec ?? 0;
  const formattedTimer = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(
    elapsedSec % 60
  ).padStart(2, '0')}`;

  const filteredJobs = useMemo(
    () =>
      jobs.filter((j) => {
        const model = getCarModelById(j.modelId);
        const matchesSearch = `${j.plate} ${j.otNumber} ${j.bay} ${model.brandName} ${model.modelName} ${j.client.name} ${j.techSheet?.vin ?? ''}`
          .toLowerCase()
          .includes(deferredSearch.toLowerCase());
        if (!matchesSearch) return false;
        if (fleetFilter === 'in_bay') return j.status !== 'ready';
        if (fleetFilter === 'ready') return j.status === 'ready';
        return true;
      }),
    [jobs, deferredSearch, fleetFilter]
  );

  const portalJob = portalJobId ? jobs.find((j) => j.id === portalJobId) ?? null : null;
  const waUrl = buildWhatsAppLink(activeJob, activeModel, settings.vatPct, settings.shopName, lang, settings.whatsappTemplate, settings.currency, settings.exchangeRate);
  const quoteInfo = quoteExpiry(activeJob);

  const statusLabel = (st: VehicleJob['status']) =>
    st === 'ready' ? 'Listo' : st === 'waiting_parts' ? 'Faltan piezas' : 'En box';
  const packLabel = (id: string, fallback: string) =>
    id === 'pack-rev'
      ? t('ws3.packRev')
      : id === 'pack-frenos'
        ? t('ws3.packFrenos')
        : id === 'pack-ev'
          ? t('ws3.packEv')
          : id === 'pack-det'
            ? t('ws3.packDet')
            : fallback;
  const handleSelectQueueJob = useCallback((id: string) => {
    setActiveJobId(id);
    setBoxVariantIdx(0);
  }, []);

  return (
    <div className="min-h-screen w-full text-[var(--ink-primary)] flex flex-col relative">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[60] focus:px-3 focus:py-1.5 focus:rounded-lg focus:bg-[var(--accent)] focus:text-white focus:text-xs focus:font-semibold"
      >
        {t('misc.skip')}
      </a>
      {/* 10. 2% FILM GRAIN OVERLAY */}
      <div className="film-grain-overlay" aria-hidden="true" />

      {/* TOP NAVIGATION BAR (8pt grid, tonal layer-1, specular bottom hairline) */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-layer-1)] border-b border-[var(--border-hairline)] px-4 lg:px-6 xl:px-8 2xl:px-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 lg:gap-6 h-full min-w-0">
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1" role="group" aria-label={t('misc.navBackForward')}>
              <button
                type="button"
                onClick={() => goNav(-1)}
                disabled={navHist.index <= 0}
                aria-label={t('misc.back')}
                aria-keyshortcuts="Alt+ArrowLeft"
                title={t('nav.back')}
                className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-layer-2)] transition-colors active:scale-[0.98] disabled:opacity-30 disabled:pointer-events-none min-w-11 min-h-11 inline-flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => goNav(1)}
                disabled={navHist.index >= navHist.stack.length - 1}
                aria-label={t('misc.forward')}
                aria-keyshortcuts="Alt+ArrowRight"
                title={t('nav.forward')}
                className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-layer-2)] transition-colors active:scale-[0.98] disabled:opacity-30 disabled:pointer-events-none min-w-11 min-h-11 inline-flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('boxes')}
              className="headline-tight font-bold text-base text-[var(--ink-primary)] flex items-center gap-2 hover:bg-[var(--bg-layer-2)] transition-colors active:scale-[0.98]"
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: 'var(--accent)' }}
              />
              Bayzen
            </button>
            <span className="hidden sm:inline text-[var(--border-strong)]">/</span>
            <select name="seleccionarsede"
              value={sedeId}
              onChange={(e) => setSedeId(e.target.value)}
              aria-label={t('misc.selectSite')}
              className="hidden sm:block bg-transparent text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded cursor-pointer max-w-44 truncate"
            >
              {SEDES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <nav aria-label={t('nav.aria')} className="no-scrollbar flex flex-1 min-w-0 items-center gap-1 h-full overflow-x-auto">
            {(
              [
                { id: 'overview', label: t('nav.overview') },
                { id: 'boxes', label: t('nav.boxes') },
                { id: 'oem', label: t('nav.oem') },
                { id: 'inventory', label: t('nav.inventory') },
                { id: 'schedule', label: t('nav.schedule') },
                { id: 'studio3d', label: t('nav.studio3d') },
              ] as const
            ).map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setSelectedBrandId(null);
                    setActiveTab(nav.id);
                  }}
                  className={`active:scale-[0.98] h-full px-3 text-xs font-medium border-b-2 transition whitespace-nowrap ${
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
          <button
            type="button"
            aria-label={t('action.newEntry')}
            aria-keyshortcuts="Alt+N"
            title={`${t('action.newEntry')} (Alt+N)`}
            onClick={() => setShowAddVehicle(true)}
            className="spring-btn accent-btn px-3.5 py-1.5 rounded-[8px] text-xs font-semibold flex items-center gap-1.5 hover:bg-[var(--bg-layer-2)] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden min-[600px]:inline">{t('action.newEntry')}</span>
          </button>
          <select
            aria-label={t('action.language')}
            title={t('action.language')}
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            className="h-8 px-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] text-[var(--ink-secondary)] text-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {LANG_LABELS[l]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="spring-btn p-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors"
            title={t('action.settings')}
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      {selectedBrandPack ? (
        <main id="main-content" tabIndex={-1} className="view-enter flex-1 w-full p-4 lg:p-6">
          <React.Suspense fallback={<div className="bento-tile p-5 h-96 animate-pulse" aria-hidden="true" aria-busy="true" />}>
          <BrandPanel
            lang={lang}
            currency={settings.currency}
            exchangeRate={settings.exchangeRate}
            pack={selectedBrandPack}
            jobs={jobs}
            onBack={() => setSelectedBrandId(null)}
            onOpenJob={(id) => {
              setActiveJobId(id);
              setSelectedBrandId(null);
              setActiveTab('boxes');
            }}
            onOpenModel3D={(model) => {
              handleSelectModelInStudio(model, true);
              setSelectedBrandId(null);
              setActiveTab('studio3d');
            }}
            onAddPartToOrder={handleAddOemPartToActiveOrder}
          />
          </React.Suspense>
        </main>
      ) : activeTab === 'studio3d' ? (
        <main id="main-content" tabIndex={-1} className="view-enter flex-1 w-full p-4 lg:p-6">
          <Studio3DWorkspace
            lang={lang}
            currency={settings.currency}
            exchangeRate={settings.exchangeRate}
            activeModel={activeModel}
            config={activeJob.config3D}
            pins={activeJob.pins}
            activeBayLabel={`${activeJob.bay} (${activeJob.plate})`}
            onSelectModel={handleSelectModelInStudio}
            onImportCustomGlb={handleImportCustomGlb}
            onChangeConfig={handleUpdate3DConfig}
            onAddPinAt={handleAddPinAt}
            onAddPartToOrder={handleAddOemPartToActiveOrder}
            onApplyToBay={() => {
              setActiveTab('boxes');
              notify(`${t('nt.configApplied')} ${activeJob.plate}`);
            }}
            onNotify={notify}
          />
        </main>
      ) : activeTab === 'oem' ? (
        <main id="main-content" tabIndex={-1} className="view-enter flex-1 w-full p-4 lg:p-6">
          <OemPartsWorkspace
            lang={lang}
            currency={settings.currency}
            exchangeRate={settings.exchangeRate}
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
      ) : activeTab === 'inventory' ? (
        <main id="main-content" tabIndex={-1} className="view-enter flex-1 w-full p-4 lg:p-6">
          <ErrorBoundary lang={lang} fallbackTitle={t('misc.errInventory')} resetKey="inventory">
            <React.Suspense fallback={<div className="bento-tile p-5 h-96 animate-pulse" aria-hidden="true" aria-busy="true" />}>
              <InventoryWorkspace
                lang={lang}
                currency={settings.currency}
                exchangeRate={settings.exchangeRate}
                items={inventory}
                onAddItem={(item) => setInventory((prev) => [item, ...prev])}
                onDeleteItem={(id) => setInventory((prev) => prev.filter((it) => it.id !== id))}
                onRegisterMovement={(itemId, movement: InventoryMovement) =>
                  setInventory((prev) =>
                    prev.map((it) =>
                      it.id === itemId
                        ? {
                            ...it,
                            stock: Math.max(0, it.stock + (movement.kind === 'entrada' ? movement.qty : -movement.qty)),
                            movements: [...it.movements, movement],
                          }
                        : it
                    )
                  )
                }
                onNotify={notify}
              />
            </React.Suspense>
          </ErrorBoundary>
        </main>
      ) : activeTab === 'overview' ? (
        <main id="main-content" tabIndex={-1} className="view-enter flex-1 w-full p-4 lg:p-6">
          <ErrorBoundary lang={lang} fallbackTitle={t('misc.errPanel')} resetKey="overview">
            <SecondaryViews
              lang={lang}
              currency={settings.currency}
              exchangeRate={settings.exchangeRate}
              tab="overview"
              jobs={jobs}
              schedule={schedule}
              vatPct={settings.vatPct}
              inventory={inventory}
              onAddScheduleSlot={(slot) => {
                setSchedule((prev) => [slot, ...prev]);
                notify(`${t('nt.slotSaved')} ${slot.car}`);
              }}
              onOpenJobInBoxes={(id) => {
                setActiveJobId(id);
                setActiveTab('boxes');
              }}
              onOpenClientPortal={(id) => setPortalJobId(id)}
              onOpenStudio3D={() => setActiveTab('studio3d')}
              onOpenBrand={(id) => setSelectedBrandId(id)}
            />
          </ErrorBoundary>
        </main>
      ) : activeTab === 'schedule' ? (
        <main id="main-content" tabIndex={-1} className="view-enter flex-1 w-full p-4 lg:p-6">
          <SecondaryViews
            lang={lang}
            currency={settings.currency}
            exchangeRate={settings.exchangeRate}
            tab="schedule"
            jobs={jobs}
            schedule={schedule}
            vatPct={settings.vatPct}
            onAddScheduleSlot={(slot) => {
              setSchedule((prev) => [slot, ...prev]);
              notify(`${t('nt.slotSaved')} ${slot.car}`);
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
        <div className="flex-1 flex flex-col lg:flex-row w-full min-h-0">
          {/* LEFT QUEUE (296px, Layer 1) */}
          <aside aria-label={t('misc.queueAria')} className="w-full lg:w-[264px] xl:w-[300px] 2xl:w-[344px] shrink-0 bg-[var(--bg-layer-1)] border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] flex flex-col lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)] lg:max-h-[calc(100dvh-6.5rem)]">
            <div className="p-4 border-b border-[var(--border-hairline)] space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  name="jobSearch"
                  aria-keyshortcuts="Control+K"
                  enterKeyHint="search"
                  spellCheck={false}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('ws.searchPh')}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]" aria-label={t('ws.searchPh')} />
              </div>

              <div className="flex items-center justify-between text-xs border-b border-[var(--border-hairline)] -mx-4 px-4">
                {(
                  [
                    { id: 'all', label: `${t('ws.fAll')} (${jobs.length})` },
                    { id: 'in_bay', label: `${t('ws.fInBay')} (${jobs.filter((j) => j.status !== 'ready').length})` },
                    { id: 'ready', label: `${t('ws.fReady')} (${jobs.filter((j) => j.status === 'ready').length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={fleetFilter === f.id}
                    onClick={() => setFleetFilter(f.id)}
                    className={`active:scale-[0.98] pb-2 text-[11px] font-medium border-b-2 transition ${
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

            <div
              ref={queueScrollRef}
              tabIndex={0}
              aria-label={t('misc.queueAria')}
              onScroll={(e) => setQueueScrollTop(e.currentTarget.scrollTop)}
              className="modal-scroll overflow-y-auto flex-1 min-h-0 max-h-[420px] lg:max-h-none"
            >
              {(() => {
                const pitch = queueRowH || 85;
                const start = Math.max(0, Math.floor(queueScrollTop / pitch) - 6);
                const end = Math.min(filteredJobs.length, Math.ceil((queueScrollTop + queueViewportH) / pitch) + 6);
                return (
                  <div
                    className="divide-y divide-[var(--border-hairline)]"
                    style={{ paddingTop: start * pitch, paddingBottom: Math.max(0, (filteredJobs.length - end) * pitch) }}
                  >
                    {filteredJobs.slice(start, end).map((job) => (
                      <QueueJobRow
                        key={job.id}
                        job={job}
                        selected={job.id === activeJob.id}
                        statusText={statusLabel(job.status)}
                        onSelect={handleSelectQueueJob}
                      />
                    ))}
                  </div>
                );
              })()}
            </div>

            <div className="p-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span>{jobs.filter((j) => j.status !== 'ready').length} {t('ws.carsActive')}</span>
              <button
                type="button"
                onClick={() => exportOrdersToCsv(jobs, getCarModelById, settings.vatPct)}
                className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1 transition-colors active:scale-[0.98]"
              >
                <Download className="w-3 h-3" aria-hidden="true" /> {t('ws.exportCsv')}
              </button>
            </div>
          </aside>

          {/* MAIN WORKSHEET (Radial Lighting + Scroll Parallax + 8pt Grid + Bento) */}
          <main
            id="main-content"
            tabIndex={-1}
            ref={stageRef}
            className="hero-radial-stage flex-1 min-w-0 p-4 sm:p-6 lg:p-8 xl:p-10 2xl:p-12 pb-16 space-y-6"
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
                  <h1 className="headline-tight text-2xl sm:text-[1.625rem] font-bold text-[var(--ink-primary)]">
                    {activeModel.brandName} {activeModel.modelName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${activeJob.plate} ${activeJob.techSheet?.vin ?? ''}`.trim()
                      );
                      notify(`${t('nt.copied')} ${activeJob.plate}`);
                    }}
                    className="spring-btn p-1.5 rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-layer-2)] min-w-11 min-h-11 inline-flex items-center justify-center transition-colors"
                    title={t('misc.copyPlateVin')}
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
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
                  <select name="boxasignado"
                    aria-label={t('ws3.boxAria')}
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
                  <select name="estadodelaorden"
                    aria-label={t('ws3.orderStatusAria')}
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
                    <select name="variantedelmodelo"
                      aria-label={t('ws3.modelVariantAria')}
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
                  onClick={() => setSelectedBrandId(activeModel.brandId)}
                  aria-label={`${t('ws3.openBrandPage')} ${activeModel.brandName} ${t('ws3.andKit')}`}
                  title={t('ws3.brandPartsTitle')}
                  className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] flex items-center gap-1.5 transition-colors"
                >
                  <Tags className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                  {t('ws2.brandParts')}
                </button>
                <button
                  type="button"
                  onClick={() => printOrderPdf(activeJob, activeModel, settings, activeBoxVariant, lang)}
                  className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    let quoteNumber = activeJob.quoteNumber;
                    let quoteIssuedAt = activeJob.quoteIssuedAt;
                    if (!quoteNumber) {
                      const now = new Date();
                      const res = nextInvoiceNumber(getInvoiceCounters('P'), 'P', now, maxInvoiceSeqInJobs(jobsRef.current, 'P', now.getFullYear()));
                      quoteNumber = res.number;
                      quoteIssuedAt = now.toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES');
                      storeInvoiceCounters(res.counters, 'P');
                      updateActiveJob((j) => ({ ...j, quoteNumber, quoteIssuedAt }));
                      notify(`${t('nt.quoteIssued')} ${quoteNumber}`);
                    }
                    printOrderPdf({ ...activeJob, quoteNumber, quoteIssuedAt }, activeModel, settings, activeBoxVariant, lang, {
                      docKindOverride: t('pdf.quote'),
                      docNumberOverride: quoteNumber,
                    });
                  }}
                  className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
                  {t('ws.quoteBtn')}
                </button>
                {quoteInfo && (
                  <span
                    role="status"
                    className={`text-[11px] font-medium ${quoteInfo.expired ? 'text-amber-500' : 'text-[var(--ink-muted)]'}`}
                  >
                    {quoteInfo.expired
                      ? t('ws3.quoteExpired')
                      : `${t('ws3.quoteValidUntil')} ${quoteInfo.expiresAt.toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES')}`}
                  </span>
                )}
                <a
                  href={buildInvoiceMailto(activeJob, settings, lang)}
                  className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] flex items-center gap-1.5 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
                  {t('ws3.emailInvoice')}
                </a>
                <button
                  type="button"
                  onClick={() => setPortalJobId(activeJob.id)}
                  className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] transition-colors"
                >
                  {t('ws3.portalBtn')}
                </button>
                {activeJob.status === 'ready' ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="spring-btn accent-btn px-4 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    {t('ws3.notifyWhatsApp')}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleMarkReady}
                    className="spring-btn accent-btn px-4 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--bg-layer-2)] transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('ws3.markReady')}
                  </button>
                )}
              </div>
            </div>

            {/* 3 FLAT TABS */}
            <div
              role="tablist"
              aria-label={t('ws3.tablistAria')}
              onKeyDown={(e) => {
                const ids = ['work', 'files', 'tech'] as const;
                const idx = ids.indexOf(sheetTab);
                let next: (typeof ids)[number] | null = null;
                if (e.key === 'ArrowRight') next = ids[(idx + 1) % ids.length];
                else if (e.key === 'ArrowLeft') next = ids[(idx + ids.length - 1) % ids.length];
                if (next) {
                  setSheetTab(next);
                  document.getElementById(`sheet-tab-${next}`)?.focus();
                }
              }}
              className="relative z-10 flex items-center gap-6 border-b border-[var(--border-hairline)]"
            >
              {(
                [
                  { id: 'work', label: `${t('ws.tabWork')} (${activeJob.items.length})` },
                  {
                    id: 'files',
                    label: `${t('ws.tabFiles')} (${(activeJob.photos?.length ?? 0) + (activeJob.documents?.length ?? 0)})`,
                  },
                  { id: 'tech', label: `${t('ws.tabTech')}` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`sheet-tab-${t.id}`}
                  aria-selected={sheetTab === t.id}
                  aria-controls={`sheet-panel-${t.id}`}
                  tabIndex={sheetTab === t.id ? 0 : -1}
                  onClick={() => setSheetTab(t.id)}
                  className={`active:scale-[0.98] pb-3 text-sm font-medium border-b-2 transition ${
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
              <div role="tabpanel" id="sheet-panel-work" aria-labelledby="sheet-tab-work" className="relative z-10 space-y-6">
                {/* 7. ASYMMETRIC BENTO GRID (Specular top borders + Ambient shadows + Spring hover + 8pt grid) */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Wide Bento Cell: Motivo de entrada */}
                  <div className="bento-tile bento-tile-interactive md:col-span-6 p-4 flex flex-col justify-between gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                      <span>{t('ws.entryReason')}</span>
                      <span className="font-mono-num text-[var(--ink-muted)]">
                        {t('ws.torque')} {activeModel.oem.wheelTorqueNm}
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
                    className="bento-tile bento-tile-interactive md:col-span-3 p-4 text-left flex flex-col justify-between gap-2 hover:border-[var(--border-strong)] transition-colors active:scale-[0.98]"
                    style={
                      activeJob.timerRunning
                        ? {
                            borderColor: 'var(--accent-border)',
                            backgroundColor: 'var(--accent-soft)',
                          }
                        : undefined
                    }
                    title={t('ws3.stopwatchTitle')}
                  >
                    <div className="flex items-center justify-between w-full text-[11px] font-medium text-[var(--ink-secondary)]">
                      <span>{t('ws.boxTime')}</span>
                      {activeJob.timerRunning ? (
                        <Pause className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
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
                      <span>{t('ws.totalVat')}</span>
                      <span className="text-[var(--ink-muted)]">
                        {activeJob.paymentStatus ?? t('ws.pending')}
                      </span>
                    </div>
                    <div className="headline-tight font-mono-num text-2xl font-bold text-[var(--ink-primary)]">
                      {formatEUR(activeFinancials.totalConIva, 2, lang, settings.currency, settings.exchangeRate)}
                    </div>
                  </div>
                </div>

                {/* Toolbar above parts table */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingItem((v) => !v)}
                      className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('ws.addPart')}
                    </button>
                    <select name="añadirpackdeservicio"
                      aria-label={t('ws.maintPackAria')}
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleApplyServicePack(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-1)] text-xs text-[var(--ink-secondary)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="">{t('ws.maintPackPh')}</option>
                      {SERVICE_PACK_TEMPLATES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {packLabel(p.id, p.name)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('oem')}
                    className="text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] underline underline-offset-4 transition-colors active:scale-[0.98]"
                  >
                    {t('ws.oemSearch')} ({activeModel.brandName} {activeModel.modelName})
                  </button>
                </div>

                {/* Inline Add Form */}
                {addingItem && (
                  <form
                    onSubmit={handleQuickAddItem}
                    className="bento-tile flex flex-wrap items-center gap-2 p-4"
                  >
                    <input name="descripcióndelapiezaomanodeobra"
                      type="text"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      placeholder={t('ws3.itemDescPh')}
                      className="flex-1 min-w-[220px] px-3 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                      autoFocus aria-label={t('ws3.itemDescPh')} list="kit-part-suggestions" />
                    <datalist id="kit-part-suggestions">
                      {activeModel.oem.spareParts.map((sp) => (
                        <option key={sp.oemCode} value={sp.name}>{sp.oemCode}</option>
                      ))}
                    </datalist>
                    <input name="precio"
                      type="number" min="0" inputMode="decimal"
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(e.target.value)}
                      placeholder={t('ws3.pricePh')}
                      className="w-28 px-3 py-1.5 text-xs font-mono-num bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)]" aria-label={t('ws3.pricePh')} />
                    <button
                      type="submit"
                      className="spring-btn accent-btn px-3.5 py-1.5 rounded-[8px] text-xs font-semibold hover:bg-[var(--bg-layer-2)] transition-colors"
                    >
                      {t('ws3.save')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingItem(false)}
                      className="px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98]"
                    >
                      {t('ws3.cancel')}
                    </button>
                  </form>
                )}

                {/* Clean Parts & Labor Table (Bento surface with specular top border & ambient shadow) */}
                <div className="bento-tile overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <caption className="sr-only">{t('ws3.caption')} {activeJob.otNumber}</caption>
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)] font-medium bg-[var(--bg-layer-2)]/60 hover:bg-[var(--bg-layer-2)] transition-colors">
                          <th scope="col" className="py-3 px-4 hidden min-[560px]:table-cell">Ref. OEM</th>
                          <th scope="col" className="py-3 px-4">{t('ws.thConcept')}</th>
                          <th scope="col" className="py-3 px-4">{t('ws.thPartStatus')}</th>
                          <th scope="col" className="py-3 px-4 text-center">{t('pdf.thQty')}</th>
                          <th scope="col" className="py-3 px-4 text-right">{t('pdf.thPrice')}</th>
                          <th scope="col" className="py-3 px-4 text-right">{t('pdf.thAmount')}</th>
                          <th scope="col" className="py-3 px-3"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {activeJob.items.map((item) => (
                          <ItemsTableRow
                            key={item.id}
                            item={item}
                            lang={lang}
                            currency={settings.currency ?? 'EUR'}
                            exchangeRate={settings.exchangeRate ?? 1}
                            onCycleStatus={handleCyclePartStatus}
                            onQtyChange={handleQtyChange}
                            onDeleteLine={handleDeleteLine}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Fiscal Totals Footer */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
                    <label className="flex items-center gap-2">
                      <span>{t('ws3.payStatusLbl')}</span>
                      <select
                        name="paymentStatus"
                        aria-label={t('ws3.payStatusAria')}
                        value={activeJob.paymentStatus ?? 'Pendiente'}
                        onChange={(e) => {
                          const status = e.target.value as PaymentStatus;
                          const patch = isPaidPaymentStatus(status) ? issueDocument(activeJob, 'invoice') : {};
                          updateActiveJob((j) => ({ ...j, paymentStatus: status, ...patch }));
                        }
                        }
                        className="px-2.5 py-1.5 rounded-[8px] bg-[var(--bg-layer-1)] border border-[var(--border-hairline)] text-[var(--ink-primary)] text-xs focus:outline-none focus:border-[var(--accent)]"
                      >
                        <option value="Pendiente">{t('ws.pending')}</option>
                        <option value="Señal pagada">{t('ws2.payDeposit')}</option>
                        <option value="Pagada TPV">{t('ws2.payCard')}</option>
                        <option value="Transferencia">{t('ws3.payTransfer')}</option>
                      </select>
                    </label>
                    {isPaidPaymentStatus(activeJob.paymentStatus) && !activeJob.invoiceNumber && (
                      <button
                        type="button"
                        onClick={() => updateActiveJob((j) => ({ ...j, ...issueDocument(activeJob, 'invoice') }))}
                        className="px-2.5 py-1.5 rounded-[8px] bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-90 transition-colors active:scale-[0.98]"
                      >
                        {t('ws2.emitInvoice')}
                      </button>
                    )}
                    {activeJob.invoiceNumber && (
                      <span className="font-mono-num text-[11px] px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Factura {activeJob.invoiceNumber}
                        {activeJob.invoiceIssuedAt ? ` · ${activeJob.invoiceIssuedAt}` : ''}
                        {activeJob.warrantyUntilDate
                          ? ` · Garantía hasta ${activeJob.warrantyUntilDate}${activeJob.warrantyUntilKm ? ` / ${activeJob.warrantyUntilKm.toLocaleString('es-ES')} km` : ''}`
                          : ''}
                      </span>
                    )}
                    {creditNotesOf(activeJob).map((note) => (
                      <span
                        key={note.number}
                        className="font-mono-num text-[11px] px-2 py-1 rounded-md bg-red-50 text-red-700 border border-red-200"
                      >
                        Rectif. {note.number} -{formatEUR(note.amountEur ?? activeFinancials.totalConIva, 2, lang, settings.currency, settings.exchangeRate)}
                      </span>
                    ))}
                    {activeJob.invoiceNumber && remainingCreditableEur(activeJob, activeFinancials.totalConIva) > 0 && (
                      <>
                        <input name="importearectificareneuros"
                          key={activeJob.id}
                          type="text"
                          inputMode="decimal"
                          value={creditAmount}
                          onChange={(e) => setCreditAmount(e.target.value)}
                          placeholder={`máx ${formatEUR(remainingCreditableEur(activeJob, activeFinancials.totalConIva), 2, lang, settings.currency, settings.exchangeRate)}`}
                          aria-label={t('ws3.creditAmountAria')}
                          className="w-28 px-2 py-1.5 rounded-[8px] bg-[var(--bg-layer-1)] border border-red-300 text-[var(--ink-primary)] text-xs font-mono-num focus:outline-none focus:border-red-400"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const max = remainingCreditableEur(activeJob, activeFinancials.totalConIva);
                            const amount = creditAmount.trim() ? parseLocalizedNumber(creditAmount) : max;
                            if (!Number.isFinite(amount) || amount <= 0 || amount > max + 0.005) {
                              notify(`${t('nt.invalidAmountPre')} ${formatEUR(max, 2, lang, settings.currency, settings.exchangeRate)}`);
                              return;
                            }
                            updateActiveJob((j) => ({ ...j, ...issueDocument(activeJob, 'credit', Math.round(amount * 100) / 100) }));
                            setCreditAmount('');
                          }}
                          className="px-2.5 py-1.5 rounded-[8px] bg-white text-red-600 border border-red-300 text-xs font-semibold hover:bg-red-50 transition-colors active:scale-[0.98]"
                        >
                          {t('ws3.issueCredit')}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="bento-tile w-full sm:w-80 p-4 space-y-1.5 text-xs">
                    <div className="flex justify-between text-[var(--ink-secondary)]">
                      <span>{t('pdf.base')}</span>
                      <span className="font-mono-num text-[var(--ink-primary)]">
                        {formatEUR(activeFinancials.baseImponible, 2, lang, settings.currency, settings.exchangeRate)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--ink-secondary)]">
                      <span>{t('pdf.vat')} ({settings.vatPct}%)</span>
                      <span className="font-mono-num text-[var(--ink-primary)]">
                        {formatEUR(activeFinancials.ivaEur, 2, lang, settings.currency, settings.exchangeRate)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[var(--border-hairline)] text-base font-bold text-[var(--ink-primary)]">
                      <span>{t('ws3.totalInvoice')}</span>
                      <span className="font-mono-num" style={{ color: 'var(--accent)' }}>
                        {formatEUR(activeFinancials.totalConIva, 2, lang, settings.currency, settings.exchangeRate)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: FOTOS Y FACTURAS */}
            {sheetTab === 'files' && (
              <div role="tabpanel" id="sheet-panel-files" aria-labelledby="sheet-tab-files" className="relative z-10">
                <VehicleDossierPanel
          lang={lang}
          currency={settings.currency}
          exchangeRate={settings.exchangeRate}
                  job={activeJob}
                  onUpdateJob={updateActiveJob}
                  onNotify={notify}
                />
              </div>
            )}

            {/* TAB 3: FICHA TÉCNICA, ITV Y DIAGNOSIS */}
            {sheetTab === 'tech' && (
              <div role="tabpanel" id="sheet-panel-tech" aria-labelledby="sheet-tab-tech" className="relative z-10 space-y-6">
                {/* Bento Technical Specs Grid */}
                <div className="bento-tile p-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 text-xs">
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">{t('ws2.vin')}</span>
                    <span className="font-mono-num font-medium text-[var(--ink-primary)]">
                      {activeJob.techSheet?.vin ?? t('ws2.notRegistered')}{' '}
                      {vinInfo.valid && (
                        <span className="text-[var(--ink-muted)]">
                          ({vinInfo.manufacturer.split(' ')[0]})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">{t('ws2.motStatus')}</span>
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
                    <span className="text-[var(--ink-secondary)]">{t('ws2.oil')}</span>
                    <span className="text-[var(--ink-primary)] text-right">
                      {activeModel.oem.oilOrCoolantSpec}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">{t('ws2.torqueTires')}</span>
                    <span className="font-mono-num text-[var(--ink-primary)]">
                      {activeModel.oem.wheelTorqueNm} ({activeModel.oem.tireSizeOem.split('·')[0].trim()})
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">{t('ws2.receipt')}</span>
                    <span className="font-mono-num text-[var(--ink-primary)]">
                      {activeJob.techSheet?.depositReceiptCode ?? activeJob.sealCode}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[var(--ink-secondary)]">{t('ws2.health')}</span>
                    <span className="font-mono-num text-[var(--ink-primary)]">
                      {healthScore}/100 · {activeBoxVariant ? `${activeBoxVariant.power}` : activeModel.power}
                    </span>
                  </div>
                </div>

                {/* Diagnostics Pro (Tires, Brakes, DTCs, HV, Notes) */}
                <React.Suspense fallback={<div className="bento-tile p-5 h-64 animate-pulse" aria-hidden="true" aria-busy="true" />}>
                  <DiagnosticsProPanel
                    lang={lang}
                    job={activeJob}
                    model={activeModel}
                    onUpdateJob={updateActiveJob}
                    onNotify={notify}
                  />
                </React.Suspense>

                {/* This car's own repair kit */}
                <section aria-label={`${t('st.kitTitle')} ${activeModel.brandName} ${activeModel.modelName}`} className="bento-tile p-5">
                  <h3 className="headline-tight text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                    {t('st.kitTitle')} · {activeModel.brandName} {activeModel.modelName}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    {activeModel.oem.serviceInterval} · {activeModel.oem.batteryOrTank} {t('ws2.kitSubSuffix')}
                  </p>
                  {activeModel.oem.spareParts.length === 0 ? (
                    <p className="mt-3 text-xs text-[var(--ink-muted)]">{t('ws2.noKit')}</p>
                  ) : (
                    <div className="mt-3 overflow-x-auto modal-scroll rounded-xl border border-[var(--border-hairline)]" tabIndex={0} aria-label={`${t('ws2.partsOf')} ${activeModel.brandName} ${activeModel.modelName}`}>
                      <table className="w-full text-left text-xs border-collapse">
                        <caption className="sr-only">{t('st.kitTitle')} {activeModel.brandName} {activeModel.modelName}</caption>
                        <thead>
                          <tr className="bg-[var(--bg-layer-2)] text-[var(--ink-muted)]">
                            <th scope="col" className="py-2.5 px-3 font-semibold">Ref. OEM</th>
                            <th scope="col" className="py-2.5 px-3 font-semibold">{t('oem.thPart')}</th>
                            <th scope="col" className="py-2.5 px-3 font-semibold">{t('oem.thAvail')}</th>
                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">{t('oem.thPriceFrom')}</th>
                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">{t('ws2.thWhere')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-hairline)]">
                          {activeModel.oem.spareParts.map((part) => (
                            <tr key={part.oemCode} className="hover:bg-[var(--bg-layer-1)] transition-colors">
                              <td className="py-2.5 px-3 font-mono-num text-[var(--ink-secondary)] whitespace-nowrap">{part.oemCode}</td>
                              <td className="py-2.5 px-3">
                                <span className="font-medium text-[var(--ink-primary)]">{part.name}</span>
                                <span className="block text-[10px] text-[var(--ink-muted)]">
                                  {part.category} · {part.supplierLabel}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-[var(--ink-secondary)]">{part.stockStatus}</td>
                              <td className="py-2.5 px-3 text-right font-mono-num">{formatEUR(part.priceEur, 2, lang, settings.currency, settings.exchangeRate)}</td>
                              <td className="py-2.5 px-3 whitespace-nowrap text-right">
                                <span className="inline-flex items-center gap-2">
                                  {part.officialBuyUrl && (
                                    <a
                                      href={part.officialBuyUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`${t('ws2.buy')} ${part.name} (${part.oemCode}) ${t('ws2.in')} ${part.supplierLabel}`}
                                      className="inline-flex items-center gap-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
                                    >
                                      {t('ws2.where')} <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleAddOemPartToActiveOrder(part)}
                                    aria-label={`${t('oem.addBtn')} ${part.oemCode} ${t('ws2.toThisOrder')}`}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[11px] font-semibold transition-opacity hover:opacity-85 active:scale-[0.98]"
                                  >
                                    <Plus className="w-3 h-3" aria-hidden="true" /> {t('oem.addBtn')}
                                  </button>
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}
          </main>
        </div>
      )}

      {/* MODALS */}
      {showAddVehicle && (
        <AddVehicleModal
          lang={lang}
          currency={settings.currency}
          exchangeRate={settings.exchangeRate}
          defaultTechnician={settings.team?.[0]}
          onClose={() => setShowAddVehicle(false)}
          onAdd={(newJob) => {
            setJobs((prev) => [newJob, ...prev]);
            setActiveJobId(newJob.id);
            setActiveTab('boxes');
            setSheetTab('work');
            setShowAddVehicle(false);
            notify(`${t('nt.entryRegistered')} ${newJob.plate} ${t('nt.inBay')} ${newJob.bay}`);
          }}
        />
      )}

      {portalJob && (
        <ClientPortalModal
          lang={lang}
          currency={settings.currency}
          exchangeRate={settings.exchangeRate}
          job={portalJob}
          model={getCarModelById(portalJob.modelId)}
          vatPct={settings.vatPct}
          shopName={settings.shopName}
          shopPhone={settings.phone}
          whatsappTemplate={settings.whatsappTemplate}
          onClose={() => setPortalJobId(null)}
          onApprovePin={(pinId) => handleApprovePin(portalJob.id, pinId)}
          onAcceptQuote={() => {
            const when = new Date().toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES');
            setJobs((prev) => prev.map((j) => (j.id === portalJob.id ? { ...j, quoteAcceptedAt: when } : j)));
            notify(t('nt.quoteAccepted'));
          }}
          onRejectPin={(pinId) => {
            setJobs((prev) =>
              prev.map((j) =>
                j.id === portalJob.id
                  ? { ...j, rejectedPinIds: [...(j.rejectedPinIds ?? []), pinId] }
                  : j
              )
            );
            notify(t('nt.extraRejected'));
          }}
          onRate={(stars) => {
            setJobs((prev) =>
              prev.map((j) => (j.id === portalJob.id ? { ...j, clientRating: stars } : j))
            );
            notify(`${t('nt.ratingSaved')} ${stars}/5`);
          }}
          onCopyLink={() => {
            navigator.clipboard?.writeText(window.location.href);
            notify(t('nt.linkCopied'));
          }}
        />
      )}

      {showSettings && (
        <WorkshopSettingsModal
          lang={lang}
          settings={settings}
          onSave={(next) => {
            setSettings(next);
            notify(t('nt.settingsSaved'));
          }}
          onResetDemo={() => {
            if (!window.confirm(t('nt.resetConfirm'))) return;
            localStorage.removeItem(LS_JOBS_KEY);
            localStorage.removeItem(LS_SCHEDULE_KEY);
            setJobs(INITIAL_JOBS);
            setSchedule(SCHEDULE_SLOTS as ScheduleSlot[]);
            setActiveJobId(INITIAL_JOBS[0].id);
            setShowSettings(false);
            notify(t('nt.demoRestored'));
          }}
          onClose={() => setShowSettings(false)}
          syncSupported={isSyncSupported()}
          syncLinked={syncHandle !== null}
          syncLastAt={syncLastAt}
          syncDirty={syncDirty}
          syncConflict={syncConflict}
          onLinkSyncFolder={handleLinkSyncFolder}
          onSyncNow={handleSyncNow}
          onResolveSyncLocal={handleResolveSyncLocal}
          onResolveSyncRemote={handleResolveSyncRemote}
          onExportBackupJson={handleExportBackupJson}
          onImportBackupJson={handleImportBackupJson}
        />
      )}

      {toast && (
        <div role="status" aria-live="polite" className="toast-enter bento-tile fixed bottom-5 right-5 z-50 text-xs font-medium pl-4 pr-2 py-2.5 text-[var(--ink-primary)] flex items-center gap-2">
          <span>{toast}</span>
          <button
            type="button"
            aria-label={t('misc.closeNotice')}
            title={t('misc.closeNotice')}
            onClick={() => setToast(null)}
            className="p-1 rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-layer-2)] transition-colors active:scale-[0.98] min-w-11 min-h-11 inline-flex items-center justify-center shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
