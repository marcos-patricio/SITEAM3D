'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, FileText } from 'lucide-react';
import { StoreSettings } from '@/lib/types';
import { MEDIA_ASSETS } from '@/lib/constants';

export default function BannerOrcamento({ config }: { config: StoreSettings }) {
  const accentColor = config.mobile_primary_color || '#ffad47';
  const bannerImg = config.mobile_banner_image_url || MEDIA_ASSETS.mobileBanner;
  const title = config.mobile_banner_title || 'Tem uma ideia';
  const highlight = config.mobile_banner_highlight || 'ou arquivo 3D?';
  const description =
    config.mobile_banner_description ||
    'Envie sua referência, STL ou medida e receba seu orçamento rápido pelo WhatsApp.';

  return (
    <section
      aria-labelledby="titulo-orcamento-mobile"
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#1f1f1f]"
    >
      <Image
        src={bannerImg}
        alt=""
        fill
        className="object-cover"
        referrerPolicy="no-referrer"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0b0b0b] via-[#0b0b0b]/90 to-[#0b0b0b]/40"
      />

      <div className="relative flex flex-col justify-center p-4">
        <h2 id="titulo-orcamento-mobile" className="text-[17px] font-semibold leading-[1.2]">
          <span className="block" style={{ color: accentColor }}>
            {title}
          </span>
          <span className="block text-white">{highlight}</span>
        </h2>
        <p className="mt-1.5 max-w-[19rem] text-[11.5px] leading-snug text-white/70">{description}</p>

        <Link
          href="/orcamento"
          className="mt-3 inline-flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-[12.5px] font-semibold text-[#0b0b0b] transition-opacity hover:opacity-90"
          style={{ backgroundColor: accentColor }}
        >
          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 text-center">Solicitar orçamento</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
