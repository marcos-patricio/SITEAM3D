'use client';

import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import Image from 'next/image';
import { ShoppingBag, X, ArrowRight, ShoppingCart } from 'lucide-react';
import { useCart } from '@/hooks/use-cart';
import { formatBRL } from '@/lib/pricing';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  variant?: 'light' | 'dark';
}

export default function CartDrawer({ open, onClose, variant = 'light' }: CartDrawerProps) {
  const { cart, removeFromCart, total, hasOnRequestItems } = useCart();
  const dark = variant === 'dark';

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent
        className={cn(
          'w-full sm:max-w-sm flex flex-col p-0',
          dark ? 'bg-[#161616] border-l border-white/10 text-white' : 'bg-white border-l border-gray-100'
        )}
      >
        <SheetHeader className={cn('px-5 py-4 border-b', dark ? 'border-white/10' : 'border-gray-100')}>
          <SheetTitle
            className={cn(
              'font-heading flex items-center gap-2 text-base',
              dark ? 'text-white' : 'text-gray-900'
            )}
          >
            <ShoppingBag className={cn('h-5 w-5', dark ? 'text-[#ffad47]' : 'text-primary')} />
            Carrinho
            {cart.length > 0 && (
              <span
                className={cn(
                  'ml-auto text-xs px-2.5 py-1 rounded-full font-medium',
                  dark ? 'bg-[#ffad47]/15 text-[#ffad47]' : 'bg-primary/10 text-primary'
                )}
              >
                {cart.length} {cart.length === 1 ? 'item' : 'itens'}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        {cart.length === 0 ? (
          <div className={cn('flex-1 flex flex-col items-center justify-center gap-4 px-6', dark ? 'text-white/50' : 'text-gray-400')}>
            <div className={cn('w-20 h-20 rounded-full flex items-center justify-center', dark ? 'bg-white/5' : 'bg-orange-50')}>
              <ShoppingBag className={cn('h-10 w-10', dark ? 'text-[#ffad47]/40' : 'text-primary/30')} />
            </div>
            <div className="text-center">
              <p className={cn('font-semibold', dark ? 'text-white' : 'text-gray-600')}>Carrinho vazio</p>
              <p className="text-sm mt-1">Adicione produtos para continuar</p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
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
                  <div
                    key={key}
                    className={cn(
                      'flex gap-3 items-center rounded-2xl p-3 border',
                      dark ? 'bg-[#1f1f1f] border-white/10' : 'bg-gray-50 border-gray-100'
                    )}
                  >
                    <div
                      className={cn(
                        'h-12 w-12 rounded-xl overflow-hidden shrink-0 border relative',
                        dark ? 'bg-[#121212] border-white/10' : 'bg-white border-gray-100'
                      )}
                    >
                      {item.image_url ? (
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          fill
                          className="object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-gray-300 text-xs">—</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn('font-semibold text-sm leading-tight truncate', dark ? 'text-white' : 'text-gray-800')}>
                        {item.name}
                      </p>
                      {details && (
                        <p className={cn('text-[11px] truncate mt-0.5', dark ? 'text-white/50' : 'text-gray-500')}>
                          {details}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className={cn('font-bold text-sm', dark ? 'text-[#ffad47]' : 'text-primary')}>
                          {item.on_request ? 'Sob consulta' : formatBRL(item.price)}
                        </p>
                        <span className={cn('text-xs', dark ? 'text-white/45' : 'text-gray-400')}>×{item.quantity}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartItemKey || item.id, item.selectedVariation?.id)}
                      aria-label={`Remover ${item.name}`}
                      className={cn('transition-colors p-1 shrink-0', dark ? 'text-white/35 hover:text-red-400' : 'text-gray-300 hover:text-red-400')}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className={cn('px-4 pb-5 pt-3 border-t space-y-3', dark ? 'border-white/10' : 'border-gray-100')}>
              <div className="flex justify-between items-center">
                <span className={cn('text-sm', dark ? 'text-white/60' : 'text-gray-500')}>Subtotal</span>
                <span className={cn('font-bold text-base', dark ? 'text-white' : 'text-gray-900')}>
                  {hasOnRequestItems && total === 0 ? 'Sob consulta' : formatBRL(total)}
                </span>
              </div>
              <p className={cn('text-xs text-center', dark ? 'text-white/40' : 'text-gray-400')}>
                Cupons, frete e descontos aplicados no carrinho
              </p>
              <Link
                href="/carrinho"
                onClick={onClose}
                className={cn(
                  'w-full py-3.5 rounded-2xl font-heading font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg',
                  dark
                    ? 'bg-[#ffad47] hover:bg-[#ffad47]/90 text-[#0b0b0b]'
                    : 'bg-primary hover:bg-primary/90 text-white shadow-primary/25'
                )}
              >
                <ShoppingCart className="h-4 w-4" />
                Ver Carrinho
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
