'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Truck, Shield, Gift, Leaf, Target, Palette, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import ProductCard from '@/components/store/ProductCard';
import ProductModal from '@/components/store/ProductModal';
import { Product, Category, StoreSettings } from '@/lib/types';
import { BRAND_LOGO_URL, DEFAULT_SITE_SETTINGS } from '@/lib/constants';
import { buildWhatsAppLink } from '@/lib/whatsapp';

const perks = [
  { icon: Truck, title: 'Envio rápido', desc: 'Entregamos para todo o Brasil', color: 'text-blue-500', bg: 'bg-blue-50' },
  { icon: Shield, title: 'Compra segura', desc: 'Seus dados protegidos', color: 'text-purple-500', bg: 'bg-purple-50' },
  { icon: Leaf, title: 'Material Ecológico', desc: 'Feito com PLA biodegradável', color: 'text-green-500', bg: 'bg-green-50' },
  { icon: Gift, title: 'Brinde especial', desc: 'Presente nas compras acima de R$150', color: 'text-orange-500', bg: 'bg-orange-50' },
];

interface DesktopHomeProps {
  featuredProducts: Product[];
  allProducts: Product[];
  categories: Category[];
  settings?: StoreSettings | null;
}

export default function DesktopHome({
  featuredProducts,
  allProducts,
  categories,
  settings,
}: DesktopHomeProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const config = settings || DEFAULT_SITE_SETTINGS;
  const displayFeatured = featuredProducts.length > 0 ? featuredProducts : allProducts.slice(0, 4);
  const heroImage = config.desktop_hero_image_url || BRAND_LOGO_URL;
  const whatsappUrl = buildWhatsAppLink(
    config.whatsapp,
    'Olá! Gostaria de pedir uma peça personalizada na AM3D Impressões.'
  );

  return (
    <div className="bg-white">
      {/* Hero Banner - Faithful Desktop Design */}
      <section className="relative bg-gradient-to-br from-orange-50 via-white to-orange-50 overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-24 relative">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="flex-1 space-y-4 md:space-y-6 text-center md:text-left"
            >
              <span className="inline-block bg-primary/10 text-primary text-xs md:text-sm font-semibold px-4 py-2 rounded-full">
                🖨️ {config.desktop_badge_text || 'Impressão 3D Premium'}
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-6xl font-heading font-extrabold text-gray-900 leading-[1.1]">
                {config.desktop_hero_headline || 'Transforme suas'}
                <span className="block text-primary">{config.desktop_hero_highlight || 'ideias em 3D'}</span>
              </h1>
              <p className="text-gray-500 text-base md:text-lg max-w-md mx-auto md:mx-0 leading-relaxed">
                {config.desktop_hero_subheadline ||
                  'Peças personalizadas, chaveiros, decorações e articulados feitos com impressão 3D de alta precisão.'}
              </p>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <Link
                  href="/produtos"
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-heading font-semibold px-7 py-3.5 rounded-2xl transition-all shadow-lg shadow-primary/25 hover:shadow-primary/40 text-sm"
                >
                  Ver Produtos <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/orcamento"
                  className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-700 font-heading font-semibold px-7 py-3.5 rounded-2xl transition-all shadow-sm border border-gray-200 text-sm"
                >
                  Solicitar Orçamento
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex-1 flex justify-center"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl scale-125" />
                <div className="relative w-64 h-64 md:w-80 md:h-80 rounded-full bg-gradient-to-br from-orange-100 via-white to-orange-50 shadow-2xl shadow-primary/20 flex items-center justify-center border border-orange-100 overflow-hidden">
                  <Image
                    src={heroImage}
                    alt="AM3D Impressões"
                    fill
                    className="w-[85%] h-[85%] object-contain drop-shadow-xl"
                    referrerPolicy="no-referrer"
                    priority
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Perks Bar */}
      <section className="border-y border-gray-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {perks.map((perk, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i }}
                className="flex items-center gap-4"
              >
                <div className={`w-12 h-12 rounded-2xl ${perk.bg} flex items-center justify-center shrink-0 shadow-sm`}>
                  <perk.icon className={`h-6 w-6 ${perk.color}`} />
                </div>
                <div>
                  <p className="font-heading font-bold text-gray-800 text-sm md:text-base">{perk.title}</p>
                  <p className="text-gray-400 text-xs md:text-sm leading-tight">{perk.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-heading font-bold text-gray-900">Categorias</h2>
              <p className="text-gray-400 text-sm mt-1">Navegue por categoria</p>
            </div>
            <Link href="/categorias" className="text-primary text-sm font-semibold hover:underline flex items-center gap-1 group">
              Ver todas <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
            {categories.map((cat, i) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={`/produtos?categoria=${cat.slug || cat.id}`}
                  className="block bg-white border border-gray-100 rounded-2xl p-5 text-center hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary/10 transition-colors">
                    <span className="text-2xl">
                      {cat.icon ||
                        (cat.name.includes('Chav')
                          ? '🔑'
                          : cat.name.includes('Decor')
                            ? '🏠'
                            : cat.name.includes('Artic')
                              ? '🦎'
                              : cat.name.includes('Minia')
                                ? '🏰'
                                : '📦')}
                    </span>
                  </div>
                  <p className="font-heading font-semibold text-gray-800 text-sm group-hover:text-primary transition-colors">
                    {cat.name}
                  </p>
                  {cat.description && <p className="text-gray-400 text-xs mt-1 line-clamp-1">{cat.description}</p>}
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="bg-gray-50/60 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-heading font-bold text-gray-900">
                {featuredProducts.length > 0 ? '⭐ Em Destaque' : 'Nossos Produtos'}
              </h2>
              <p className="text-gray-400 text-sm mt-1">Os mais amados pelos clientes</p>
            </div>
            <Link href="/produtos" className="text-primary text-sm font-semibold hover:underline flex items-center gap-1 group">
              Ver todos <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {displayFeatured.slice(0, 8).map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <ProductCard product={product} onClick={setSelectedProduct} />
              </motion.div>
            ))}
          </div>

          {displayFeatured.length === 0 && (
            <div className="text-center py-20 text-gray-400">
              <p className="text-lg font-medium">Nenhum produto disponível</p>
              <p className="text-sm mt-1">Produtos em breve!</p>
            </div>
          )}
        </div>
      </section>

      {/* All products section */}
      {allProducts.length > 4 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-heading font-bold text-gray-900">Todos os Produtos</h2>
              <p className="text-gray-400 text-sm mt-1">{allProducts.length} produtos disponíveis</p>
            </div>
            <Link href="/produtos" className="text-primary text-sm font-semibold hover:underline flex items-center gap-1 group">
              Ver catálogo completo <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {allProducts.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <ProductCard product={product} onClick={setSelectedProduct} />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* PLA & 3D Printing Benefits */}
      <section className="py-16 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-heading font-bold text-gray-900 mb-4">
              Por que escolher nossos produtos em 3D?
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-sm md:text-base">
              Unimos tecnologia, personalização e sustentabilidade para criar peças incríveis que fazem a diferença no seu dia a dia.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-green-50/50 border border-green-100 p-6 rounded-2xl text-center hover:shadow-lg hover:shadow-green-500/10 transition-all">
              <div className="w-14 h-14 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Leaf className="h-7 w-7" />
              </div>
              <h3 className="font-heading font-bold text-gray-900 mb-2">Material Biodegradável</h3>
              <p className="text-sm text-gray-500">
                Nossas peças são feitas com PLA, um plástico ecológico derivado de fontes renováveis como milho e cana-de-açúcar.
              </p>
            </div>

            <div className="bg-blue-50/50 border border-blue-100 p-6 rounded-2xl text-center hover:shadow-lg hover:shadow-blue-500/10 transition-all">
              <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="h-7 w-7" />
              </div>
              <h3 className="font-heading font-bold text-gray-900 mb-2">Alta Precisão</h3>
              <p className="text-sm text-gray-500">
                A tecnologia de impressão 3D garante detalhes incríveis, texturas únicas e um acabamento premium em cada peça.
              </p>
            </div>

            <div className="bg-purple-50/50 border border-purple-100 p-6 rounded-2xl text-center hover:shadow-lg hover:shadow-purple-500/10 transition-all">
              <div className="w-14 h-14 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Palette className="h-7 w-7" />
              </div>
              <h3 className="font-heading font-bold text-gray-900 mb-2">100% Personalizável</h3>
              <p className="text-sm text-gray-500">
                Cores vibrantes, tamanhos variados e designs exclusivos feitos sob medida para o seu estilo ou negócio.
              </p>
            </div>

            <div className="bg-orange-50/50 border border-orange-100 p-6 rounded-2xl text-center hover:shadow-lg hover:shadow-orange-500/10 transition-all">
              <div className="w-14 h-14 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h3 className="font-heading font-bold text-gray-900 mb-2">Leveza e Durabilidade</h3>
              <p className="text-sm text-gray-500">
                O PLA oferece uma estrutura resistente e super leve, perfeita para decorações, chaveiros e uso diário.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-gradient-to-r from-primary to-orange-400 py-14">
        <div className="max-w-2xl mx-auto text-center px-4">
          <h2 className="text-2xl md:text-4xl font-heading font-bold text-white mb-4">
            Peça algo personalizado! 🎨
          </h2>
          <p className="text-white/90 mb-7 text-base">
            Tem uma ideia especial? Envie seu orçamento online ou fale direto conosco no WhatsApp.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/orcamento"
              className="inline-flex items-center gap-2 bg-white text-primary font-heading font-bold px-8 py-4 rounded-2xl text-base hover:bg-orange-50 transition-all shadow-lg"
            >
              📐 Orçamento Online
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gray-900 text-white font-heading font-bold px-8 py-4 rounded-2xl text-base hover:bg-gray-800 transition-all shadow-lg"
            >
              💬 Falar no WhatsApp
            </a>
          </div>
        </div>
      </section>

      <ProductModal product={selectedProduct} open={!!selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
}
