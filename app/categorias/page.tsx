'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import CartaoCategoria from '@/components/home/mobile/CartaoCategoria';
import { useViewport } from '@/hooks/use-viewport';
import { ArrowRight, Package } from 'lucide-react';
import { motion } from 'motion/react';
import { Category, Product } from '@/lib/types';

const CATEGORY_EMOJIS: Record<string, string> = {
  Chaveiros: '🔑',
  Decorações: '🏠',
  Articulados: '🦎',
  Miniaturas: '🏰',
};

function getCategoryEmoji(name: string) {
  for (const [key, val] of Object.entries(CATEGORY_EMOJIS)) {
    if (name?.includes(key.slice(0, 5))) return val;
  }
  return '📦';
}

const BG_COLORS = [
  'from-orange-50 to-orange-100/60 border-orange-100',
  'from-blue-50 to-blue-100/60 border-blue-100',
  'from-green-50 to-green-100/60 border-green-100',
  'from-purple-50 to-purple-100/60 border-purple-100',
  'from-pink-50 to-pink-100/60 border-pink-100',
];

function CategoriesContent() {
  const { isMobile } = useViewport();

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

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['all-products'],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('*').eq('active', true);
      if (error) return [];
      return data as Product[];
    },
  });

  const getProductCount = (catId: string) => products.filter((p) => p.category_id === catId).length;

  if (isMobile) {
    return (
      <StoreLayout>
        <div className="space-y-3">
          <div>
            <h1 className="text-[20px] font-bold text-white">Categorias</h1>
            <p className="text-[11.5px] text-white/55">Escolha uma linha de peças em impressão 3D</p>
          </div>

          {categories.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {categories.map((cat) => (
                <CartaoCategoria key={cat.id} category={cat} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#1f1f1f] py-12 text-center">
              <Package className="h-8 w-8 mx-auto text-white/25 mb-2" />
              <p className="text-sm font-medium text-white">Nenhuma categoria disponível</p>
            </div>
          )}
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="bg-white min-h-screen">
        <div className="bg-gradient-to-b from-orange-50 to-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
            <h1 className="text-2xl md:text-4xl font-heading font-bold text-gray-900">Categorias</h1>
            <p className="text-gray-400 mt-1 text-xs md:text-sm">Encontre o produto certo para você</p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {categories.map((cat, i) => {
              const count = getProductCount(cat.id);
              const colorClass = BG_COLORS[i % BG_COLORS.length];
              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                >
                  <Link
                    href={`/produtos?categoria=${cat.slug || cat.id}`}
                    className={`flex items-center gap-4 md:gap-5 p-4 md:p-6 rounded-2xl bg-gradient-to-br ${colorClass} border hover:shadow-lg transition-all group`}
                  >
                    <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center text-2xl md:text-3xl shrink-0 group-hover:scale-110 transition-transform">
                      {cat.icon || getCategoryEmoji(cat.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-heading font-bold text-gray-900 text-base md:text-lg">{cat.name}</h3>
                      {cat.description && (
                        <p className="text-gray-500 text-xs md:text-sm mt-0.5 line-clamp-1">{cat.description}</p>
                      )}
                      <p className="text-[10px] md:text-xs text-gray-400 mt-1.5 font-medium">
                        {count} produto{count !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 md:h-5 md:w-5 text-gray-300 group-hover:text-gray-600 group-hover:translate-x-1 transition-all shrink-0" />
                  </Link>
                </motion.div>
              );
            })}
          </div>

          {categories.length === 0 && (
            <div className="text-center py-24">
              <div className="w-20 h-20 rounded-full bg-orange-50 flex items-center justify-center mx-auto mb-4">
                <Package className="h-9 w-9 text-primary/30" />
              </div>
              <p className="text-gray-600 font-semibold text-lg">Nenhuma categoria disponível</p>
            </div>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={null}>
      <CategoriesContent />
    </Suspense>
  );
}
