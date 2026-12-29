import React, { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MessageCircle,
  Plus,
  Sparkles,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { BRAND_PACKS, getCarModelById } from '../data/carPacks';
import type { ScheduleSlot, VehicleJob } from '../types/workshop';
import { computeOrderFinancials, exportOrdersToCsv } from '../utils/workshopUtils';

interface SecondaryViewsProps {
  tab: 'overview' | 'orders' | 'quotes' | 'schedule';
  jobs: VehicleJob[];
  schedule: ScheduleSlot[];
  vatPct: number;
  onAddScheduleSlot: (slot: ScheduleSlot) => void;
  onOpenJobInBoxes: (jobId: string) => void;
  onOpenClientPortal: (jobId: string) => void;
  onOpenStudio3D: () => void;
}

export const SecondaryViews: React.FC<SecondaryViewsProps> = ({
  tab,
  jobs,
  schedule,
  vatPct,
  onAddScheduleSlot,
  onOpenJobInBoxes,
  onOpenClientPortal,
  onOpenStudio3D,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_bay' | 'waiting_parts' | 'ready'>('all');
  const [addingSlot, setAddingSlot] = useState(false);
  const [slotBay, setSlotBay] = useState('Box 03');
  const [slotTime, setSlotTime] = useState('16:00 - 18:00');
  const [slotCar, setSlotCar] = useState('Audi Q3 35 TDI');
  const [slotPlate, setSlotPlate] = useState('2044 MNP');
  const [slotTask, setSlotTask] = useState('Revisión 60k + Pastillas');
  const slotTech = 'Carlos V.';

  const financials = jobs.map((j) => computeOrderFinancials(j, vatPct));
  const totalBase = financials.reduce((s, f) => s + f.baseImponible, 0);
  const totalConIva = financials.reduce((s, f) => s + f.totalConIva, 0);
  const totalNetProfit = financials.reduce((s, f) => s + f.netProfitEst, 0);
  const avgTicket = jobs.length > 0 ? Math.round(totalConIva / jobs.length) : 0;
  const activeInBay = jobs.filter((j) => j.status !== 'ready');
  const readyCount = jobs.filter((j) => j.status === 'ready').length;
  const pendingExtras = jobs.reduce(
    (sum, j) =>
      sum +
      j.pins
        .filter((p) => p.extraCost > 0 && !p.approvedByClient)
        .reduce((s, p) => s + p.extraCost, 0),
    0
  );

  if (tab === 'overview') {
    return (
      <div className="space-y-4">
        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4">
            <div className="text-xs text-[#76716A] font-medium">Facturación en curso (IVA {vatPct}%)</div>
            <div className="font-display font-extrabold text-2xl text-[#1A1918] mt-1 font-mono-num">
              {totalConIva.toLocaleString('es-ES', { maximumFractionDigits: 0 })} €
            </div>
            <div className="text-[11px] text-emerald-600 font-medium mt-1.5 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Base {totalBase.toFixed(0)} € · Benef. est. {totalNetProfit.toFixed(0)} €
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4">
            <div className="text-xs text-[#76716A] font-medium">Ocupación & Ticket Medio</div>
            <div className="font-display font-extrabold text-2xl text-[#1A1918] mt-1 font-mono-num">
              {activeInBay.length} / 6 Boxes
            </div>
            <div className="text-[11px] text-[#C84B24] font-medium mt-1.5">
              Ticket medio: {avgTicket.toLocaleString('es-ES')} € / OT
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4">
            <div className="text-xs text-[#76716A] font-medium">Extras DVI pendientes de aprobar</div>
            <div className="font-display font-extrabold text-2xl text-[#C84B24] mt-1 font-mono-num">
              +{pendingExtras.toLocaleString('es-ES')} €
            </div>
            <div className="text-[11px] text-[#76716A] mt-1.5">
              Enviados por WhatsApp en 1 clic
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4">
            <div className="text-xs text-[#76716A] font-medium">Listos para entrega hoy</div>
            <div className="font-display font-extrabold text-2xl text-[#1A1918] mt-1 font-mono-num">
              {readyCount} vehículos
            </div>
            <div className="text-[11px] text-emerald-600 font-medium mt-1.5">
              100% control calidad QC superado
            </div>
          </div>
        </div>

        {/* Brand Packs Installed Showcase */}
        <div className="bg-white rounded-2xl border border-[#E9E4DC] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-[#1A1918]">
                Packs 3D de Marcas Instalados en tu Taller
              </h2>
              <p className="text-xs text-[#76716A]">
                Modelos interactivos 360° listos para inspección de daños, simulador PPF/Wrap y presupuestos visuales
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenStudio3D}
              className="px-3.5 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Abrir Estudio 3D Completo
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {BRAND_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={onOpenStudio3D}
                className="text-left p-3.5 rounded-xl bg-[#FAF8F5] hover:bg-[#FFF7F4] border border-[#EAE5DC] hover:border-[#C84B24]/50 transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#1A1918]">
                    {pack.name}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#8A847C] group-hover:text-[#C84B24]" />
                </div>
                <div className="text-[11px] text-[#76716A] mt-0.5">{pack.tagline}</div>
                <div className="flex flex-wrap gap-1 mt-2.5">
                  {pack.models.map((m) => (
                    <span
                      key={m.id}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white border border-[#E9E4DC] text-[#4A4640]"
                    >
                      {m.modelName}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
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
            <p className="text-xs text-[#76716A]">
              Haz clic en cualquier vehículo para abrir su box y modelo 3D interactivo
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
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
              className="px-3 py-1.5 rounded-lg bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F5] text-[11px] uppercase tracking-wider text-[#8A847C] border-b border-[#EAE5DC]">
                <th className="py-3 px-4 font-semibold">OT / Box</th>
                <th className="py-3 px-4 font-semibold">Vehículo 3D</th>
                <th className="py-3 px-4 font-semibold">Cliente</th>
                <th className="py-3 px-4 font-semibold">Servicio</th>
                <th className="py-3 px-4 font-semibold">Total</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold text-right">Acciones</th>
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
                  <tr key={job.id} className="hover:bg-[#FAF8F5] transition">
                    <td className="py-3 px-4">
                      <div className="font-mono-num font-bold text-[#1A1918]">{job.otNumber}</div>
                      <div className="text-[11px] text-[#76716A]">{job.bay}</div>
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
                          <div className="text-[11px] font-mono-num text-[#76716A]">
                            {job.plate}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#1A1918]">{job.client.name}</div>
                      <div className="text-[11px] text-[#76716A]">{job.client.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-[#4A4640]">{job.serviceType}</td>
                    <td className="py-3 px-4">
                      <div className="font-mono-num font-bold text-[#1A1918]">
                        {total.toLocaleString('es-ES')} €
                      </div>
                      {pendingExtra > 0 && (
                        <div className="text-[10px] font-mono-num text-[#C84B24] font-semibold">
                          +{pendingExtra} € pendiente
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
                            : 'bg-[#FFF3EE] text-[#C84B24]'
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
                          onClick={() => onOpenClientPortal(job.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F5F3EF] hover:bg-[#EAE5DC] text-[#1A1918] text-[11px] font-medium inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3 text-emerald-600" />
                          Portal
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenJobInBoxes(job.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A1918] hover:bg-[#33312E] text-white text-[11px] font-medium inline-flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3" />
                          Abrir Box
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
          <Calendar className="w-5 h-5 text-[#C84B24]" />
          <div>
            <h2 className="font-display font-bold text-base text-[#1A1918]">
              Agenda Diaria de Boxes · Hoy
            </h2>
            <p className="text-xs text-[#76716A]">
              Planificación por elevador y técnico especialista
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAddingSlot((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Nueva Cita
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
          <input value={slotBay} onChange={(e) => setSlotBay(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder="Box" />
          <input value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder="Hora" />
          <input value={slotCar} onChange={(e) => setSlotCar(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder="Vehículo" />
          <input value={slotPlate} onChange={(e) => setSlotPlate(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg font-mono-num" placeholder="Matrícula" />
          <input value={slotTask} onChange={(e) => setSlotTask(e.target.value)} className="px-2.5 py-1.5 bg-white border border-[#E6E0D6] rounded-lg" placeholder="Trabajo" />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#C84B24] text-white font-semibold">
            Guardar Cita
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {schedule.map((slot) => (
          <div
            key={slot.id}
            className="p-4 rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-num font-bold px-2.5 py-0.5 rounded-lg bg-[#1A1918] text-white">
                {slot.bay}
              </span>
              <span className="text-[11px] text-[#76716A] flex items-center gap-1 font-mono-num">
                <Clock className="w-3 h-3" /> {slot.time}
              </span>
            </div>
            <div>
              <div className="font-display font-bold text-sm text-[#1A1918]">{slot.car}</div>
              <div className="text-xs text-[#6B665F] mt-0.5">{slot.task}</div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#EAE5DC] text-[11px]">
              <span className="text-[#76716A] flex items-center gap-1">
                <Wrench className="w-3 h-3 text-[#C84B24]" /> {slot.tech}
              </span>
              <span
                className={`font-semibold flex items-center gap-1 ${
                  slot.status === 'active'
                    ? 'text-[#C84B24]'
                    : slot.status === 'waiting'
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {slot.status === 'active'
                  ? 'En curso'
                  : slot.status === 'waiting'
                  ? 'Esperando pieza'
                  : 'Confirmado'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
