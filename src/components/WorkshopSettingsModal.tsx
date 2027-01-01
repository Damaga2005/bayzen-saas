import React, { useState } from 'react';
import {
  Moon,
  RotateCcw,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { WorkshopSettings } from '../types/workshop';
import { useFocusTrap } from '../utils/useFocusTrap';
import { translate, type Lang } from '../i18n';

interface WorkshopSettingsModalProps {
  settings: WorkshopSettings;
  onSave: (next: WorkshopSettings) => void;
  onResetDemo: () => void;
  onClose: () => void;
  syncSupported?: boolean;
  syncLinked?: boolean;
  syncLastAt?: string | null;
  syncDirty?: boolean;
  syncConflict?: boolean;
  onLinkSyncFolder?: () => void;
  onSyncNow?: () => void;
  onResolveSyncLocal?: () => void;
  onResolveSyncRemote?: () => void;
  onExportBackupJson?: () => void;
  onImportBackupJson?: (file: File) => void;
  lang?: Lang;
}

export const WorkshopSettingsModal: React.FC<WorkshopSettingsModalProps> = ({
  settings,
  onSave,
  onResetDemo,
  onClose,
  syncSupported = false,
  syncLinked = false,
  syncLastAt = null,
  syncDirty = false,
  syncConflict = false,
  onLinkSyncFolder,
  onSyncNow,
  onResolveSyncLocal,
  onResolveSyncRemote,
  onExportBackupJson,
  onImportBackupJson,
  lang = 'es',
}) => {
  const settingsTitle = translate(lang, 'action.settings');
  const [draft, setDraft] = useState<WorkshopSettings>(settings);
  const trapRef = useFocusTrap<HTMLDivElement>(true, onClose);
  const [newMember, setNewMember] = useState({ name: '', role: '' });

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div ref={trapRef} role="dialog" aria-modal="true" aria-label={settingsTitle} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl border border-[#E9E4DC] shadow-2xl w-full max-w-3xl max-h-[88dvh] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-[#EAE5DC] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#C84B24] text-white flex items-center justify-center">
              <Settings className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display font-bold text-sm text-[#1A1918]">
                {settingsTitle}
              </h2>
              <p className="text-[11px] text-[#76716A]">
                Datos fiscales para PDFs, tarifa €/hora, IVA, serie de factura, personal y sincronización
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            title="Cerrar"
            className="p-1.5 rounded-lg hover:bg-[#EAE5DC] text-[#76716A] transition-colors active:scale-[0.98] min-w-8 min-h-8 inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div tabIndex={0} aria-label="Formulario de configuración" className="modal-scroll p-5 overflow-y-auto flex-1">
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Nombre Comercial del Taller
                  </label>
                  <input
                    type="text"
                    name="shopName"
                    autoComplete="organization"
                    value={draft.shopName}
                    onChange={(e) => setDraft({ ...draft, shopName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label="Nombre Comercial del Taller" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    NIF / CIF (Facturas & PDF)
                  </label>
                  <input
                    type="text"
                    name="nif"
                    value={draft.nif}
                    onChange={(e) => setDraft({ ...draft, nif: e.target.value })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label="NIF / CIF (Facturas & PDF)" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Dirección Completa
                  </label>
                  <input
                    type="text"
                    name="address"
                    autoComplete="street-address"
                    value={draft.address}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label="Dirección Completa" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Tarifa Mano de Obra (€/hora)
                  </label>
                  <input
                    type="number" min="0"
                    name="hourlyRateEur"
                    inputMode="decimal"
                    value={draft.hourlyRateEur}
                    onChange={(e) =>
                      setDraft({ ...draft, hourlyRateEur: Math.max(20, Number(e.target.value) || 78) })
                    }
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label="Tarifa Mano de Obra (€/hora)" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    IVA Aplicable (%)
                  </label>
                  <select
                    name="vatPct"
                    value={draft.vatPct}
                    onChange={(e) => setDraft({ ...draft, vatPct: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label="IVA Aplicable (%)">
                    <option value={21}>21% IVA General España</option>
                    <option value={7}>7% IGIC Canarias</option>
                    <option value={0}>0% Exento / Intracomunitario</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Teléfono del taller
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    value={draft.phone ?? ''}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label="Teléfono del taller" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#76716A] mb-1">
                    Serie de factura
                  </label>
                  <input
                    type="text"
                    name="invoiceSeries"
                    aria-describedby="invoice-series-hint"
                    value={draft.invoiceSeries ?? 'A'}
                    maxLength={6}
                    onChange={(e) => setDraft({ ...draft, invoiceSeries: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label="Serie de factura" />
                  <p id="invoice-series-hint" className="text-[10px] text-[#76716A] mt-1">Formato correlativo: SERIE-AÑO-NNNN (p. ej. A-2026-0001).</p>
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
                    aria-pressed={draft.themeMode === 'darkstar'}
                    onClick={() => setDraft({ ...draft, themeMode: 'darkstar' })}
                    className={`transition-colors active:scale-[0.98] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
                      draft.themeMode === 'darkstar'
                        ? 'bg-[#C84B24] text-white border-[#C84B24]'
                        : 'bg-white border-[#E6E0D6] text-[#76716A] hover:border-[#C84B24] hover:text-[#1A1918]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" /> Darkstar Black
                  </button>
                  <button
                    type="button"
                    aria-pressed={draft.themeMode === 'alabaster'}
                    onClick={() => setDraft({ ...draft, themeMode: 'alabaster' })}
                    className={`transition-colors active:scale-[0.98] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
                      draft.themeMode === 'alabaster'
                        ? 'bg-[#C84B24] text-white border-[#C84B24]'
                        : 'bg-white border-[#E6E0D6] text-[#76716A] hover:border-[#C84B24] hover:text-[#1A1918]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" /> Alabaster
                  </button>
                </div>
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-2">
                <div>
                  <div className="font-bold text-[#1A1918]">Personal del taller</div>
                  <div className="text-[11px] text-[#76716A]">
                    Equipo del taller. La primera persona es el técnico por defecto en las entradas nuevas.
                  </div>
                </div>
                <ul className="space-y-1.5">
                  {(draft.team ?? []).map((member, idx) => (
                    <li key={`${member.name}-${idx}`} className="flex items-center gap-2 bg-white border border-[#EFECE6] rounded-xl px-3 py-2">
                      <span className="w-7 h-7 rounded-full bg-[#1A1918] text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0" aria-hidden="true">
                        {member.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-xs font-semibold text-[#1A1918] truncate">{member.name}</span>
                        <span className="block text-[11px] text-[#76716A] truncate">{member.role}</span>
                      </span>
                      {idx === 0 && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          POR DEFECTO
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`Eliminar ${member.name} del equipo`}
                        title="Eliminar del equipo"
                        onClick={() => setDraft({ ...draft, team: (draft.team ?? []).filter((_, i) => i !== idx) })}
                        className="p-1.5 rounded-lg text-[#76716A] hover:text-red-600 hover:bg-red-50 transition-colors active:scale-[0.98] min-w-8 min-h-8 inline-flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {(draft.team ?? []).length === 0 && (
                    <li className="text-[11px] text-[#76716A] py-1">Sin personal registrado todavía.</li>
                  )}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <input
                    className="flex-1 min-w-[140px] px-3 py-2 bg-white border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24]"
                    name="teamName"
                    placeholder="Nombre (ej. Ana Ruiz)"
                    aria-label="Nombre del miembro del equipo"
                    value={newMember.name}
                    onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  />
                  <input
                    className="flex-1 min-w-[140px] px-3 py-2 bg-white border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24]"
                    name="teamRole"
                    placeholder="Cargo (ej. Mecánica / Frenos)"
                    aria-label="Cargo del miembro del equipo"
                    value={newMember.role}
                    onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                  />
                  <button
                    type="button"
                    disabled={!newMember.name.trim()}
                    onClick={() => {
                      if (!newMember.name.trim()) return;
                      setDraft({
                        ...draft,
                        team: [...(draft.team ?? []), { name: newMember.name.trim(), role: newMember.role.trim() || 'Técnico' }],
                      });
                      setNewMember({ name: '', role: '' });
                    }}
                    className="px-3 py-2 rounded-xl bg-[#1A1918] hover:bg-[#33312E] text-white text-xs font-semibold transition-colors active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
                  >
                    Añadir persona
                  </button>
                </div>
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-2">
                <div>
                  <div className="font-bold text-[#1A1918]">Notas del taller</div>
                  <div className="text-[11px] text-[#76716A]">Notas internas del equipo (se guardan con la configuración y viajan en la copia de sincronización).</div>
                </div>
                <textarea
                  name="workshopNotes"
                  aria-label="Notas del taller"
                  rows={4}
                  value={draft.notes ?? ''}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="Ej. Proveedor de pastillas: pedir antes del jueves. Comprobar elevador del Box 02…"
                  className="w-full px-3 py-2 bg-white border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24] resize-y"
                />
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-2">
                <div>
                  <div className="font-bold text-[#1A1918]">Sincronización entre equipos</div>
                  <div className="text-[11px] text-[#76716A]" aria-live="polite">
                    {syncSupported
                      ? syncLinked
                        ? `Carpeta vinculada. Última sincronización: ${syncLastAt ? new Date(syncLastAt).toLocaleString('es-ES') : 'pendiente'}.${syncDirty ? ' Cambios sin sincronizar.' : ''} Los cambios se guardan solos unos segundos después.`
                        : 'Vincula una carpeta compartida (Dropbox, Drive, carpeta de red…) y todos los equipos del taller leerán y escribirán la misma copia, fotos incluidas.'
                      : 'La sincronización por carpeta requiere Chrome o Edge en un contexto seguro (https o fichero local).'}
                  </div>
                </div>
                {syncConflict && syncLinked && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2" role="alert">
                    <div className="text-[12px] font-bold text-amber-900">Conflicto de sincronización</div>
                    <div className="text-[11px] text-amber-800">
                      Este equipo tiene cambios sin sincronizar y otro equipo ha guardado una copia más nueva en la carpeta. Nada se ha
                      sobrescrito: elige qué copia debe quedar. La otra vía se guarda en el exportador de copias JSON si la necesitas.
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={onResolveSyncLocal}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors active:scale-[0.98]"
                      >
                        Quedarme con este equipo (subir)
                      </button>
                      <button
                        type="button"
                        onClick={onResolveSyncRemote}
                        className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors active:scale-[0.98]"
                      >
                        Usar la carpeta (descargar)
                      </button>
                    </div>
                  </div>
                )}
                {syncSupported && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onLinkSyncFolder}
                      className="px-3 py-1.5 rounded-lg bg-[#1A1918] hover:bg-[#33312E] text-white text-xs font-semibold transition-colors active:scale-[0.98]"
                    >
                      {syncLinked ? 'Cambiar carpeta…' : 'Vincular carpeta…'}
                    </button>
                    {syncLinked && onSyncNow && (
                      <button
                        type="button"
                        onClick={onSyncNow}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#E6E0D6] hover:bg-[#EFECE6] text-[#4A4640] text-xs font-semibold transition-colors active:scale-[0.98]"
                      >
                        Sincronizar ahora
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#EAE5DC]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetDemo}
                    className="px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-red-500/15 text-red-400 border border-[#E6E0D6] text-xs font-semibold flex items-center gap-1.5 transition-colors active:scale-[0.98]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Restaurar datos demo
                  </button>
                  {onExportBackupJson && (
                    <button
                      type="button"
                      onClick={onExportBackupJson}
                      className="px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EAE5DC] text-[#4A4640] border border-[#E6E0D6] text-xs font-semibold transition-colors active:scale-[0.98]"
                    >
                      Exportar copia (JSON)
                    </button>
                  )}
                  {onImportBackupJson && (
                    <label className="px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EAE5DC] text-[#4A4640] border border-[#E6E0D6] text-xs font-semibold cursor-pointer transition-colors active:scale-[0.98]">
                      Importar copia…
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        aria-label="Importar copia de seguridad JSON"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onImportBackupJson(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSave(draft);
                    onClose();
                  }}
                  className="px-5 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold transition-colors active:scale-[0.98]"
                >
                  Guardar configuración
                </button>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
};
