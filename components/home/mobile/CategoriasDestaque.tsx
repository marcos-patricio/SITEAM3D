'use client';

import React from 'react';
import Link from 'next/link';
import { Boxes, ChevronRight } from 'lucide-react';
import { Category } from '@/lib/types';
import CartaoCategoria from './CartaoCategoria';

export default function CategoriasDestaque({
  categories,
  accentColor = '#ffad47',
}: {
  categories: Category[];
  accentColor?: string;
}) {
  const featured = categories.slice(0, 3);
  if (featured.length === 0) return null;

  return (
    <section aria-labelledby="titulo-categorias-mobile">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2
          id="titulo-categorias-mobile"
          className="flex items-center gap-1.5 text-[13.5px] font-semibold text-white"
        >
          <Boxes className="h-4 w-4" style={{ color: accentColor }} aria-hidden="true" />
          Categorias em Destaque
        </h2>
        <Link
          href="/categorias"
          className="flex shrink-0 items-center gap-0.5 text-[11.5px] font-medium transition-opacity hover:opacity-80"
          style={{ color: accentColor }}
        >
          Ver todas
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {featured.map((category) => (
          <CartaoCategoria key={category.id} category={category} />
        ))}
      </div>
    </section>
  );
}
