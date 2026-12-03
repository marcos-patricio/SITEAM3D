'use client';

import React from 'react';
import Link from 'next/link';
import { Boxes, ChevronRight, FileText, Info, Instagram, Layers, MessageCircle } from 'lucide-react';
import { StoreSettings } from '@/lib/types';
import { buildWhatsAppLink } from '@/lib/whatsapp';

const ITEM_CLASS =
  'group flex min-h-[48px] items-center gap-2 rounded-xl border border-white/10 bg-[#1f1f1f] px-2.5 py-2.5 text-left transition-all duration-200 hover:border-[#ffad47]/60 hover:bg-white/[0.06] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffad47]';

function ShortcutContent({
  icon: Icon,
  label,
  accentColor,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties; 'aria-hidden'?: boolean }>;
  label: string;
  accentColor: string;
}) {
  return (
    <>
      <Icon className="h-[17px] w-[17px] shrink-0" style={{ color: accentColor }} aria-hidden={true} />
      <span className="flex-1 text-center text-[11.5px] font-medium leading-tight text-white">
        {label}
      </span>
      <ChevronRight
        className="h-3.5 w-3.5 shrink-0 text-white/35 transition-colors group-hover:text-[#ffad47]"
        aria-hidden={true}
      />
    </>
  );
}

export default function QuickLinks({ config }: { config: StoreSettings }) {
  const accentColor = config.mobile_primary_color || '#ffad47';
  const instagramUrl = config.instagram_url || 'https://www.instagram.com/am3dimpressoes/';
  const whatsappUrl = buildWhatsAppLink(
    config.whatsapp,
    config.support_message || 'Olá! Vi o site da AM3D e gostaria de saber mais.'
  );

  return (
    <nav aria-label="Atalhos rápidos" className="grid grid-cols-2 gap-2">
      <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={ITEM_CLASS}>
        <ShortcutContent icon={Instagram} label="Instagram" accentColor={accentColor} />
      </a>

      {whatsappUrl ? (
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={ITEM_CLASS}>
          <ShortcutContent icon={MessageCircle} label="WhatsApp" accentColor={accentColor} />
        </a>
      ) : (
        <Link href="/contato" className={ITEM_CLASS}>
          <ShortcutContent icon={MessageCircle} label="WhatsApp" accentColor={accentColor} />
        </Link>
      )}

      <Link href="/produtos" className={ITEM_CLASS}>
        <ShortcutContent icon={Boxes} label="Catálogo" accentColor={accentColor} />
      </Link>

      <Link href="/orcamento" className={ITEM_CLASS}>
        <ShortcutContent icon={FileText} label="Orçamento Rápido" accentColor={accentColor} />
      </Link>

      <Link href="/projetos" className={ITEM_CLASS}>
        <ShortcutContent icon={Layers} label="Projetos" accentColor={accentColor} />
      </Link>

      <Link href="/como-funciona" className={ITEM_CLASS}>
        <ShortcutContent icon={Info} label="Como Funciona" accentColor={accentColor} />
      </Link>
    </nav>
  );
}
