'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import ProductCard from '@/components/store/ProductCard';
import CartaoProduto from '@/components/catalogo/CartaoProduto';
import CartToast from '@/components/store/CartToast';
import { useCart } from '@/hooks/use-cart';
import { useViewport } from '@/hooks/use-viewport';
import { DEFAULT_SITE_SETTINGS, STORE_SETTINGS_PUBLIC_COLUMNS } from '@/lib/constants';
import {
  formatBRL,
  getProductAvailability,
  getProductPreviousPrice,
  getProductUnitPrice,
} from '@/lib/pricing';
import { buildOrderWhatsAppMessage, buildWhatsAppLink } from '@/lib/whatsapp';
import { Product, ProductVariation, StoreSettings } from '@/lib/types';
import { motion, AnimatePresence } from 'motion/react';
import useEmblaCarousel from 'embla-carousel-react';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  Plus,
  Minus,
  Truck,
  ShieldCheck,
  Clock,
  Share2,
  CheckCircle2,
  Package,
  ArrowRight,
  Star,
  MessageCircle,
} from 'lucide-react';

export default function ProductDetailsClient({
  productId,
  initialProduct,
}: {
  productId: string;
  initialProduct: Product | null;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { isMobile } = useViewport();

  const [quantity, setQuantity] = useState(1);
  const [userSelectedVariation, setUserSelectedVariation] = useState<ProductVariation | null>(null);
  const [selectedColor, setSelectedColor] = useState(initialProduct?.colors?.[0] || '');
  const [selectedSize, setSelectedSize] = useState(initialProduct?.sizes?.[0]?.nome || '');
  const [selectedMaterial, setSelectedMaterial] = useState(initialProduct?.materials?.[0] || '');
  const [customizationText, setCustomizationText] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'shipping'>('details');
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const { data: product, isLoading } = useQuery<Product | null>({
    queryKey: ['product', productId],
    initialData: initialProduct,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, categories(*)')
        .eq('id', productId)
        .maybeSingle();
      if (error) return initialProduct;
      return (data as Product) || initialProduct;
    },
  });

  const { data: settings } = useQuery<StoreSettings>({
    queryKey: ['store-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('store_settings')
        .select(STORE_SETTINGS_PUBLIC_COLUMNS)
        .maybeSingle();
      if (error || !data) return DEFAULT_SITE_SETTINGS;
      return { ...DEFAULT_SITE_SETTINGS, ...(data as Partial<StoreSettings>) };
    },
  });

  const { data: relatedProducts = [] } = useQuery<Product[]>({
    queryKey: ['related-products', product?.category_id, productId],
    enabled: !!product?.category_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('category_id', product?.category_id)
        .eq('active', true)
        .neq('id', productId)
        .limit(4);
      if (error) return [];
      return data as Product[];
    },
  });

  useEffect(() => {
    if (!product) return;
    setSelectedColor((prev) => prev || product.colors?.[0] || '');
    setSelectedSize((prev) => prev || product.sizes?.[0]?.nome || '');
    setSelectedMaterial((prev) => prev || product.materials?.[0] || '');
  }, [product]);

  const allVariations = React.useMemo(() => {
    if (!product) return [];
    const vars: ProductVariation[] = [];
    if (product.main_variation_name) {
      vars.push({ id: 'main', name: product.main_variation_name, active: true });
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
      if (v.image_url && !media.includes(v.image_url)) media.push(v.image_url);
    });
    return media.filter(Boolean);
  }, [product]);

  const isVideo = (url: unknown) => {
    if (!url || typeof url !== 'string') return false;
    const videoExtensions = ['.mp4', '.mov', '.webm', '.ogg'];
    const lowUrl = url.toLowerCase();
    return videoExtensions.some((ext) => lowUrl.includes(ext)) || lowUrl.includes('video') || lowUrl.includes('mp4');
  };

  const showCarousel = allMedia.length > 1;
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

  const handleVariationSelect = (v: ProductVariation) => {
    setUserSelectedVariation(v);
    if (v.image_url) {
      const idx = allMedia.findIndex((img) => img === v.image_url);
      if (idx !== -1) setActiveImageIndex(idx);
    }
  };

  if (isLoading && !product) {
    return (
      <StoreLayout>
        <div className="max-w-7xl mx-auto px-4 py-20 animate-pulse">
          <div className="flex flex-col md:flex-row gap-10">
            <div className="w-full md:w-1/2 aspect-square bg-gray-200/20 rounded-3xl" />
            <div className="w-full md:w-1/2 space-y-4">
              <div className="h-5 w-32 bg-gray-200/20 rounded" />
              <div className="h-9 w-3/4 bg-gray-200/20 rounded" />
              <div className="h-24 w-full bg-gray-200/20 rounded" />
            </div>
          </div>
        </div>
      </StoreLayout>
    );
  }

  if (!product) {
    return (
      <StoreLayout>
        <div className="max-w-3xl mx-auto px-4 py-24 text-center">
          <Package className="h-14 w-14 mx-auto opacity-30 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Produto não encontrado</h1>
          <p className="opacity-60 mb-6 text-sm">Este item não está mais disponível no catálogo.</p>
          <button
            type="button"
            onClick={() => router.push('/produtos')}
            className="bg-primary text-white px-6 py-3 rounded-xl font-semibold text-sm"
          >
            Voltar ao Catálogo
          </button>
        </div>
      </StoreLayout>
    );
  }

  const colors = product.colors || [];
  const sizes = product.sizes || [];
  const materials = product.materials || [];
  const unitPrice = getProductUnitPrice(product, {
    variation: selectedVariation,
    sizeName: selectedSize,
  });
  const previousPrice = getProductPreviousPrice(product);
  const availability = getProductAvailability(product);

  const directWhatsAppUrl = buildWhatsAppLink(
    settings?.whatsapp,
    buildOrderWhatsAppMessage({
      deliveryMode: 'sob_consulta',
      items: [
        {
          product_id: product.id,
          name: product.name,
          variation_name: selectedVariation?.name,
          color: selectedColor,
          size: selectedSize,
          material: selectedMaterial,
          customization: customizationText.trim(),
          quantity,
          unit_price: unitPrice,
          subtotal: unitPrice === null ? null : unitPrice * quantity,
          on_request: unitPrice === null,
        },
      ],
      subtotal: unitPrice === null ? 0 : unitPrice * quantity,
      shippingCost: null,
      total: null,
      notes: customizationText.trim(),
      originUrl: typeof window !== 'undefined' ? window.location.href : undefined,
    })
  );

  const handleAddToCart = () => {
    addToCart(product, quantity, {
      variation: selectedVariation || undefined,
      color: selectedColor,
      size: selectedSize,
      material: selectedMaterial,
      customizationText,
      openDrawer: !isMobile,
    });

    if (isMobile) {
      toast.success('Adicionado ao carrinho', { description: `${quantity}x ${product.name}` });
    } else {
      toast.custom(
        (t) => <CartToast t={t} message={`${quantity}x ${product.name} adicionado ao carrinho! 🛒`} />,
        { duration: 4000 }
      );
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.description || product.name,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href);
      toast.success('Link copiado!');
    }
  };

  if (isMobile) {
    return (
      <StoreLayout>
        <div className="space-y-4">
          {/* Mobile Gallery */}
          <div>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#1f1f1f]">
              {allMedia.length > 0 ? (
                isVideo(allMedia[activeImageIndex]) ? (
                  <video
                    src={allMedia[activeImageIndex]}
                    className="h-full w-full object-cover"
                    autoPlay
                    muted
                    loop
                    playsInline
                  />
                ) : (
                  <Image
                    src={allMedia[activeImageIndex]}
                    alt={product.name}
                    fill
                    className="object-cover"
                    referrerPolicy="no-referrer"
                    priority
                  />
                )
              ) : (
                <div className="flex h-full items-center justify-center text-white/25">
                  <Package className="h-12 w-12" />
                </div>
              )}

              <button
                type="button"
                onClick={handleShare}
                aria-label="Compartilhar produto"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>

            {allMedia.length > 1 && (
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
                {allMedia.map((url, idx) => (
                  <button
                    type="button"
                    key={`${url}-${idx}`}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border ${
                      activeImageIndex === idx ? 'border-[#ffad47]' : 'border-white/10'
                    }`}
                  >
                    <Image src={url} alt="" fill className="object-cover" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Header + Price */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ffad47]">
                {product.categories?.name || 'Catálogo 3D'}
              </span>
              <span className="rounded-full border border-white/10 bg-[#1f1f1f] px-2.5 py-0.5 text-[10px] text-white/75">
                {availability.label}
              </span>
            </div>
            <h1 className="mt-1 text-[20px] font-bold leading-snug text-white">{product.name}</h1>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-[24px] font-bold leading-none text-white">
                {unitPrice === null ? 'Sob consulta' : formatBRL(unitPrice)}
              </span>
              {previousPrice && unitPrice !== null && (
                <span className="text-[13px] text-white/35 line-through">{formatBRL(previousPrice)}</span>
              )}
            </div>
          </div>

          {/* Mobile Selectors */}
          {allVariations.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">Opção</p>
              <div className="flex flex-wrap gap-1.5">
                {allVariations.map((v) => (
                  <button
                    type="button"
                    key={v.id}
                    onClick={() => handleVariationSelect(v)}
                    className={`rounded-lg border px-3 py-1.5 text-[11.5px] font-medium ${
                      selectedVariation?.id === v.id
                        ? 'border-[#ffad47] bg-[#ffad47]/15 text-white'
                        : 'border-white/15 text-white/65'
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {colors.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">Cor</p>
              <div className="flex flex-wrap gap-1.5">
                {colors.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setSelectedColor(c)}
                    className={`rounded-lg border px-3 py-1.5 text-[11.5px] font-medium ${
                      selectedColor === c ? 'border-[#ffad47] bg-[#ffad47]/15 text-white' : 'border-white/15 text-white/65'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">Modelo / Tamanho</p>
              <div className="flex flex-wrap gap-1.5">
                {sizes.map((s) => (
                  <button
                    type="button"
                    key={s.nome}
                    onClick={() => setSelectedSize(s.nome)}
                    className={`rounded-lg border px-3 py-1.5 text-[11.5px] font-medium ${
                      selectedSize === s.nome
                        ? 'border-[#ffad47] bg-[#ffad47]/15 text-white'
                        : 'border-white/15 text-white/65'
                    }`}
                  >
                    {s.nome}
                    {Number(s.adicional) > 0 && <span className="ml-1 text-[#ffad47]">+ {formatBRL(s.adicional)}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {materials.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">Material</p>
              <div className="flex flex-wrap gap-1.5">
                {materials.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setSelectedMaterial(m)}
                    className={`rounded-lg border px-3 py-1.5 text-[11.5px] font-medium ${
                      selectedMaterial === m
                        ? 'border-[#ffad47] bg-[#ffad47]/15 text-white'
                        : 'border-white/15 text-white/65'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.accepts_customization && (
            <div>
              <label htmlFor="mob-cust" className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">
                Personalização
              </label>
              <textarea
                id="mob-cust"
                value={customizationText}
                onChange={(e) => setCustomizationText(e.target.value)}
                maxLength={400}
                placeholder={product.customization_instructions || 'Nome, frase ou detalhe desejado'}
                className="min-h-[70px] w-full rounded-xl border border-white/10 bg-[#1f1f1f] px-3 py-2 text-[12.5px] text-white placeholder:text-white/30 focus:border-[#ffad47]/60 focus:outline-none"
              />
            </div>
          )}

          {!product.out_of_stock && unitPrice !== null && (
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">Quantidade</span>
              <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#1f1f1f]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-2.5 py-1.5 text-white/75"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[2rem] text-center text-[12.5px] font-semibold text-white">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  className="px-2.5 py-1.5 text-white/75"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* CTAs */}
          {product.out_of_stock ? (
            <div className="rounded-xl border border-white/10 bg-[#1f1f1f] p-3.5 text-center text-xs text-white/65">
              Peça esgotada no momento.{' '}
              <Link href={`/orcamento?produto=${encodeURIComponent(product.name)}`} className="font-semibold text-[#ffad47]">
                Pedir nova produção
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {unitPrice !== null ? (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ffad47] px-4 py-3.5 text-[13px] font-semibold text-[#0b0b0b]"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Adicionar ao carrinho
                </button>
              ) : (
                <Link
                  href={`/orcamento?produto=${encodeURIComponent(product.name)}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ffad47] px-4 py-3.5 text-[13px] font-semibold text-[#0b0b0b]"
                >
                  Solicitar orçamento desta peça
                </Link>
              )}

              {directWhatsAppUrl && (
                <a
                  href={directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1f1f1f] px-4 py-3 text-[12.5px] font-semibold text-white/90"
                >
                  <MessageCircle className="h-4 w-4 text-[#ffad47]" />
                  Comprar pelo WhatsApp
                </a>
              )}
            </div>
          )}

          {/* Specs & Description */}
          <div className="rounded-2xl border border-white/10 bg-[#1f1f1f] p-3.5 space-y-2.5">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#ffad47]">Descrição e Ficha</h2>
            <p className="text-[12px] leading-relaxed text-white/75 whitespace-pre-wrap">
              {product.full_description || product.description || 'Peça fabricada com impressão 3D de alta precisão.'}
            </p>
            {(product.material || product.dimensions || product.weight || product.production_deadline) && (
              <dl className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                {product.material && (
                  <div>
                    <dt className="text-white/40">Material</dt>
                    <dd className="text-white font-medium">{product.material}</dd>
                  </div>
                )}
                {product.dimensions && (
                  <div>
                    <dt className="text-white/40">Dimensões</dt>
                    <dd className="text-white font-medium">{product.dimensions}</dd>
                  </div>
                )}
                {product.weight && (
                  <div>
                    <dt className="text-white/40">Peso</dt>
                    <dd className="text-white font-medium">{product.weight}</dd>
                  </div>
                )}
                {product.production_deadline && (
                  <div>
                    <dt className="text-white/40">Prazo</dt>
                    <dd className="text-white font-medium">{product.production_deadline}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          {relatedProducts.length > 0 && (
            <div className="pt-2">
              <h2 className="text-[13.5px] font-semibold text-white mb-2.5">Produtos relacionados</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {relatedProducts.slice(0, 2).map((p) => (
                  <CartaoProduto key={p.id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="bg-gray-50/50 min-h-screen pb-20">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <nav className="flex items-center gap-2 text-sm text-gray-400 mb-8">
            <button type="button" onClick={() => router.push('/')} className="hover:text-primary transition-colors">
              Início
            </button>
            <span>/</span>
            <button type="button" onClick={() => router.push('/produtos')} className="hover:text-primary transition-colors">
              Produtos
            </button>
            <span>/</span>
            <span className="text-gray-900 font-medium truncate max-w-[240px]">{product.name}</span>
          </nav>

          <div className="flex flex-col lg:flex-row gap-12 items-start">
            <div className="w-full lg:w-1/2 sticky top-24">
              <div className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative aspect-square bg-white rounded-[40px] overflow-hidden shadow-xl shadow-gray-200/50 border border-white"
                >
                  <div className="overflow-hidden h-full" ref={emblaRef}>
                    <div className="flex h-full">
                      {allMedia.map((url, i) => (
                        <div key={`media-${i}`} className="relative flex-[0_0_100%] min-w-0 h-full">
                          {isVideo(url) ? (
                            <div className="relative w-full h-full bg-black">
                              <video src={url} className="w-full h-full object-cover" autoPlay muted loop playsInline />
                            </div>
                          ) : (
                            <Image
                              src={url}
                              alt={`${product.name} ${i + 1}`}
                              fill
                              className="object-cover select-none"
                              priority={i === 0 || i === activeImageIndex}
                              referrerPolicy="no-referrer"
                              sizes="(max-width: 1024px) 100vw, 50vw"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {showCarousel && (
                    <div className="absolute inset-0 pointer-events-none z-20">
                      <button
                        type="button"
                        onClick={() => activeImageIndex > 0 && setActiveImageIndex((p) => p - 1)}
                        disabled={activeImageIndex === 0}
                        className={`absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur-md rounded-full flex items-center justify-center text-gray-700 hover:bg-primary hover:text-white transition-all shadow-lg pointer-events-auto ${activeImageIndex === 0 ? 'opacity-0' : 'opacity-100'}`}
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </button>
                      <button
                        type="button"
                        onClick={() => activeImageIndex < allMedia.length - 1 && setActiveImageIndex((p) => p + 1)}
                        disabled={activeImageIndex === allMedia.length - 1}
                        className={`absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur-md rounded-full flex items-center justify-center text-gray-700 hover:bg-primary hover:text-white transition-all shadow-lg pointer-events-auto ${activeImageIndex === allMedia.length - 1 ? 'opacity-0' : 'opacity-100'}`}
                      >
                        <ChevronRight className="h-6 w-6" />
                      </button>
                    </div>
                  )}

                  <div className="absolute top-6 left-6 flex flex-col gap-2 z-30">
                    {product.featured && (
                      <div className="bg-primary text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 self-start uppercase tracking-wider">
                        <Star className="h-4 w-4 fill-white" /> Destaque
                      </div>
                    )}
                    {previousPrice && unitPrice && (
                      <div className="bg-red-500 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg self-start uppercase tracking-wider">
                        -{Math.round(((previousPrice - unitPrice) / previousPrice) * 100)}% OFF
                      </div>
                    )}
                  </div>

                  <div className="absolute top-6 right-6 z-30">
                    <button
                      type="button"
                      onClick={handleShare}
                      className="w-10 h-10 bg-white/90 backdrop-blur-md rounded-full flex items-center justify-center text-gray-700 hover:bg-primary hover:text-white transition-all shadow-lg"
                    >
                      <Share2 className="h-5 w-5" />
                    </button>
                  </div>
                </motion.div>

                {showCarousel && (
                  <div className="flex items-center justify-center gap-3 mt-6 p-2 rounded-3xl bg-white shadow-sm border border-gray-100 overflow-x-auto no-scrollbar">
                    {allMedia.map((url, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setActiveImageIndex(idx)}
                        className={`relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 transition-all duration-300 ${
                          activeImageIndex === idx
                            ? 'border-primary ring-4 ring-primary/10 scale-105'
                            : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <Image src={url} alt={`${product.name} ${idx + 1}`} fill className="object-cover" referrerPolicy="no-referrer" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="w-full lg:w-1/2">
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-block bg-orange-100 text-primary text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    {product.categories?.name || 'Geral'}
                  </span>
                  <span className="inline-block bg-gray-100 text-gray-600 text-xs font-semibold px-3 py-1 rounded-full">
                    {availability.label}
                  </span>
                </div>
                <h1 className="text-4xl md:text-5xl font-heading font-bold text-gray-900 leading-tight mb-4">
                  {product.name}
                </h1>

                <div className="flex items-center gap-4 mb-6">
                  <span className="text-3xl font-bold text-primary">
                    {unitPrice === null ? 'Sob consulta' : formatBRL(unitPrice)}
                  </span>
                  {previousPrice && unitPrice !== null && (
                    <span className="text-xl text-gray-300 line-through">{formatBRL(previousPrice)}</span>
                  )}
                  {unitPrice !== null && (
                    <span className="text-sm text-gray-400 font-medium">
                      ou 3x de {formatBRL(unitPrice / 3)}
                    </span>
                  )}
                </div>
              </div>

              {allVariations.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-semibold text-gray-900 mb-3">Selecione uma opção</p>
                  <div className="flex flex-wrap gap-2.5">
                    {allVariations.map((v) => (
                      <button
                        type="button"
                        key={v.id}
                        onClick={() => handleVariationSelect(v)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border-2 ${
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

              {colors.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-semibold text-gray-900 mb-2">Cor</p>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setSelectedColor(c)}
                        className={`px-3.5 py-1.5 rounded-xl text-sm font-medium border-2 ${
                          selectedColor === c ? 'border-primary bg-primary/5 text-primary' : 'border-gray-100 bg-white text-gray-600'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sizes.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-semibold text-gray-900 mb-2">Modelo / Tamanho</p>
                  <div className="flex flex-wrap gap-2">
                    {sizes.map((s) => (
                      <button
                        type="button"
                        key={s.nome}
                        onClick={() => setSelectedSize(s.nome)}
                        className={`px-3.5 py-1.5 rounded-xl text-sm font-medium border-2 ${
                          selectedSize === s.nome ? 'border-primary bg-primary/5 text-primary' : 'border-gray-100 bg-white text-gray-600'
                        }`}
                      >
                        {s.nome}
                        {Number(s.adicional) > 0 && <span className="ml-1.5 text-xs text-primary">+{formatBRL(s.adicional)}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {materials.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-semibold text-gray-900 mb-2">Material</p>
                  <div className="flex flex-wrap gap-2">
                    {materials.map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setSelectedMaterial(m)}
                        className={`px-3.5 py-1.5 rounded-xl text-sm font-medium border-2 ${
                          selectedMaterial === m ? 'border-primary bg-primary/5 text-primary' : 'border-gray-100 bg-white text-gray-600'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.accepts_customization && (
                <div className="mb-6">
                  <label htmlFor="desk-cust" className="block text-sm font-semibold text-gray-900 mb-2">
                    Personalização
                  </label>
                  <textarea
                    id="desk-cust"
                    value={customizationText}
                    onChange={(e) => setCustomizationText(e.target.value)}
                    placeholder={product.customization_instructions || 'Nome, frase ou detalhe desejado'}
                    className="w-full min-h-[80px] rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              )}

              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-8 space-y-4">
                {!product.out_of_stock && unitPrice !== null && (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Quantidade</p>
                      <p className="text-xs text-gray-400">Selecione quantas unidades deseja</p>
                    </div>
                    <div className="flex items-center bg-gray-50 rounded-2xl p-1 border border-gray-100">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-white hover:text-primary rounded-xl"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-12 text-center font-bold text-gray-900">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                        className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-white hover:text-primary rounded-xl"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {product.out_of_stock ? (
                  <Link
                    href={`/orcamento?produto=${encodeURIComponent(product.name)}`}
                    className="w-full bg-gray-900 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3"
                  >
                    Produto esgotado — Solicitar nova produção
                  </Link>
                ) : unitPrice !== null ? (
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-xl shadow-primary/20"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    Adicionar ao Carrinho
                  </button>
                ) : (
                  <Link
                    href={`/orcamento?produto=${encodeURIComponent(product.name)}`}
                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-primary/20"
                  >
                    Solicitar Orçamento desta Peça
                  </Link>
                )}

                {directWhatsAppUrl && (
                  <a
                    href={directWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full border border-gray-200 hover:border-primary text-gray-700 hover:text-primary font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all text-sm"
                  >
                    <MessageCircle className="h-4 w-4 text-green-600" />
                    Comprar / Tirar dúvida no WhatsApp
                  </a>
                )}
              </div>

              {/* Tabs */}
              <div className="mb-8">
                <div className="flex border-b border-gray-100 mb-6">
                  <button
                    type="button"
                    onClick={() => setActiveTab('details')}
                    className={`pb-4 px-2 text-sm font-bold transition-all relative ${activeTab === 'details' ? 'text-primary' : 'text-gray-400'}`}
                  >
                    Detalhes do Produto
                    {activeTab === 'details' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('shipping')}
                    className={`pb-4 px-6 text-sm font-bold transition-all relative ${activeTab === 'shipping' ? 'text-primary' : 'text-gray-400'}`}
                  >
                    Entrega e Prazos
                    {activeTab === 'shipping' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {activeTab === 'details' ? (
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="text-gray-600 leading-relaxed whitespace-pre-wrap space-y-4"
                    >
                      <p>{product.full_description || product.description || 'Peça impressa em 3D de alta precisão.'}</p>
                      {(product.material || product.dimensions || product.weight || product.production_deadline) && (
                        <div className="grid grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-gray-100 text-sm">
                          {product.material && <div><span className="text-gray-400 block text-xs">Material</span><strong>{product.material}</strong></div>}
                          {product.dimensions && <div><span className="text-gray-400 block text-xs">Dimensões</span><strong>{product.dimensions}</strong></div>}
                          {product.weight && <div><span className="text-gray-400 block text-xs">Peso</span><strong>{product.weight}</strong></div>}
                          {product.production_deadline && <div><span className="text-gray-400 block text-xs">Prazo</span><strong>{product.production_deadline}</strong></div>}
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="shipping"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-4"
                    >
                      <div className="flex items-start gap-3 bg-white p-4 rounded-2xl border border-gray-100">
                        <Truck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-bold text-gray-900">Envio para todo Brasil ou Retirada</p>
                          <p className="text-xs text-gray-500">Enviamos com rastreio ou combinamos retirada local em {settings?.address || 'Joinville, SC'}.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 bg-white p-4 rounded-2xl border border-gray-100">
                        <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-bold text-gray-900">Prazo de Produção</p>
                          <p className="text-xs text-gray-500">{product.production_deadline || 'Prazo médio de 3 a 7 dias úteis.'}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 bg-green-50/50 p-4 rounded-2xl border border-green-100/50">
                  <ShieldCheck className="h-5 w-5 text-green-600" />
                  <span className="text-xs font-bold text-green-800">Compra Segura</span>
                </div>
                <div className="flex items-center gap-3 bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                  <CheckCircle2 className="h-5 w-5 text-blue-600" />
                  <span className="text-xs font-bold text-blue-800">Qualidade AM3D</span>
                </div>
              </div>
            </div>
          </div>

          {relatedProducts.length > 0 && (
            <div className="mt-20">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-heading font-bold text-gray-900">Quem viu este, também viu</h2>
                <button
                  type="button"
                  onClick={() => router.push('/produtos')}
                  className="text-primary font-bold text-sm flex items-center gap-2 hover:gap-3 transition-all"
                >
                  Ver todos <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} onClick={(prod) => router.push(`/produtos/${prod.id}`)} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
