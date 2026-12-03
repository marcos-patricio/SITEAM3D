import type { Metadata, Viewport } from 'next';
import Providers from '@/components/providers/Providers';
import ChunkErrorHandler from '@/components/ChunkErrorHandler';
import { BRAND_LOGO_URL } from '@/lib/constants';
import './globals.css';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://am3dimpressoes.com.br';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(max-width: 767px)', color: '#121212' },
    { media: '(min-width: 768px)', color: '#ffffff' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'AM3D Impressões | Loja de Impressão 3D Personalizada',
    template: '%s | AM3D Impressões',
  },
  description:
    'AM3D Impressões: peças personalizadas em impressão 3D, chaveiros, decorações, articulados e orçamentos sob medida para todo o Brasil.',
  keywords: [
    'impressão 3D',
    'peças personalizadas 3D',
    'chaveiros 3D',
    'decoração 3D',
    'articulados 3D',
    'orçamento impressão 3D',
    'AM3D Impressões',
  ],
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: SITE_URL,
    siteName: 'AM3D Impressões',
    title: 'AM3D Impressões | Loja de Impressão 3D Personalizada',
    description:
      'Peças personalizadas, chaveiros, decorações, articulados e projetos exclusivos em impressão 3D de alta precisão.',
    images: [
      {
        url: BRAND_LOGO_URL,
        width: 512,
        height: 512,
        alt: 'AM3D Impressões',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AM3D Impressões | Impressão 3D Personalizada',
    description: 'Catálogo de peças 3D personalizadas, articulados, chaveiros e orçamentos sob medida.',
    images: [BRAND_LOGO_URL],
  },
  icons: {
    icon: BRAND_LOGO_URL,
    apple: BRAND_LOGO_URL,
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Store',
  name: 'AM3D Impressões',
  url: SITE_URL,
  logo: `${SITE_URL}${BRAND_LOGO_URL}`,
  description:
    'Impressão 3D sob medida, peças decorativas, chaveiros personalizados, articulados e protótipos.',
  telephone: '+55-47-93385-1551',
  email: 'am3dimpressoesofc@gmail.com',
  sameAs: ['https://www.instagram.com/am3dimpressoes/'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var isHealing = false;
                function heal(reason) {
                  if (isHealing) return;
                  isHealing = true;
                  var key = 'am3d_heal_attempt_ts';
                  var last = sessionStorage.getItem(key);
                  var now = Date.now();
                  if (!last || (now - parseInt(last, 10)) > 6000) {
                    sessionStorage.setItem(key, String(now));
                    try {
                      if (window.caches) {
                        caches.keys().then(function(names) {
                          names.forEach(function(name) { caches.delete(name); });
                        });
                      }
                    } catch(e) {}
                    var url = new URL(window.location.href);
                    url.searchParams.set('v', String(now));
                    window.location.replace(url.toString());
                  }
                }

                window.addEventListener('error', function(e) {
                  if (e.target && (e.target.tagName === 'LINK' || e.target.tagName === 'SCRIPT')) {
                    var src = e.target.src || e.target.href || '';
                    if (src.indexOf('/_next/static/') !== -1) {
                      heal('asset-404');
                    }
                  }
                }, true);

                window.addEventListener('unhandledrejection', function(e) {
                  var msg = (e && e.reason) ? (e.reason.message || String(e.reason)) : '';
                  if (
                    msg.indexOf('Loading chunk') !== -1 ||
                    msg.indexOf('ChunkLoadError') !== -1 ||
                    msg.indexOf('failed to fetch dynamically imported') !== -1
                  ) {
                    heal('chunk-rejection');
                  }
                });

                var oldOnError = window.onerror;
                window.onerror = function(msg, url, line, col, err) {
                  var full = (msg || '') + ' ' + ((err && err.message) || '');
                  if (full.indexOf('Loading chunk') !== -1 || full.indexOf('ChunkLoadError') !== -1) {
                    heal('window-chunk-error');
                    return true;
                  }
                  if (oldOnError) return oldOnError.apply(this, arguments);
                  return false;
                };
              })();
            `,
          }}
        />
        <Providers>
          <ChunkErrorHandler />
          {children}
        </Providers>
      </body>
    </html>
  );
}
