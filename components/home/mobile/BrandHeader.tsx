'use client';

import React from 'react';
import Image from 'next/image';
import { StoreSettings } from '@/lib/types';
import { BRAND_LOGO_URL, MEDIA_ASSETS } from '@/lib/constants';

export default function BrandHeader({ config }: { config: StoreSettings }) {
  const primaryColor = config.mobile_primary_color || '#ffad47';
  const instagramUrl = config.instagram_url || 'https://www.instagram.com/am3dimpressoes/';
  const instagramHandle = config.instagram_handle || '@am3dimpressoes';
  const heroSubtitle =
    config.mobile_hero_subtitle ||
    'Peças em impressão 3D sob medida, articulados, decoração e presentes exclusivos.';
  const heroImage = config.mobile_hero_image_url || MEDIA_ASSETS.mobileHero;

  return (
    <header className="flex flex-col items-center text-center">
      {/* Official centered AM3D logo + Brand mark */}
      <div className="flex items-center justify-center gap-2.5">
        <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-white/15 bg-[#1f1f1f] shadow-md">
          <Image
            src={BRAND_LOGO_URL}
            alt="Logotipo AM3D Impressões"
            fill
            className="object-contain p-1"
            referrerPolicy="no-referrer"
            priority
          />
        </div>
        <h1 className="font-heading text-[2.45rem] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-white">
          AM3D
        </h1>
      </div>

      {/* Instagram handle between official amber lines */}
      <div className="mt-2.5 flex w-full items-center justify-center gap-3">
        <span aria-hidden="true" className="h-px w-11 opacity-75" style={{ backgroundColor: primaryColor }} />
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-medium tracking-[0.18em] text-white/85 transition-colors hover:text-[#ffad47]"
        >
          {instagramHandle}
        </a>
        <span aria-hidden="true" className="h-px w-11 opacity-75" style={{ backgroundColor: primaryColor }} />
      </div>

      {/* Short description */}
      <p className="mt-2 max-w-[21rem] text-[12px] leading-snug text-white/75">{heroSubtitle}</p>

      {/* Compact main 3D printing image */}
      <div className="mt-3 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#1f1f1f] relative aspect-[16/9]">
        <Image
          src={heroImage}
          alt="Impressora 3D AM3D imprimindo peça personalizada"
          fill
          className="object-cover"
          referrerPolicy="no-referrer"
          priority
        />
      </div>
    </header>
  );
}
