'use client';

import React from 'react';
import DesktopHeader from '@/components/layout/DesktopHeader';
import { Category } from '@/lib/types';

export default function Navbar({
  onCartOpen,
  categories = [],
}: {
  onCartOpen: () => void;
  categories: Category[];
}) {
  return <DesktopHeader onCartOpen={onCartOpen} categories={categories} />;
}
