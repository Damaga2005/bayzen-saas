import React, { useState } from 'react';
import {
  CheckCircle2,
  Moon,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { WorkshopSettings } from '../types/workshop';
import { IMPROVEMENTS_100_GROUPS } from '../utils/workshopUtils';

interface WorkshopSettingsModalProps {
  settings: WorkshopSettings;
  onSave: (next: WorkshopSettings) => void;
  onResetDemo: () => void;
  onClose: () => void;
}

export const WorkshopSettingsModal: React.FC<WorkshopSettingsModalProps> = ({
  settings,
  onSave,
  onResetDemo,
  onClose,
}) => {
  const [tab, setTab] = useState<'config' | '100'>('config');
  const [draft, setDraft] = useState<WorkshopSettings>(settings);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#E9E4DC] shadow-2xl w-full max-w-3xl max-h-[88vh] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-[#EAE5DC] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#C84B24] text-white flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display font-bold text-sm text-[#1A1918]">
                Configuración del Taller & Registro de 100 Mejoras Pro
              </h2>
              <p className="text-[11px] text-[#76716A]">
                Datos fiscales para PDFs, tarifa €/hora, IVA, tema visual y auditoría completa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#EAE5DC] text-[#76716A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 py-2.5 border-b border-[#EFECE6] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('config')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              tab === 'config'
                ? 'bg-[#C84B24] text-white'
                : 'bg-[#FAF8F5] text-[#76716A] hover:text-[#1A1918]'
            }`}
          >
            Ajustes Fiscales & Tema
          </button>
          <button
            type="button"
            onClick={() => setTab('100')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === '100'
                ? 'bg-[#C84B24] text-white'
                : 'bg-[#FAF8F5] text-[#76716A] hover:text-[#1A1918]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Las 100 Mejoras Reales Activas (100/100)
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {tab === 'config' ? (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Nombre Comercial del Taller
                  </label>
                  <input
                    type="text"
                    value={draft.shopName}
                    onChange={(e) => setDraft({ ...draft, shopName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    NIF / CIF (Facturas & PDF)
                  </label>
                  <input
                    type="text"
                    value={draft.nif}
                    onChange={(e) => setDraft({ ...draft, nif: e.target.value })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Dirección Completa
                  </label>
                  <input
                    type="text"
                    value={draft.address}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Tarifa Mano de Obra (€/hora)
                  </label>
                  <input
                    type="number"
                    value={draft.hourlyRateEur}
                    onChange={(e) =>
                      setDraft({ ...draft, hourlyRateEur: Math.max(20, Number(e.target.value) || 78) })
                    }
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    IVA Aplicable (%)
                  </label>
                  <select
                    value={draft.vatPct}
                    onChange={(e) => setDraft({ ...draft, vatPct: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl"
                  >
                    <option value={21}>21% IVA General España</option>
                    <option value={7}>7% IGIC Canarias</option>
                    <option value={0}>0% Exento / Intracomunitario</option>
                  </select>
                </div>
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#1A1918]">Tema Visual de la Interfaz</div>
                  <div className="text-[11px] text-[#76716A]">
                    Darkstar Black (Obsidian) por defecto o Alabaster Light
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, themeMode: 'darkstar' })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
                      draft.themeMode === 'darkstar'
                        ? 'bg-[#C84B24] text-white border-[#C84B24]'
                        : 'bg-white border-[#E6E0D6] text-[#76716A]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> Darkstar Black
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, themeMode: 'alabaster' })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
                      draft.themeMode === 'alabaster'
                        ? 'bg-[#C84B24] text-white border-[#C84B24]'
                        : 'bg-white border-[#E6E0D6] text-[#76716A]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> Alabaster
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#EAE5DC]">
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-red-500/15 text-red-400 border border-[#E6E0D6] text-xs font-semibold flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar Datos Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSave(draft);
                    onClose();
                  }}
                  className="px-5 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold"
                >
                  Guardar Configuración
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {IMPROVEMENTS_100_GROUPS.map((blk) => (
                <div
                  key={blk.group}
                  className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-2"
                >
                  <div className="font-display font-bold text-xs text-[#C84B24]">
                    {blk.group}
                  </div>
                  <ul className="space-y-1">
                    {blk.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-[11px] text-[#4A4640]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
