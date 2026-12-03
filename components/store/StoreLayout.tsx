'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Category, StoreSettings } from '@/lib/types';
import { DEFAULT_SITE_SETTINGS, STORE_SETTINGS_PUBLIC_COLUMNS } from '@/lib/constants';
import { useViewport } from '@/hooks/use-viewport';
import DesktopLayout from '@/components/layout/DesktopLayout';
import MobileLayout from '@/components/layout/MobileLayout';
import CartDrawer from './CartDrawer';
import DesktopHeader from '@/components/layout/DesktopHeader';
import Footer from './Footer';
import { MobileTopBar } from '@/components/layout/MobileNavigation';
import MobileNavigation from '@/components/layout/MobileNavigation';

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false);
  const { isMobile, ready } = useViewport();

  React.useEffect(() => {
    const handleOpenCart = () => setCartOpen(true);
    window.addEventListener('open-cart', handleOpenCart);
    return () => window.removeEventListener('open-cart', handleOpenCart);
  }, []);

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

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('active', true)
        .order('order', { ascending: true });
      if (error) return [];
      return data as Category[];
    },
  });

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col bg-white max-md:bg-[#121212] max-md:text-white">
        <div className="hidden md:block">
          <DesktopHeader onCartOpen={() => setCartOpen(true)} categories={categories} settings={settings} />
        </div>
        <div className="md:hidden">
          <MobileTopBar onCartOpen={() => setCartOpen(true)} primaryColor={settings?.mobile_primary_color || '#ffad47'} />
        </div>
        <main className="flex-1 max-md:pb-24">{children}</main>
        <div className="hidden md:block">
          <Footer settings={settings} />
        </div>
        <div className="md:hidden">
          <MobileNavigation primaryColor={settings?.mobile_primary_color || '#ffad47'} />
        </div>
        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      </div>
    );
  }

  if (isMobile) {
    return (
      <MobileLayout
        settings={settings}
        cartOpen={cartOpen}
        onCartOpen={() => setCartOpen(true)}
        onCartClose={() => setCartOpen(false)}
      >
        {children}
      </MobileLayout>
    );
  }

  return (
    <DesktopLayout
      categories={categories}
      settings={settings}
      cartOpen={cartOpen}
      onCartOpen={() => setCartOpen(true)}
      onCartClose={() => setCartOpen(false)}
    >
      {children}
    </DesktopLayout>
  );
}
