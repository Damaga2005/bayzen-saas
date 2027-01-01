import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Package, Plus, Search, Trash2 } from 'lucide-react';
import type { InventoryItem, InventoryMovement } from '../types/workshop';
import { formatEUR } from '../utils/workshopUtils';
import { translate, type Lang, type UiKey } from '../i18n';

interface InventoryWorkspaceProps {
  items: InventoryItem[];
  onAddItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
  onRegisterMovement: (itemId: string, movement: InventoryMovement) => void;
  onNotify: (msg: string) => void;
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}

const CATEGORIES: InventoryItem['category'][] = [
  'Frenos',
  'Filtros & Aceite',
  'Suspensión',
  'Carrocería & Óptica',
  'Batería & EV',
  'Distribución & Motor',
  'General',
];

/** One inventory row. Owns its quantity textbox state so typing never
 * re-renders the whole list; memoized on stable callbacks. */
const InventoryRow = React.memo(function InventoryRow({
  item,
  lang,
  currency,
  exchangeRate,
  expanded,
  onToggleExpand,
  onRegister,
  onDelete,
  onNotify,
}: {
  item: InventoryItem;
  lang: Lang;
  currency: string;
  exchangeRate: number;
  expanded: boolean;
  onToggleExpand: (id: string) => void;
  onRegister: (item: InventoryItem, kind: InventoryMovement['kind'], qty: number) => void;
  onDelete: (id: string) => void;
  onNotify: (msg: string) => void;
}) {
  const t = (k: UiKey) => translate(lang, k);
  const locale = lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES';
  const [qtyText, setQtyText] = useState('');
  const low = item.stock <= item.minStock;
  const qty = Math.max(1, Math.floor(Number(qtyText) || 1));
  return (
    <div className="cv-auto">
      <div className="px-4 py-3 flex flex-wrap items-center gap-3 hover:bg-[#FAF8F5] transition-colors">
        <button
          type="button"
          onClick={() => onToggleExpand(item.id)}
          aria-expanded={expanded}
          className="flex-1 min-w-[180px] text-left transition-colors active:scale-[0.99] hover:bg-[var(--bg-layer-2)]"
        >
          <span className="font-semibold text-xs text-[#1A1918] block">{item.name}</span>
          <span className="text-[11px] text-[#66625C] block">
            {item.sku} · {item.category} · {item.supplier || t('inv.noSupplier')} · {item.location || t('inv.noLocation')}
          </span>
          <span className="flex flex-wrap gap-1 mt-1.5">
            {(item.compatibleWith ?? []).length > 0 ? (
              item.compatibleWith!.map((c) => (
                <span
                  key={c}
                  className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${
                    c === 'Universal'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-[#E6E0D6] text-[#4A4640]'
                  }`}
                >
                  {c}
                </span>
              ))
            ) : (
              <span className="text-[10px] text-[#B8B2A7] italic">{t('inv.noCompat')}</span>
            )}
          </span>
        </button>
        <span className={`text-xs font-mono-num font-bold px-2 py-1 rounded-lg ${low ? 'bg-red-100 text-red-700' : 'bg-[#F5F3EF] text-[#4A4640]'}`}>
          {item.stock} {t('inv.units')}
        </span>
        <span className="text-xs text-[#66625C] font-mono-num">{formatEUR(item.unitCostEur, 2, lang, currency, exchangeRate)}{t('inv.perUnit')}</span>
        <label className="flex items-center gap-1">
          <span className="sr-only">{t('inv.qtyFor')} {item.name}</span>
          <input name="cant"
            className="w-16 px-2 py-1.5 text-xs bg-white border border-[#E6E0D6] rounded-lg font-mono-num focus:outline-none focus:border-[#C84B24]"
            type="number" min="1" inputMode="numeric" placeholder={t('inv.qtyShort')}
            aria-label={`${t('inv.qtyFor')} ${item.name}`}
            value={qtyText}
            onChange={(e) => setQtyText(e.target.value)}
          />
        </label>
        <button type="button" aria-label={`${t('inv.inAria')} ${item.name}`} onClick={() => { onRegister(item, 'entrada', qty); setQtyText(''); }} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors active:scale-[0.98]">
          + {t('inv.inBtn')}
        </button>
        <button type="button" aria-label={`${t('inv.outAria')} ${item.name}`} onClick={() => { onRegister(item, 'salida', qty); setQtyText(''); }} className="px-2.5 py-1.5 rounded-lg bg-[#1A1918] hover:bg-[#33312E] text-white text-[11px] font-semibold transition-colors active:scale-[0.98]">
          − {t('inv.outBtn')}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!window.confirm(`${t('inv.deleteQ')} ${item.name} ${t('inv.deleteFrom')}`)) return;
            onDelete(item.id);
            onNotify(t('inv.deletedNotify'));
          }}
          aria-label={`${t('inv.deleteQ')} ${item.name}`}
          title={t('inv.deleteQ')}
          className="p-2 rounded-lg text-[#66625C] hover:text-red-600 hover:bg-red-50 transition-colors active:scale-[0.98] min-w-11 min-h-11 inline-flex items-center justify-center"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      {expanded && (
        <div className="px-4 pb-3 text-[11px] text-[#66625C]">
          {item.movements.length === 0 ? (
            t('inv.noMovements')
          ) : (
            <ul className="space-y-1">
              {[...item.movements].reverse().slice(0, 8).map((m) => (
                <li key={m.id} className="flex gap-2">
                  <span className="font-mono-num shrink-0">{new Date(m.timestamp).toLocaleString(locale)}</span>
                  <span className={m.kind === 'entrada' ? 'text-emerald-600 font-semibold' : 'text-red-500 font-semibold'}>{m.kind === 'entrada' ? t('inv.inBtn') : t('inv.outBtn')}</span>
                  <span>{m.qty} {t('inv.units')}</span>
                  {m.note && <span>· {m.note}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
});

export const InventoryWorkspace: React.FC<InventoryWorkspaceProps> = ({
  items,
  onAddItem,
  onDeleteItem,
  onRegisterMovement,
  onNotify,
  lang = 'es',
  currency = 'EUR',
  exchangeRate = 1,
}) => {
  const t = (k: UiKey) => translate(lang, k);
  const invCatLabel = (v: string) =>
    v === 'Frenos' ? t('inv.cat0') : v === 'Filtros & Aceite' ? t('inv.cat1') : v === 'Suspensión' ? t('inv.cat2') : v === 'Carrosería & Óptica' ? t('inv.cat3') : v === 'Batería & EV' ? t('inv.cat4') : v === 'Distribución & Motor' ? t('inv.cat5') : v === 'General' ? t('inv.cat6') : v;
  const [query, setQuery] = useState('');
  const [compatFilter, setCompatFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState({ sku: '', name: '', category: 'General' as InventoryItem['category'], stock: '0', minStock: '2', unitCostEur: '0', supplier: '', location: '', compatibleWith: '' });

  const compatOptions = useMemo(() => {
    const labels = new Set<string>();
    for (const it of items) for (const c of it.compatibleWith ?? []) labels.add(c);
    return [...labels].sort((a, b) => a.localeCompare(b, 'es'));
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (q && ![it.sku, it.name, it.supplier, it.location, it.category, ...(it.compatibleWith ?? [])].some((f) => f.toLowerCase().includes(q)))
        return false;
      if (compatFilter === 'all') return true;
      const compat = it.compatibleWith ?? [];
      if (compatFilter === 'none') return compat.length === 0;
      if (compatFilter === 'Universal') return compat.includes('Universal');
      return compat.includes(compatFilter) || compat.includes('Universal');
    });
  }, [items, query, compatFilter]);

  const lowStock = items.filter((it) => it.stock <= it.minStock);
  const stockValue = items.reduce((s, it) => s + it.stock * it.unitCostEur, 0);

  const registerRef = useRef<(item: InventoryItem, kind: InventoryMovement['kind'], qty: number) => void>(() => undefined);
  registerRef.current = (item: InventoryItem, kind: InventoryMovement['kind'], qty: number) => {
    if (kind === 'salida' && qty > item.stock) {
      onNotify(`${t('inv.noStock')} ${qty} ${t('inv.units')} ${t('inv.noStockAvail')} ${item.name}`);
      return;
    }
    onRegisterMovement(item.id, {
      id: `mov-${Date.now().toString(36)}`,
      timestamp: new Date().toISOString(),
      kind,
      qty,
      unitCostEur: item.unitCostEur,
    });
    onNotify(`${kind === 'entrada' ? t('inv.inBtn') : t('inv.outBtn')} ${t('inv.registeredSuffix')} ${item.name}`);
  };
  const handleRegister = useCallback(
    (item: InventoryItem, kind: InventoryMovement['kind'], qty: number) => registerRef.current(item, kind, qty),
    []
  );
  const handleToggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const handleAdd = () => {
    if (!draft.name.trim()) {
      onNotify(t('inv.nameRequired'));
      return;
    }
    onAddItem({
      id: `inv-${Date.now().toString(36)}`,
      sku: draft.sku.trim() || '—',
      name: draft.name.trim(),
      category: draft.category,
      stock: Math.max(0, Math.floor(Number(draft.stock) || 0)),
      minStock: Math.max(0, Math.floor(Number(draft.minStock) || 0)),
      unitCostEur: Math.max(0, Number(draft.unitCostEur) || 0),
      supplier: draft.supplier.trim(),
      location: draft.location.trim(),
      compatibleWith: draft.compatibleWith
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      movements: [],
    });
    setDraft({ sku: '', name: '', category: 'General', stock: '0', minStock: '2', unitCostEur: '0', supplier: '', location: '', compatibleWith: '' });
    setShowAdd(false);
  };

  const inputCls = 'w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24]';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-[#1A1918] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#B13E1B]" aria-hidden="true" />
            {t('inv.title')}
          </h2>
          <p className="text-xs text-[#66625C]">{t('inv.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          aria-expanded={showAdd}
          aria-controls="inventory-add-form"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold transition-colors active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {t('inv.newRef')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bento-tile p-4">
          <div className="text-xs text-[#66625C] font-medium">{t('inv.refsCount')}</div>
          <div className="font-display font-extrabold text-2xl text-[#1A1918] mt-1 font-mono-num">{items.length}</div>
        </div>
        <div className={`bento-tile p-4 ${lowStock.length > 0 ? 'border-red-200' : ''}`}>
          <div className="text-xs text-[#66625C] font-medium">{t('inv.lowStock')}</div>
          <div className="font-display font-extrabold text-2xl text-[#1A1918] mt-1 font-mono-num">
            {lowStock.length}
            {lowStock.length > 0 && <span className="text-xs font-normal text-red-500 ml-2">{t('inv.restock')}</span>}
          </div>
        </div>
        <div className="bento-tile p-4">
          <div className="text-xs text-[#66625C] font-medium">{t('inv.stockValue')}</div>
          <div className="font-display font-extrabold text-2xl text-[#1A1918] mt-1 font-mono-num">{formatEUR(stockValue, 2, lang, currency, exchangeRate)}</div>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-start gap-2" role="alert">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>{t('inv.lowStockBanner')}</strong>{' '}
            {lowStock.map((it) => `${it.name} (${it.stock}/${it.minStock})`).join(' · ')}
          </span>
        </div>
      )}

      {showAdd && (
        <div id="inventory-add-form" className="bento-tile p-4 space-y-3">
          <div className="font-bold text-xs text-[#1A1918]">{t('inv.newRef')}</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fName')}</span>
              <input name="pastillasdefreno" className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Pastillas de freno…" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">Ref. OEM / SKU</span>
              <input name="5q0698151h" className={inputCls} value={draft.sku} onChange={(e) => setDraft({ ...draft, sku: e.target.value })} placeholder="5Q0 698 151 H" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fCategory')}</span>
              <select name="categoría" className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as InventoryItem['category'] })} aria-label="Categoría">
                {CATEGORIES.map((c) => <option key={c} value={c}>{invCatLabel(c)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fStock')}</span>
              <input className={inputCls} type="number" name="stock" min="0" inputMode="numeric" value={draft.stock} onChange={(e) => setDraft({ ...draft, stock: e.target.value })} />
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fMinStock')}</span>
              <input className={inputCls} type="number" name="minStock" min="0" inputMode="numeric" value={draft.minStock} onChange={(e) => setDraft({ ...draft, minStock: e.target.value })} />
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fCost')}</span>
              <input className={inputCls} type="number" name="unitCostEur" min="0" step="0.01" inputMode="decimal" value={draft.unitCostEur} onChange={(e) => setDraft({ ...draft, unitCostEur: e.target.value })} />
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fSupplier')}</span>
              <input className={inputCls} name="supplier" value={draft.supplier} onChange={(e) => setDraft({ ...draft, supplier: e.target.value })} />
            </label>
            <label className="block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fLocation')}</span>
              <input className={inputCls} name="location" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
            </label>
            <label className="block sm:col-span-2">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#66625C] mb-1">{t('inv.fCompat')}</span>
              <input
                className={inputCls}
                name="compatibleWith"
                value={draft.compatibleWith}
                onChange={(e) => setDraft({ ...draft, compatibleWith: e.target.value })}
                placeholder={t('inv.compatPh')}
              />
            </label>
          </div>
          <button type="button" onClick={handleAdd} className="px-4 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold transition-colors active:scale-[0.98]">
            {t('inv.saveRef')}
          </button>
        </div>
      )}

      <div className="bento-tile overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFECE6] flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#66625C]" aria-hidden="true" />
            <input
              type="search"
              name="inventorySearch"
              enterKeyHint="search"
              spellCheck={false}
              className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-lg focus:outline-none focus:border-[#C84B24]"
              placeholder={t('inv.searchPh')}
              aria-label={t('inv.searchAria')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <label className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] text-[#66625C] whitespace-nowrap">{t('inv.forCar')}</span>
              <select
                name="compatFilter"
                aria-label={t('inv.compatFilterAria')}
                value={compatFilter}
                onChange={(e) => setCompatFilter(e.target.value)}
                className="px-2.5 py-2 text-xs bg-[#FAF8F5] border border-[#E6E0D6] rounded-lg focus:outline-none focus:border-[#C84B24] max-w-[150px] sm:max-w-[210px]"
              >
                <option value="all">{t('inv.allCars')}</option>
                {compatOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
                <option value="none">{t('inv.unassigned')}</option>
              </select>
            </label>
            <span className="text-[11px] text-[#66625C] whitespace-nowrap" aria-live="polite">{filtered.length} {t('inv.refsSuffix')}</span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="px-4 py-10 text-center text-xs text-[#66625C]">{t('inv.empty')}</p>
        ) : (
          <div className="divide-y divide-[#F0ECE5]">
            {filtered.map((item) => (
              <InventoryRow
                key={item.id}
                item={item}
                lang={lang}
                expanded={expandedId === item.id}
                onToggleExpand={handleToggleExpand}
                onRegister={handleRegister}
                onDelete={onDeleteItem}
                onNotify={onNotify}
                currency={currency}
                exchangeRate={exchangeRate}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
