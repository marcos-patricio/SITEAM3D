'use client';

import React from 'react';
import DesktopHeader from './DesktopHeader';
import Footer from '@/components/store/Footer';
import CartDrawer from '@/components/store/CartDrawer';
import CouponPopup from '@/components/store/CouponPopup';
import { Category, StoreSettings } from '@/lib/types';

interface DesktopLayoutProps {
  children: React.ReactNode;
  categories: Category[];
  settings?: StoreSettings | null;
  cartOpen: boolean;
  onCartOpen: () => void;
  onCartClose: () => void;
}

export default function DesktopLayout({
  children,
  categories,
  settings,
  cartOpen,
  onCartOpen,
  onCartClose,
}: DesktopLayoutProps) {
  return (
    <div className="min-h-screen bg-white text-foreground flex flex-col">
      <DesktopHeader onCartOpen={onCartOpen} categories={categories} settings={settings} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
      <CartDrawer open={cartOpen} onClose={onCartClose} variant="light" />
      <CouponPopup settings={settings || null} />
    </div>
  );
}
