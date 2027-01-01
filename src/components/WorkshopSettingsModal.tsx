import React, { useState } from 'react';
import {
  Moon,
  RotateCcw,
  Settings,
  Sun,
  X, CoinsEuro,
} from './icons';
import type { WorkshopSettings } from '../types/workshop';
import { useFocusTrap } from '../utils/useFocusTrap';
import { translate, type Lang, type UiKey } from '../i18n';
import { formatRelativeTime } from '../utils/workshopUtils';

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
  const t = (k: UiKey) => translate(lang, k);
  const [draft, setDraft] = useState<WorkshopSettings>(settings);
  const trapRef = useFocusTrap<HTMLDivElement>(true, onClose);
  const [newMember, setNewMember] = useState({ name: '', role: '' });

  return (
    <div className="modal-backdrop-enter fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div ref={trapRef} role="dialog" aria-modal="true" aria-label={settingsTitle} onClick={(e) => e.stopPropagation()} className="modal-enter bg-white rounded-3xl border border-[#E9E4DC] shadow-2xl w-full max-w-3xl max-h-[88dvh] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-[#EAE5DC] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#C84B24] text-white flex items-center justify-center">
              <Settings className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display font-bold text-sm text-[#1A1918]">
                {settingsTitle}
              </h2>
              <p className="text-[11px] text-[#66625C]">
                {t('set.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('set.closeAria')}
            title={t('portal.close')}
            className="p-1.5 rounded-lg hover:bg-[#EAE5DC] text-[#66625C] transition-colors active:scale-[0.98] min-w-11 min-h-11 inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div tabIndex={0} aria-label={t('set.formAria')} className="modal-scroll p-5 overflow-y-auto flex-1">
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.shopName')}
                  </label>
                  <input
                    type="text"
                    name="shopName"
                    autoComplete="organization"
                    value={draft.shopName}
                    onChange={(e) => setDraft({ ...draft, shopName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('set.shopName')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.nif')}
                  </label>
                  <input
                    type="text"
                    name="nif"
                    value={draft.nif}
                    onChange={(e) => setDraft({ ...draft, nif: e.target.value })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('set.nif')} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.address')}
                  </label>
                  <input
                    type="text"
                    name="address"
                    autoComplete="street-address"
                    value={draft.address}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('set.address')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.hourly')}
                  </label>
                  <input
                    type="number" min="0"
                    name="hourlyRateEur"
                    inputMode="decimal"
                    value={draft.hourlyRateEur}
                    onChange={(e) =>
                      setDraft({ ...draft, hourlyRateEur: Math.max(20, Number(e.target.value) || 78) })
                    }
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('set.hourly')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.vat')}
                  </label>
                  <select
                    name="vatPct"
                    value={draft.vatPct}
                    onChange={(e) => setDraft({ ...draft, vatPct: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('set.vat')}>
                    <option value={21}>{t('set.vat21')}</option>
                    <option value={7}>{t('set.vat7')}</option>
                    <option value={0}>{t('set.vat0')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.phone')}
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    value={draft.phone ?? ''}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('set.phone')} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.series')}
                  </label>
                  <input
                    type="text"
                    name="invoiceSeries"
                    aria-describedby="invoice-series-hint"
                    value={draft.invoiceSeries ?? 'A'}
                    maxLength={6}
                    onChange={(e) => setDraft({ ...draft, invoiceSeries: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl" aria-label={t('set.series')} />
                  <p id="invoice-series-hint" className="text-[10px] text-[#66625C] mt-1">{t('set.seriesHint')}</p>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    <CoinsEuro className="w-3.5 h-3.5 inline -mt-0.5 mr-1" aria-hidden="true" />
                    {t('set.currency')}
                  </label>
                  <select
                    name="currency"
                    value={draft.currency ?? 'EUR'}
                    onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl"
                    aria-label={t('set.currency')}
                  >
                    {['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'MXN', 'BRL', 'CLP', 'COP', 'ARS', 'PEN'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.exchangeRate')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.0001"
                    inputMode="decimal"
                    name="exchangeRate"
                    value={draft.exchangeRate ?? 1}
                    onChange={(e) => setDraft({ ...draft, exchangeRate: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-2 font-mono-num bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl"
                    aria-label={t('set.exchangeRate')}
                  />
                  <p className="text-[10px] text-[#66625C] mt-1">{t('set.currencyHint')}</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-[#66625C] mb-1">
                    {t('set.waTemplate')}
                  </label>
                  <textarea
                    name="whatsappTemplate"
                    rows={2}
                    value={draft.whatsappTemplate ?? ''}
                    onChange={(e) => setDraft({ ...draft, whatsappTemplate: e.target.value })}
                    placeholder={t('set.waTemplatePh')}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24] resize-y"
                    aria-label={t('set.waTemplate')}
                  />
                  <p className="text-[10px] text-[#66625C] mt-1">
                    {t('set.waTemplateHint')} {'{nombre} {tienda} {marca} {modelo} {matricula} {ot} {box} {entrega} {estado} {docRef} {total}'}
                  </p>
                </div>
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#1A1918]">{t('set.theme')}</div>
                  <div className="text-[11px] text-[#66625C]">
                    {t('set.themeSub')}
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
                        : 'bg-white border-[#E6E0D6] text-[#66625C] hover:border-[#C84B24] hover:text-[#1A1918]'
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
                        : 'bg-white border-[#E6E0D6] text-[#66625C] hover:border-[#C84B24] hover:text-[#1A1918]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" /> Alabaster
                  </button>
                </div>
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-2">
                <div>
                  <div className="font-bold text-[#1A1918]">{t('set.team')}</div>
                  <div className="text-[11px] text-[#66625C]">
                    {t('set.teamSub')}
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
                        <span className="block text-[11px] text-[#66625C] truncate">{member.role}</span>
                      </span>
                      {idx === 0 && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          {t('set.defaultBadge')}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`${t('set.removePre')} ${member.name} ${t('set.removeFromTeam')}`}
                        title={t('set.removeMemberTitle')}
                        onClick={() => setDraft({ ...draft, team: (draft.team ?? []).filter((_, i) => i !== idx) })}
                        className="p-1.5 rounded-lg text-[#66625C] hover:text-red-600 hover:bg-red-50 transition-colors active:scale-[0.98] min-w-11 min-h-11 inline-flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {(draft.team ?? []).length === 0 && (
                    <li className="text-[11px] text-[#66625C] py-1">{t('set.noTeam')}</li>
                  )}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <input
                    className="flex-1 min-w-[140px] px-3 py-2 bg-white border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24]"
                    name="teamName"
                    placeholder={t('set.memberNamePh')}
                    aria-label={t('set.memberNameAria')}
                    value={newMember.name}
                    onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  />
                  <input
                    className="flex-1 min-w-[140px] px-3 py-2 bg-white border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24]"
                    name="teamRole"
                    placeholder={t('set.memberRolePh')}
                    aria-label={t('set.memberRoleAria')}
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
                        team: [...(draft.team ?? []), { name: newMember.name.trim(), role: newMember.role.trim() || t('set.defaultRole') }],
                      });
                      setNewMember({ name: '', role: '' });
                    }}
                    className="px-3 py-2 rounded-xl bg-[#1A1918] hover:bg-[#33312E] text-white text-xs font-semibold transition-colors active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
                  >
                    {t('set.addPerson')}
                  </button>
                </div>
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-2">
                <div>
                  <div className="font-bold text-[#1A1918]">{t('set.notes')}</div>
                  <div className="text-[11px] text-[#66625C]">{t('set.notesSub')}</div>
                </div>
                <textarea
                  name="workshopNotes"
                  aria-label={t('set.notes')}
                  rows={4}
                  value={draft.notes ?? ''}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder={t('set.notesPh')}
                  className="w-full px-3 py-2 bg-white border border-[#E6E0D6] rounded-xl text-xs focus:outline-none focus:border-[#C84B24] resize-y"
                />
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DF] p-3.5 space-y-2">
                <div>
                  <div className="font-bold text-[#1A1918]">{t('set.syncTitle')}</div>
                  <div className="text-[11px] text-[#66625C]" aria-live="polite">
                    {syncSupported
                      ? syncLinked
                        ? `${t('set.syncLinkedPre')} ${syncLastAt ? formatRelativeTime(syncLastAt, lang) : t('set.syncPending')}.${syncDirty ? t('set.syncDirty') : ''}${t('set.syncAuto')}`
                        : t('set.syncUnlinked')
                      : t('set.syncUnsupported')}
                  </div>
                </div>
                {syncConflict && syncLinked && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2" role="alert">
                    <div className="text-[12px] font-bold text-amber-900">{t('set.conflictTitle')}</div>
                    <div className="text-[11px] text-amber-800">
                      {t('set.conflictBody')}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={onResolveSyncLocal}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors active:scale-[0.98]"
                      >
                        {t('set.keepMine')}
                      </button>
                      <button
                        type="button"
                        onClick={onResolveSyncRemote}
                        className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors active:scale-[0.98]"
                      >
                        {t('set.useFolder')}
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
                      {syncLinked ? t('set.changeFolder') : t('set.linkFolder')}
                    </button>
                    {syncLinked && onSyncNow && (
                      <button
                        type="button"
                        onClick={onSyncNow}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#E6E0D6] hover:bg-[#EFECE6] text-[#4A4640] text-xs font-semibold transition-colors active:scale-[0.98]"
                      >
                        {t('set.syncNow')}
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
                    {t('set.resetDemo')}
                  </button>
                  {onExportBackupJson && (
                    <button
                      type="button"
                      onClick={onExportBackupJson}
                      className="px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EAE5DC] text-[#4A4640] border border-[#E6E0D6] text-xs font-semibold transition-colors active:scale-[0.98]"
                    >
                      {t('set.exportJson')}
                    </button>
                  )}
                  {onImportBackupJson && (
                    <label className="px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EAE5DC] text-[#4A4640] border border-[#E6E0D6] text-xs font-semibold cursor-pointer transition-colors active:scale-[0.98]">
                      {t('set.importJson')}
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        aria-label={t('set.importJsonAria')}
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
                  {t('set.save')}
                </button>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
};
