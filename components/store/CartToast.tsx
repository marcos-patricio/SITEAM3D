'use client';

import React from 'react';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { toast } from 'sonner';
import { Check, X } from 'lucide-react';

interface CartToastProps {
  t: any; // sonner toast id/ref
  message: string;
}

export default function CartToast({ t, message }: CartToastProps) {
  const y = useMotionValue(0);
  // Transparent as it goes up
  const opacity = useTransform(y, [0, -100], [1, 0]);

  const handleDragEnd = (_: any, info: any) => {
    // If swiped up significantly, dismiss the toast
    if (info.offset.y < -50) {
      toast.dismiss(t);
    } else {
      // Otherwise snap back
      y.set(0);
    }
  };

  return (
    <motion.div
      style={{ y, opacity }}
      drag="y"
      dragConstraints={{ top: -300, bottom: 0 }}
      dragElastic={{ top: 0.1, bottom: 0 }}
      onDragEnd={handleDragEnd}
      whileTap={{ scale: 0.98 }}
      className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-5 flex items-center gap-4 w-[calc(100vw-32px)] sm:w-[400px] pointer-events-auto cursor-grab active:cursor-grabbing relative overflow-hidden ring-1 ring-black/5"
    >
      {/* Swipe indicator for mobile */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-100 rounded-full" />
      
      <div className="h-12 w-12 rounded-full bg-green-50 flex items-center justify-center shrink-0 border border-green-100">
        <Check className="h-7 w-7 text-green-500" strokeWidth={3} />
      </div>
      
      <div className="flex-1 min-w-0 pr-4">
        <p className="text-sm font-bold text-gray-900 leading-tight">Adicionado!</p>
        <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{message}</p>
        <p className="text-[10px] text-gray-400 mt-1 md:hidden">Deslize para cima para fechar</p>
      </div>

      <button 
        onClick={() => toast.dismiss(t)}
        className="h-10 w-10 rounded-full hover:bg-gray-50 flex items-center justify-center text-gray-400 hover:text-gray-900 transition-colors shrink-0"
      >
        <X className="h-5 w-5" />
      </button>
      
      {/* Visual progress bar */}
      <div className="absolute bottom-0 left-0 h-1 bg-gray-50/50 w-full">
        <motion.div 
          initial={{ width: "100%" }}
          animate={{ width: "0%" }}
          transition={{ duration: 4, ease: "linear" }}
          className="h-full bg-primary"
        />
      </div>
    </motion.div>
  );
}
