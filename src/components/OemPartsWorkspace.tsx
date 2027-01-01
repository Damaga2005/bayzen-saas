import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Plus, Search } from 'lucide-react';
import { BRAND_PACKS, getBrandPackById } from '../data/carPacks';
import { translate, type Lang, type UiKey } from '../i18n';
import { formatEUR } from '../utils/workshopUtils';
import type {
  BrandPackId,
  CarModelSpec,
  OemPaintOption,
  OemSparePart,
} from '../types/workshop';

interface OemPartsWorkspaceProps {
  activeModel: CarModelSpec;
  activeBayLabel: string;
  onSelectModel: (model: CarModelSpec) => void;
  onApplyOemPaint: (paint: OemPaintOption) => void;
  onAddPartToOrder: (part: OemSparePart) => void;
  onOpenIn3D: (model: CarModelSpec) => void;
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}

const PRIORITY_WORKSHOP_BRANDS = [
  'volkswagen',
  'seat-cupra',
  'peugeot',
  'renault',
  'citroen',
  'opel',
  'toyota',
  'hyundai',
  'kia',
  'dacia',
  'ford',
  'bmw',
  'mercedes',
  'audi',
  'mg',
  'byd',
  'tesla',
  'nissan',
  'fiat',
  'volvo',
];

/** One OEM parts row. Memoized: typing in the parts filter (deferred) or
 * switching variants no longer re-renders untouched rows; the add handler
 * is stabilized through a ref in the parent. */
const OemPartRow = React.memo(function OemPartRow({
  part,
  lang,
  currency,
  exchangeRate,
  onAdd,
}: {
  part: OemSparePart;
  lang: Lang;
  currency: string;
  exchangeRate: number;
  onAdd: (p: OemSparePart) => void;
}) {
  const t = (k: UiKey) => translate(lang, k);
  return (
    <tr className="cv-auto hover:bg-[var(--bg-layer-2)]/70 transition">
      <td className="py-3.5 px-4 font-mono-num font-medium text-[var(--ink-primary)] whitespace-nowrap">
        {part.oemCode}
      </td>
      <td className="py-3.5 px-4">
        <div className="font-medium text-[var(--ink-primary)]">{part.name}</div>
        <div className="text-[11px] text-[var(--ink-muted)]">{part.supplierLabel}</div>
      </td>
      <td className="py-3.5 px-4 text-[var(--ink-secondary)] hidden sm:table-cell">{part.stockStatus}</td>
      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[var(--ink-primary)]">
        {formatEUR(part.priceEur, 2, lang, currency, exchangeRate)}
      </td>
      <td className="py-3.5 px-4 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-3">
          <a
            href={part.officialBuyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1"
          >
            Portal
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
          <button
            type="button"
            aria-label={`${t('oem.addBtn')} ${part.oemCode} ${t('oem.addToOrder')}`}
            onClick={() => onAdd(part)}
            className="spring-btn accent-btn px-2.5 py-1 rounded-[7px] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[var(--bg-layer-2)] transition-colors"
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
            {t('oem.addBtn')}
          </button>
        </div>
      </td>
    </tr>
  );
});

export const OemPartsWorkspace: React.FC<OemPartsWorkspaceProps> = ({
  activeModel,
  activeBayLabel,
  onSelectModel,
  onApplyOemPaint,
  onAddPartToOrder,
  onOpenIn3D,
  lang = 'es',
  currency = 'EUR',
  exchangeRate = 1,
}) => {
  const t = (k: UiKey) => translate(lang, k);
  const addPartRef = useRef(onAddPartToOrder);
  useEffect(() => {
    addPartRef.current = onAddPartToOrder;
  }, [onAddPartToOrder]);
  const handleAddPart = useCallback((part: OemSparePart) => addPartRef.current(part), []);
  const [selectedBrandId, setSelectedBrandId] = useState<BrandPackId>(activeModel.brandId);
  const [selectedModel, setSelectedModel] = useState<CarModelSpec>(activeModel);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [compareIdxs, setCompareIdxs] = useState<number[]>([]);
  const toggleCompare = (idx: number) => {
    setCompareIdxs((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : prev.length >= 2 ? [prev[1], idx] : [...prev, idx]
    );
  };
  const [partSearch, setPartSearch] = useState('');
  const deferredPartSearch = useDeferredValue(partSearch);

  const { commonBrands, otherBrands } = useMemo(() => {
    const common = PRIORITY_WORKSHOP_BRANDS.map((id) =>
      BRAND_PACKS.find((b) => b.id === id)
    ).filter((b): b is NonNullable<typeof b> => Boolean(b));
    const others = BRAND_PACKS.filter((b) => !PRIORITY_WORKSHOP_BRANDS.includes(b.id)).sort(
      (a, b) => a.name.localeCompare(b.name)
    );
    return { commonBrands: common, otherBrands: others };
  }, []);

  const brandPack = getBrandPackById(selectedBrandId);
  const variants = selectedModel.oem.variants ?? [];
  const activeVariant = variants[selectedVariantIdx] ?? variants[0];

  const handleBrandChange = (brandId: BrandPackId) => {
    setSelectedBrandId(brandId);
    const pack = getBrandPackById(brandId);
    if (pack.models[0]) {
      setSelectedModel(pack.models[0]);
      setSelectedVariantIdx(0);
      onSelectModel(pack.models[0]);
    }
    setPartSearch('');
  };

  const handleModelChange = (modelId: string) => {
    const m = brandPack.models.find((x) => x.id === modelId);
    if (!m) return;
    setSelectedModel(m);
    setSelectedVariantIdx(0);
    setCompareIdxs([]);
    onSelectModel(m);
  };

  const filteredParts = useMemo(
    () =>
      selectedModel.oem.spareParts.filter((p) =>
        `${p.oemCode} ${p.name} ${p.category}`
          .toLowerCase()
          .includes(deferredPartSearch.toLowerCase())
      ),
    [selectedModel, deferredPartSearch]
  );

  return (
    <div className="space-y-6">
      {/* Clean Top Selector Bar (Bento surface + native dropdowns) */}
      <div className="bento-tile p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-[var(--ink-secondary)] mb-1">{t('oem.brand')}</label>
            <select name="marca"
              value={selectedBrandId}
              onChange={(e) => handleBrandChange(e.target.value)}
              className="w-52 px-3 py-2 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]" aria-label={t('oem.brand')}>
              <optgroup label={t('oem.commonBrands')}>
                {commonBrands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.models.length})
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('oem.otherBrands')}>
                {otherBrands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.models.length})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--ink-secondary)] mb-1">{t('oem.model')}</label>
            <select name="modelo"
              value={selectedModel.id}
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-64 px-3 py-2 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]" aria-label={t('oem.model')}>
              {brandPack.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.modelName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onOpenIn3D(selectedModel)}
            className="spring-btn px-3.5 py-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-primary)] transition-colors"
          >
            {t('oem.view3d')}
          </button>
        </div>

        {/* Official Manufacturer Portals as clean text links */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          {brandPack.officialLinks.map((lnk) => (
            <a
              key={lnk.label}
              href={lnk.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1 underline underline-offset-4"
            >
              {lnk.label}
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      {/* Bento Model Factory Specs & Variants */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="bento-tile lg:col-span-5 p-5 space-y-3 text-xs">
          <h2 className="headline-tight text-xl font-bold text-[var(--ink-primary)]">
            {selectedModel.brandName} {selectedModel.modelName}
          </h2>
          <div className="divide-y divide-[var(--border-hairline)]">
            <div className="flex justify-between py-2">
              <span className="text-[var(--ink-secondary)]">{t('oem.oilCoolant')}</span>
              <span className="text-[var(--ink-primary)] text-right">
                {selectedModel.oem.oilOrCoolantSpec}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[var(--ink-secondary)]">{t('oem.torque')}</span>
              <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                {selectedModel.oem.wheelTorqueNm}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[var(--ink-secondary)]">{t('oem.tires')}</span>
              <span className="font-mono-num text-[var(--ink-primary)]">
                {selectedModel.oem.tireSizeOem}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[var(--ink-secondary)]">{t('oem.interval')}</span>
              <span className="text-[var(--ink-primary)]">{selectedModel.oem.serviceInterval}</span>
            </div>
          </div>

          <div className="pt-2">
            <div className="text-[var(--ink-secondary)] mb-2">{t('oem.paintCodes')}</div>
            <div className="flex flex-wrap gap-2">
              {selectedModel.oem.oemPaints.map((paint) => (
                <button
                  key={paint.code}
                  type="button"
                  onClick={() => onApplyOemPaint(paint)}
                  className="spring-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] bg-[var(--bg-layer-2)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] transition-colors"
                >
                  <span
                    className="w-3 h-3 rounded-full border border-white/25"
                    style={{ backgroundColor: paint.hex }}
                  />
                  <span className="font-mono-num text-[var(--ink-primary)]">{paint.code}</span>
                  <span className="text-[var(--ink-secondary)]">{paint.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Variants Table */}
        <div className="bento-tile lg:col-span-7 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
            <h3 className="headline-tight text-sm font-semibold text-[var(--ink-primary)]">
              {t('oem.variantsTitle')}
            </h3>
            {activeVariant && (
              <span className="text-xs text-[var(--ink-secondary)]">
                {activeVariant.name}: {activeVariant.equipment.slice(0, 2).join(', ')}
              </span>
            )}
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <caption className="sr-only">{t('oem.variantsCaption')}</caption>
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)] bg-[var(--bg-layer-2)]/60 hover:bg-[var(--bg-layer-2)] transition-colors">
                  <th scope="col" className="py-2.5 px-4">{t('oem.thVariant')}</th>
                  <th scope="col" className="py-2.5 px-3">{t('oem.thPower')}</th>
                  <th scope="col" className="py-2.5 px-3">0–100</th>
                  <th scope="col" className="py-2.5 px-3">{t('oem.thWltp')}</th>
                  <th scope="col" className="py-2.5 px-4 text-right">{t('oem.thPriceFrom')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {variants.map((v, idx) => (
                  <tr
                    key={v.id}
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`cursor-pointer transition ${
                      idx === selectedVariantIdx
                        ? 'bg-[var(--accent-soft)]'
                        : 'hover:bg-[var(--bg-layer-2)]/70'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-medium text-[var(--ink-primary)]">
                      <span className="inline-flex items-center gap-2">
                        {v.name}
                        <button
                          type="button"
                          aria-pressed={compareIdxs.includes(idx)}
                          aria-label={`${t('oem.compare')} ${v.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompare(idx);
                          }}
                          className={`active:scale-[0.98] px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                            compareIdxs.includes(idx)
                              ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                              : 'border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {t('oem.compare')}
                        </button>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-[var(--ink-secondary)]">
                      {v.power}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-[var(--ink-secondary)]">
                      {v.accel0100}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--ink-secondary)]">
                      {v.consumptionOrRange}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[var(--ink-primary)]">
                      {formatEUR(v.priceFromEur, 0, lang, currency, exchangeRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {compareIdxs.length === 2 &&
            (() => {
              const [a, b] = compareIdxs.map((i) => variants[i]);
              if (!a || !b) return null;
              const rows: [string, string, string][] = [
                [t('oem.thPower'), a.power, b.power],
                ['0–100', a.accel0100, b.accel0100],
                [t('oem.thWltp'), a.consumptionOrRange, b.consumptionOrRange],
                [t('oem.thPriceFrom'), formatEUR(a.priceFromEur, 0, lang, currency, exchangeRate), formatEUR(b.priceFromEur, 0, lang, currency, exchangeRate)],
              ];
              return (
                <div className="animate-rise border-t border-[var(--border-hairline)] px-5 py-3.5" role="table" aria-label={t('oem.compareTitle')}>
                  <div className="grid grid-cols-[110px_1fr_1fr] gap-2 pb-1.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                    <span>{t('oem.compareTitle')}</span>
                    <span className="truncate">{a.name}</span>
                    <span className="truncate">{b.name}</span>
                  </div>
                  {rows.map(([label, av, bv]) => (
                    <div key={label} className="grid grid-cols-[110px_1fr_1fr] gap-2 py-1.5 text-[11px] border-t border-[var(--border-hairline)]">
                      <span className="text-[var(--ink-muted)]">{label}</span>
                      <span className={`font-mono-num px-1.5 py-0.5 rounded ${av !== bv ? 'bg-[var(--bg-layer-3)] font-semibold text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'}`}>{av}</span>
                      <span className={`font-mono-num px-1.5 py-0.5 rounded ${av !== bv ? 'bg-[var(--bg-layer-3)] font-semibold text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'}`}>{bv}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
        </div>
      </div>

      {/* Official Spare Parts Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="headline-tight text-base font-semibold text-[var(--ink-primary)]">
              {t('oem.partsFor')} {selectedModel.brandName} {selectedModel.modelName}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              {t('oem.partsSubtitle')} ({activeBayLabel})
            </p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              name="partSearch"
              enterKeyHint="search"
              spellCheck={false}
              value={partSearch}
              onChange={(e) => setPartSearch(e.target.value)}
              placeholder={t('oem.partsSearchPh')}
              className="w-64 pl-8 pr-3 py-1.5 text-xs bg-[var(--bg-layer-1)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]" aria-label={t('oem.partsSearchPh')} />
          </div>
        </div>

        <div className="bento-tile overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <caption className="sr-only">{t('oem.partsCaption')}</caption>
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)] bg-[var(--bg-layer-2)]/60 hover:bg-[var(--bg-layer-2)] transition-colors">
                  <th scope="col" className="py-3 px-4">Ref. OEM</th>
                  <th scope="col" className="py-3 px-4">{t('oem.thPart')}</th>
                  <th scope="col" className="py-3 px-4 hidden sm:table-cell">{t('oem.thAvail')}</th>
                  <th scope="col" className="py-3 px-4 text-right">PVP OEM</th>
                  <th scope="col" className="py-3 px-4 text-right">{t('oem.thAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredParts.map((part) => (
                  <OemPartRow key={part.oemCode} part={part} lang={lang} currency={currency} exchangeRate={exchangeRate} onAdd={handleAddPart} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
