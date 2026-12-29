import React from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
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
import { buildWhatsAppLink, computeOrderFinancials } from '../utils/workshopUtils';
import { Car3DViewport } from './Car3DViewport';

interface ClientPortalModalProps {
  job: VehicleJob;
  model: CarModelSpec;
  vatPct?: number;
  onClose: () => void;
  onApprovePin: (pinId: string) => void;
  onRejectPin?: (pinId: string) => void;
  onRate?: (stars: number) => void;
  onCopyLink?: () => void;
}

export const ClientPortalModal: React.FC<ClientPortalModalProps> = ({
  job,
  model,
  vatPct = 21,
  onClose,
  onApprovePin,
  onRejectPin,
  onRate,
  onCopyLink,
}) => {
  const avgProgress = Math.round(
    job.zones.reduce((acc, z) => acc + z.progress, 0) / Math.max(1, job.zones.length)
  );
  const fin = computeOrderFinancials(job, vatPct);
  const rejectedIds = job.rejectedPinIds ?? [];
  const pendingPins = job.pins.filter(
    (p) => p.extraCost > 0 && !p.approvedByClient && !rejectedIds.includes(p.id)
  );
  const clientPhotos = (job.photos ?? []).filter((p) => p.visibleToClient);
  const waUrl = buildWhatsAppLink(job, model, vatPct);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#F6F4F0] rounded-3xl border border-[#E6E0D6] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Top bar */}
        <div className="bg-white px-5 py-3.5 border-b border-[#EAE5DC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#25D366]/15 text-[#128C7E] flex items-center justify-center">
              <MessageCircle className="w-4 h-4" />
            </span>
            <div>
              <div className="text-xs font-bold text-[#1A1918] flex items-center gap-2">
                Portal en Vivo del Cliente (Enlace WhatsApp)
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Sin login
                </span>
              </div>
              <div className="text-[11px] text-[#76716A]">
                Para {job.client.name} · {job.client.phone}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onCopyLink && (
              <button
                type="button"
                onClick={onCopyLink}
                className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#E6E0D6] text-[11px] font-semibold text-[#1A1918] flex items-center gap-1"
              >
                <Copy className="w-3 h-3" /> Copiar enlace
              </button>
            )}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1"
            >
              WhatsApp <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[#F5F3EF] text-[#76716A]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 space-y-4">
          {/* Hero 3D Interactive Card for Client */}
          <div className="bg-white rounded-2xl border border-[#E9E4DC] overflow-hidden">
            <div className="h-56 relative">
              <Car3DViewport
                model={model}
                config={{ ...job.config3D, autoRotate: true, environment: 'showroom' }}
                pins={job.pins}
                className="w-full h-full"
              />
              <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold text-[#1A1918] shadow-xs">
                {model.brandName} {model.modelName} · {job.plate}
              </div>
              <div className="absolute bottom-3 right-3 bg-[#1A1918]/85 text-white px-3 py-1 rounded-full text-[11px] font-medium flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#E8835B]" />
                Entrega estimada: {job.etd}
              </div>
            </div>

            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#76716A]">Estado actual en {job.bay}</div>
                <div className="font-display font-bold text-lg text-[#1A1918]">
                  {job.serviceType} · {avgProgress}% completado
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[#76716A]">
                  Total IVA {vatPct}% incl. (Base {fin.baseImponible.toFixed(0)} €)
                </div>
                <div className="font-mono-num font-bold text-lg text-[#1A1918]">
                  {fin.totalConIva.toFixed(2)} €
                </div>
              </div>
            </div>
          </div>

          {/* Killer Feature: 1-Click Approval of Detected Extras */}
          {pendingPins.length > 0 ? (
            <div className="bg-[#FFF7F4] rounded-2xl border border-[#F2C7B8] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#C84B24]" />
                <h3 className="font-display font-bold text-sm text-[#1A1918]">
                  Hallazgos durante la inspección 3D ({pendingPins.length} pendientes)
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
                      <span className="text-[11px] text-[#76716A]">· {pin.area}</span>
                    </div>
                    <p className="text-xs text-[#6B665F] mt-1">{pin.notes}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onRejectPin && (
                      <button
                        type="button"
                        onClick={() => onRejectPin(pin.id)}
                        className="px-2.5 py-2 rounded-xl bg-[#FAF8F5] hover:bg-red-500/15 text-[#76716A] hover:text-red-400 border border-[#E6E0D6] text-xs font-semibold flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Rechazar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onApprovePin(pin.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#C84B24] hover:bg-[#B13E1B] text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Aprobar (+{pin.extraCost} €)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-3.5 flex items-center gap-2.5 text-emerald-800 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Todos los trabajos y hallazgos están aprobados. Te avisaremos por WhatsApp en cuanto tu vehículo salga del box.
            </div>
          )}

          {/* Real Workshop Photos Shared with Client */}
          {clientPhotos.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1A1918] flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#C84B24]" />
                  Fotos Reales de tu Vehículo y Piezas ({clientPhotos.length})
                </span>
                <span className="text-[10px] text-[#76716A]">Subidas desde el box</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {clientPhotos.map((ph) => (
                  <div key={ph.id} className="rounded-xl overflow-hidden border border-[#EAE5DC] bg-[#FAF9F6]">
                    <img src={ph.url} alt={ph.title} className="w-full h-28 object-cover" />
                    <div className="p-2">
                      <div className="text-[10px] font-bold text-[#C84B24]">{ph.category}</div>
                      <div className="text-[11px] font-medium text-[#1A1918] truncate">{ph.title}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Traffic-light DVI Summary */}
          <div className="bg-white rounded-2xl border border-[#E9E4DC] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1A1918] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Inspección Digital Multipunto (DVI)
              </span>
              <span className="text-[11px] text-[#76716A]">
                Técnico: {job.technician.name}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {job.dvi.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FAF9F6] rounded-xl p-2.5 border border-[#EFECE6]"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#1A1918] truncate">{item.label}</span>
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
                  <div className="text-[10px] text-[#76716A] mt-0.5">{item.detail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Client Satisfaction Rating */}
          {onRate && (
            <div className="bg-white rounded-2xl border border-[#E9E4DC] p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1A1918]">
                ¿Cómo valoras la atención y transparencia del taller?
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onRate(n)}
                    className="p-1 hover:scale-110 transition"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        (job.clientRating ?? 0) >= n
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-[#76716A]'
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
