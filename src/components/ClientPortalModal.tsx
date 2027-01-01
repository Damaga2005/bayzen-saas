import React, { useState } from 'react';
import { ResolvedImage } from './ResolvedImage';
import { useFocusTrap } from '../utils/useFocusTrap';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import type { CarModelSpec, VehicleJob } from '../types/workshop';
import { buildWhatsAppLink, computeOrderFinancials, formatEUR } from '../utils/workshopUtils';
import { translate, type Lang, type UiKey } from '../i18n';
import { Car3DViewport } from './Car3DViewport';

interface ClientPortalModalProps {
  job: VehicleJob;
  model: CarModelSpec;
  vatPct?: number;
  shopName?: string;
  shopPhone?: string;
  onClose: () => void;
  onApprovePin: (pinId: string) => void;
  onRejectPin?: (pinId: string) => void;
  onRate?: (stars: number) => void;
  onCopyLink?: () => void;
  lang?: Lang;
  onAcceptQuote?: () => void;
  whatsappTemplate?: string;
  currency?: string;
  exchangeRate?: number;
}

export const ClientPortalModal: React.FC<ClientPortalModalProps> = ({
  job,
  model,
  vatPct = 21,
  shopName,
  shopPhone,
  onClose,
  onApprovePin,
  onRejectPin,
  onRate,
  onCopyLink,
  lang = 'es',
  onAcceptQuote,
  whatsappTemplate,
  currency = 'EUR',
  exchangeRate = 1,
}) => {
  const t = (k: UiKey) => translate(lang, k);
  const avgProgress = Math.round(
    job.zones.reduce((acc, z) => acc + z.progress, 0) / Math.max(1, job.zones.length)
  );
  const fin = computeOrderFinancials(job, vatPct);
  const rejectedIds = job.rejectedPinIds ?? [];
  const pendingPins = job.pins.filter(
    (p) => p.extraCost > 0 && !p.approvedByClient && !rejectedIds.includes(p.id)
  );
  const clientPhotos = (job.photos ?? []).filter((p) => p.visibleToClient);
  const [portalPhotoIdx, setPortalPhotoIdx] = useState(0);
  const portalIdx = Math.min(portalPhotoIdx, Math.max(0, clientPhotos.length - 1));
  const waUrl = buildWhatsAppLink(job, model, vatPct, shopName, lang, whatsappTemplate, currency, exchangeRate);
  const trapRef = useFocusTrap<HTMLDivElement>(true, onClose);

  return (
    <div className="modal-backdrop-enter fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div ref={trapRef} role="dialog" aria-modal="true" aria-label={t('portal.aria')} onClick={(e) => e.stopPropagation()} className="modal-enter bg-[#F6F4F0] rounded-3xl border border-[#E6E0D6] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Top bar */}
        <div className="bg-white px-5 py-3.5 border-b border-[#EAE5DC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#25D366]/15 text-[#128C7E] flex items-center justify-center">
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs font-bold text-[#1A1918] flex items-center gap-2">
                {t('portal.title')}
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {t('portal.noLogin')}
                </span>
              </div>
              <div className="text-[11px] text-[#66625C]">
                {shopName ? `${shopName} · ` : ''}{t('portal.for')} {job.client.name} · {job.client.phone}
                {shopPhone ? ` · ${t('portal.workshop')}: ${shopPhone}` : ''}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onCopyLink && (
              <button
                type="button"
                onClick={onCopyLink}
                className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#E6E0D6] text-[11px] font-semibold text-[#1A1918] flex items-center gap-1 hover:border-[var(--border-strong)] transition-colors active:scale-[0.98]"
              >
                <Copy className="w-3 h-3" aria-hidden="true" /> {t('portal.copyLink')}
              </button>
            )}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1"
            >
              WhatsApp <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <button
              type="button"
              aria-label={t('portal.closeAria')}
              title={t('portal.close')}
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[#F5F3EF] text-[#66625C] min-w-11 min-h-11 inline-flex items-center justify-center transition-colors active:scale-[0.98]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div tabIndex={0} className="overflow-y-auto p-5 space-y-4">
          {/* Hero 3D Interactive Card for Client */}
          <div className="bg-white rounded-2xl border border-[#E9E4DC] overflow-hidden">
            <div className="h-56 relative">
              <Car3DViewport
                lang={lang}
                currency={currency}
                exchangeRate={exchangeRate}
                model={model}
                config={{ ...job.config3D, autoRotate: true, environment: 'showroom' }}
                pins={job.pins}
                className="w-full h-full"
              />
              <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold text-[#1A1918] shadow-xs">
                {model.brandName} {model.modelName} · {job.plate}
              </div>
              <div className="absolute bottom-3 right-3 bg-[#1A1918]/85 text-white px-3 py-1 rounded-full text-[11px] font-medium flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#E8835B]" aria-hidden="true" />
                {t('portal.eta')}: {job.etd}
              </div>
            </div>

            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#66625C]">{t('portal.statusIn')} {job.bay}</div>
                <div className="font-display font-bold text-lg text-[#1A1918]">
                  {job.serviceType} · {avgProgress}% {t('portal.completed')}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[#66625C]">
                  {t('portal.totalVatPre')} {vatPct}% {t('portal.incl')} ({t('portal.base')} {formatEUR(fin.baseImponible, 0, lang, currency, exchangeRate)})
                </div>
                <div className="font-mono-num font-bold text-lg text-[#1A1918]">
                  {formatEUR(fin.totalConIva, 2, lang, currency, exchangeRate)}
                </div>
              </div>
            </div>
          </div>

          {/* Quote acceptance (numbered quote issued from the workshop) */}
          {job.quoteNumber && (
            <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#1A1918]">
                  {t('portal.quoteTitlePre')} {job.quoteNumber}
                </div>
                {job.quoteAcceptedAt && (
                  <div className="text-xs text-emerald-700 font-medium mt-0.5">
                    {t('portal.quoteAcceptedPre')} {job.quoteAcceptedAt}
                  </div>
                )}
              </div>
              {!job.quoteAcceptedAt && onAcceptQuote && (
                <button
                  type="button"
                  onClick={onAcceptQuote}
                  className="px-3.5 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold transition active:scale-[0.98]"
                >
                  {t('portal.acceptQuote')}
                </button>
              )}
            </div>
          )}

          {/* Killer Feature: 1-Click Approval of Detected Extras */}
          {pendingPins.length > 0 ? (
            <div className="bg-[#FFF7F4] rounded-2xl border border-[#F2C7B8] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B13E1B]" aria-hidden="true" />
                <h3 className="font-display font-bold text-sm text-[#1A1918]">
                  {t('portal.findings')} ({pendingPins.length} {t('portal.pendingSuffix')})
                </h3>
              </div>
              {pendingPins.map((pin) => (
                <div
                  key={pin.id}
                  className="bg-white rounded-xl border border-[#EFE3DD] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          pin.severity === 'critical' ? 'bg-red-500' : 'bg-amber-500'
                        }`}
                      />
                      <span className="text-xs font-bold text-[#1A1918]">{pin.label}</span>
                      <span className="text-[11px] text-[#66625C]">· {pin.area}</span>
                    </div>
                    <p className="text-xs text-[#6B665F] mt-1">{pin.notes}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onRejectPin && (
                      <button
                        type="button"
                        onClick={() => onRejectPin(pin.id)}
                        className="px-2.5 py-2 rounded-xl bg-[#FAF8F5] hover:bg-red-500/15 text-[#66625C] hover:text-red-400 border border-[#E6E0D6] text-xs font-semibold flex items-center gap-1 transition-colors active:scale-[0.98]"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" /> {t('portal.reject')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onApprovePin(pin.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-xs active:scale-[0.98]"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('portal.approve')} (+{formatEUR(pin.extraCost, 0, lang, currency, exchangeRate)})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-3.5 flex items-center gap-2.5 text-emerald-800 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t('portal.allApproved')}
            </div>
          )}

          {/* Real Workshop Photos Shared with Client */}
          {clientPhotos.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1A1918] flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#B13E1B]" aria-hidden="true" />
                  {t('portal.photos')} ({clientPhotos.length})
                </span>
                <span className="text-[10px] text-[#66625C]">{t('portal.photosSub')}</span>
              </div>
              {clientPhotos.length > 1 ? (
                <div>
                  <div className="relative">
                    <ResolvedImage
                      src={clientPhotos[portalIdx]?.url ?? ''}
                      alt={clientPhotos[portalIdx]?.title ?? ''}
                      className="w-full h-56 object-cover rounded-xl border border-[#EAE5DC]"
                    />
                    <button
                      type="button"
                      aria-label={t('dos.prevPhoto')}
                      onClick={() => setPortalPhotoIdx((portalIdx + clientPhotos.length - 1) % clientPhotos.length)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 rounded-full bg-black/55 text-white inline-flex items-center justify-center backdrop-blur-md active:scale-[0.98]"
                    >
                      <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={t('dos.nextPhoto')}
                      onClick={() => setPortalPhotoIdx((portalIdx + 1) % clientPhotos.length)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 rounded-full bg-black/55 text-white inline-flex items-center justify-center backdrop-blur-md active:scale-[0.98]"
                    >
                      <ChevronRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] font-mono-num px-2 py-0.5 rounded-full">
                      {portalIdx + 1} / {clientPhotos.length}
                    </span>
                  </div>
                  <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                    {clientPhotos.map((ph, pi) => (
                      <button
                        key={ph.id}
                        type="button"
                        onClick={() => setPortalPhotoIdx(pi)}
                        aria-current={pi === portalIdx}
                        aria-label={ph.title}
                        className={`shrink-0 rounded-lg overflow-hidden border-2 ${pi === portalIdx ? 'border-[#C84B24]' : 'border-transparent'}`}
                      >
                        <ResolvedImage src={ph.url} alt="" className="w-16 h-12 object-cover" />
                      </button>
                    ))}
                  </div>
                  {clientPhotos[portalIdx] && (
                    <p className="text-[11px] text-[#66625C] mt-1">{clientPhotos[portalIdx].title}</p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {clientPhotos.map((ph) => (
                    <div key={ph.id} className="rounded-xl overflow-hidden border border-[#EAE5DC] bg-[#FAF9F6]">
                      <ResolvedImage src={ph.url} alt={ph.title} className="w-full h-28 object-cover" />
                      <div className="p-2">
                        <div className="text-[10px] font-bold text-[#B13E1B]">{ph.category}</div>
                        <div className="text-[11px] font-medium text-[#1A1918] truncate" title={ph.title}>{ph.title}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Traffic-light DVI Summary */}
          <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1A1918] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                {t('portal.dviTitle')}
              </span>
              <span className="text-[11px] text-[#66625C]">
                {t('portal.technician')}: {job.technician.name}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {job.dvi.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FAF9F6] rounded-xl p-2.5 border border-[#EFECE6]"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#1A1918] truncate" title={item.label}>{item.label}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.severity === 'ok'
                          ? 'bg-emerald-500'
                          : item.severity === 'warn'
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                    />
                  </div>
                  <div className="text-[11px] font-mono-num font-bold text-[#1A1918] mt-1">
                    {item.reading}
                  </div>
                  <div className="text-[10px] text-[#66625C] mt-0.5">{item.detail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Client Satisfaction Rating */}
          {onRate && (
            <div className="bg-white rounded-2xl border border-[#E9E4DC] p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1A1918]">
                {t('portal.rateQ')}
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${t('portal.rateWith')} ${n} ${t('portal.starsSuffix')}`}
                    aria-pressed={(job.clientRating ?? 0) >= n}
                    title={`${n} / 5`}
                    onClick={() => onRate(n)}
                    className="p-1 min-w-11 min-h-11 inline-flex items-center justify-center rounded-lg hover:scale-110 transition active:scale-[0.98]"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        (job.clientRating ?? 0) >= n
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-[#66625C]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
