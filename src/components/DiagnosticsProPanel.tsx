import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { CarModelSpec, VehicleJob } from '../types/workshop';
import { COMMON_DTC_PRESETS } from '../utils/workshopUtils';
import { translate, type Lang, type UiKey } from '../i18n';

interface DiagnosticsProPanelProps {
  job: VehicleJob;
  model: CarModelSpec;
  onUpdateJob: (updater: (j: VehicleJob) => VehicleJob) => void;
  onNotify: (msg: string) => void;
  lang?: Lang;
}

export const DiagnosticsProPanel: React.FC<DiagnosticsProPanelProps> = ({
  job,
  model,
  onUpdateJob,
  onNotify,
  lang = 'es',
}) => {
  const t = (k: UiKey) => translate(lang, k);
  const presetDesc = (code: string, fallback: string) =>
    code === 'P0300'
      ? t('diag.dtcP0300')
      : code === 'P0420'
        ? t('diag.dtcP0420')
        : code === 'P20EE'
          ? t('diag.dtcP20EE')
          : code === 'C1201'
            ? t('diag.dtcC1201')
            : code === 'P0A80'
              ? t('diag.dtcP0A80')
              : code === 'U0100'
                ? t('diag.dtcU0100')
                : fallback;
  const [selectedPreset, setSelectedPreset] = useState(COMMON_DTC_PRESETS[0].code);
  const [customCode, setCustomCode] = useState('');

  const tires = job.tiresMm ?? { fl: 5.4, fr: 5.2, rl: 3.1, rr: 2.8 };
  const brakes = job.brakesMm ?? { frontMm: 7.5, rearMm: 6.2 };
  const dtcs = job.dtcCodes ?? [];
  const hv = job.hvSafety ?? {
    msdDisconnected: false,
    glovesClass0: true,
    zeroVoltageVerified: false,
    areaCordoned: true,
  };

  const isEvOrHybrid = /ev|kwh|hybrid|phev|blade|eléctrico|mhev/i.test(
    `${model.engine} ${model.modelName}`
  );

  const handleAddDtc = () => {
    const preset = COMMON_DTC_PRESETS.find((p) => p.code === selectedPreset);
    const code = customCode.trim().toUpperCase() || preset?.code || 'P0300';
    const next = {
      id: `dtc-${Date.now()}`,
      code,
      module: customCode.trim() ? 'OBD-II' : preset?.module ?? 'ECM',
      description: customCode.trim()
        ? t('diag.manualDesc')
        : preset?.description ?? t('diag.detectedDesc'),
      severity: (preset?.severity ?? 'warn') as 'warn' | 'critical',
      cleared: false,
    };
    onUpdateJob((j) => ({ ...j, dtcCodes: [...(j.dtcCodes ?? []), next] }));
    setCustomCode('');
    onNotify(`DTC ${code} ${t('diag.registered')}`);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Tires & Brakes Bento Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bento-tile p-5 space-y-3">
          <div className="headline-tight text-sm font-semibold text-[var(--ink-primary)]">
            {t('diag.tires')}
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {(
              [
                { k: 'fl', label: t('diag.fl') },
                { k: 'fr', label: t('diag.fr') },
                { k: 'rl', label: t('diag.rl') },
                { k: 'rr', label: t('diag.rr') },
              ] as const
            ).map((w) => {
              const v = tires[w.k];
              const color =
                v < 1.6
                  ? 'text-red-500'
                  : v < 3.0
                  ? 'text-amber-500'
                  : 'text-[var(--ink-primary)]';
              return (
                <div key={w.k} className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">{w.label}</span>
                    <span className={`font-mono-num font-semibold ${color}`}>{v.toFixed(1)} mm</span>
                  </div>
                  <input
                    type="range"
                    name={`tireDepth-${w.k}`}
                    aria-valuetext={`${v.toFixed(1)} ${t('diag.mm')}`}
                    aria-label={`${t('diag.depthPre')} ${w.label} ${t('diag.inMm')}`}
                    min={0.8}
                    max={8.0}
                    step={0.1}
                    value={v}
                    onChange={(e) =>
                      onUpdateJob((j) => ({
                        ...j,
                        tiresMm: { ...tires, [w.k]: parseFloat(e.target.value) },
                      }))
                    }
                    className="w-full bayzen-slider"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="bento-tile p-5 space-y-3">
          <div className="headline-tight text-sm font-semibold text-[var(--ink-primary)]">
            {t('diag.pads')}
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--ink-secondary)]">{t('diag.axleF')}</span>
                <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                  {brakes.frontMm.toFixed(1)} mm
                </span>
              </div>
              <input name="grosordepastilladelejedelanteroenmilímet"
                type="range"
                aria-valuetext={`${brakes.frontMm.toFixed(1)} ${t('diag.mm')}`}
                aria-label={`${t('diag.padPre')} ${t('diag.frontOf')} ${t('diag.inMm')}`}
                min={1}
                max={12}
                step={0.5}
                value={brakes.frontMm}
                onChange={(e) =>
                  onUpdateJob((j) => ({
                    ...j,
                    brakesMm: { ...brakes, frontMm: parseFloat(e.target.value) },
                  }))
                }
                className="w-full bayzen-slider"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--ink-secondary)]">{t('diag.axleR')}</span>
                <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                  {brakes.rearMm.toFixed(1)} mm
                </span>
              </div>
              <input name="grosordepastilladelejetraseroenmilímetro"
                type="range"
                aria-valuetext={`${brakes.rearMm.toFixed(1)} ${t('diag.mm')}`}
                aria-label={`${t('diag.padPre')} ${t('diag.rearOf')} ${t('diag.inMm')}`}
                min={1}
                max={12}
                step={0.5}
                value={brakes.rearMm}
                onChange={(e) =>
                  onUpdateJob((j) => ({
                    ...j,
                    brakesMm: { ...brakes, rearMm: parseFloat(e.target.value) },
                  }))
                }
                className="w-full bayzen-slider"
              />
            </div>
          </div>
        </div>
      </div>

      {/* OBD-II DTCs */}
      <div className="bento-tile p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="headline-tight text-sm font-semibold text-[var(--ink-primary)]">
            {t('diag.dtcTitle')}
          </span>
          {dtcs.some((d) => !d.cleared) && (
            <button
              type="button"
              onClick={() => {
                onUpdateJob((j) => ({
                  ...j,
                  dtcCodes: (j.dtcCodes ?? []).map((d) => ({ ...d, cleared: true })),
                }));
                onNotify(t('diag.clearedNotify'));
              }}
              className="text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] underline underline-offset-4 transition-colors active:scale-[0.98]"
            >
              {t('diag.clearAll')}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <select name="códigodtcpredefinido"
            aria-label={t('diag.presetAria')}
            value={selectedPreset}
            onChange={(e) => setSelectedPreset(e.target.value)}
            className="flex-1 min-w-[200px] px-2.5 py-1.5 bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)]"
          >
            {COMMON_DTC_PRESETS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} — {presetDesc(p.code, p.description)}
              </option>
            ))}
          </select>
          <input name="códigop0171"
            type="text"
            value={customCode}
            onChange={(e) => setCustomCode(e.target.value)}
            placeholder={t('diag.codePh')}
            className="w-44 px-2.5 py-1.5 font-mono-num uppercase bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]" aria-label={t('diag.codePh')} />
          <button
            type="button"
            onClick={handleAddDtc}
            className="spring-btn px-3 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] hover:border-[var(--border-strong)] text-[var(--ink-primary)] font-medium inline-flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> {t('diag.register')}
          </button>
        </div>

        {dtcs.length > 0 && (
          <div className="bento-sub divide-y divide-[var(--border-hairline)]">
            {dtcs.map((d) => (
              <div key={d.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono-num font-semibold ${
                      d.cleared
                        ? 'text-[var(--ink-muted)] line-through'
                        : d.severity === 'critical'
                        ? 'text-red-500'
                        : 'text-amber-500'
                    }`}
                  >
                    {d.code}
                  </span>
                  <span className="text-[var(--ink-primary)] truncate" title={d.description}>{d.description}</span>
                </div>
                <button
                  type="button"
                  aria-label={`${t('diag.deleteDtc')} ${d.code}`}
                  title={t('diag.deleteDtc')}
                  onClick={() =>
                    onUpdateJob((j) => ({
                      ...j,
                      dtcCodes: (j.dtcCodes ?? []).filter((x) => x.id !== d.id),
                    }))
                  }
                  className="text-[var(--ink-muted)] hover:text-red-500 transition-colors active:scale-[0.98]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* HV Safety (only EV / Hybrid) */}
      {isEvOrHybrid && (
        <div className="bento-tile p-5 space-y-2.5">
          <div className="headline-tight text-sm font-semibold text-[var(--ink-primary)]">
            {t('diag.hvTitle')}
          </div>
          <div className="flex flex-wrap gap-4">
            {(
              [
                { k: 'msdDisconnected', label: t('diag.hvMsd') },
                { k: 'glovesClass0', label: t('diag.hvGloves') },
                { k: 'zeroVoltageVerified', label: t('diag.hvZero') },
                { k: 'areaCordoned', label: t('diag.hvArea') },
              ] as const
            ).map((step) => (
              <label
                key={step.k}
                className="inline-flex items-center gap-2 cursor-pointer text-[var(--ink-secondary)]"
              >
                <input
                  type="checkbox"
                  name={`hv-${step.k}`}
                  checked={hv[step.k]}
                  onChange={() =>
                    onUpdateJob((j) => ({ ...j, hvSafety: { ...hv, [step.k]: !hv[step.k] } }))
                  }
                  className="rounded"
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span>{step.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Chief Mechanic Notes */}
      <div className="bento-tile p-5 space-y-2">
        <label className="headline-tight block text-sm font-semibold text-[var(--ink-primary)]">
          {t('diag.notes')}
        </label>
        <textarea name="observacionestécnicasavisosparalaentrega"
          rows={3}
          value={job.chiefNotes ?? ''}
          onChange={(e) => onUpdateJob((j) => ({ ...j, chiefNotes: e.target.value }))}
          placeholder="Observaciones técnicas, avisos para la entrega o próximos mantenimientos..."
          className="w-full px-3 py-2 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]" aria-label="Observaciones técnicas, avisos para la entrega o próximos mantenimientos..." />
      </div>
    </div>
  );
};
