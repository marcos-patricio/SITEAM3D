'use client';

import { useEffect } from 'react';

/**
 * ChunkErrorHandler:
 * Catches ChunkLoadError and dynamic import 404s that occur when a new version
 * is deployed while a user has stale cached HTML referencing old bundle hashes.
 * Automatically does a cache-busting reload to sync the client with the latest production build.
 */
export default function ChunkErrorHandler() {
  useEffect(() => {
    const handleChunkError = (errorMsg: string) => {
      const isChunkError =
        errorMsg.includes('Loading chunk') ||
        errorMsg.includes('ChunkLoadError') ||
        errorMsg.includes('failed to fetch dynamically imported module') ||
        errorMsg.includes('Load failed') ||
        errorMsg.includes('net::ERR_ABORTED');

      if (isChunkError) {
        console.warn('[AM3D Sync] Detected chunk desynchronization. Refreshing to latest build...');
        const reloadKey = 'am3d_last_chunk_reload';
        const lastReload = sessionStorage.getItem(reloadKey);
        const now = Date.now();

        if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
          sessionStorage.setItem(reloadKey, String(now));
          const url = new URL(window.location.href);
          url.searchParams.set('reload', String(now));
          window.location.replace(url.toString());
        }
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const errorMsg = event.reason?.message || String(event.reason || '');
      handleChunkError(errorMsg);
    };

    const handleError = (event: ErrorEvent) => {
      const errorMsg = event.message || event.error?.message || '';
      handleChunkError(errorMsg);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  return null;
}
