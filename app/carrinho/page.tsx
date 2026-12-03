'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import { useCart } from '@/hooks/use-cart';
import { useViewport } from '@/hooks/use-viewport';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import { DEFAULT_SITE_SETTINGS, STORE_SETTINGS_PUBLIC_COLUMNS } from '@/lib/constants';
import { calculateOrderTotals, formatBRL } from '@/lib/pricing';
import { generatePixPayload } from '@/lib/pix';
import {
  Trash2,
  Plus,
  Minus,
  Tag,
  Truck,
  MessageCircle,
  ArrowLeft,
  ShoppingBag,
  CheckCircle,
  Package,
  MapPin,
  Zap,
  Loader2,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { StoreSettings, Coupon } from '@/lib/types';

interface ConfirmedOrder {
  referenceCode: string;
  whatsappUrl: string;
  total: number | null;
  deliveryMode: 'retirada' | 'frete_fixo' | 'sob_consulta';
  paymentMethod: 'pix' | 'whatsapp';
}

function CartContent() {
  const { cart, removeFromCart, updateQuantity, clearCart, total, hasOnRequestItems } = useCart();
  const { isMobile } = useViewport();
  const dark = isMobile;

  const [customerName, setCustomerName] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<'retirada' | 'frete_fixo' | 'sob_consulta'>('frete_fixo');
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'whatsapp'>('pix');
  const [cep, setCep] = useState('');
  const [city, setCity] = useState('');
  const [searchingCep, setSearchingCep] = useState(false);
  const [note, setNote] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);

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

  const storeConfig = settings || DEFAULT_SITE_SETTINGS;

  const totals = calculateOrderTotals({
    subtotal: total,
    coupon: appliedCoupon,
    settings: storeConfig,
    deliveryMode,
    applyPixDiscount: paymentMethod === 'pix',
  });

  const handleApplyCoupon = async () => {
    const cleanCode = couponCode.trim();
    if (!cleanCode) return;

    setValidatingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          cartTotal: total,
        }),
      });
      const data = await res.json();
      if (data.valid && data.coupon) {
        setAppliedCoupon(data.coupon);
        toast.success(`Cupom "${data.coupon.code}" aplicado!`);
      } else {
        toast.error(data.message || 'Cupom inválido ou expirado');
      }
    } catch {
      toast.error('Erro ao validar cupom.');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleCepSearch = async () => {
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) {
      toast.error('Informe um CEP com 8 dígitos.');
      return;
    }
    setSearchingCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await res.json();
      if (data && !data.erro && data.localidade) {
        setCity(`${data.localidade} - ${data.uf}`);
        toast.success(`CEP localizado: ${data.localidade} - ${data.uf}`);
      } else {
        toast.error('CEP não encontrado. Você pode prosseguir informando a cidade.');
      }
    } catch {
      toast.info('Entrega calculada conforme configuração da loja.');
    } finally {
      setSearchingCep(false);
    }
  };

  const handleFinalize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (customerName.trim().length < 2) {
      toast.error('Informe seu nome.');
      return;
    }
    if (customerWhatsapp.replace(/\D/g, '').length < 8) {
      toast.error('Informe seu WhatsApp.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerWhatsapp,
          customerEmail,
          cep,
          city,
          notes: note,
          couponCode: appliedCoupon?.code || '',
          deliveryMode,
          paymentMethod,
          originUrl: typeof window !== 'undefined' ? window.location.origin : undefined,
          items: cart.map((item) => ({
            id: item.id,
            product_id: item.id,
            quantity: item.quantity,
            variationId: item.selectedVariation?.id,
            variationName: item.selectedVariation?.name,
            color: item.selectedColor,
            size: item.selectedSize,
            material: item.selectedMaterial,
            customization: item.customizationText,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Erro ao registrar pedido.');
        return;
      }

      clearCart();
      setAppliedCoupon(null);
      setConfirmedOrder({
        referenceCode: data.referenceCode,
        whatsappUrl: data.whatsappUrl,
        total: data.totals?.total ?? null,
        deliveryMode,
        paymentMethod,
      });
      toast.success(`Pedido ${data.referenceCode} registrado!`);
    } catch {
      toast.error('Erro de conexão ao registrar pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const pixPayload =
      confirmedOrder.paymentMethod === 'pix' &&
      storeConfig.pix_key &&
      confirmedOrder.total !== null &&
      confirmedOrder.total > 0
        ? generatePixPayload(
            storeConfig.pix_key,
            storeConfig.pix_receiver_name || storeConfig.store_name || 'AM3D IMPRESSOES',
            storeConfig.pix_receiver_city || 'JOINVILLE',
            confirmedOrder.total,
            confirmedOrder.referenceCode.replace(/[^A-Za-z0-9]/g, '').slice(0, 20)
          )
        : '';

    return (
      <StoreLayout>
        <div className={dark ? 'py-4' : 'min-h-screen bg-gray-50 py-12 px-4'}>
          <div
            className={
              dark
                ? 'rounded-2xl border border-white/10 bg-[#1f1f1f] p-5 text-center space-y-4'
                : 'max-w-lg mx-auto rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm space-y-5'
            }
          >
            <div className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${dark ? 'bg-[#ffad47]/15' : 'bg-green-50'}`}>
              <CheckCircle className={`h-7 w-7 ${dark ? 'text-[#ffad47]' : 'text-green-600'}`} />
            </div>
            <div>
              <p className={`text-xs font-bold uppercase tracking-wider ${dark ? 'text-[#ffad47]' : 'text-primary'}`}>
                Pedido Registrado
              </p>
              <h1 className={`text-2xl font-heading font-bold mt-1 ${dark ? 'text-white' : 'text-gray-900'}`}>
                {confirmedOrder.referenceCode}
              </h1>
              <p className={`text-xs mt-1.5 ${dark ? 'text-white/60' : 'text-gray-500'}`}>
                {confirmedOrder.total === null
                  ? 'Valores sob consulta serão confirmados diretamente no WhatsApp.'
                  : `Total confirmado no servidor: ${formatBRL(confirmedOrder.total)}`}
              </p>
            </div>

            {pixPayload && (
              <div className={dark ? 'rounded-xl border border-white/10 bg-[#141414] p-4 space-y-3' : 'rounded-2xl border border-gray-100 bg-gray-50 p-4 space-y-3'}>
                <p className={`text-xs font-semibold ${dark ? 'text-white' : 'text-gray-800'}`}>
                  Pague via PIX Copia e Cola ou QR Code
                </p>
                <div className="bg-white p-3 rounded-xl inline-block">
                  <QRCodeSVG value={pixPayload} size={148} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(pixPayload);
                    toast.success('Código PIX copiado!');
                  }}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-semibold border ${
                    dark ? 'border-white/15 text-white hover:border-[#ffad47]' : 'border-gray-200 bg-white text-gray-800 hover:border-primary'
                  }`}
                >
                  <Copy className="h-3.5 w-3.5" /> Copiar código PIX
                </button>
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              {confirmedOrder.whatsappUrl && (
                <a
                  href={confirmedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-5 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-heading font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enviar Resumo no WhatsApp
                </a>
              )}
              <Link
                href="/produtos"
                className={`block text-xs font-semibold py-2 ${dark ? 'text-[#ffad47]' : 'text-primary hover:underline'}`}
              >
                Continuar navegando no catálogo
              </Link>
            </div>
          </div>
        </div>
      </StoreLayout>
    );
  }

  if (cart.length === 0) {
    return (
      <StoreLayout>
        <div className={dark ? 'py-12 text-center' : 'min-h-screen bg-gray-50 flex items-center justify-center px-4'}>
          <div className={dark ? 'rounded-2xl border border-white/10 bg-[#1f1f1f] p-6 text-center' : 'text-center'}>
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${dark ? 'bg-white/5' : 'bg-orange-50'}`}>
              <ShoppingBag className={`h-10 w-10 ${dark ? 'text-[#ffad47]/40' : 'text-primary/30'}`} />
            </div>
            <h1 className={`text-xl font-heading font-bold mb-2 ${dark ? 'text-white' : 'text-gray-900'}`}>
              Carrinho vazio
            </h1>
            <p className={`text-sm mb-5 ${dark ? 'text-white/55' : 'text-gray-400'}`}>
              Adicione peças do catálogo para fechar seu pedido
            </p>
            <Link
              href="/produtos"
              className={`inline-flex items-center gap-2 font-semibold px-6 py-3 rounded-2xl text-sm ${
                dark ? 'bg-[#ffad47] text-[#0b0b0b]' : 'bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/25'
              }`}
            >
              <Package className="h-4 w-4" /> Ver produtos
            </Link>
          </div>
        </div>
      </StoreLayout>
    );
  }

  const cardCls = dark
    ? 'rounded-2xl border border-white/10 bg-[#1f1f1f] overflow-hidden'
    : 'bg-white rounded-2xl border border-gray-100 overflow-hidden';

  const inputCls = dark
    ? 'w-full h-10 px-3 rounded-xl border border-white/10 bg-[#141414] text-xs text-white placeholder:text-white/30 focus:border-[#ffad47]/60 focus:outline-none'
    : 'w-full h-10 md:h-11 px-3 md:px-4 rounded-xl border border-gray-200 bg-gray-50 text-xs md:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all';

  return (
    <StoreLayout>
      <div className={dark ? 'space-y-4' : 'min-h-screen bg-gray-50 pb-16'}>
        {!dark ? (
          <div className="bg-white border-b border-gray-100">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-3">
              <Link href="/produtos" className="p-2 rounded-xl text-gray-400 hover:text-primary hover:bg-orange-50 transition-colors">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <h1 className="text-xl font-heading font-bold text-gray-900">Carrinho de Compras</h1>
                <p className="text-gray-400 text-xs">
                  {cart.length} {cart.length === 1 ? 'item' : 'itens'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[20px] font-bold text-white">Seu Carrinho</h1>
              <p className="text-[11.5px] text-white/50">{cart.length} item(ns)</p>
            </div>
            <button type="button" onClick={clearCart} className="text-[11px] text-red-400 hover:underline">
              Limpar tudo
            </button>
          </div>
        )}

        <form
          onSubmit={handleFinalize}
          className={dark ? 'space-y-3.5' : 'max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-8 grid lg:grid-cols-3 gap-6'}
        >
          {/* Left column */}
          <div className={dark ? 'space-y-3.5' : 'lg:col-span-2 space-y-4 md:space-y-5'}>
            {/* Items */}
            <div className={cardCls}>
              {!dark && (
                <div className="px-4 md:px-6 py-3 md:py-4 border-b border-gray-50 flex items-center justify-between">
                  <h2 className="font-heading font-semibold text-gray-900 text-sm md:text-base">Produtos</h2>
                  <button type="button" onClick={clearCart} className="text-xs text-red-400 hover:text-red-500 hover:underline">
                    Limpar tudo
                  </button>
                </div>
              )}

              <div className={dark ? 'divide-y divide-white/10' : 'divide-y divide-gray-50'}>
                {cart.map((item) => {
                  const key = item.cartItemKey || `${item.id}-${item.selectedVariation?.id || 'base'}`;
                  const details = [
                    item.selectedVariation?.name,
                    item.selectedMaterial,
                    item.selectedSize,
                    item.selectedColor,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div key={key} className="flex gap-3 p-3.5 md:px-6 md:py-5">
                      <div className={`h-16 w-16 md:h-20 md:w-20 rounded-xl overflow-hidden shrink-0 border relative ${dark ? 'bg-[#121212] border-white/10' : 'bg-gray-50 border-gray-100'}`}>
                        {item.image_url ? (
                          <Image src={item.image_url} alt={item.name} fill className="object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center opacity-30">
                            <Package className="h-6 w-6" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`font-heading font-semibold leading-tight text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>
                          {item.name}
                        </p>
                        {details && (
                          <p className={`text-[11px] font-medium mt-0.5 ${dark ? 'text-[#ffad47]' : 'text-primary'}`}>
                            {details}
                          </p>
                        )}
                        {item.customizationText && (
                          <p className={`text-[11px] mt-0.5 truncate ${dark ? 'text-white/55' : 'text-gray-500'}`}>
                            Personalização: {item.customizationText}
                          </p>
                        )}
                        <p className={`text-[11px] mt-0.5 ${dark ? 'text-white/45' : 'text-gray-400'}`}>
                          Unitário: {item.on_request ? 'Sob consulta' : formatBRL(item.price)}
                        </p>

                        <div className="flex items-center justify-between mt-2">
                          <div className={`inline-flex items-center border rounded-full overflow-hidden ${dark ? 'border-white/15' : 'border-gray-200'}`}>
                            <button
                              type="button"
                              onClick={() => updateQuantity(key, item.quantity - 1, item.selectedVariation?.id)}
                              className={`w-7 h-7 flex items-center justify-center ${dark ? 'text-white/75' : 'text-gray-500 hover:text-primary'}`}
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className={`w-7 text-center text-xs font-bold ${dark ? 'text-white' : 'text-gray-800'}`}>
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(key, item.quantity + 1, item.selectedVariation?.id)}
                              className={`w-7 h-7 flex items-center justify-center ${dark ? 'text-white/75' : 'text-gray-500 hover:text-primary'}`}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <p className={`font-heading font-bold text-sm md:text-base ${dark ? 'text-[#ffad47]' : 'text-primary'}`}>
                            {item.on_request ? 'Sob consulta' : formatBRL(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(key, item.selectedVariation?.id)}
                        aria-label={`Remover ${item.name}`}
                        className={`p-1 self-start ${dark ? 'text-white/35 hover:text-red-400' : 'text-gray-300 hover:text-red-400'}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Customer contact details */}
            <div className={cardCls}>
              <div className={`px-4 md:px-6 py-3 border-b ${dark ? 'border-white/10' : 'border-gray-50'}`}>
                <h2 className={`font-heading font-semibold text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>
                  Seus Dados para Confirmação
                </h2>
              </div>
              <div className="p-4 md:px-6 md:py-5 grid sm:grid-cols-2 gap-3">
                <input
                  required
                  minLength={2}
                  placeholder="Nome completo *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className={inputCls}
                />
                <input
                  required
                  placeholder="WhatsApp * (ex: 47 99999-9999)"
                  value={customerWhatsapp}
                  onChange={(e) => setCustomerWhatsapp(e.target.value)}
                  inputMode="tel"
                  className={inputCls}
                />
                <input
                  type="email"
                  placeholder="E-mail (opcional)"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className={`${inputCls} sm:col-span-2`}
                />
              </div>
            </div>

            {/* Delivery mode + CEP */}
            <div className={cardCls}>
              <div className={`px-4 md:px-6 py-3 border-b flex items-center gap-2 ${dark ? 'border-white/10' : 'border-gray-50'}`}>
                <Truck className={`h-4 w-4 ${dark ? 'text-[#ffad47]' : 'text-primary'}`} />
                <h2 className={`font-heading font-semibold text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>
                  Entrega e Frete
                </h2>
              </div>

              <div className="p-4 md:px-6 md:py-5 space-y-3">
                <div className="flex gap-2">
                  <input
                    placeholder="Seu CEP (ex: 89200-000)"
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
                    maxLength={9}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleCepSearch}
                    disabled={searchingCep}
                    className={`px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                      dark ? 'bg-[#ffad47] text-[#0b0b0b]' : 'bg-primary text-white hover:bg-primary/90'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {searchingCep ? '...' : 'Buscar CEP'}
                  </button>
                </div>

                {city && (
                  <p className={`text-xs ${dark ? 'text-white/70' : 'text-gray-600'}`}>
                    Destino: <strong>{city}</strong>
                  </p>
                )}

                <div className="space-y-2">
                  {storeConfig.fixed_shipping_enabled !== false && (
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('frete_fixo')}
                      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-all ${
                        deliveryMode === 'frete_fixo'
                          ? dark
                            ? 'border-[#ffad47] bg-[#ffad47]/10 text-white'
                            : 'border-primary bg-orange-50 text-gray-900'
                          : dark
                            ? 'border-white/10 text-white/75'
                            : 'border-gray-200 bg-white text-gray-800'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold">Envio Padrão / Transportadora</p>
                        <p className={`text-[10.5px] ${dark ? 'text-white/50' : 'text-gray-400'}`}>
                          {storeConfig.free_shipping_threshold > 0
                            ? `Frete grátis acima de ${formatBRL(storeConfig.free_shipping_threshold)}`
                            : 'Envio com rastreio'}
                        </p>
                      </div>
                      <span className="text-xs font-bold">
                        {storeConfig.free_shipping_threshold > 0 && total >= storeConfig.free_shipping_threshold
                          ? 'Grátis'
                          : formatBRL(storeConfig.shipping_cost)}
                      </span>
                    </button>
                  )}

                  {storeConfig.pickup_enabled !== false && (
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('retirada')}
                      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-all ${
                        deliveryMode === 'retirada'
                          ? dark
                            ? 'border-[#ffad47] bg-[#ffad47]/10 text-white'
                            : 'border-primary bg-orange-50 text-gray-900'
                          : dark
                            ? 'border-white/10 text-white/75'
                            : 'border-gray-200 bg-white text-gray-800'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold">Retirada Local</p>
                        <p className={`text-[10.5px] ${dark ? 'text-white/50' : 'text-gray-400'}`}>
                          {storeConfig.pickup_address || storeConfig.address || 'Combinar horário'}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-green-500">Grátis</span>
                    </button>
                  )}

                  {storeConfig.shipping_on_request_enabled !== false && (
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('sob_consulta')}
                      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-all ${
                        deliveryMode === 'sob_consulta'
                          ? dark
                            ? 'border-[#ffad47] bg-[#ffad47]/10 text-white'
                            : 'border-primary bg-orange-50 text-gray-900'
                          : dark
                            ? 'border-white/10 text-white/75'
                            : 'border-gray-200 bg-white text-gray-800'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold">Cotar frete no WhatsApp</p>
                        <p className={`text-[10.5px] ${dark ? 'text-white/50' : 'text-gray-400'}`}>
                          Ideal para pedidos especiais ou grandes volumes
                        </p>
                      </div>
                      <span className="text-xs font-bold">Sob consulta</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className={cardCls}>
              <div className={`px-4 md:px-6 py-3 border-b ${dark ? 'border-white/10' : 'border-gray-50'}`}>
                <h2 className={`font-heading font-semibold text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>
                  Observações do Pedido
                </h2>
              </div>
              <div className="p-4 md:px-6 md:py-5">
                <textarea
                  placeholder="Ex: detalhes de cor, personalização, referência..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className={`${inputCls} h-20 py-2.5 resize-none`}
                />
              </div>
            </div>
          </div>

          {/* Right summary column */}
          <div className="space-y-3.5">
            {/* Coupon */}
            <div className={`${cardCls} p-4`}>
              <div className="flex items-center gap-2 mb-2.5">
                <Tag className={`h-4 w-4 ${dark ? 'text-[#ffad47]' : 'text-primary'}`} />
                <h3 className={`font-heading font-semibold text-xs md:text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>
                  Cupom de Desconto
                </h3>
              </div>

              {appliedCoupon ? (
                <div className={`flex items-center justify-between rounded-xl px-3 py-2 border ${dark ? 'border-green-500/30 bg-green-500/10' : 'bg-green-50 border-green-100'}`}>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="font-mono font-bold text-green-500 text-xs">{appliedCoupon.code}</span>
                  </div>
                  <button type="button" onClick={() => setAppliedCoupon(null)} className="text-red-400 hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    placeholder="Código do cupom"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={validatingCoupon}
                    className={`px-3.5 rounded-xl text-xs font-semibold shrink-0 border ${
                      dark
                        ? 'border-[#ffad47] text-[#ffad47] hover:bg-[#ffad47] hover:text-[#0b0b0b]'
                        : 'border-primary text-primary hover:bg-primary hover:text-white'
                    }`}
                  >
                    {validatingCoupon ? '...' : 'Aplicar'}
                  </button>
                </div>
              )}
            </div>

            {/* Payment Preference */}
            {storeConfig.pix_discount_enabled && (
              <div className={`${cardCls} p-4 space-y-2`}>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-green-500" />
                  <span className={`text-xs font-semibold ${dark ? 'text-white' : 'text-gray-900'}`}>
                    Forma de Pagamento ({storeConfig.pix_discount_percent}% OFF no PIX)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('pix')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                      paymentMethod === 'pix'
                        ? dark
                          ? 'border-[#ffad47] bg-[#ffad47]/15 text-white'
                          : 'border-primary bg-orange-50 text-primary'
                        : dark
                          ? 'border-white/10 text-white/60'
                          : 'border-gray-200 text-gray-600'
                    }`}
                  >
                    PIX (-{storeConfig.pix_discount_percent}%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('whatsapp')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                      paymentMethod === 'whatsapp'
                        ? dark
                          ? 'border-[#ffad47] bg-[#ffad47]/15 text-white'
                          : 'border-primary bg-orange-50 text-primary'
                        : dark
                          ? 'border-white/10 text-white/60'
                          : 'border-gray-200 text-gray-600'
                    }`}
                  >
                    Combinar no WhatsApp
                  </button>
                </div>
              </div>
            )}

            {/* Totals Summary */}
            <div className={`${cardCls} p-4 space-y-2.5`}>
              <h3 className={`font-heading font-semibold text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>
                Resumo do Pedido
              </h3>
              <div className="space-y-1.5 text-xs">
                <div className={`flex justify-between ${dark ? 'text-white/60' : 'text-gray-500'}`}>
                  <span>Subtotal</span>
                  <span>{hasOnRequestItems && total === 0 ? 'Sob consulta' : formatBRL(totals.subtotal)}</span>
                </div>
                {totals.couponDiscount > 0 && (
                  <div className="flex justify-between text-green-500">
                    <span>Cupom ({appliedCoupon?.code})</span>
                    <span>-{formatBRL(totals.couponDiscount)}</span>
                  </div>
                )}
                {totals.pixDiscountAmount > 0 && (
                  <div className="flex justify-between text-green-500">
                    <span>Desconto PIX</span>
                    <span>-{formatBRL(totals.pixDiscountAmount)}</span>
                  </div>
                )}
                <div className={`flex justify-between ${dark ? 'text-white/60' : 'text-gray-500'}`}>
                  <span>Frete</span>
                  <span>
                    {totals.shippingCost === null
                      ? 'Sob consulta'
                      : totals.shippingCost === 0
                        ? 'Grátis'
                        : formatBRL(totals.shippingCost)}
                  </span>
                </div>
                <div className={`border-t pt-2.5 flex justify-between items-center ${dark ? 'border-white/10' : 'border-gray-100'}`}>
                  <span className={`font-bold text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>Total</span>
                  <span className={`font-bold text-xl ${dark ? 'text-[#ffad47]' : 'text-primary'}`}>
                    {hasOnRequestItems || totals.total === null ? 'Sob consulta' : formatBRL(totals.total)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 md:py-4 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-heading font-bold text-sm md:text-base flex items-center justify-center gap-2 transition-all shadow-lg disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validando pedido...
                </>
              ) : (
                <>
                  <MessageCircle className="h-4 w-4 md:h-5 md:w-5" />
                  Finalizar Pedido
                </>
              )}
            </button>
            <p className={`text-[11px] text-center ${dark ? 'text-white/40' : 'text-gray-400'}`}>
              Preços e cupons são validados no servidor antes do envio pelo WhatsApp.
            </p>
          </div>
        </form>
      </div>
    </StoreLayout>
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={null}>
      <CartContent />
    </Suspense>
  );
}
