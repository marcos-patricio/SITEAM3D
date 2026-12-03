'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Category } from '@/lib/types';
import { getCategoryFallbackImage } from '@/lib/constants';

export default function CartaoCategoria({ category }: { category: Category }) {
  const imageSrc = category.image_url || getCategoryFallbackImage(category.slug || category.name);
  const href = `/produtos?categoria=${encodeURIComponent(category.slug || category.id)}`;

  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1f1f1f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffad47]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffad47]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#161616]">
        <Image
          src={imageSrc}
          alt={category.name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
      </div>
      <div className="flex flex-1 flex-col px-2 py-2">
        <h3 className="text-[12px] font-semibold leading-tight text-white line-clamp-1">
          {category.name}
        </h3>
        {category.description && (
          <p className="mt-0.5 text-[10px] leading-snug text-white/60 line-clamp-1">
            {category.description}
          </p>
        )}
      </div>
    </Link>
  );
}
