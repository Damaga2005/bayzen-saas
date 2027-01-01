import React, { useState } from 'react';
import { logoUrlFor } from '../data/brandLogos';

interface BrandLogoProps {
  packId: string;
  packName: string;
  className?: string;
}

/**
 * Official brand logo (site favicon service at 128px). Falls back to a
 * monogram tile when the brand has no usable official favicon.
 */
export const BrandLogo: React.FC<BrandLogoProps> = React.memo(function BrandLogo({ packId, packName, className = 'w-10 h-10' }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = logoUrlFor(packId, packName);
  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setLoaded(false);
    setFailed(false);
  }
  const isFaviconService = src.includes('google.com/s2/favicons');
  const initials = packName
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-xl bg-[var(--bg-layer-2)] border border-[var(--border-hairline)] inline-flex items-center justify-center text-[11px] font-bold text-[var(--ink-secondary)] shrink-0`}
      >
        {initials || '?'}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={`Logo de ${packName}`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      onLoad={(e) => {
        // The favicon service answers with a tiny generic globe when missing;
        // direct SVG logos legitimately report a small natural width.
        if (isFaviconService && e.currentTarget.naturalWidth < 32) setFailed(true);
        else setLoaded(true);
      }}
      className={`${className} object-contain shrink-0 transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  );
});
