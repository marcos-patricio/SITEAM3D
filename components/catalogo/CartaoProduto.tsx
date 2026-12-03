'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { Product } from '@/lib/types';
import { getCategoryFallbackImage } from '@/lib/constants';
import {
  formatBRL,
  getProductAvailability,
  getProductBasePrice,
  getProductPreviousPrice,
} from '@/lib/pricing';
import { useCart } from '@/hooks/use-cart';

interface CartaoProdutoProps {
  product: Product;
  categoryName?: string;
  accentColor?: string;
}

export default function CartaoProduto({
  product,
  categoryName,
  accentColor = '#ffad47',
}: CartaoProdutoProps) {
  const { addToCart } = useCart();

  const imageSrc =
    product.image_url ||
    product.extra_images?.[0] ||
    getCategoryFallbackImage(categoryName || product.categories?.slug);

  const unitPrice = getProductBasePrice(product);
  const previousPrice = getProductPreviousPrice(product);
  const availability = getProductAvailability(product);

  const hasChoices =
    Boolean(product.main_variation_name) ||
    (product.variations?.filter((v) => v.active).length || 0) > 0 ||
    (product.colors?.length || 0) > 0 ||
    (product.sizes?.length || 0) > 0 ||
    (product.materials?.length || 0) > 0 ||
    Boolean(product.accepts_customization);

  const canQuickBuy = unitPrice !== null && !hasChoices && !product.out_of_stock;

  const handleQuickAdd = () => {
    addToCart(product, 1, { openDrawer: false });
    toast.success('Adicionado ao carrinho', { description: product.name });
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1f1f1f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffad47]/50">
      <Link
        href={`/produtos/${product.id}`}
        aria-label={`Ver detalhes de ${product.name}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#161616]"
      >
        <Image
          src={imageSrc}
          alt={product.name}
          fill
          className="object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-x-1.5 top-1.5 flex flex-wrap gap-1">
          {product.out_of_stock && (
            <span className="rounded-full bg-black/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white">
              Esgotado
            </span>
          )}
          {!product.out_of_stock && previousPrice && (
            <span
              className="rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#0b0b0b]"
              style={{ backgroundColor: accentColor }}
            >
              Promoção
            </span>
          )}
          {!product.out_of_stock && !previousPrice && product.is_new && (
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#111]">
              Novidade
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-2">
        {categoryName && (
          <p className="text-[9px] font-medium uppercase tracking-[0.14em]" style={{ color: accentColor }}>
            {categoryName}
          </p>
        )}
        <Link href={`/produtos/${product.id}`} className="mt-0.5">
          <h3 className="line-clamp-2 text-[12px] font-semibold leading-tight text-white">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-1.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[13px] font-semibold text-white">
              {unitPrice === null ? 'Sob consulta' : formatBRL(unitPrice)}
            </span>
            {previousPrice && (
              <span className="text-[10px] text-white/40 line-through">{formatBRL(previousPrice)}</span>
            )}
          </div>
          <p className="mt-0.5 text-[9.5px] text-white/45">{availability.label}</p>
        </div>

        {canQuickBuy ? (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="mt-1.5 inline-flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#0b0b0b] transition-opacity hover:opacity-90"
            style={{ backgroundColor: accentColor }}
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Comprar
          </button>
        ) : (
          <Link
            href={`/produtos/${product.id}`}
            className="mt-1.5 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-white/15 px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-white/80 transition-colors hover:border-[#ffad47]/60 hover:text-white"
          >
            <ShoppingBag className="h-3 w-3" aria-hidden="true" />
            Ver detalhes
          </Link>
        )}
      </div>
    </div>
  );
}
