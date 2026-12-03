'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import ProductCard from '@/components/store/ProductCard';
import ProductModal from '@/components/store/ProductModal';
import CartaoProduto from '@/components/catalogo/CartaoProduto';
import { useViewport } from '@/hooks/use-viewport';
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, Category, ProductFilter } from '@/lib/types';

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isMobile } = useViewport();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ['all-products'],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('*').eq('active', true);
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

  const { data: filters = [] } = useQuery<ProductFilter[]>({
    queryKey: ['product-filters'],
    queryFn: async () => {
      const { data, error } = await supabase.from('product_filters').select('*').eq('active', true);
      if (error) return [];
      return data as ProductFilter[];
    },
  });

  const activeCategory = useMemo(() => {
    const catParam = searchParams.get('categoria');
    if (!catParam || categories.length === 0) return null;
    const foundCat = categories.find((c) => c.slug === catParam || c.id === catParam);
    return foundCat ? foundCat.id : null;
  }, [searchParams, categories]);

  useEffect(() => {
    const busca = searchParams.get('busca') ?? searchParams.get('q');
    setTimeout(() => {
      setLocalSearchQuery(busca !== null ? busca : '');
    }, 0);
  }, [searchParams]);

  const searchQuery = localSearchQuery;

  const filteredProducts = useMemo(() => {
    let result = [...products];
    if (activeCategory) result = result.filter((p) => p.category_id === activeCategory);
    if (activeFilter) result = result.filter((p) => p.filters?.includes(activeFilter));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.material?.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'price_asc') result.sort((a, b) => (a.promo_price || a.price) - (b.promo_price || b.price));
    if (sortBy === 'price_desc') result.sort((a, b) => (b.promo_price || b.price) - (a.promo_price || a.price));
    if (sortBy === 'name') result.sort((a, b) => a.name?.localeCompare(b.name));
    if (sortBy === 'recent') {
      result.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    }
    return result;
  }, [products, activeCategory, activeFilter, searchQuery, sortBy]);

  const activeCategoryName = categories.find((c) => c.id === activeCategory)?.name;
  const hasFilters = activeCategory || activeFilter || searchQuery.trim();

  const clearFilters = () => {
    router.push('/produtos');
    setActiveFilter(null);
    setLocalSearchQuery('');
  };

  const handleCategoryClick = (catId: string | null) => {
    if (!catId) {
      router.push('/produtos');
    } else {
      const cat = categories.find((c) => c.id === catId);
      if (cat) {
        router.push(`/produtos?categoria=${cat.slug || cat.id}`);
      }
    }
  };

  if (isMobile) {
    return (
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="text-[20px] font-bold text-white leading-tight">
              {activeCategoryName || 'Catálogo 3D'}
            </h1>
            <p className="text-[11px] text-white/50">
              {filteredProducts.length} peça{filteredProducts.length !== 1 ? 's' : ''} disponíve{filteredProducts.length !== 1 ? 'is' : 'l'}
            </p>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[11px] font-medium text-[#ffad47] flex items-center gap-1"
            >
              <X className="h-3 w-3" /> Limpar
            </button>
          )}
        </div>

        {/* Search + Sort compact */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
            <input
              type="search"
              placeholder="Buscar peça..."
              value={localSearchQuery}
              onChange={(e) => setLocalSearchQuery(e.target.value)}
              className="w-full h-10 rounded-xl border border-white/10 bg-[#1f1f1f] pl-9 pr-3 text-[12.5px] text-white placeholder:text-white/30 focus:border-[#ffad47]/60 focus:outline-none"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Ordenar catálogo"
            className="h-10 rounded-xl border border-white/10 bg-[#1f1f1f] px-2.5 text-[12px] text-white focus:outline-none"
          >
            <option value="default">Padrão</option>
            <option value="recent">Novidades</option>
            <option value="price_asc">Menor preço</option>
            <option value="price_desc">Maior preço</option>
            <option value="name">A-Z</option>
          </select>
        </div>

        {/* Category quick pills */}
        {categories.length > 0 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleCategoryClick(null)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-medium border transition-colors ${
                !activeCategory
                  ? 'border-[#ffad47] bg-[#ffad47] text-[#0b0b0b]'
                  : 'border-white/10 bg-[#1f1f1f] text-white/75'
              }`}
            >
              Todas
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-medium border transition-colors ${
                  activeCategory === cat.id
                    ? 'border-[#ffad47] bg-[#ffad47] text-[#0b0b0b]'
                    : 'border-white/10 bg-[#1f1f1f] text-white/75'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Mobile 2-col catalog */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-2.5">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="rounded-xl border border-white/10 bg-[#1f1f1f] animate-pulse h-52" />
              ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5">
            {filteredProducts.map((product) => (
              <CartaoProduto
                key={product.id}
                product={product}
                categoryName={categories.find((c) => c.id === product.category_id)?.name}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#1f1f1f] py-12 text-center px-4">
            <Search className="h-8 w-8 mx-auto text-white/25 mb-2" />
            <p className="text-sm font-semibold text-white">Nenhum produto encontrado</p>
            <p className="text-xs text-white/50 mt-1">Tente outro termo ou solicite sob medida</p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 text-xs font-semibold text-[#ffad47]"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen">
      {/* Header - Desktop faithful */}
      <div className="bg-gradient-to-b from-orange-50 to-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10">
          <h1 className="text-2xl md:text-4xl font-heading font-bold text-gray-900">
            {activeCategoryName || 'Produtos'}
          </h1>
          <p className="text-gray-400 mt-1 text-xs md:text-sm">
            {filteredProducts.length} produto{filteredProducts.length !== 1 ? 's' : ''} encontrado
            {filteredProducts.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              placeholder="Buscar produtos..."
              value={localSearchQuery}
              onChange={(e) => setLocalSearchQuery(e.target.value)}
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen(!filtersOpen)}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 h-11 px-4 rounded-xl border text-sm font-medium transition-all ${
                filtersOpen ? 'bg-primary text-white border-primary' : 'bg-white border-gray-200 text-gray-600 hover:border-primary'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filtros</span>
              {hasFilters && <span className="w-2 h-2 rounded-full bg-current" />}
            </button>

            <div className="relative flex-1 sm:flex-none">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full h-11 pl-3 pr-8 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer hover:border-primary transition-all"
              >
                <option value="default">Ordenar</option>
                <option value="recent">Novidades</option>
                <option value="price_asc">Menor preço</option>
                <option value="price_desc">Maior preço</option>
                <option value="name">A-Z</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        <AnimatePresence>
          {filtersOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-6"
            >
              <div className="bg-orange-50 rounded-2xl p-5 border border-orange-100">
                <div className="mb-4">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Categorias</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCategoryClick(null)}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                        !activeCategory ? 'bg-primary text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:border-primary'
                      }`}
                    >
                      Todos
                    </button>
                    {categories.map((cat) => (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => handleCategoryClick(cat.id)}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                          activeCategory === cat.id ? 'bg-primary text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:border-primary'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {filters.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Tipo</p>
                    <div className="flex flex-wrap gap-2">
                      {filters.map((f) => (
                        <button
                          type="button"
                          key={f.id}
                          onClick={() => setActiveFilter(activeFilter === f.name ? null : f.name)}
                          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                            activeFilter === f.name ? 'bg-primary text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:border-primary'
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {hasFilters && (
                  <button type="button" onClick={clearFilters} className="mt-3 text-xs text-primary flex items-center gap-1 hover:underline">
                    <X className="h-3 w-3" /> Limpar filtros
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {Array(8)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="bg-white rounded-2xl overflow-hidden border border-gray-100 animate-pulse">
                  <div className="aspect-square bg-gray-100" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-gray-100 rounded-lg w-3/4" />
                    <div className="h-3 bg-gray-100 rounded-lg w-1/2" />
                  </div>
                </div>
              ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {filteredProducts.map((product, i) => (
              <motion.div
                key={product.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <ProductCard product={product} onClick={setSelectedProduct} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="text-center py-24">
            <div className="w-20 h-20 rounded-full bg-orange-50 flex items-center justify-center mx-auto mb-4">
              <Search className="h-9 w-9 text-primary/30" />
            </div>
            <p className="text-gray-600 font-semibold text-lg">Nenhum produto encontrado</p>
            <p className="text-gray-400 text-sm mt-1">Tente ajustar os filtros ou a busca</p>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="mt-4 text-primary font-semibold text-sm hover:underline">
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      <ProductModal product={selectedProduct} open={!!selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={null}>
      <StoreLayout>
        <ProductsContent />
      </StoreLayout>
    </Suspense>
  );
}
