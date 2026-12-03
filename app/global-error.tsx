'use client';

import { useEffect } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const errorMsg = error?.message || String(error || '');
    const isChunkOrStaticError =
      error?.name === 'ChunkLoadError' ||
      errorMsg.includes('Loading chunk') ||
      errorMsg.includes('failed to fetch dynamically imported module') ||
      errorMsg.includes('net::ERR_ABORTED') ||
      errorMsg.includes('404');

    if (isChunkOrStaticError) {
      console.warn('[AM3D] GlobalError: ChunkLoadError detected. Performing cache-busting refresh...');
      const reloadKey = 'am3d_global_reload_ts';
      const last = sessionStorage.getItem(reloadKey);
      const now = Date.now();

      // Only auto-reload if not already reloaded in the last 12 seconds
      if (!last || now - parseInt(last, 10) > 12000) {
        sessionStorage.setItem(reloadKey, String(now));
        // Hard cache-busting reload
        const url = new URL(window.location.href);
        url.searchParams.set('t', String(now));
        window.location.replace(url.toString());
      }
    }
  }, [error]);

  const handleManualRefresh = () => {
    try {
      sessionStorage.clear();
      localStorage.removeItem('am3d_last_chunk_reload');
    } catch {
      // ignore storage errors
    }
    const url = new URL(window.location.origin);
    url.searchParams.set('refresh', String(Date.now()));
    window.location.replace(url.toString());
  };

  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans text-gray-800">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-8 text-center space-y-6">
          <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <RefreshCw className="w-8 h-8 animate-spin-slow" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">
              Atualização na Loja Detectada
            </h1>
            <p className="text-sm text-gray-600">
              Uma nova versão da AM3D Impressões foi publicada. Para carregar os arquivos atualizados e o catálogo mais recente, clique abaixo para atualizar a loja.
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <button
              onClick={handleManualRefresh}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-orange-600 text-white font-semibold hover:bg-orange-700 active:scale-98 transition-all shadow-md shadow-orange-600/20 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Carregar Versão Mais Recente
            </button>
            <button
              onClick={() => reset()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors text-sm cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
