'use client';

export const dynamic = 'force-dynamic';

import React, { Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import DesktopHome from '@/components/home/DesktopHome';
import MobileHome from '@/components/home/MobileHome';
import { useViewport } from '@/hooks/use-viewport';
import { DEFAULT_SITE_SETTINGS, STORE_SETTINGS_PUBLIC_COLUMNS } from '@/lib/constants';
import { Product, Category, StoreSettings } from '@/lib/types';

function HomeContent() {
  const { isMobile, ready } = useViewport();

  const { data: featuredProducts = [] } = useQuery<Product[]>({
    queryKey: ['products-featured'],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('*').eq('active', true).eq('featured', true);
      if (error) return [];
      return data as Product[];
    },
  });

  const { data: allProducts = [] } = useQuery<Product[]>({
    queryKey: ['products-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false })
        .limit(8);
      if (error) return [];
      return data as Product[];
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

  if (!ready) {
    return (
      <StoreLayout>
        <div className="hidden md:block">
          <DesktopHome
            featuredProducts={featuredProducts}
            allProducts={allProducts}
            categories={categories}
            settings={settings}
          />
        </div>
        <div className="md:hidden">
          <MobileHome categories={categories} settings={settings} />
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      {isMobile ? (
        <MobileHome categories={categories} settings={settings} />
      ) : (
        <DesktopHome
          featuredProducts={featuredProducts}
          allProducts={allProducts}
          categories={categories}
          settings={settings}
        />
      )}
    </StoreLayout>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}
