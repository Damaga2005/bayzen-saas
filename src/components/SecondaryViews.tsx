import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MessageCircle,
  Plus,
  Wrench,
} from 'lucide-react';
import { BRAND_PACKS, getCarModelById } from '../data/carPacks';
import type { InventoryItem, ScheduleSlot, VehicleJob } from '../types/workshop';
import { adjustedNetProfit, computeOrderFinancials, exportOrdersToCsv, findWarrantyCover, formatEUR, getItvStatus, isPaidPaymentStatus } from '../utils/workshopUtils';
import { BrandLogo } from './BrandLogo';
import { logoUrlFor } from '../data/brandLogos';
import { CountUp } from './CountUp';
import { onSpotlightMove } from './spotlight';
import { translate, type Lang, type UiKey } from '../i18n';

interface SecondaryViewsProps {
  tab: 'overview' | 'orders' | 'quotes' | 'schedule';
  jobs: VehicleJob[];
  schedule: ScheduleSlot[];
  vatPct: number;
  inventory?: InventoryItem[];
  onAddScheduleSlot: (slot: ScheduleSlot) => void;
  onOpenJobInBoxes: (jobId: string) => void;
  onOpenClientPortal: (jobId: string) => void;
  onOpenStudio3D: () => void;
  onOpenBrand?: (brandId: string) => void;
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}


/** One workshop-flow row. Memoized: internal Panel state changes (filters,
 * schedules form) no longer re-render every card; the opener is stabilized
 * through a ref so the memo holds across App re-renders. */
const FlowJobCard = React.memo(function FlowJobCard({
  job,
  jobs,
  index,
  lang,
  onOpen,
}: {
  job: VehicleJob;
  jobs: VehicleJob[];
  index: number;
  lang: Lang;
  onOpen: (id: string) => void;
}) {
  const t = (k: UiKey) => translate(lang, k);
  const m = getCarModelById(job.modelId);
  const itv = getItvStatus(job.techSheet?.nextItvDate);
  const cover = findWarrantyCover(job, jobs);
  const inWarranty = cover !== null && cover.id !== job.id;
  const progress =
    job.zones.length > 0 ? Math.round(job.zones.reduce((sum, z) => sum + z.progress, 0) / job.zones.length) : 0;
  const nextAction =
    job.status === 'ready'
      ? t('act.deliver')
      : job.pins.some((p) => p.extraCost > 0 && !p.approvedByClient)
        ? t('act.reviewExtras')
        : job.status === 'waiting_parts' ||
            job.items.some((it) => it.partStatus === 'Pendiente pedir' || it.partStatus === 'Pedida OEM')
          ? t('act.viewParts')
          : t('act.continue');
  return (
    <li className="animate-rise" style={{ animationDelay: `${Math.min(index, 10) * 45}ms` }}>
      <button
        type="button"
        onClick={() => onOpen(job.id)}
        aria-label={`${t('panel.openOrder')} ${job.plate} (${m.brandName} ${m.modelName})`}
        className="flex w-full items-center gap-4 py-3 px-1 text-left rounded-md transition-colors hover:bg-[var(--bg-layer-1)] active:scale-[0.995]"
      >
        <span className="min-w-0 flex-1">
          <strong className="font-mono-num font-semibold text-shine-gradient">{job.plate}</strong>{' '}
          <span className="text-[var(--ink-muted)] text-sm">
            · {m.brandName} {m.modelName} · {job.bay}
          </span>
          <span className="block text-xs text-[var(--ink-muted)] mt-0.5">
            {job.client.name}
            {itv.severity !== 'ok' && (
              <span className={itv.severity === 'critical' ? 'text-red-500 font-medium' : 'text-amber-500 font-medium'}>
                {' '}· {itv.label}
              </span>
            )}
            {inWarranty && <span className="text-red-500 font-medium"> · {t('panel.inWarranty')}</span>}
          </span>
        </span>
        <span className="hidden sm:flex items-center gap-2 shrink-0" aria-hidden="true">
          <span className="w-20 h-1.5 rounded-full bg-[var(--bg-layer-3)] overflow-hidden inline-block">
            <span className="block h-full bg-[var(--accent)]" style={{ width: `${progress}%` }} />
          </span>
          <span className="text-[11px] font-mono-num text-[var(--ink-muted)] w-8">{progress}%</span>
        </span>
        <span className="shrink-0 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
          {nextAction}
        </span>
      </button>
    </li>
  );
});

export const SecondaryViews: React.FC<SecondaryViewsProps> = ({
  tab,
  jobs,
  schedule,
  vatPct,
  inventory,
  onAddScheduleSlot,
  onOpenJobInBoxes,
  onOpenClientPortal,
  onOpenStudio3D,
  onOpenBrand,
  lang = 'es',
  currency = 'EUR',
  exchangeRate = 1,
}) => {
  const t = (k: UiKey) => translate(lang, k);
  const openJobRef = useRef(onOpenJobInBoxes);
  useEffect(() => {
    openJobRef.current = onOpenJobInBoxes;
  }, [onOpenJobInBoxes]);
  const handleOpenJob = useCallback((id: string) => openJobRef.current(id), []);
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_bay' | 'waiting_parts' | 'ready'>('all');
  const [addingSlot, setAddingSlot] = useState(false);
  const [slotBay, setSlotBay] = useState('Box 03');
  const [slotTime, setSlotTime] = useState('16:00 - 18:00');
  const [slotCar, setSlotCar] = useState('Audi Q3 35 TDI');
  const [slotPlate, setSlotPlate] = useState('2044 MNP');
  const [slotTask, setSlotTask] = useState('Revisión 60k + Pastillas');
  const slotTech = jobs.find((j) => j.status !== 'ready')?.technician?.name ?? jobs[0]?.technician?.name ?? '—';
  // Warm the brand-logo cache while idle so the grid hover never waits on
  // the network (72 tiny favicons, only on the overview).
  useEffect(() => {
    if (tab !== 'overview') return;
    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const warm = () => {
      for (const pack of BRAND_PACKS) {
        const img = new Image();
        img.src = logoUrlFor(pack.id, pack.name);
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(warm, { timeout: 4000 });
    } else {
      timerId = setTimeout(warm, 1500);
    }
    return () => {
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleId);
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, [tab]);

  const financials = jobs.map((j) => computeOrderFinancials(j, vatPct));
  const totalConIva = financials.reduce((s, f) => s + f.totalConIva, 0);
  const totalNetProfit = jobs.reduce((s, j, i) => s + adjustedNetProfit(j, financials[i]), 0);
  const activeInBay = jobs.filter((j) => j.status !== 'ready');
  const readyCount = jobs.filter((j) => j.status === 'ready').length;

  // Workshop flow board: every job in bay order with its next action.
  const flowJobs = [...jobs].sort(
    (a, b) => Number(a.status === 'ready') - Number(b.status === 'ready') || a.bay.localeCompare(b.bay)
  );
  const lowStockItems = (inventory ?? []).filter((it) => it.stock <= it.minStock);

  if (tab === 'overview') {
    const unpaidTotal = jobs.reduce((s, j, i) => (isPaidPaymentStatus(j.paymentStatus) ? s : s + financials[i].totalConIva), 0);
    // Monthly invoicing mini-chart (invoices minus credit notes, this year).
    const monthLocale = lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES';
    const parseDmy = (v?: string) => {
      if (!v) return null;
      const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? null : d;
    };
    const monthSums = new Array<number>(12).fill(0);
    const currentYear = new Date().getFullYear();
    jobs.forEach((j, idx) => {
      const d = parseDmy(j.invoiceIssuedAt);
      if (d && d.getFullYear() === currentYear) monthSums[d.getMonth()] += financials[idx].totalConIva;
      for (const n of j.creditNotes ?? []) {
        const cd = parseDmy(n.issuedAt);
        if (cd && cd.getFullYear() === currentYear) monthSums[cd.getMonth()] -= n.amountEur ?? 0;
      }
    });
    const monthMax = Math.max(1, ...monthSums);
    const monthFmt = new Intl.DateTimeFormat(monthLocale, { month: 'short' });
    const monthTotals = monthSums.map((total, i) => ({ label: monthFmt.format(new Date(currentYear, i, 1)), total }));
    const bestMonth = monthTotals.reduce((best, m) => (m.total > best.total ? m : best), monthTotals[0]);
    return (
      <div className="space-y-10 panel-aurora dot-grid-bg">
        {/* Workshop flow — live board of what's in the bays */}
        <section aria-label={t('panel.flow')} className="spotlight-card" onMouseMove={onSpotlightMove}>
          <div className="flex items-baseline justify-between border-b border-[var(--border-hairline)] pb-2">
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">{t('panel.flow')}</h2>
            <span className="text-xs text-[var(--ink-muted)]" aria-live="polite">
              {activeInBay.length} {t('panel.inBays')} · {readyCount} {t('panel.ready')}
            </span>
          </div>
          {flowJobs.length === 0 ? (
            <p className="py-4 text-sm text-[var(--ink-muted)]">{t('panel.empty')}</p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {flowJobs.map((j, i) => (
                <FlowJobCard key={j.id} job={j} jobs={jobs} index={i} lang={lang} onOpen={handleOpenJob} />
              ))}
            </ul>
          )}
          {lowStockItems.length > 0 && (
            <p className="pt-3 text-xs text-[var(--ink-muted)]" aria-live="polite">
              Stock mínimo: {lowStockItems.map((it) => `${it.name} (${it.stock}/${it.minStock})`).join(' · ')}
            </p>
          )}
        </section>

        {/* Money and occupation — one quiet line */}
        <section aria-label={t('panel.summary')} className="flex flex-wrap gap-x-10 gap-y-3 text-sm text-[var(--ink-secondary)]">
          <span>
            {t('panel.invoicing')}{' '}
            <CountUp value={totalConIva} format={(n) => formatEUR(n, 2, lang, currency, exchangeRate)} className="font-mono-num font-semibold text-shine-gradient" />
          </span>
          <span>
            {t('panel.netProfit')}{' '}
            <CountUp value={totalNetProfit} format={(n) => formatEUR(n, 2, lang, currency, exchangeRate)} className="font-mono-num font-semibold text-shine-gradient" />
          </span>
          <span>
            {t('panel.unpaid')}{' '}
            <CountUp value={unpaidTotal} format={(n) => formatEUR(n, 2, lang, currency, exchangeRate)} className="font-mono-num font-semibold text-shine-gradient" />
          </span>
          <span>
            {t('panel.workshops')}{' '}
            <strong className="font-semibold text-[var(--ink-primary)]">
              {activeInBay.length} {t('panel.inWorkshop')} · {readyCount} {t('panel.ready')}
            </strong>
          </span>
        </section>

        {/* Monthly invoicing mini-chart */}
        <section aria-label={t('panel.monthlyTitle')} className="spotlight-card" onMouseMove={onSpotlightMove}>
          <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            {t('panel.monthlyTitle')} · {currentYear}
          </h3>
          <div
            className="mt-3 flex items-end gap-1.5 h-20"
            role="img"
            aria-label={`${t('panel.monthlyTitle')} ${currentYear}: ${bestMonth.label} ${formatEUR(bestMonth.total, 0, lang, currency, exchangeRate)}`}
          >
            {monthTotals.map((m, i) => (
              <div
                key={m.label}
                title={`${m.label}: ${formatEUR(m.total, 0, lang, currency, exchangeRate)}`}
                style={{
                  height: `${Math.max(4, (Math.max(0, m.total) / monthMax) * 100)}%`,
                  animationDelay: `${i * 45}ms`,
                }}
                className={`chart-bar flex-1 rounded-t transition-opacity hover:opacity-100 ${
                  m === bestMonth ? 'opacity-100' : 'opacity-70'
                }`}
              />
            ))}
          </div>
          <div className="mt-1 flex gap-1.5 text-[9px] text-[var(--ink-muted)]" aria-hidden="true">
            {monthTotals.map((m) => (
              <span key={m.label} className="flex-1 text-center truncate">{m.label}</span>
            ))}
          </div>
        </section>

        {/* Official brand logos — clean grid, colour on hover */}
        <section aria-label={t('panel.brandsAria')}>
          <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">{t('panel.brands')}</h3>
          <div className="mt-4 grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">
            {BRAND_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={onOpenBrand ? () => onOpenBrand(pack.id) : onOpenStudio3D}
                aria-label={lang === 'en' ? `${pack.name.replace(' Pack', '')} brand page` : lang === 'ca' ? `Pàgina de la marca ${pack.name}` : `Página de la marca ${pack.name}`}
                title={pack.name}
                className="flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl transition-colors hover:bg-[var(--bg-layer-1)] active:scale-[0.97] [&>img]:bg-white/90 [&>img]:rounded-lg [&>img]:p-1.5 [&>img]:grayscale [&>img]:opacity-70 hover:[&>img]:grayscale-0 hover:[&>img]:opacity-100 [&>img]:transition-all"
              >
                <BrandLogo packId={pack.id} packName={pack.name} className="w-10 h-10" />
                <span className="text-[11px] font-medium text-[var(--ink-secondary)] leading-tight text-center">{pack.name.replace(' Pack', '')}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (tab === 'orders' || tab === 'quotes') {
    return (
      <div className="bg-white rounded-2xl border border-[#E9E4DC] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAE5DC] flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-[#1A1918]">
              {tab === 'orders' ? 'Órdenes de Trabajo Activas (OT)' : 'Presupuestos y Aprobaciones WhatsApp'}
            </h2>
            <p className="text-xs text-[#66625C]">
              Haz clic en cualquier vehículo para abrir su box y modelo 3D interactivo
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select name="filtrarporestado"
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#E6E0D6] text-xs"
            >
              <option value="all">Todos los estados</option>
              <option value="in_bay">En Box</option>
              <option value="waiting_parts">Esperando piezas</option>
              <option value="ready">Listos entrega</option>
            </select>
            <button
              type="button"
              onClick={() => exportOrdersToCsv(jobs, getCarModelById, vatPct)}
              className="px-3 py-1.5 rounded-lg bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-[0.98]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exportar CSV
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">Órdenes de trabajo activas</caption>
            <thead>
              <tr className="bg-[#FAF8F5] text-[11px] uppercase tracking-wider text-[#66625C] border-b border-[#EAE5DC] hover:bg-[var(--bg-layer-2)] transition-colors">
                <th scope="col" className="py-3 px-4 font-semibold">OT / Box</th>
                <th scope="col" className="py-3 px-4 font-semibold">Vehículo 3D</th>
                <th scope="col" className="py-3 px-4 font-semibold">Cliente</th>
                <th scope="col" className="py-3 px-4 font-semibold">Servicio</th>
                <th scope="col" className="py-3 px-4 font-semibold">Total</th>
                <th scope="col" className="py-3 px-4 font-semibold">Estado</th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE5] text-xs">
              {jobs
                .filter((j) => (statusFilter === 'all' ? true : j.status === statusFilter))
                .map((job) => {
                const model = getCarModelById(job.modelId);
                const total = job.items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
                const pendingExtra = job.pins
                  .filter((p) => p.extraCost > 0 && !p.approvedByClient)
                  .reduce((s, p) => s + p.extraCost, 0);
                return (
                  <tr key={job.id} className="cv-auto hover:bg-[#FAF8F5] transition">
                    <td className="py-3 px-4">
                      <div className="font-mono-num font-bold text-[#1A1918]">{job.otNumber}</div>
                      <div className="text-[11px] text-[#66625C]">{job.bay}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: job.config3D.bodyColor }}
                        />
                        <div>
                          <div className="font-semibold text-[#1A1918]">
                            {model.brandName} {model.modelName}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#66625C]">
                            {job.plate}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#1A1918]">{job.client.name}</div>
                      <div className="text-[11px] text-[#66625C]">{job.client.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-[#4A4640]">{job.serviceType}</td>
                    <td className="py-3 px-4">
                      <div className="font-mono-num font-bold text-[#1A1918]">
                        {formatEUR(total, 0, lang, currency, exchangeRate)}
                      </div>
                      {pendingExtra > 0 && (
                        <div className="text-[10px] font-mono-num text-[#B13E1B] font-semibold">
                          +{formatEUR(pendingExtra, 0, lang, currency, exchangeRate)} pendiente
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                          job.status === 'ready'
                            ? 'bg-emerald-50 text-emerald-700'
                            : job.status === 'waiting_parts'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-[#FFF3EE] text-[#B13E1B]'
                        }`}
                      >
                        {job.status === 'ready'
                          ? 'Listo entrega'
                          : job.status === 'waiting_parts'
                          ? 'Esperando piezas'
                          : 'En Box'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Abrir portal del cliente de ${job.plate}`}
                          onClick={() => onOpenClientPortal(job.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F5F3EF] hover:bg-[#EAE5DC] text-[#1A1918] text-[11px] font-medium inline-flex items-center gap-1 transition-colors active:scale-[0.98]"
                        >
                          <MessageCircle className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                          Portal
                        </button>
                        <button
                          type="button"
                          aria-label={`Abrir box de ${job.plate}`}
                          onClick={() => onOpenJobInBoxes(job.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A1918] hover:bg-[#33312E] text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors active:scale-[0.98]"
                        >
                          <FileText className="w-3 h-3" aria-hidden="true" />
                          Abrir box
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Schedule tab
  return (
    <div className="bg-white rounded-2xl border border-[#E9E4DC] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-5 h-5 text-[#B13E1B]" aria-hidden="true" />
          <div>
            <h2 className="font-display font-bold text-base text-[#1A1918]">
              {t('sched.title')}
            </h2>
            <p className="text-xs text-[#66625C]">
              {t('sched.subtitle')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAddingSlot((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold flex items-center gap-1 transition-colors active:scale-[0.98]"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" /> {t('sched.new')}
        </button>
      </div>

      {addingSlot && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAddScheduleSlot({
              id: `slot-${Date.now()}`,
              bay: slotBay,
              time: slotTime,
              car: slotCar,
              plate: slotPlate.toUpperCase(),
              task: slotTask,
              tech: slotTech,
              status: 'upcoming',
            });
            setAddingSlot(false);
          }}
          className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#FAF8F5] p-3 rounded-2xl border border-[#ECE7DF] text-xs"
        >
          <input name="box" value={slotBay} onChange={(e) => setSlotBay(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder={t('sched.lbBox')} aria-label={t('sched.lbBox')} />
          <input name="hora" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder={t('sched.lbTime')} aria-label={t('sched.lbTime')} />
          <input name="vehículo" value={slotCar} onChange={(e) => setSlotCar(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder={t('sched.lbVehicle')} aria-label={t('sched.lbVehicle')} />
          <input name="matrícula" value={slotPlate} onChange={(e) => setSlotPlate(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg font-mono-num" placeholder={t('sched.lbPlate')} aria-label={t('sched.lbPlate')} />
          <input name="trabajo" value={slotTask} onChange={(e) => setSlotTask(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder={t('sched.lbTask')} aria-label={t('sched.lbTask')} />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#C84B24] text-white font-semibold hover:bg-[#B13E1B] transition-colors active:scale-[0.98]">
            {t('sched.save')}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {schedule.map((slot) => (
          <div
            key={slot.id}
            className="cv-auto p-4 rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-num font-bold px-2.5 py-0.5 rounded-lg bg-[#1A1918] text-white">
                {slot.bay}
              </span>
              <span className="text-[11px] text-[#66625C] flex items-center gap-1 font-mono-num">
                <Clock className="w-3 h-3" aria-hidden="true" /> {slot.time}
              </span>
            </div>
            <div>
              <div className="font-display font-bold text-sm text-[#1A1918]">{slot.car}</div>
              <div className="text-xs text-[#6B665F] mt-0.5">{slot.task}</div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#EAE5DC] text-[11px]">
              <span className="text-[#66625C] flex items-center gap-1">
                <Wrench className="w-3 h-3 text-[#B13E1B]" aria-hidden="true" /> {slot.tech}
              </span>
              <span
                className={`font-semibold flex items-center gap-1 ${
                  slot.status === 'active'
                    ? 'text-[#B13E1B]'
                    : slot.status === 'waiting'
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                {slot.status === 'active'
                  ? t('sched.active')
                  : slot.status === 'waiting'
                  ? t('sched.waiting')
                  : t('sched.confirmed')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
