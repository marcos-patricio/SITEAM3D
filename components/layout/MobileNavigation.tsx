'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Home, Boxes, FileText, Phone, ShoppingBag, ChevronLeft } from 'lucide-react';
import { useCart } from '@/hooks/use-cart';
import { BRAND_LOGO_URL } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface MobileNavigationProps {
  onCartOpen: () => void;
  primaryColor?: string;
}

const NAV_TABS = [
  { href: '/', label: 'Início', icon: Home, match: (p: string) => p === '/' },
  {
    href: '/produtos',
    label: 'Catálogo',
    icon: Boxes,
    match: (p: string) =>
      p.startsWith('/produtos') || p.startsWith('/catalogo') || p.startsWith('/categorias'),
  },
  {
    href: '/orcamento',
    label: 'Orçamento',
    icon: FileText,
    match: (p: string) => p.startsWith('/orcamento'),
  },
  {
    href: '/contato',
    label: 'Contato',
    icon: Phone,
    match: (p: string) => p.startsWith('/contato') || p.startsWith('/como-funciona') || p.startsWith('/projetos'),
  },
];

export function MobileTopBar({ onCartOpen, primaryColor = '#ffad47' }: MobileNavigationProps) {
  const { count } = useCart();
  const pathname = usePathname();
  const isHome = pathname === '/';

  return (
    <header className="sticky top-0 z-40 h-13 border-b border-white/10 bg-[#121212]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-lg items-center justify-between px-3.5">
        {isHome ? (
          <Link href="/" className="flex items-center gap-2 focus-visible:outline-none">
            <div className="relative h-8 w-8 overflow-hidden rounded-lg border border-white/10 bg-[#1f1f1f]">
              <Image
                src={BRAND_LOGO_URL}
                alt="AM3D Impressões"
                fill
                className="object-contain p-0.5"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="leading-none">
              <span className="block text-[13px] font-bold tracking-tight text-white">AM3D</span>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-white/45">Impressões 3D</span>
            </div>
          </Link>
        ) : (
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg pr-2 text-[12.5px] font-medium text-white/80 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" style={{ color: primaryColor }} />
            <span>Início</span>
          </Link>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCartOpen}
            aria-label={`Abrir carrinho (${count} ${count === 1 ? 'item' : 'itens'})`}
            className="relative flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/10 bg-[#1f1f1f] px-2.5 text-white transition-colors hover:border-[#ffad47]/60"
          >
            <ShoppingBag className="h-4 w-4" style={{ color: primaryColor }} />
            {count > 0 && (
              <span
                className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-[#0b0b0b]"
                style={{ backgroundColor: primaryColor }}
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

export default function MobileNavigation({ primaryColor = '#ffad47' }: { primaryColor?: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal mobile"
      className="fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-[#141414]/95 backdrop-blur-lg pb-safe"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 pt-1.5 pb-1">
        {NAV_TABS.map((tab) => {
          const active = tab.match(pathname);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-medium transition-colors',
                active ? 'bg-white/[0.06] text-white' : 'text-white/55 hover:text-white/85'
              )}
            >
              <Icon
                className="h-[18px] w-[18px]"
                style={active ? { color: primaryColor } : undefined}
                aria-hidden="true"
              />
              <span style={active ? { color: primaryColor } : undefined}>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
