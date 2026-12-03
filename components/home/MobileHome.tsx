'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Category, StoreSettings } from '@/lib/types';
import { DEFAULT_SITE_SETTINGS } from '@/lib/constants';
import BrandHeader from './mobile/BrandHeader';
import QuickLinks from './mobile/QuickLinks';
import CategoriasDestaque from './mobile/CategoriasDestaque';
import BannerOrcamento from './mobile/BannerOrcamento';

interface MobileHomeProps {
  categories: Category[];
  settings?: StoreSettings | null;
}

const FALLBACK_CATEGORIES: Category[] = [
  { id: 'chaveiros', name: 'Chaveiros', slug: 'chaveiros', description: 'Personalizados', order: 1, active: true },
  { id: 'decoracoes', name: 'Decorações', slug: 'decoracoes', description: 'Vasos e peças', order: 2, active: true },
  { id: 'articulados', name: 'Articulados', slug: 'articulados', description: 'Criaturas 3D', order: 3, active: true },
];

export default function MobileHome({ categories, settings }: MobileHomeProps) {
  const resolvedConfig = settings || DEFAULT_SITE_SETTINGS;
  const displayCategories = categories.length > 0 ? categories : FALLBACK_CATEGORIES;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-3.5"
    >
      <BrandHeader config={resolvedConfig} />
      <QuickLinks config={resolvedConfig} />
      <CategoriasDestaque
        categories={displayCategories}
        accentColor={resolvedConfig.mobile_primary_color || '#ffad47'}
      />
      <BannerOrcamento config={resolvedConfig} />
    </motion.div>
  );
}
