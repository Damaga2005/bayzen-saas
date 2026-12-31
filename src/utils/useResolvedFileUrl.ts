import { useEffect, useState } from 'react';
import { idbGetFile } from './idbStore';
import { isIdbUrl, parseIdbUrl } from './workshopUtils';

// Object URLs are cached per idb id for the session: dossier/portal grids remount
// the same photo many times (scroll, tab switches) and re-reading IndexedDB +
// re-creating the URL on every mount was pure waste. Ids are unique per upload
// and blobs at a given id never change, so entries never need invalidation.
const objectUrlCache = new Map<string, string>();

/**
 * Resolves a stored file reference: `idb:<id>` becomes a cached object URL from
 * IndexedDB; data:/blob:/https: pass through.
 */
export function useResolvedFileUrl(url: string): string {
  const idbId = isIdbUrl(url) ? parseIdbUrl(url) : null;
  const [objectUrl, setObjectUrl] = useState<string>(() =>
    idbId ? (objectUrlCache.get(idbId) ?? '') : ''
  );

  useEffect(() => {
    if (!idbId) return;
    const cached = objectUrlCache.get(idbId);
    if (cached) {
      let cancelled = false;
      void Promise.resolve(cached).then((u) => {
        if (!cancelled) setObjectUrl(u);
      });
      return () => {
        cancelled = true;
      };
    }
    let cancelled = false;
    idbGetFile(idbId).then((blob) => {
      if (cancelled || !blob) return;
      const created = URL.createObjectURL(blob);
      objectUrlCache.set(idbId, created);
      setObjectUrl(created);
    });
    return () => {
      cancelled = true;
    };
  }, [idbId]);

  return isIdbUrl(url) ? objectUrl : url;
}
