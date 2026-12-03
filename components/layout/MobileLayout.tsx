'use client';

import React from 'react';
import Link from 'next/link';
import { Instagram, MessageCircle } from 'lucide-react';
import MobileNavigation, { MobileTopBar } from './MobileNavigation';
import CartDrawer from '@/components/store/CartDrawer';
import { StoreSettings } from '@/lib/types';
import { buildWhatsAppLink } from '@/lib/whatsapp';

interface MobileLayoutProps {
  children: React.ReactNode;
  settings?: StoreSettings | null;
  cartOpen: boolean;
  onCartOpen: () => void;
  onCartClose: () => void;
}

export default function MobileLayout({
  children,
  settings,
  cartOpen,
  onCartOpen,
  onCartClose,
}: MobileLayoutProps) {
  const primaryColor = settings?.mobile_primary_color || '#ffad47';
  const bgColor = settings?.mobile_bg_color || '#121212';
  const cardColor = settings?.mobile_card_color || '#1f1f1f';
  const whatsappHref = buildWhatsAppLink(
    settings?.whatsapp,
    settings?.support_message || 'Olá! Vim pelo site da AM3D Impressões.'
  );
  const instagramUrl = settings?.instagram_url || 'https://www.instagram.com/am3dimpressoes/';

  return (
    <div
      className="am3d-mobile-theme min-h-dvh flex flex-col overflow-x-hidden"
      style={
        {
          '--am3d-bg': bgColor,
          '--am3d-card': cardColor,
          '--am3d-primary': primaryColor,
          backgroundColor: bgColor,
        } as React.CSSProperties
      }
    >
      <MobileTopBar onCartOpen={onCartOpen} primaryColor={primaryColor} />

      <main className="flex-1 w-full max-w-lg mx-auto px-3.5 pt-3 pb-24">
        {children}

        <footer className="mt-6 flex items-center justify-between border-t border-white/10 pt-3.5 pb-2 text-[11px]">
          <div className="flex items-center gap-3">
            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram AM3D"
                className="text-white/45 hover:text-[#ffad47] transition-colors"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp AM3D"
                className="text-white/45 hover:text-[#ffad47] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            )}
            <span className="text-[10.5px] text-white/35">AM3D · Impressão 3D</span>
          </div>
          <Link
            href="/admin"
            className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/30 hover:text-[#ffad47] transition-colors"
          >
            Admin
          </Link>
        </footer>
      </main>

      <MobileNavigation primaryColor={primaryColor} />
      <CartDrawer open={cartOpen} onClose={onCartClose} variant="dark" />
    </div>
  );
}
