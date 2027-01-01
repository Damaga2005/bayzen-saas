import React, { useEffect, useRef, useState } from 'react';
import { ResolvedImage } from './ResolvedImage';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  UploadedDocument,
  UploadedPhoto,
  VehicleJob,
} from '../types/workshop';
import { formatEUR } from '../utils/workshopUtils';
import { translate, type Lang, type UiKey } from '../i18n';

interface VehicleDossierPanelProps {
  job: VehicleJob;
  onUpdateJob: (updater: (j: VehicleJob) => VehicleJob) => void;
  onNotify: (msg: string) => void;
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}

const PHOTO_CATEGORIES: UploadedPhoto['category'][] = [
  'Pieza Dañada',
  'Pieza Nueva OEM',
  'Recepción Exterior',
  'Cuadro / Km',
  'Antes / Después',
];

const DOC_CATEGORIES: UploadedDocument['docCategory'][] = [
  'Factura Proveedor',
  'Albarán Recambios',
  'Ficha Técnica / ITV',
  'Presupuesto',
  'Parte Seguro',
];

export const VehicleDossierPanel: React.FC<VehicleDossierPanelProps> = ({
  job,
  onUpdateJob,
  onNotify,
  lang = 'es',
  currency = 'EUR',
  exchangeRate = 1,
}) => {
  const t = (k: UiKey) => translate(lang, k);
  const photoCatLabel = (v: string) =>
    v === 'Pieza Dañada' ? t('dos.cat0') : v === 'Pieza Nueva OEM' ? t('dos.cat1') : v === 'Recepción Exterior' ? t('dos.cat2') : v === 'Cuadro / Km' ? t('dos.cat3') : v === 'Antes / Después' ? t('dos.cat4') : v;
  const docCatLabel = (v: string) =>
    v === 'Factura Proveedor' ? t('dos.docCat0') : v === 'Albarán Recambios' ? t('dos.docCat1') : v === 'Ficha Técnica / ITV' ? t('dos.docCat2') : v === 'Presupuesto' ? t('dos.docCat3') : v === 'Parte Seguro' ? t('dos.docCat4') : v;
  const catLabel = (v: string) => { const p = photoCatLabel(v); return p !== v ? p : docCatLabel(v); };
  const [photoCategory, setPhotoCategory] = useState<UploadedPhoto['category']>('Pieza Dañada');
  const [photoTitle, setPhotoTitle] = useState('');
  const [docCategory, setDocCategory] = useState<UploadedDocument['docCategory']>('Factura Proveedor');
  const [docAmount, setDocAmount] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<UploadedPhoto | null>(null);
  const [dragPhotoIdx, setDragPhotoIdx] = useState<number | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (lightboxPhoto) lightboxRef.current?.focus({ preventScroll: true });
  }, [lightboxPhoto?.id]);
  const [photoView, setPhotoView] = useState<'grid' | 'carousel'>('carousel');
  const [carouselIdx, setCarouselIdx] = useState(0);
  const movePhoto = (from: number, dir: 1 | -1) => {
    const to = from + dir;
    if (to < 0 || to >= photos.length) return;
    onUpdateJob((j) => {
      const nextPhotos = [...(j.photos ?? [])];
      const [moved] = nextPhotos.splice(from, 1);
      nextPhotos.splice(to, 0, moved);
      return { ...j, photos: nextPhotos };
    });
  };

  const photos = job.photos ?? [];
  const documents = job.documents ?? [];
  const totalDocsAmount = documents.reduce((s, d) => s + (d.amountEur ?? 0), 0);

  const handleUploadPhotos = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const now = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const added: UploadedPhoto[] = Array.from(files).map((file) => ({
      id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: URL.createObjectURL(file),
      title: photoTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
      category: photoCategory,
      uploadedAt: `Hoy ${now}`,
      visibleToClient: true,
    }));
    onUpdateJob((j) => ({ ...j, photos: [...(j.photos ?? []), ...added] }));
    setPhotoTitle('');
    onNotify(`${added.length} foto(s) añadida(s)`);
  };

  const handleUploadDocs = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const now = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const parsedAmount = Number(docAmount);
    const added: UploadedDocument[] = Array.from(files).map((file) => ({
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      url: URL.createObjectURL(file),
      fileType: file.type || 'application/pdf',
      docCategory,
      amountEur: parsedAmount > 0 ? parsedAmount : undefined,
      uploadedAt: `Hoy ${now}`,
    }));
    onUpdateJob((j) => ({ ...j, documents: [...(j.documents ?? []), ...added] }));
    setDocAmount('');
    onNotify(`${added.length} documento(s) adjuntado(s)`);
  };

  const effectiveView = photos.length > 1 ? photoView : 'grid';
  const carIdx = Math.min(carouselIdx, Math.max(0, photos.length - 1));
  const currentPhoto = photos[carIdx];
  const lbIdx = lightboxPhoto ? photos.findIndex((p) => p.id === lightboxPhoto.id) : -1;

  return (
    <div className="space-y-8">
      {/* SECTION 1: REAL PHOTOS */}
      <section className="bento-tile p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="headline-tight text-base font-semibold text-[var(--ink-primary)]">
              {t('dos.photos')} ({photos.length})
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              {t('dos.photosSub')}
            </p>
          </div>
          {photos.length > 1 && (
            <div className="flex items-center gap-1" role="group" aria-label={t('dos.photos')}>
              <button
                type="button"
                aria-pressed={effectiveView === 'grid'}
                onClick={() => setPhotoView('grid')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors active:scale-[0.98] ${effectiveView === 'grid' ? 'bg-[var(--bg-layer-2)] text-[var(--ink-primary)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'}`}
              >
                {t('dos.viewGrid')}
              </button>
              <button
                type="button"
                aria-pressed={effectiveView === 'carousel'}
                onClick={() => setPhotoView('carousel')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors active:scale-[0.98] ${effectiveView === 'carousel' ? 'bg-[var(--bg-layer-2)] text-[var(--ink-primary)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'}`}
              >
                {t('dos.viewCarousel')}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select name="categoríadelafoto"
            aria-label={t('dos.catAria')}
            value={photoCategory}
            onChange={(e) => setPhotoCategory(e.target.value as UploadedPhoto['category'])}
            className="px-2.5 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)]"
          >
            {PHOTO_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {catLabel(c)}
              </option>
            ))}
          </select>
          <input name="notadefotoejpastillagastada2mm"
            type="text"
            value={photoTitle}
            onChange={(e) => setPhotoTitle(e.target.value)}
            placeholder={t('dos.notePh')}
            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]" aria-label={t('dos.notePh')} />
          <label className="spring-btn accent-btn px-3.5 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            {t('dos.uploadPhoto')}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUploadPhotos(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {photos.length === 0 ? (
          <div className="p-6 rounded-[10px] border border-dashed border-[var(--border-strong)] text-center text-xs text-[var(--ink-muted)]">
            {t('dos.noPhotos')}
          </div>
        ) : effectiveView === 'carousel' ? (
          <div>
            <div
              className="relative"
              tabIndex={0}
              role="region"
              aria-roledescription="carousel"
              aria-label={t('dos.photos')}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') setCarouselIdx((carIdx + 1) % photos.length);
                else if (e.key === 'ArrowLeft') setCarouselIdx((carIdx + photos.length - 1) % photos.length);
              }}
            >
              <button
                type="button"
                aria-label={`${t('dos.viewPhoto')} ${currentPhoto?.title ?? ''}`}
                onClick={() => {
                  if (currentPhoto) setLightboxPhoto(currentPhoto);
                }}
                className="block w-full cursor-zoom-in"
              >
                <ResolvedImage
                  src={currentPhoto?.url ?? ''}
                  alt={currentPhoto?.title ?? ''}
                  className="w-full h-64 object-cover rounded-xl border border-[var(--border-hairline)]"
                />
              </button>
              <button
                type="button"
                aria-label={t('dos.prevPhoto')}
                onClick={() => setCarouselIdx((carIdx + photos.length - 1) % photos.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 rounded-full bg-black/55 text-white inline-flex items-center justify-center backdrop-blur-md active:scale-[0.98]"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={t('dos.nextPhoto')}
                onClick={() => setCarouselIdx((carIdx + 1) % photos.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 rounded-full bg-black/55 text-white inline-flex items-center justify-center backdrop-blur-md active:scale-[0.98]"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] font-mono-num px-2 py-0.5 rounded-full">
                {carIdx + 1} / {photos.length}
              </span>
            </div>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {photos.map((ph, pi) => (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => setCarouselIdx(pi)}
                  aria-current={pi === carIdx}
                  aria-label={ph.title}
                  className={`shrink-0 rounded-lg overflow-hidden border-2 ${pi === carIdx ? 'border-[var(--accent)]' : 'border-transparent'}`}
                >
                  <ResolvedImage src={ph.url} alt="" className="w-16 h-12 object-cover" />
                </button>
              ))}
            </div>
            {currentPhoto && (
              <p className="text-[11px] text-[var(--ink-muted)] mt-1">
                {currentPhoto.title} · {photoCatLabel(currentPhoto.category)}
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {photos.map((ph, pi) => (
              <div
                key={ph.id}
                draggable
                title={t('dos.reorderTitle')}
                onDragStart={(e) => {
                  setDragPhotoIdx(pi);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragPhotoIdx === null || dragPhotoIdx === pi) {
                    setDragPhotoIdx(null);
                    return;
                  }
                  onUpdateJob((j) => {
                    const nextPhotos = [...(j.photos ?? [])];
                    const [moved] = nextPhotos.splice(dragPhotoIdx, 1);
                    nextPhotos.splice(pi, 0, moved);
                    return { ...j, photos: nextPhotos };
                  });
                  setDragPhotoIdx(null);
                }}
                onDragEnd={() => setDragPhotoIdx(null)}
                className={`bento-sub overflow-hidden cursor-grab active:cursor-grabbing ${dragPhotoIdx === pi ? 'opacity-50' : ''}`}
              >
                <button
                  type="button"
                  aria-label={`${t('dos.viewPhoto')} ${ph.title}`}
                  title={t('dos.viewPhoto')}
                  onClick={() => setLightboxPhoto(ph)}
                  className="block w-full h-32 overflow-hidden hover:bg-[var(--bg-layer-2)] transition-colors active:scale-[0.98]"
                >
                  <ResolvedImage src={ph.url} alt={ph.title} className="w-full h-full object-cover" />
                </button>
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--ink-primary)] truncate" title={ph.title}>
                      {ph.title}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{photoCatLabel(ph.category)}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={t('dos.moveUp')}
                      title={t('dos.moveUp')}
                      disabled={pi === 0}
                      onClick={() => movePhoto(pi, -1)}
                      className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98] min-w-9 min-h-9 inline-flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none"
                    >
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={t('dos.moveDown')}
                      title={t('dos.moveDown')}
                      disabled={pi === photos.length - 1}
                      onClick={() => movePhoto(pi, 1)}
                      className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors active:scale-[0.98] min-w-9 min-h-9 inline-flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none"
                    >
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateJob((j) => ({
                          ...j,
                          photos: (j.photos ?? []).map((p) =>
                            p.id === ph.id ? { ...p, visibleToClient: !p.visibleToClient } : p
                          ),
                        }))
                      }
                      aria-pressed={ph.visibleToClient}
                      className={`transition-colors hover:bg-[var(--bg-layer-2)] active:scale-[0.98] p-1 rounded-[4px] min-w-11 min-h-11 inline-flex items-center justify-center ${
                        ph.visibleToClient ? 'text-emerald-500' : 'text-[var(--ink-muted)]'
                      }`}
                      title={ph.visibleToClient ? t('dos.visibleTitle') : t('dos.internalTitle')}
                    >
                      {ph.visibleToClient ? (
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={t('dos.deletePhoto')}
                      title={t('dos.deletePhoto')}
                      onClick={() => {
                        if (!window.confirm(t('dos.confirmDeletePhoto'))) return;
                        onUpdateJob((j) => ({
                          ...j,
                          photos: (j.photos ?? []).filter((p) => p.id !== ph.id),
                        }));
                      }}
                      className="p-1 text-[var(--ink-muted)] hover:text-red-500 min-w-11 min-h-11 inline-flex items-center justify-center transition-colors active:scale-[0.98]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 2: INVOICES & DOCUMENTS */}
      <section className="bento-tile p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="headline-tight text-base font-semibold text-[var(--ink-primary)]">
              {t('dos.docsTitle')} ({documents.length})
            </h3>
            {totalDocsAmount > 0 && (
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                {t('dos.docsTotal')}{' '}
                <strong className="font-mono-num text-[var(--ink-primary)]">
                  {formatEUR(totalDocsAmount, 2, lang, currency, exchangeRate)}
                </strong>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select name="categoríadeldocumento"
            aria-label={t('dos.docCatAria')}
            value={docCategory}
            onChange={(e) => setDocCategory(e.target.value as UploadedDocument['docCategory'])}
            className="px-2.5 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)]"
          >
            {DOC_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {catLabel(c)}
              </option>
            ))}
          </select>
          <input name="importe"
            type="number" min="0" inputMode="decimal"
            value={docAmount}
            onChange={(e) => setDocAmount(e.target.value)}
            placeholder={t('dos.amountPh')}
            className="w-36 px-3 py-1.5 text-xs font-mono-num bg-[var(--bg-input)] border border-[var(--border-hairline)] rounded-[8px] text-[var(--ink-primary)]" aria-label={t('dos.amountPh')} />
          <label className="spring-btn px-3.5 py-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-layer-2)] hover:border-[var(--border-strong)] text-[var(--ink-primary)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            {t('dos.attach')}
            <input
              type="file"
              accept=".pdf,image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUploadDocs(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {documents.length > 0 && (
          <div className="bento-sub divide-y divide-[var(--border-hairline)]">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--ink-primary)] truncate" title={doc.name}>{doc.name}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {docCatLabel(doc.docCategory)} · {doc.uploadedAt}
                      {doc.amountEur ? (
                        <span className="font-mono-num text-[var(--ink-secondary)] ml-2">
                          {formatEUR(doc.amountEur, 2, lang, currency, exchangeRate)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1"
                  >
                    {t('dos.open')}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    aria-label={t('dos.deleteDoc')}
                    title={t('dos.deleteDoc')}
                    onClick={() => {
                      if (!window.confirm(t('dos.confirmDeleteDoc'))) return;
                      onUpdateJob((j) => ({
                        ...j,
                        documents: (j.documents ?? []).filter((d) => d.id !== doc.id),
                      }));
                    }}
                    className="text-[var(--ink-muted)] hover:text-red-500 transition-colors active:scale-[0.98]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {lightboxPhoto && (
        <div
          ref={lightboxRef}
          className="modal-backdrop-enter fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 outline-none"
          tabIndex={0}
          autoFocus
          role="dialog"
          aria-modal="true"
          aria-label={t('dos.lightboxAria')}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setLightboxPhoto(null);
            else if (e.key === 'ArrowRight' && lbIdx >= 0) {
              const next = photos[(lbIdx + 1) % photos.length];
              if (next) setLightboxPhoto(next);
            } else if (e.key === 'ArrowLeft' && lbIdx >= 0) {
              const prev = photos[(lbIdx + photos.length - 1) % photos.length];
              if (prev) setLightboxPhoto(prev);
            }
          }}
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="modal-enter bento-tile overflow-hidden max-w-2xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <ResolvedImage
                src={lightboxPhoto.url}
                alt={lightboxPhoto.title}
                className="w-full max-h-[70vh] object-contain bg-black"
              />
              {photos.length > 1 && lbIdx >= 0 && (
                <>
                  <button
                    type="button"
                    aria-label={t('dos.prevPhoto')}
                    onClick={() => { const prev = photos[(lbIdx + photos.length - 1) % photos.length]; if (prev) setLightboxPhoto(prev); }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 rounded-full bg-black/55 text-white inline-flex items-center justify-center backdrop-blur-md active:scale-[0.98]"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('dos.nextPhoto')}
                    onClick={() => { const next = photos[(lbIdx + 1) % photos.length]; if (next) setLightboxPhoto(next); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 rounded-full bg-black/55 text-white inline-flex items-center justify-center backdrop-blur-md active:scale-[0.98]"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] font-mono-num px-2 py-0.5 rounded-full">
                    {lbIdx + 1} / {photos.length}
                  </span>
                </>
              )}
            </div>
            <div className="p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[var(--ink-primary)]">
                  {lightboxPhoto.title}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {photoCatLabel(lightboxPhoto.category)} · {lightboxPhoto.uploadedAt}
                </div>
              </div>
              <button
                type="button"
                aria-label={t('dos.closePhoto')}
                title={t('dos.closeEsc')}
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] min-w-11 min-h-11 inline-flex items-center justify-center transition-colors active:scale-[0.98]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
