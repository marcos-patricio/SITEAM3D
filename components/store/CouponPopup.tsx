'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, X, Gift, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { StoreSettings } from '@/lib/types';

const POPUP_KEY = 'am3d_coupon_shown';

interface CouponPopupProps {
  settings: StoreSettings | null;
}

export default function CouponPopup({ settings }: CouponPopupProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!settings?.welcome_coupon_enabled) return;
    const shown = sessionStorage.getItem(POPUP_KEY);
    if (!shown) {
      const timer = setTimeout(() => {
        setOpen(true);
        sessionStorage.setItem(POPUP_KEY, 'true');
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [settings]);

  if (!settings?.welcome_coupon_enabled) return null;

  const code = settings.welcome_coupon_code || 'BEMVINDO';
  const discount = settings.welcome_coupon_discount || 10;

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    toast.success('Cupom copiado! 🎉');
    setOpen(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[90%] max-w-sm"
          >
            <div className="bg-white rounded-3xl overflow-hidden shadow-2xl">
              {/* Header */}
              <div className="relative bg-gradient-to-br from-orange-400 to-orange-500 px-8 pt-10 pb-8 text-center">
                <button
                  onClick={() => setOpen(false)}
                  className="absolute top-4 right-4 text-white/70 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Gift className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-heading font-bold text-white">Bem-vindo! 🎉</h3>
                <p className="text-white/90 text-sm mt-2">Você ganhou um cupom exclusivo</p>
              </div>

              {/* Body */}
              <div className="px-8 py-6 text-center">
                <p className="text-gray-600 text-sm mb-4">
                  Use na sua primeira compra e ganhe <span className="text-primary font-bold text-lg">{discount}% OFF</span>
                </p>

                <div className="bg-orange-50 border-2 border-dashed border-primary/40 rounded-2xl p-4 flex items-center justify-between gap-3 mb-4">
                  <span className="font-heading font-bold text-2xl text-primary tracking-[0.15em]">{code}</span>
                  <button
                    onClick={handleCopy}
                    className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copiar
                  </button>
                </div>

                <p className="text-gray-400 text-xs">
                  <Sparkles className="h-3 w-3 inline mr-1" />
                  Válido para primeira compra
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
