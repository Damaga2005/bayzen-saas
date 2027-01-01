import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  Check,
  Crosshair,
  ExternalLink,
  Eye,
  Layers,
  LayoutGrid,
  Lightbulb,
  Package,
  Plus,
  RotateCw,
  Search,
  Sliders,
  Sparkles,
  Upload,
  Wrench,
} from 'lucide-react';
import {
  ALL_CAR_MODELS,
  BRAND_PACKS,
  CALIPER_COLORS,
  PAINT_SWATCHES,
  WHEEL_COLORS,
} from '../data/carPacks';
import { formatEUR } from '../utils/workshopUtils';
import { translate, type Lang, type UiKey } from '../i18n';
import type {
  BayEnvironment,
  BrandPack,
  BrandPackId,
  CameraPreset,
  Car3DConfig,
  CarModelSpec,
  DamagePin,
  OemSparePart,
  PaintFinish,
  SpoilerType,
  WheelStyle,
} from '../types/workshop';
import { Car3DViewport, preloadCarGlb, type Car3DViewportHandle } from './Car3DViewport';
import { BrandLogo } from './BrandLogo';

interface Studio3DWorkspaceProps {
  activeModel: CarModelSpec;
  config: Car3DConfig;
  pins: DamagePin[];
  activeBayLabel?: string;
  onSelectModel: (model: CarModelSpec, applyDefaults?: boolean) => void;
  onImportCustomGlb?: (file: File) => void;
  onChangeConfig: (patch: Partial<Car3DConfig>) => void;
  onAddPinAt: (pos: [number, number, number]) => void;
  onApplyToBay?: () => void;
  onAddPartToOrder?: (part: OemSparePart) => void;
  onNotify: (msg: string) => void;
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}

const FINISH_OPTIONS: { id: PaintFinish; label: string }[] = [
  { id: 'gloss', label: 'Brillo' },
  { id: 'metallic', label: 'Metal.' },
  { id: 'satin', label: 'Satin.' },
  { id: 'matte', label: 'Mate' },
  { id: 'chrome', label: 'Cromo' },
];

const WHEEL_STYLES: { id: WheelStyle; label: string }[] = [
  { id: 'sport5', label: '5 Radios' },
  { id: 'mesh', label: 'Mesh Y' },
  { id: 'turbine', label: 'Aero' },
  { id: 'forged', label: 'Forged' },
];

const SPOILER_OPTIONS: { id: SpoilerType; label: string }[] = [
  { id: 'none', label: 'Limpio' },
  { id: 'ducktail', label: 'Ducktail' },
  { id: 'gt-wing', label: 'GT Wing' },
];

const ENV_OPTIONS: { id: BayEnvironment; label: string }[] = [
  { id: 'detailing-studio', label: 'Detailing LED' },
  { id: 'workshop', label: 'Box Taller' },
  { id: 'showroom', label: 'Showroom' },
];

const CAM_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'exterior34', label: 'Exterior 3/4' },
  { id: 'front', label: 'Frontal' },
  { id: 'side', label: 'Lateral' },
  { id: 'rear', label: 'Trasera' },
  { id: 'top', label: 'Cenital' },
  { id: 'chassis', label: 'Chasis' },
];


/** One catalog row. Memoized: with ~443 exact models in the list, rows must
 * not re-render when config sliders change the workspace on every tick. */
const ModelRow = React.memo(function ModelRow({
  model,
  isSelected,
  onSelect,
  onPreload,
}: {
  model: CarModelSpec;
  isSelected: boolean;
  onSelect: (model: CarModelSpec) => void;
  onPreload?: (model: CarModelSpec) => void;
}) {
  return (
    <button
      type="button"
      aria-current={isSelected ? 'true' : undefined}
      onClick={() => onSelect(model)}
      onMouseEnter={() => onPreload?.(model)}
      onFocus={() => onPreload?.(model)}
      className={`active:scale-[0.98] w-full h-14 text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
        isSelected
          ? 'bg-[#FFF7F4] border-[#C84B24] shadow-xs'
          : 'bg-[#FAF9F6] border-[#ECE7DF] hover:border-[#D5CEC4]'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          aria-hidden="true"
          className="w-7 h-7 rounded-lg border border-black/10 shrink-0 shadow-inner flex items-center justify-center text-[9px] font-bold text-white"
          style={{ backgroundColor: model.defaultColor }}
        >
          {model.badgeText}
        </span>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#1A1918] truncate flex items-center gap-1.5" title={`${model.brandName} ${model.modelName}`}>
            <span className="truncate" title={`${model.brandName} ${model.modelName}`}>{model.brandName} {model.modelName}</span>
            {model.hasExactGlb !== false ? (
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 shrink-0">
                3D
              </span>
            ) : (
              <span className="text-[9px] font-medium px-1.5 py-0.2 rounded bg-[#EFECE6] text-[#66625C] shrink-0">
                Silueta
              </span>
            )}
          </div>
          <div className="text-[10px] text-[#66625C] truncate" title={`${model.power} · ${model.trim}`}>
            {model.power} · {model.trim}
          </div>
        </div>
      </div>
      {isSelected && (
        <span className="w-5 h-5 rounded-full bg-[#C84B24] text-white flex items-center justify-center shrink-0">
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      )}
    </button>
  );
});

export const Studio3DWorkspace: React.FC<Studio3DWorkspaceProps> = ({
  activeModel,
  config,
  pins,
  activeBayLabel,
  onSelectModel,
  onImportCustomGlb,
  onChangeConfig,
  onAddPinAt,
  onApplyToBay,
  onAddPartToOrder,
  onNotify,
  lang = 'es',
  currency = 'EUR',
  exchangeRate = 1,
}) => {
  const t = (k: UiKey) => translate(lang, k);
  const viewportRef = useRef<Car3DViewportHandle>(null);
  const [selectedBrand, setSelectedBrand] = useState<BrandPackId | 'all'>('all');
  const [compareId, setCompareId] = useState<string>('');
  const compareModel = ALL_CAR_MODELS.find((m) => m.id === compareId);
  const selectedPack = BRAND_PACKS.find((p) => p.id === selectedBrand);
  const [onlyExact3D, setOnlyExact3D] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  // Typing stays instant: the 623-model filter runs on the deferred value.
  const deferredQuery = useDeferredValue(searchQuery);
  const [pinMode, setPinMode] = useState(false);
  const [activeCam, setActiveCam] = useState<CameraPreset>('exterior34');
  const [variantIdx, setVariantIdx] = useState(0);
  const [perfInfo, setPerfInfo] = useState<{ hz: string; ms: string } | null>(null);
  useEffect(() => {
    const read = () => {
      const el = document.querySelector('[data-refresh-hz]');
      const hz = el?.getAttribute('data-refresh-hz');
      if (hz) setPerfInfo({ hz, ms: el?.getAttribute('data-frame-ms') ?? '' });
    };
    read();
    const iv = setInterval(read, 1000);
    return () => clearInterval(iv);
  }, []);
  const finishLabel = (id: PaintFinish) =>
    id === 'gloss' ? t('st.finGloss') : id === 'metallic' ? t('st.finMetallic') : id === 'satin' ? t('st.finSatin') : id === 'matte' ? t('st.finMatte') : t('st.finChrome');
  const wheelLabel = (id: WheelStyle) => (id === 'sport5' ? t('st.wheelSport5') : id === 'turbine' ? 'Aero' : id === 'mesh' ? 'Mesh Y' : 'Forged');
  const spoilerLabel = (id: SpoilerType) => (id === 'none' ? t('st.spoilerClean') : id === 'ducktail' ? 'Ducktail' : 'GT Wing');
  const envLabel = (id: BayEnvironment) => (id === 'workshop' ? t('st.envWorkshop') : id === 'showroom' ? 'Showroom' : 'Detailing LED');
  const camLabel = (id: CameraPreset) =>
    id === 'front' ? t('st.camFront') : id === 'side' ? t('st.camSide') : id === 'rear' ? t('st.camRear') : id === 'top' ? t('st.camTop') : id === 'chassis' ? t('st.camChassis') : 'Exterior 3/4';

  const variants = activeModel.oem.variants ?? [];
  const activeVariant = variants[variantIdx] ?? variants[0];

  const totalExact3D = useMemo(
    () => BRAND_PACKS.reduce((sum, p) => sum + p.models.filter((m) => m.hasExactGlb !== false).length, 0),
    []
  );

  const filteredPacks = useMemo(
    () =>
      BRAND_PACKS.filter((pack) => (selectedBrand === 'all' ? true : pack.id === selectedBrand))
        .map((pack) => ({
          ...pack,
          models: pack.models.filter(
            (m) =>
              (!onlyExact3D || m.hasExactGlb !== false) &&
              `${m.brandName} ${m.modelName} ${m.trim}`
                .toLowerCase()
                .includes(deferredQuery.toLowerCase())
          ),
        }))
        .filter((pack) => pack.models.length > 0),
    [selectedBrand, onlyExact3D, deferredQuery]
  );

  // --- Virtualized model list: only rows near the viewport are mounted ---
  const listRef = useRef<HTMLDivElement>(null);
  const [listScrollTop, setListScrollTop] = useState(0);
  const [listViewportH, setListViewportH] = useState(600);
  const onSelectRef = useRef(onSelectModel);
  useEffect(() => {
    onSelectRef.current = onSelectModel;
  }, [onSelectModel]);
  const handleSelectRow = useCallback((model: CarModelSpec) => {
    setVariantIdx(0);
    onSelectRef.current(model, true);
  }, []);
  const handlePreloadRow = useCallback((model: CarModelSpec) => {
    if (model.hasExactGlb !== false && model.glbUrl) preloadCarGlb(model.glbUrl);
  }, []);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => setListViewportH(el.clientHeight || 600);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    // scrollTo fires the scroll handler, which syncs listScrollTop.
    listRef.current?.scrollTo(0, 0);
  }, [deferredQuery, selectedBrand, onlyExact3D]);
  const flatRows = useMemo(() => {
    const rows: { key: string; kind: 'header' | 'model'; pack: BrandPack; model?: CarModelSpec; height: number }[] = [];
    for (const pack of filteredPacks) {
      rows.push({ key: `h-${pack.id}`, kind: 'header', pack, height: 34 });
      for (const model of pack.models) rows.push({ key: model.id, kind: 'model', pack, model, height: 62 });
    }
    return rows;
  }, [filteredPacks]);
  const rowOffsets = useMemo(() => {
    const offs: number[] = [];
    let acc = 0;
    for (const r of flatRows) {
      offs.push(acc);
      acc += r.height;
    }
    return { offs, total: acc };
  }, [flatRows]);
  const WIN_OVERSCAN = 400;
  let winStart = 0;
  while (winStart < flatRows.length && rowOffsets.offs[winStart] + flatRows[winStart].height < listScrollTop - WIN_OVERSCAN) {
    winStart++;
  }
  let winEnd = winStart;
  while (winEnd < flatRows.length && rowOffsets.offs[winEnd] < listScrollTop + listViewportH + WIN_OVERSCAN) {
    winEnd++;
  }
  const winRows = flatRows.slice(winStart, winEnd);
  const padTop = rowOffsets.offs[winStart] ?? 0;
  const padBottom = winEnd > 0 ? rowOffsets.total - (rowOffsets.offs[winEnd - 1] + flatRows[winEnd - 1].height) : 0;

  const handleCam = (preset: CameraPreset) => {
    setActiveCam(preset);
    if (preset === 'chassis' && config.liftHeight < 0.4) {
      onChangeConfig({ liftHeight: 0.75, wireframeChassis: true });
    } else if (preset !== 'chassis' && config.wireframeChassis) {
      onChangeConfig({ wireframeChassis: false });
    }
    viewportRef.current?.setCameraPreset(preset);
  };

  const handleSnapshot = () => {
    const dataUrl = viewportRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `bayzen-3d-${activeModel.id}-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
    onNotify(`${t('nt.snapshotSaved')} ${activeModel.brandName} ${activeModel.modelName}`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
      {/* LEFT: Brand Packs Catalog */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-[#E9E4DC] p-3.5 flex flex-col max-h-[55dvh] lg:max-h-[calc(100dvh-112px)]">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#B13E1B]" aria-hidden="true" />
            <h2 className="font-display font-bold text-sm text-[#1A1918]">
              {t('st.packs')}
            </h2>
          </div>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F5F3EF] text-[#66625C]">
            {BRAND_PACKS.length} marcas · {BRAND_PACKS.reduce((s, p) => s + p.models.length, 0)} GLB
          </span>
        </div>

        {onImportCustomGlb && (
          <label className="mb-2.5 flex items-center justify-center gap-1.5 w-full py-1.5 px-3 rounded-xl border border-dashed border-[#C84B24]/60 bg-[#FFF8F5] hover:bg-[#FFF1EA] text-[#B13E1B] text-xs font-semibold cursor-pointer transition">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            {t('st.importGlb')}
            <input
              type="file"
              accept=".glb,.gltf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportCustomGlb(file);
                e.target.value = '';
              }}
            />
          </label>
        )}

        {/* Exact 3D vs All Models Filter */}
        <div className="grid grid-cols-2 gap-1 bg-[#F5F3EF] p-1 rounded-xl text-[11px] font-semibold mb-2.5">
          <button
            type="button"
            onClick={() => setOnlyExact3D(true)}
            aria-pressed={onlyExact3D}
            className={`active:scale-[0.98] py-1 rounded-lg transition ${
              onlyExact3D ? 'bg-white text-emerald-700 shadow-2xs' : 'text-[#66625C] hover:text-[#1A1918] hover:bg-white/70'
            }`}
          >
            {t('st.onlyExact')} ({totalExact3D})
          </button>
          <button
            type="button"
            onClick={() => setOnlyExact3D(false)}
            aria-pressed={!onlyExact3D}
            className={`active:scale-[0.98] py-1 rounded-lg transition ${
              !onlyExact3D ? 'bg-white text-[#1A1918] shadow-2xs' : 'text-[#66625C] hover:text-[#1A1918] hover:bg-white/70'
            }`}
          >
            {t('st.allModels')} ({BRAND_PACKS.reduce((s, p) => s + p.models.length, 0)})
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-2.5">
          <Search className="w-3.5 h-3.5 text-[#66625C] absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            name="modelSearch"
            enterKeyHint="search"
            spellCheck={false}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('st.searchPh')}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F7F5F1] border border-[#E9E4DC] rounded-lg focus:outline-none focus:border-[#C84B24]" aria-label={t('st.searchAria')} />
        </div>

        {/* Brand filter: one quiet select with the selected brand's logo */}
        <div className="flex items-center gap-2 mb-3">
          <span
            aria-hidden="true"
            className="w-10 h-10 shrink-0 rounded-xl border border-[#E9E4DC] bg-white flex items-center justify-center"
          >
            {selectedBrand === 'all' || !selectedPack ? (
              <LayoutGrid className="w-5 h-5 text-[#66625C]" aria-hidden="true" />
            ) : (
              <BrandLogo packId={selectedPack.id} packName={selectedPack.name} className="w-7 h-7" />
            )}
          </span>
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value as BrandPackId | 'all')}
            aria-label={t('st.brandFilterAria')}
            className="flex-1 min-w-0 px-2.5 py-2.5 text-xs bg-[#F7F5F1] border border-[#E9E4DC] rounded-xl text-[#4A4640] focus:outline-none focus:border-[#C84B24]"
          >
            <option value="all">Todas las marcas ({BRAND_PACKS.length})</option>
            {BRAND_PACKS.map((pack) => (
              <option key={pack.id} value={pack.id}>
                {pack.name.replace(' Pack', '')} ({pack.models.length})
              </option>
            ))}
          </select>
        </div>

        {/* Pack Models List (virtualized: only nearby rows are mounted) */}
        <div
          ref={listRef}
          tabIndex={0}
          aria-label={t('st.catalogAria')}
          onScroll={(e) => setListScrollTop(e.currentTarget.scrollTop)}
          className="modal-scroll overflow-y-auto pr-1 flex-1"
        >
          {flatRows.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-[#66625C]">{t('st.noModels')}</p>
          ) : (
            <div style={{ paddingTop: padTop, paddingBottom: padBottom }}>
              {winRows.map((row) =>
                row.kind === 'header' ? (
                  <div key={row.key} style={{ height: row.height }} className="flex items-start justify-between px-1 pt-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#66625C] inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="inline-flex">
                        <BrandLogo packId={row.pack.id} packName={row.pack.name} className="w-4 h-4" />
                      </span>
                      {row.pack.name}
                    </span>
                    <span className="text-[10px] text-[#66625C]">{row.pack.country}</span>
                  </div>
                ) : (
                  <div key={row.key} style={{ height: row.height }} className="pb-1.5">
                    <ModelRow
                      model={row.model as CarModelSpec}
                      isSelected={(row.model as CarModelSpec).id === activeModel.id}
                      onSelect={handleSelectRow}
                      onPreload={handlePreloadRow}
                    />
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* CENTER: Large Interactive 3D Viewport */}
      <div className="lg:col-span-6 flex flex-col gap-3 order-first lg:order-none">
        <div className="bg-white rounded-2xl border border-[#E9E4DC] p-3.5 flex flex-col flex-1">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded bg-[#1A1918] text-white">
                  3D STUDIO
                </span>
                <span className="text-xs text-[#B13E1B] font-medium">
                  {activeModel.brandName} · {activeModel.year}
                </span>
                {activeBayLabel && (
                  <span className="text-xs text-[#66625C]">· {t('st.linkedTo')} {activeBayLabel}</span>
                )}
              </div>
              <h1 className="font-display font-bold text-xl text-[#1A1918] mt-0.5">
                {activeModel.brandName} {activeModel.modelName}
              </h1>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSnapshot}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F5F3EF] hover:bg-[#EAE5DC] text-[#1A1918] transition active:scale-[0.98]"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                {t('st.snapshot')}
              </button>
              {onApplyToBay && (
                <button
                  type="button"
                  onClick={onApplyToBay}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#C84B24] hover:bg-[#B13E1B] text-white transition active:scale-[0.98]"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('st.applyBay')}
                </button>
              )}
            </div>
          </div>

          {/* Variant Selector Pills in 3D Studio */}
          {variants.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
              {variants.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariantIdx(idx)}
                  className={`active:scale-[0.98] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                    idx === variantIdx
                      ? 'bg-[#C84B24] text-white'
                      : 'bg-[#F5F3EF] text-[#6B665F] hover:bg-[#EAE5DC]'
                  }`}
                >
                  {v.name} · {v.power.split(' ')[0]} CV
                </button>
              ))}
            </div>
          )}

          {/* 3D Canvas */}
          <div className="relative rounded-xl overflow-hidden border border-[#E6E0D6] flex-1 min-h-[320px] sm:min-h-[400px] [contain:layout_paint]">
            <Car3DViewport
              lang={lang}
              currency={currency}
              exchangeRate={exchangeRate}
              ref={viewportRef}
              model={activeModel}
              config={config}
              pins={pins}
              pinPlacementMode={pinMode}
              onAddPinAt={(pos) => {
                onAddPinAt(pos);
                setPinMode(false);
              }}
              className="w-full h-full min-h-[320px] sm:min-h-[400px]"
            />

            {/* Top Left Floating Hint */}
            <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
              <span className="bg-black/60 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full max-w-[52vw] truncate [@media(pointer:coarse)]:hidden">
                {t('st.hintMouse')}
              </span>
              <span className="hidden bg-black/60 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full max-w-[52vw] truncate [@media(pointer:coarse)]:inline">
                {t('st.hintTouch')}
              </span>
            </div>

            {/* Top Right Quick Actions */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={config.autoRotate}
                onClick={() => onChangeConfig({ autoRotate: !config.autoRotate })}
                className={`active:scale-[0.98] p-2 min-w-11 min-h-11 inline-flex items-center justify-center rounded-lg backdrop-blur-md text-xs font-medium transition ${
                  config.autoRotate
                    ? 'bg-[#C84B24] text-white'
                    : 'bg-black/55 text-white hover:bg-black/75'
                }`}
                title={t('st.autoRotateTitle')}
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={config.wireframeChassis}
                onClick={() => onChangeConfig({ wireframeChassis: !config.wireframeChassis })}
                className={`active:scale-[0.98] p-2 min-w-11 min-h-11 inline-flex items-center justify-center rounded-lg backdrop-blur-md text-xs font-medium transition ${
                  config.wireframeChassis
                    ? 'bg-[#C84B24] text-white'
                    : 'bg-black/55 text-white hover:bg-black/75'
                }`}
                title={t('st.xrayTitle')}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={pinMode}
                onClick={() => setPinMode((v) => !v)}
                className={`active:scale-[0.98] flex items-center gap-1 px-3 py-1.5 min-h-11 rounded-lg backdrop-blur-md text-[11px] font-medium transition ${
                  pinMode
                    ? 'bg-[#C84B24] text-white ring-2 ring-white'
                    : 'bg-black/55 text-white hover:bg-black/75'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                {pinMode ? t('st.pinPlacing') : t('st.pinDamage')}
              </button>
            </div>

            {/* Bottom Camera Presets */}
            <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1 bg-black/55 backdrop-blur-md p-1 rounded-xl">
              {CAM_PRESETS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  aria-pressed={activeCam === cam.id}
                  onClick={() => handleCam(cam.id)}
                  className={`active:scale-[0.98] px-2.5 py-1.5 min-h-9 rounded-lg text-[11px] font-medium transition ${
                    activeCam === cam.id
                      ? 'bg-white text-[#1A1918]'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {camLabel(cam.id)}
                </button>
              ))}
            </div>
          {perfInfo && (
            <div className="pointer-events-none absolute bottom-3 right-3 bg-black/55 backdrop-blur-md text-white/90 px-2.5 py-1 rounded-full text-[10px] font-mono-num" aria-hidden="true">
              {perfInfo.hz} Hz{perfInfo.ms ? ` · ${perfInfo.ms} ms` : ''}
            </div>
          )}
          </div>

          {/* Spec Strip (Live from Selected Variant) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t border-[#EFECE6]">
            <div className="bg-[#FAF8F5] rounded-lg px-2.5 py-2">
              <div className="text-[10px] uppercase tracking-wide text-[#66625C]">{t('st.specPower')}</div>
              <div className="text-[11px] sm:text-xs font-mono-num font-semibold text-[#1A1918] mt-0.5 truncate" title={activeVariant ? `${activeVariant.power} · ${activeVariant.torque}` : activeModel.power}>
                {activeVariant ? `${activeVariant.power} · ${activeVariant.torque}` : activeModel.power}
              </div>
            </div>
            <div className="bg-[#FAF8F5] rounded-lg px-2.5 py-2">
              <div className="text-[10px] uppercase tracking-wide text-[#66625C]">0–100 · Vel. Máx</div>
              <div className="text-[11px] sm:text-xs font-mono-num font-semibold text-[#1A1918] mt-0.5 truncate" title={activeVariant ? `${activeVariant.accel0100} · ${activeVariant.topSpeed}` : activeModel.engine}>
                {activeVariant ? `${activeVariant.accel0100} · ${activeVariant.topSpeed}` : activeModel.engine}
              </div>
            </div>
            <div className="bg-[#FAF8F5] rounded-lg px-2.5 py-2">
              <div className="text-[10px] uppercase tracking-wide text-[#66625C]">{t('st.specWltp')}</div>
              <div className="text-xs font-semibold text-[#1A1918] mt-0.5 truncate" title={activeVariant ? activeVariant.consumptionOrRange : activeModel.drivetrain}>
                {activeVariant ? activeVariant.consumptionOrRange : activeModel.drivetrain}
              </div>
            </div>
            <div className="bg-[#FAF8F5] rounded-lg px-2.5 py-2">
              <div className="text-[10px] uppercase tracking-wide text-[#66625C]">PVP Oficial</div>
              <div className="text-xs font-mono-num font-bold text-[#B13E1B] mt-0.5">
                {activeVariant ? formatEUR(activeVariant.priceFromEur, 0, lang, currency, exchangeRate) : `${activeModel.lengthMm} mm`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Live 3D Customizer & Modifiers */}
      <div tabIndex={0} className="modal-scroll lg:col-span-3 bg-white rounded-2xl border border-[#E9E4DC] p-3.5 space-y-4 overflow-y-auto max-h-[70dvh] lg:max-h-[calc(100dvh-112px)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#B13E1B]" aria-hidden="true" />
            <h2 className="font-display font-bold text-sm text-[#1A1918]">
              {t('st.modifier')}
            </h2>
          </div>
          <Sparkles className="w-3.5 h-3.5 text-[#B13E1B]" aria-hidden="true" />
        </div>

        {/* Paint & PPF Finish */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66625C]">
              {t('st.paintVinyl')}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeConfig({ useOriginalPaint: !config.useOriginalPaint })}
                className={`active:scale-[0.98] px-2 py-0.5 rounded-md text-[10px] font-semibold transition ${
                  config.useOriginalPaint
                    ? 'bg-[#1A1918] text-white'
                    : 'bg-[#F5F3EF] text-[#6B665F] hover:bg-[#EAE5DC]'
                }`}
              >
                {t('st.oemOriginal')}
              </button>
              <label className="flex items-center gap-1 text-[11px] text-[#66625C] cursor-pointer">
                <input
                  type="color"
                  name="bodyColor"
                  aria-label={t('st.bodyColorAria')}
                  value={config.bodyColor}
                  onChange={(e) =>
                    onChangeConfig({ bodyColor: e.target.value, useOriginalPaint: false })
                  }
                  className="w-5 h-5 rounded border border-[#E9E4DC] cursor-pointer bg-transparent"
                />
              </label>
            </div>
          </div>
          {/* Official OEM Paint Codes for Active Model */}
          {activeModel.oem.oemPaints.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-medium text-[#66625C]">
                {t('st.stockColors')} {activeModel.brandName} ({activeModel.modelName}):
              </div>
              <div className="flex flex-wrap gap-1">
                {activeModel.oem.oemPaints.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        bodyColor: p.hex,
                        finish: p.finish,
                        useOriginalPaint: false,
                      })
                    }
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#FAF8F5] hover:bg-[#FFF3EE] border border-[#EAE5DC] text-[10px] transition-colors active:scale-[0.98]"
                    title={`${p.code} · ${p.name}`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20"
                      style={{ backgroundColor: p.hex }}
                    />
                    <span className="font-mono-num font-bold text-[#1A1918]">{p.code}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-6 gap-1.5">
            {PAINT_SWATCHES.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.name}
                onClick={() =>
                  onChangeConfig({ bodyColor: swatch.hex, useOriginalPaint: false })
                }
                className={`active:scale-[0.98] h-7 rounded-lg border transition ${
                  !config.useOriginalPaint &&
                  config.bodyColor.toLowerCase() === swatch.hex.toLowerCase()
                    ? 'ring-2 ring-[#C84B24] ring-offset-1 border-black/20 scale-105'
                    : 'border-black/15 hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>

          <div className="grid grid-cols-5 gap-1 pt-1">
            {FINISH_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={!config.useOriginalPaint && config.finish === f.id}
                onClick={() => onChangeConfig({ finish: f.id, useOriginalPaint: false })}
                className={`active:scale-[0.98] py-1 rounded-lg text-[11px] font-medium transition ${
                  !config.useOriginalPaint && config.finish === f.id
                    ? 'bg-[#1A1918] text-white'
                    : 'bg-[#F5F3EF] text-[#6B665F] hover:bg-[#EAE5DC]'
                }`}
              >
                {finishLabel(f.id)}
              </button>
            ))}
          </div>
        </div>

        {/* Wheels & Calipers */}
        <div className="space-y-2 pt-3 border-t border-[#EFECE6]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66625C]">
            {t('st.wheelsCalipers')}
          </span>
          <div className="grid grid-cols-4 gap-1">
            {WHEEL_STYLES.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-pressed={config.wheelStyle === w.id}
                onClick={() => onChangeConfig({ wheelStyle: w.id })}
                className={`active:scale-[0.98] py-1.5 rounded-lg text-[11px] font-medium transition ${
                  config.wheelStyle === w.id
                    ? 'bg-[#1A1918] text-white'
                    : 'bg-[#F5F3EF] text-[#6B665F] hover:bg-[#EAE5DC]'
                }`}
              >
                {wheelLabel(w.id)}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-[#66625C]">{t('st.wheelFinish')}</span>
            <div className="flex items-center gap-1.5">
              {WHEEL_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={`Color de llanta ${c.name}`}
                  title={c.name}
                  onClick={() => onChangeConfig({ wheelColor: c.hex })}
                  className={`transition-all hover:scale-110 active:scale-[0.98] w-5 h-5 rounded-full border ${
                    config.wheelColor === c.hex
                      ? 'ring-2 ring-[#C84B24] ring-offset-1 border-black/30'
                      : 'border-black/20'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#66625C]">{t('st.calipers')}</span>
            <div className="flex items-center gap-1.5">
              {CALIPER_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={`Color de pinza ${c.name}`}
                  title={c.name}
                  onClick={() => onChangeConfig({ caliperColor: c.hex })}
                  className={`transition-all hover:scale-110 active:scale-[0.98] w-5 h-5 rounded-full border ${
                    config.caliperColor === c.hex
                      ? 'ring-2 ring-[#C84B24] ring-offset-1 border-black/30'
                      : 'border-black/20'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Aero, Suspension & Lift */}
        <div className="space-y-3 pt-3 border-t border-[#EFECE6]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66625C]">
            {t('st.aeroLift')}
          </span>

          <div className="grid grid-cols-3 gap-1">
            {SPOILER_OPTIONS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                aria-pressed={config.spoiler === sp.id}
                onClick={() => onChangeConfig({ spoiler: sp.id })}
                className={`active:scale-[0.98] py-1.5 rounded-lg text-[11px] font-medium transition ${
                  config.spoiler === sp.id
                    ? 'bg-[#C84B24] text-white'
                    : 'bg-[#F5F3EF] text-[#6B665F] hover:bg-[#EAE5DC]'
                }`}
              >
                {spoilerLabel(sp.id)}
              </button>
            ))}
          </div>

          {/* Hydraulic Lift Slider */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-[#66625C] flex items-center gap-1">
                <Wrench className="w-3 h-3 text-[#B13E1B]" aria-hidden="true" /> {t('st.lift')}
              </span>
              <span className="font-mono-num font-semibold text-[#1A1918]">
                {(config.liftHeight * 100).toFixed(0)} cm
              </span>
            </div>
            <input name="alturadelelevadorhidráulicoencentímetros"
              type="range"
              aria-valuetext={`${Math.round(config.liftHeight * 100)} centímetros`}
              aria-label={t('st.liftAria')}
              min={0}
              max={1.1}
              step={0.05}
              value={config.liftHeight}
              onChange={(e) => onChangeConfig({ liftHeight: parseFloat(e.target.value) })}
              className="w-full bayzen-slider"
            />
          </div>

          {/* Ride Height Slider */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-[#66625C]">{t('st.suspHeight')}</span>
              <span className="font-mono-num font-semibold text-[#1A1918]">
                {config.rideHeight >= 0 ? `+${Math.round(config.rideHeight * 1000)}` : Math.round(config.rideHeight * 1000)} mm
              </span>
            </div>
            <input name="alturadesuspensióncoiloverenmilímetros"
              type="range"
              aria-valuetext={`${Math.round(config.rideHeight * 1000)} milímetros`}
              aria-label={t('st.suspAria')}
              min={-0.06}
              max={0.07}
              step={0.01}
              value={config.rideHeight}
              onChange={(e) => onChangeConfig({ rideHeight: parseFloat(e.target.value) })}
              className="w-full bayzen-slider"
            />
          </div>

          {/* Window Tint */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-[#66625C]">{t('st.tintIR')}</span>
              <span className="font-mono-num font-semibold text-[#1A1918]">
                {Math.round(config.windowTint * 100)}%
              </span>
            </div>
            <input name="tintadodecristalesirenporcentaje"
              type="range"
              aria-valuetext={`${Math.round(config.windowTint * 100)} por ciento`}
              aria-label={t('st.tintAria')}
              min={0.2}
              max={0.92}
              step={0.04}
              value={config.windowTint}
              onChange={(e) => onChangeConfig({ windowTint: parseFloat(e.target.value) })}
              className="w-full bayzen-slider"
            />
          </div>
        </div>

        {/* Studio Environment & Lighting */}
        <div className="space-y-2.5 pt-3 border-t border-[#EFECE6]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66625C]">
            {t('st.envBox')}
          </span>
          <div className="grid grid-cols-3 gap-1">
            {ENV_OPTIONS.map((env) => (
              <button
                key={env.id}
                type="button"
                aria-pressed={config.environment === env.id}
                onClick={() => onChangeConfig({ environment: env.id })}
                className={`active:scale-[0.98] py-1.5 rounded-lg text-[11px] font-medium transition ${
                  config.environment === env.id
                    ? 'bg-[#1A1918] text-white'
                    : 'bg-[#F5F3EF] text-[#6B665F] hover:bg-[#EAE5DC]'
                }`}
              >
                {envLabel(env.id)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              aria-pressed={config.lightsOn}
              onClick={() => onChangeConfig({ lightsOn: !config.lightsOn })}
              className={`active:scale-[0.98] flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition hover:border-[#C84B24] ${
                config.lightsOn
                  ? 'bg-[#FFF7F4] border-[#C84B24] text-[#B13E1B]'
                  : 'bg-[#F7F5F1] border-[#E9E4DC] text-[#6B665F]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              {t('st.lightsLed')} {config.lightsOn ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              aria-pressed={config.wireframeChassis}
              onClick={() => onChangeConfig({ wireframeChassis: !config.wireframeChassis })}
              className={`active:scale-[0.98] flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition hover:border-[#C84B24] ${
                config.wireframeChassis
                  ? 'bg-[#1A1918] border-[#1A1918] text-white'
                  : 'bg-[#F7F5F1] border-[#E9E4DC] text-[#6B665F]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              {t('st.chassisXray')}
            </button>
          </div>

          {/* Compare with another model */}
          <div className="space-y-2 pt-3 border-t border-[#EFECE6]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66625C] flex items-center gap-1.5">
              <ArrowLeftRight className="w-3 h-3 text-[#B13E1B]" aria-hidden="true" /> {t('st.compareAnother')}
            </span>
            <select
              value={compareId}
              onChange={(e) => setCompareId(e.target.value)}
              aria-label={t('st.compareAria')}
              className="w-full px-2.5 py-2 text-xs bg-[#F7F5F1] border border-[#E9E4DC] rounded-xl text-[#4A4640] focus:outline-none focus:border-[#C84B24]"
            >
              <option value="">{t('st.noCompare')}</option>
              {BRAND_PACKS.map((pack) => (
                <optgroup key={pack.id} label={pack.name.replace(' Pack', '')}>
                  {pack.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.brandName} {m.modelName}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {compareModel && (
              <div className="animate-rise rounded-xl border border-[#E9E4DC] overflow-hidden" role="table" aria-label={`Comparativa ${activeModel.brandName} ${activeModel.modelName} frente a ${compareModel.brandName} ${compareModel.modelName}`}>
                {[
                  [t('st.cmpPower'), activeModel.power, compareModel.power],
                  [t('st.cmpTorque'), activeModel.torque, compareModel.torque],
                  [t('st.cmpDrive'), activeModel.drivetrain, compareModel.drivetrain],
                  [t('st.cmpEngine'), activeModel.engine, compareModel.engine],
                  [t('st.cmpSize'), `${activeModel.lengthMm}×${activeModel.widthMm}×${activeModel.heightMm} mm`, `${compareModel.lengthMm}×${compareModel.widthMm}×${compareModel.heightMm} mm`],
                  [t('st.cmpOil'), activeModel.oem.oilOrCoolantSpec, compareModel.oem.oilOrCoolantSpec],
                  [t('st.cmpTires'), activeModel.oem.tireSizeOem, compareModel.oem.tireSizeOem],
                  [t('st.cmpTorqueW'), activeModel.oem.wheelTorqueNm, compareModel.oem.wheelTorqueNm],
                  [t('oem.thPriceFrom'), activeModel.oem.variants?.[0] ? formatEUR(activeModel.oem.variants[0].priceFromEur, 2, lang, currency, exchangeRate) : '—', compareModel.oem.variants?.[0] ? formatEUR(compareModel.oem.variants[0].priceFromEur, 2, lang, currency, exchangeRate) : '—'],
                ].map(([label, a, b]) => (
                  <div key={label} className="grid grid-cols-[86px_1fr_1fr] gap-2 px-2.5 py-1.5 text-[11px] border-b border-[#F0ECE5] last:border-b-0">
                    <span className="text-[#66625C]">{label}</span>
                    <span className={`font-mono-num px-1.5 py-0.5 rounded ${a !== b ? 'bg-[var(--bg-layer-3)] font-semibold ring-1 ring-inset ring-[var(--accent-border)]' : 'text-[var(--ink-secondary)]'}`}>{a}</span>
                    <span className={`font-mono-num px-1.5 py-0.5 rounded ${a !== b ? 'bg-[var(--bg-layer-3)] font-semibold' : 'text-[var(--ink-secondary)]'}`}>{b}</span>
                  </div>
                ))}
                <div className="px-2.5 py-1.5 text-[10px] text-[#66625C] bg-[#FAF8F5]">
                  {activeModel.brandName} {activeModel.modelName} · {compareModel.brandName} {compareModel.modelName}
                </div>
              </div>
            )}
          </div>

          {/* Repair kit for this model */}
          <div className="space-y-2 pt-3 border-t border-[#EFECE6]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66625C] flex items-center gap-1.5">
              <Wrench className="w-3 h-3 text-[#B13E1B]" aria-hidden="true" /> {t('st.kitTitle')}
            </span>
            <p className="text-[11px] text-[#66625C]">
              {activeModel.oem.serviceInterval} · {activeModel.oem.batteryOrTank}
            </p>
            {activeModel.oem.spareParts.length === 0 ? (
              <p className="text-[11px] text-[#66625C]">{t('st.noKit')}</p>
            ) : (
              <ul className="space-y-1">
                {activeModel.oem.spareParts.map((part) => (
                  <li key={part.oemCode} className="flex items-center gap-2 rounded-lg border border-[#EFECE6] bg-[#FAF8F5] px-2.5 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-[#1A1918] truncate" title={part.name}>
                        {part.name}
                      </span>
                      <span className="block text-[10px] text-[#66625C] font-mono-num">
                        {part.oemCode} · {formatEUR(part.priceEur)}
                      </span>
                    </span>
                    {part.officialBuyUrl && (
                      <a
                        href={part.officialBuyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Comprar ${part.name} (${part.oemCode}) en ${part.supplierLabel}`}
                        title={`Comprar en ${part.supplierLabel}`}
                        className="p-1.5 rounded-md text-[#66625C] hover:text-[#1A1918] transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                    {onAddPartToOrder && (
                      <button
                        type="button"
                        onClick={() => onAddPartToOrder(part)}
                        aria-label={`${t('oem.addBtn')} ${part.oemCode} ${t('brand.toActiveOrder')}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#1A1918] text-white text-[11px] font-semibold transition-colors hover:bg-[#33312E] active:scale-[0.98] shrink-0"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" /> {t('oem.addBtn')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
