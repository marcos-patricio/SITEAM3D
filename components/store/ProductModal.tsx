'use client';

import React, { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import Image from 'next/image';
import useEmblaCarousel from 'embla-carousel-react';
import { ShoppingCart, Package, Star, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useCart } from '@/hooks/use-cart';
import { formatBRL, getProductPreviousPrice, getProductUnitPrice } from '@/lib/pricing';
import { toast } from 'sonner';
import CartToast from './CartToast';
import { Product, ProductVariation } from '@/lib/types';

interface ProductModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

export default function ProductModal({ product, open, onClose }: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [userSelectedVariation, setUserSelectedVariation] = useState<ProductVariation | null>(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [customizationText, setCustomizationText] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const allVariations = React.useMemo(() => {
    if (!product) return [];
    const vars: ProductVariation[] = [];
    if (product.main_variation_name) {
      vars.push({
        id: 'main',
        name: product.main_variation_name,
        active: true,
      });
    }
    if (product.variations) {
      vars.push(...product.variations.filter((v) => v.active));
    }
    return vars;
  }, [product]);

  const selectedVariation = userSelectedVariation || (allVariations.length > 0 ? allVariations[0] : null);

  const allMedia = React.useMemo(() => {
    const media: string[] = [];
    if (product?.image_url) media.push(product.image_url);
    if (product?.extra_images && Array.isArray(product.extra_images)) {
      media.push(...product.extra_images);
    }
    product?.variations?.forEach((v) => {
      if (v.image_url && !media.includes(v.image_url)) {
        media.push(v.image_url);
      }
    });
    return media.filter(Boolean);
  }, [product]);

  const isVideo = (url: unknown) => {
    if (!url || typeof url !== 'string') return false;
    const videoExtensions = ['.mp4', '.mov', '.webm', '.ogg'];
    const lowUrl = url.toLowerCase();
    return videoExtensions.some((ext) => lowUrl.includes(ext)) || lowUrl.includes('video') || lowUrl.includes('mp4');
  };

  const showCarousel = !allVariations.length && allMedia.length > 1;

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    duration: 30,
    dragFree: false,
    containScroll: 'trimSnaps',
    watchDrag: showCarousel,
  });

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setActiveImageIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const rId = requestAnimationFrame(() => onSelect());
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      cancelAnimationFrame(rId);
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (emblaApi && emblaApi.selectedScrollSnap() !== activeImageIndex) {
      emblaApi.scrollTo(activeImageIndex);
    }
  }, [emblaApi, activeImageIndex]);

  const { addToCart } = useCart();

  const handleVariationSelect = (v: ProductVariation) => {
    setUserSelectedVariation(v);
    if (v.image_url) {
      const idx = allMedia.findIndex((img) => img === v.image_url);
      if (idx !== -1) setActiveImageIndex(idx);
    }
  };

  useEffect(() => {
    if (open && product?.id) {
      const timer = setTimeout(() => {
        setQuantity(1);
        setUserSelectedVariation(null);
        setSelectedColor(product.colors?.[0] || '');
        setSelectedSize(product.sizes?.[0]?.nome || '');
        setSelectedMaterial(product.materials?.[0] || '');
        setCustomizationText('');
        setActiveImageIndex(0);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [open, product?.id, product?.colors, product?.sizes, product?.materials]);

  if (!product) return null;

  const unitPrice = getProductUnitPrice(product, {
    variation: selectedVariation,
    sizeName: selectedSize,
  });
  const previousPrice = getProductPreviousPrice(product);

  const handleAdd = () => {
    addToCart(product, quantity, {
      variation: selectedVariation || undefined,
      color: selectedColor,
      size: selectedSize,
      material: selectedMaterial,
      customizationText,
    });
    toast.custom(
      (t) => (
        <CartToast
          t={t}
          message={`${quantity}x ${product.name}${selectedVariation ? ` (${selectedVariation.name})` : ''} adicionado ao carrinho! 🛒`}
        />
      ),
      { duration: 4000 }
    );
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden rounded-3xl border-0 shadow-2xl bg-white max-h-[90vh] flex flex-col">
        <div className="flex flex-col md:flex-row overflow-y-auto">
          <div className="md:w-1/2 flex flex-col bg-white relative flex-shrink-0">
            <div className="relative aspect-square md:aspect-auto md:h-full w-full overflow-hidden">
              <div className="overflow-hidden h-full" ref={emblaRef}>
                <div className="flex h-full">
                  {allMedia.length > 0 ? (
                    allMedia.map((url, i) => (
                      <div key={`media-${i}`} className="relative flex-[0_0_100%] min-w-0 h-full">
                        {isVideo(url) ? (
                          <div className="relative w-full h-full bg-black">
                            <video
                              src={url}
                              className="w-full h-full object-cover"
                              autoPlay
                              muted
                              loop
                              playsInline
                              controls={false}
                              preload="auto"
                            />
                          </div>
                        ) : (
                          <Image
                            src={url}
                            alt={`${product.name} ${i + 1}`}
                            fill
                            className="object-cover select-none"
                            priority={i === 0 || i === activeImageIndex}
                            referrerPolicy="no-referrer"
                            sizes="(max-width: 768px) 100vw, 350px"
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="w-full h-full min-h-[250px] md:min-h-[400px] flex flex-col items-center justify-center text-gray-300">
                      <Package className="h-16 w-16 mb-2 text-gray-200" />
                      <span className="text-sm text-gray-300">Sem foto</span>
                    </div>
                  )}
                </div>
              </div>

              {showCarousel && (
                <div className="absolute inset-0 pointer-events-none z-20">
                  <button
                    type="button"
                    onClick={() => activeImageIndex > 0 && setActiveImageIndex((p) => p - 1)}
                    disabled={activeImageIndex === 0}
                    className={`absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/70 backdrop-blur-sm rounded-full flex items-center justify-center text-gray-700 hover:bg-primary hover:text-white transition-all shadow pointer-events-auto ${activeImageIndex === 0 ? 'opacity-0' : 'opacity-100'}`}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => activeImageIndex < allMedia.length - 1 && setActiveImageIndex((p) => p + 1)}
                    disabled={activeImageIndex === allMedia.length - 1}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/70 backdrop-blur-sm rounded-full flex items-center justify-center text-gray-700 hover:bg-primary hover:text-white transition-all shadow pointer-events-auto ${activeImageIndex === allMedia.length - 1 ? 'opacity-0' : 'opacity-100'}`}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}

              <div className="absolute top-4 left-4 flex flex-col gap-2 z-30">
                {product.featured && (
                  <div className="bg-primary text-white text-[10px] md:text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg self-start uppercase tracking-wider">
                    <Star className="h-3 w-3 md:h-4 md:w-4 fill-white" /> Destaque
                  </div>
                )}
                {previousPrice && unitPrice && (
                  <div className="bg-red-500 text-white text-[10px] md:text-xs font-bold px-3 py-1.5 rounded-full shadow-lg self-start uppercase tracking-wider">
                    -{Math.round(((previousPrice - unitPrice) / previousPrice) * 100)}% OFF
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 p-5 md:p-8 flex flex-col">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] md:text-xs font-semibold text-primary uppercase tracking-wider">
                  AM3D Impressões
                </p>
                <Link
                  href={`/produtos/${product.id}`}
                  onClick={onClose}
                  className="text-[11px] font-semibold text-gray-500 hover:text-primary inline-flex items-center gap-1"
                >
                  Página completa <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <DialogTitle className="text-xl md:text-2xl font-heading font-bold text-gray-900 leading-tight">
                {product.name}
              </DialogTitle>
              {product.description && (
                <p className="text-gray-500 mt-2 text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
                  {product.description}
                </p>
              )}

              <div className="mt-4">
                <div className="flex items-baseline gap-2.5">
                  <p className="text-2xl md:text-3xl font-heading font-bold text-primary">
                    {unitPrice === null ? 'Sob consulta' : formatBRL(unitPrice)}
                  </p>
                  {previousPrice && (
                    <span className="text-sm text-gray-400 line-through">{formatBRL(previousPrice)}</span>
                  )}
                </div>
                <p className="text-[10px] md:text-xs text-gray-400 mt-0.5">+ frete ou retirada local</p>
              </div>

              {allVariations.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1.5">Opção</p>
                  <div className="flex flex-wrap gap-2">
                    {allVariations.map((v) => (
                      <button
                        type="button"
                        key={v.id}
                        onClick={() => handleVariationSelect(v)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border-2 ${
                          selectedVariation?.id === v.id
                            ? 'border-primary bg-primary/5 text-primary shadow-sm'
                            : 'border-gray-100 bg-white text-gray-600 hover:border-gray-200'
                        }`}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.colors && product.colors.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1.5">Cor</p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.colors.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setSelectedColor(c)}
                        className={`px-3 py-1 rounded-xl text-xs font-medium border ${
                          selectedColor === c ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 text-gray-600'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.sizes && product.sizes.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1.5">Tamanho</p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((s) => (
                      <button
                        type="button"
                        key={s.nome}
                        onClick={() => setSelectedSize(s.nome)}
                        className={`px-3 py-1 rounded-xl text-xs font-medium border ${
                          selectedSize === s.nome ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 text-gray-600'
                        }`}
                      >
                        {s.nome} {Number(s.adicional) > 0 ? `(+${formatBRL(s.adicional)})` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.materials && product.materials.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1.5">Material</p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.materials.map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setSelectedMaterial(m)}
                        className={`px-3 py-1 rounded-xl text-xs font-medium border ${
                          selectedMaterial === m ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 text-gray-600'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.accepts_customization && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1">Personalização</p>
                  <input
                    value={customizationText}
                    onChange={(e) => setCustomizationText(e.target.value)}
                    placeholder={product.customization_instructions || 'Nome, frase ou detalhe desejado'}
                    className="w-full h-9 px-3 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              )}

              {!product.out_of_stock && unitPrice !== null && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1.5">Quantidade</p>
                  <div className="inline-flex items-center border border-gray-200 rounded-full overflow-hidden">
                    <button
                      type="button"
                      className="px-3.5 py-1.5 text-gray-500 hover:text-primary hover:bg-orange-50 transition-all text-base font-bold"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    >
                      −
                    </button>
                    <span className="w-10 text-center font-bold text-gray-800 text-sm">{quantity}</span>
                    <button
                      type="button"
                      className="px-3.5 py-1.5 text-gray-500 hover:text-primary hover:bg-orange-50 transition-all text-base font-bold"
                      onClick={() => setQuantity(Math.min(99, quantity + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-2.5">
              {product.out_of_stock ? (
                <Link
                  href={`/orcamento?produto=${encodeURIComponent(product.name)}`}
                  onClick={onClose}
                  className="w-full h-12 rounded-2xl bg-gray-900 text-white font-heading font-semibold text-sm flex items-center justify-center gap-2"
                >
                  Produto esgotado — Solicitar nova produção
                </Link>
              ) : unitPrice === null ? (
                <Link
                  href={`/orcamento?produto=${encodeURIComponent(product.name)}`}
                  onClick={onClose}
                  className="w-full h-12 rounded-2xl bg-primary hover:bg-primary/90 text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
                >
                  Solicitar orçamento desta peça
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleAdd}
                  className="w-full h-12 rounded-2xl bg-primary hover:bg-primary/90 text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary/25"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Adicionar ao Carrinho
                </button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
