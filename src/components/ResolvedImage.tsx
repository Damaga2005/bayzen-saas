import React, { useState } from 'react';
import { useResolvedFileUrl } from '../utils/useResolvedFileUrl';

interface ResolvedImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
}

/** <img> that resolves stored `idb:` references (and passes data:/blob:/https: through).
 * Fades in on load so gallery photos don't pop in abruptly. */
export const ResolvedImage: React.FC<ResolvedImageProps> = ({
  src,
  alt = '',
  loading = 'lazy',
  decoding = 'async',
  className = '',
  onLoad,
  ...rest
}) => {
  const resolved = useResolvedFileUrl(src);
  const [loaded, setLoaded] = useState(false);
  const [prevResolved, setPrevResolved] = useState(resolved);
  if (prevResolved !== resolved) {
    setPrevResolved(resolved);
    setLoaded(false);
  }
  if (!resolved) {
    return <div aria-hidden="true" {...(rest as Record<string, unknown>)} className={`${className} bg-[var(--bg-layer-2)] animate-pulse`} />;
  }
  return (
    <img
      src={resolved}
      alt={alt}
      loading={loading}
      decoding={decoding}
      {...rest}
      className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
    />
  );
};
