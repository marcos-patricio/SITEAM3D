'use client';

import React from 'react';
import Image from 'next/image';
import { ShoppingCart, Eye, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { Product } from '@/lib/types';
import { useCart } from '@/hooks/use-cart';
import { formatBRL, getProductBasePrice, getProductPreviousPrice } from '@/lib/pricing';
import { toast } from 'sonner';
import CartToast from './CartToast';

interface ProductCardProps {
  product: Product;
  onClick: (product: Product) => void;
}

export default function ProductCard({ product, onClick }: ProductCardProps) {
  const { addToCart } = useCart();

  const hasVariations =
    !!product.main_variation_name ||
    (product.variations && product.variations.filter((v) => v.active).length > 0) ||
    (product.colors && product.colors.length > 0) ||
    (product.sizes && product.sizes.length > 0) ||
    (product.materials && product.materials.length > 0) ||
    Boolean(product.accepts_customization);

  const unitPrice = getProductBasePrice(product);
  const previousPrice = getProductPreviousPrice(product);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.out_of_stock || unitPrice === null || hasVariations) {
      onClick(product);
      return;
    }
    addToCart(product, 1);
    toast.custom(
      (t) => <CartToast t={t} message={`${product.name} adicionado ao carrinho! 🛒`} />,
      { duration: 4000 }
    );
  };

  const isVideo = (url: unknown) => {
    if (!url || typeof url !== 'string') return false;
    const videoExtensions = ['.mp4', '.mov', '.webm', '.ogg'];
    const lowUrl = url.toLowerCase();
    return videoExtensions.some((ext) => lowUrl.includes(ext)) || lowUrl.includes('video') || lowUrl.includes('mp4');
  };

  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const video = videoRef.current;
    if (!video || !window.IntersectionObserver) return;
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (isTouchDevice) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              video.play().catch(() => {});
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.6 }
      );
      observer.observe(video);
      return () => observer.disconnect();
    }
  }, [product.image_url]);

  const handleMouseEnter = () => {
    if (typeof window === 'undefined') return;
    const isDesktop = window.matchMedia('(pointer: fine)').matches;
    if (isDesktop && videoRef.current) {
      try {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      } catch {}
    }
  };

  const handleMouseLeave = () => {
    if (typeof window === 'undefined') return;
    const isDesktop = window.matchMedia('(pointer: fine)').matches;
    if (isDesktop && videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      } catch {}
    }
  };

  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: '0 20px 40px rgba(0,0,0,0.10)' }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      transition={{ duration: 0.2 }}
      className="bg-white rounded-2xl overflow-hidden border border-gray-100 cursor-pointer group h-full flex flex-col"
      onClick={() => onClick(product)}
    >
      <div className="aspect-square bg-gray-50 relative overflow-hidden">
        {product.image_url ? (
          isVideo(product.image_url) ? (
            <video
              ref={videoRef}
              src={product.image_url}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              muted
              loop
              playsInline
              controls={false}
              preload="auto"
            />
          ) : (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              referrerPolicy="no-referrer"
            />
          )
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 gap-2">
            <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center">
              <ShoppingCart className="h-7 w-7 text-primary/40" />
            </div>
            <span className="text-xs text-gray-400">Sem foto</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.out_of_stock && (
            <span className="bg-gray-900 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm uppercase tracking-wider">
              Esgotado
            </span>
          )}
          {!product.out_of_stock && previousPrice && (
            <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm uppercase tracking-wider">
              Promoção
            </span>
          )}
          {!product.out_of_stock && product.featured && (
            <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm uppercase tracking-wider">
              ⭐ Destaque
            </span>
          )}
          {hasVariations && (
            <span className="bg-white/90 backdrop-blur-sm text-gray-800 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm uppercase tracking-wider border border-gray-100">
              🎨 Opções
            </span>
          )}
        </div>

        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
            <span className="bg-white text-gray-800 text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5" /> Ver produto
            </span>
          </div>
        </div>
      </div>

      <div className="p-3 sm:p-4 flex-1 flex flex-col">
        <h3 className="font-heading font-semibold text-gray-800 text-xs sm:text-sm leading-tight line-clamp-2 min-h-[2.5rem]">
          {product.name}
        </h3>
        {product.description && (
          <p className="text-gray-400 text-[10px] sm:text-xs mt-1 line-clamp-1">{product.description}</p>
        )}
        <div className="flex items-center justify-between mt-auto pt-2 sm:pt-3">
          <div>
            <p className="text-primary font-bold text-base sm:text-lg font-heading leading-tight">
              {unitPrice === null ? 'Sob consulta' : formatBRL(unitPrice)}
            </p>
            {previousPrice && (
              <p className="text-[11px] text-gray-400 line-through">{formatBRL(previousPrice)}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            className="bg-primary/10 text-primary hover:bg-primary hover:text-white text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-1 sm:py-1.5 rounded-full transition-all flex items-center gap-1 group/btn"
          >
            {product.out_of_stock || unitPrice === null || hasVariations ? (
              <>
                <Eye className="h-2.5 sm:h-3 w-2.5 sm:w-3" />
                <span className="hidden sm:inline">{unitPrice === null ? 'Consultar' : 'Opções'}</span>
              </>
            ) : (
              <>
                <Plus className="h-2.5 sm:h-3 w-2.5 sm:w-3" />
                <span>🛒</span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
