import React from 'react';
import { useResolvedFileUrl } from '../utils/useResolvedFileUrl';

interface ResolvedImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
}

/** <img> that resolves stored `idb:` references (and passes data:/blob:/https: through). */
export const ResolvedImage: React.FC<ResolvedImageProps> = ({ src, alt = '', loading = 'lazy', decoding = 'async', ...rest }) => {
  const resolved = useResolvedFileUrl(src);
  if (!resolved) {
    return <div aria-hidden="true" {...(rest as Record<string, unknown>)} className={`${rest.className ?? ''} bg-[var(--bg-layer-2)] animate-pulse`} />;
  }
  return <img src={resolved} alt={alt} loading={loading} decoding={decoding} {...rest} />;
};
