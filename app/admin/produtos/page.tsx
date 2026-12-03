'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/admin/AdminLayout';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  Upload,
  Search,
  Star,
  Layers,
  Lock,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Product, Category, ProductFilter, ProductVariation, ProductSizeOption } from '@/lib/types';
import DeleteConfirmDialog from '@/components/admin/DeleteConfirmDialog';

type AdminProductForm = Partial<Product> & {
  internal_cost?: number | string | null;
};

function Field({
  label,
  children,
  description,
}: {
  label: string;
  children: React.ReactNode;
  description?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</label>
        {description && <span className="text-[10px] text-gray-400">{description}</span>}
      </div>
      {children}
    </div>
  );
}

const inputClass =
  'w-full h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all';

const EMPTY_FORM: AdminProductForm = {
  name: '',
  sku: '',
  description: '',
  full_description: '',
  material: 'PLA',
  dimensions: '',
  weight: '',
  production_deadline: '',
  price: 0,
  discount_price: undefined,
  promo_price: undefined,
  previous_price: undefined,
  on_request: false,
  image_url: '',
  extra_images: [],
  category_id: '',
  featured: false,
  active: true,
  filters: [],
  variations: [],
  main_variation_name: '',
  colors: [],
  sizes: [],
  materials: [],
  accepts_customization: false,
  customization_instructions: '',
  in_stock: false,
  stock_quantity: null,
  made_to_order: true,
  out_of_stock: false,
  is_new: false,
  is_promo: false,
  order: 0,
  internal_cost: '',
};

export default function AdminProducts() {
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [editing, setEditing] = useState<(Product & { internal_cost?: number | null }) | null>(null);
  const [form, setForm] = useState<AdminProductForm>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [uploadingExtra, setUploadingExtra] = useState(false);
  const [uploadingVar, setUploadingVar] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  // Quick chip inputs
  const [newColor, setNewColor] = useState('');
  const [newMaterial, setNewMaterial] = useState('');
  const [newSizeName, setNewSizeName] = useState('');
  const [newSizeExtra, setNewSizeExtra] = useState('');

  const queryClient = useQueryClient();
  const inv = (keys: string[]) => keys.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));

  const { data: products, isLoading, isError, error } = useQuery<
    (Product & { internal_cost?: number | null })[]
  >({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const res = await fetch('/api/admin/products');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao carregar produtos');
      return data.products || [];
    },
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('order');
      if (error) throw error;
      return data as Category[];
    },
  });

  const { data: productFilters = [] } = useQuery<ProductFilter[]>({
    queryKey: ['admin-filters'],
    queryFn: async () => {
      const { data, error } = await supabase.from('product_filters').select('*').eq('active', true);
      if (error) throw error;
      return data as ProductFilter[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: AdminProductForm & { id?: string }) => {
      const method = payload.id ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/products', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar produto');
      return data.product;
    },
    onSuccess: () => {
      inv(['admin-products', 'products-featured', 'products-all', 'all-products']);
      toast.success(editing ? 'Produto atualizado!' : 'Produto criado!');
      closeModal();
    },
    onError: (err: any) => toast.error(err.message || 'Erro ao salvar produto'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao excluir produto');
    },
    onSuccess: () => {
      inv(['admin-products', 'products-featured', 'products-all', 'all-products']);
      toast.success('Produto excluído');
      setDeleteDialogOpen(false);
      setProductToDelete(null);
    },
    onError: (err: any) => toast.error(err.message || 'Erro ao excluir'),
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (p: Product & { internal_cost?: number | null }) => {
    setEditing(p);
    setForm({
      ...EMPTY_FORM,
      ...p,
      extra_images: p.extra_images || [],
      variations: p.variations || [],
      colors: p.colors || [],
      sizes: p.sizes || [],
      materials: p.materials || [],
      filters: p.filters || [],
      main_variation_name: p.main_variation_name || '',
      internal_cost: p.internal_cost ?? '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const handleSubmit = () => {
    if (!form.name?.trim()) {
      toast.error('Nome do produto é obrigatório.');
      return;
    }
    if (!form.on_request && (form.price === undefined || Number(form.price) < 0)) {
      toast.error('Informe um preço válido.');
      return;
    }
    const payload = editing ? { ...form, id: editing.id } : form;
    saveMutation.mutate(payload);
  };

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    variationIndex?: number,
    isExtra?: boolean
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (variationIndex !== undefined) {
      setUploadingVar(variationIndex);
    } else if (isExtra) {
      setUploadingExtra(true);
    } else {
      setUploading(true);
    }

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'products');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro no upload');

      if (variationIndex !== undefined) {
        const newVariations = [...(form.variations || [])];
        newVariations[variationIndex] = { ...newVariations[variationIndex], image_url: data.url };
        setForm((prev) => ({ ...prev, variations: newVariations }));
      } else if (isExtra) {
        setForm((prev) => ({ ...prev, extra_images: [...(prev.extra_images || []), data.url] }));
      } else {
        setForm((prev) => ({ ...prev, image_url: data.url }));
      }
      toast.success('Imagem enviada!');
    } catch (err: any) {
      toast.error(`Erro ao enviar imagem: ${err.message || 'Erro desconhecido'}`);
    } finally {
      setUploading(false);
      setUploadingExtra(false);
      setUploadingVar(null);
    }
  };

  const addChip = (field: 'colors' | 'materials', value: string, clearFn: (v: string) => void) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setForm((prev) => {
      const current = (prev[field] || []) as string[];
      if (current.includes(trimmed)) return prev;
      return { ...prev, [field]: [...current, trimmed] };
    });
    clearFn('');
  };

  const removeChip = (field: 'colors' | 'materials', idx: number) => {
    setForm((prev) => ({
      ...prev,
      [field]: ((prev[field] || []) as string[]).filter((_, i) => i !== idx),
    }));
  };

  const addSizeOption = () => {
    const nome = newSizeName.trim();
    if (!nome) return;
    const adicional = parseFloat(newSizeExtra) || 0;
    setForm((prev) => ({
      ...prev,
      sizes: [...((prev.sizes || []) as ProductSizeOption[]), { nome, adicional }],
    }));
    setNewSizeName('');
    setNewSizeExtra('');
  };

  const removeSizeOption = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      sizes: ((prev.sizes || []) as ProductSizeOption[]).filter((_, i) => i !== idx),
    }));
  };

  const addVariation = () => {
    setForm((prev) => ({
      ...prev,
      variations: [
        ...(prev.variations || []),
        { id: Math.random().toString(36).substring(2, 9), name: '', active: true },
      ],
    }));
  };

  const removeVariation = (index: number) => {
    setForm((prev) => ({
      ...prev,
      variations: prev.variations?.filter((_, i) => i !== index),
    }));
  };

  const updateVariation = (index: number, data: Partial<ProductVariation>) => {
    setForm((prev) => {
      const next = [...(prev.variations || [])];
      next[index] = { ...next[index], ...data };
      return { ...prev, variations: next };
    });
  };

  const toggleFilter = (name: string) =>
    setForm((prev) => ({
      ...prev,
      filters: prev.filters?.includes(name)
        ? prev.filters.filter((f) => f !== name)
        : [...(prev.filters || []), name],
    }));

  const filtered = (products || []).filter(
    (p) => !search || p.name?.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Produtos</h1>
            <p className="text-gray-400 text-sm mt-0.5">{(products || []).length} produto(s) cadastrado(s)</p>
          </div>
          <button
            onClick={openNew}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-all shadow-sm shadow-primary/25"
          >
            <Plus className="h-4 w-4" /> Novo Produto
          </button>
        </div>

        <div className="relative max-w-sm mb-5">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            placeholder="Buscar produto ou SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
          />
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {isLoading ? (
            <div className="divide-y divide-gray-50">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse">
                  <div className="h-12 w-12 rounded-xl bg-gray-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-100 rounded w-1/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="text-center py-16 text-red-500">
              <p className="font-medium">Erro ao carregar produtos</p>
              <p className="text-xs mt-1">{(error as any)?.message}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Package className="h-12 w-12 mx-auto mb-3 text-gray-200" />
              <p className="font-medium">Nenhum produto encontrado</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filtered.map((p) => (
                <div key={p.id} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="h-12 w-12 rounded-xl bg-gray-100 overflow-hidden shrink-0 relative">
                    {p.image_url ? (
                      <Image
                        src={p.image_url}
                        alt={p.name}
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-gray-300">
                        <Package className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900 truncate text-sm">{p.name}</p>
                      {p.featured && <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400 shrink-0" />}
                      {(p.variations || []).length > 0 && <Layers className="h-3.5 w-3.5 text-primary shrink-0" />}
                      {p.on_request && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-50 text-orange-600">
                          Sob consulta
                        </span>
                      )}
                      {p.out_of_stock && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-50 text-red-600">
                          Esgotado
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-xs text-gray-400">
                      <span className="text-primary font-bold text-sm">
                        {p.on_request
                          ? 'Sob consulta'
                          : `R$ ${(p.promo_price || p.discount_price || p.price || 0).toFixed(2).replace('.', ',')}`}
                      </span>
                      {p.internal_cost !== null && p.internal_cost !== undefined && (
                        <span className="inline-flex items-center gap-1 text-gray-500">
                          <Lock className="h-3 w-3" /> Custo: R$ {Number(p.internal_cost).toFixed(2).replace('.', ',')}
                        </span>
                      )}
                      {p.category_id && <span>{categories.find((c) => c.id === p.category_id)?.name}</span>}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-medium shrink-0 ${
                      p.active ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'
                    }`}
                  >
                    {p.active ? 'Ativo' : 'Inativo'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-2 rounded-xl text-gray-400 hover:text-primary hover:bg-orange-50 transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        setProductToDelete(p.id);
                        setDeleteDialogOpen(true);
                      }}
                      className="p-2 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-3xl bg-white border-0 rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            <DialogHeader className="pb-2">
              <DialogTitle className="font-heading text-xl">
                {editing ? 'Editar Produto' : 'Novo Produto'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              {/* Row 1: Basic Info + Media */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <Field label="Nome *">
                        <input
                          className={inputClass}
                          value={form.name || ''}
                          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder="Ex: Dragão Articulado"
                        />
                      </Field>
                    </div>
                    <Field label="SKU">
                      <input
                        className={inputClass}
                        value={form.sku || ''}
                        onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                        placeholder="AM3D-01"
                      />
                    </Field>
                  </div>

                  <Field label="Resumo curto">
                    <textarea
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none h-20"
                      value={form.description || ''}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Resumo exibido nos cards..."
                    />
                  </Field>

                  <Field label="Descrição Completa">
                    <textarea
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none h-24"
                      value={form.full_description || ''}
                      onChange={(e) => setForm((p) => ({ ...p, full_description: e.target.value }))}
                      placeholder="Detalhes completos do produto..."
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Preço Base (R$) *">
                      <input
                        className={inputClass}
                        type="number"
                        step="0.01"
                        value={form.price ?? 0}
                        onChange={(e) => setForm((p) => ({ ...p, price: parseFloat(e.target.value) || 0 }))}
                      />
                    </Field>
                    <Field label="Preço Promocional (R$)">
                      <input
                        className={inputClass}
                        type="number"
                        step="0.01"
                        value={form.promo_price ?? form.discount_price ?? ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setForm((p) => ({
                            ...p,
                            promo_price: Number.isNaN(val) ? undefined : val,
                            discount_price: Number.isNaN(val) ? undefined : val,
                          }));
                        }}
                        placeholder="Opcional"
                      />
                    </Field>
                    <Field label="Preço Anterior (De R$)">
                      <input
                        className={inputClass}
                        type="number"
                        step="0.01"
                        value={form.previous_price ?? ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setForm((p) => ({ ...p, previous_price: Number.isNaN(val) ? undefined : val }));
                        }}
                        placeholder="Opcional"
                      />
                    </Field>
                    <Field label="Custo Interno (Admin)" description="Nunca exibido na loja">
                      <input
                        className={`${inputClass} bg-amber-50/40 border-amber-200`}
                        type="number"
                        step="0.01"
                        value={form.internal_cost ?? ''}
                        onChange={(e) => setForm((p) => ({ ...p, internal_cost: e.target.value }))}
                        placeholder="Ex: 12.50"
                      />
                    </Field>
                  </div>

                  <Field label="Categoria">
                    <Select
                      value={form.category_id || ''}
                      onValueChange={(v) => setForm((p) => ({ ...p, category_id: v }))}
                    >
                      <SelectTrigger className="h-10 rounded-xl border-gray-200">
                        <SelectValue placeholder="Selecionar categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="space-y-4">
                  <Field label="Imagem Principal">
                    <div className="space-y-2">
                      <input
                        className={inputClass}
                        placeholder="URL da imagem"
                        value={form.image_url || ''}
                        onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                      />
                      <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium">
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e)} />
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? 'Enviando...' : 'Enviar imagem do computador'}
                      </label>
                      {form.image_url && (
                        <div className="relative h-28 w-full rounded-2xl border border-gray-100 overflow-hidden bg-gray-50">
                          <Image
                            src={form.image_url}
                            alt="Preview"
                            fill
                            className="object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  </Field>

                  <Field label="Imagens Extras">
                    <div className="grid grid-cols-4 gap-2">
                      {(form.extra_images || []).map((img, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-square rounded-xl border border-gray-100 overflow-hidden bg-gray-50 group"
                        >
                          <Image
                            src={img}
                            alt={`Extra ${idx}`}
                            fill
                            className="object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                extra_images: prev.extra_images?.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute top-1 right-1 h-5 w-5 bg-white/90 rounded-full flex items-center justify-center text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      ))}
                      {(form.extra_images || []).length < 8 && (
                        <label className="aspect-square rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-primary hover:text-primary transition-all cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUpload(e, undefined, true)}
                          />
                          <Plus className="h-5 w-5 mb-1" />
                          <span className="text-[10px] font-medium">{uploadingExtra ? '...' : 'Add'}</span>
                        </label>
                      )}
                    </div>
                  </Field>

                  {/* Tech Specs */}
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Material Padrão">
                      <input
                        className={inputClass}
                        value={form.material || ''}
                        onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))}
                        placeholder="PLA Biodegradável"
                      />
                    </Field>
                    <Field label="Prazo Produção">
                      <input
                        className={inputClass}
                        value={form.production_deadline || ''}
                        onChange={(e) => setForm((p) => ({ ...p, production_deadline: e.target.value }))}
                        placeholder="3 dias úteis"
                      />
                    </Field>
                    <Field label="Dimensões">
                      <input
                        className={inputClass}
                        value={form.dimensions || ''}
                        onChange={(e) => setForm((p) => ({ ...p, dimensions: e.target.value }))}
                        placeholder="15 x 10 x 8 cm"
                      />
                    </Field>
                    <Field label="Peso">
                      <input
                        className={inputClass}
                        value={form.weight || ''}
                        onChange={(e) => setForm((p) => ({ ...p, weight: e.target.value }))}
                        placeholder="120g"
                      />
                    </Field>
                  </div>

                  {/* Flags & Stock */}
                  <div className="grid grid-cols-2 gap-2.5 bg-gray-50 p-3.5 rounded-2xl border border-gray-100 text-xs">
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Ativo</span>
                      <Switch checked={form.active !== false} onCheckedChange={(v) => setForm((p) => ({ ...p, active: v }))} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Destaque</span>
                      <Switch checked={Boolean(form.featured)} onCheckedChange={(v) => setForm((p) => ({ ...p, featured: v }))} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Sob Consulta</span>
                      <Switch checked={Boolean(form.on_request)} onCheckedChange={(v) => setForm((p) => ({ ...p, on_request: v }))} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Pronta Entrega</span>
                      <Switch checked={Boolean(form.in_stock)} onCheckedChange={(v) => setForm((p) => ({ ...p, in_stock: v }))} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Sob Encomenda</span>
                      <Switch checked={form.made_to_order !== false} onCheckedChange={(v) => setForm((p) => ({ ...p, made_to_order: v }))} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Esgotado</span>
                      <Switch checked={Boolean(form.out_of_stock)} onCheckedChange={(v) => setForm((p) => ({ ...p, out_of_stock: v }))} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Novidade</span>
                      <Switch checked={Boolean(form.is_new)} onCheckedChange={(v) => setForm((p) => ({ ...p, is_new: v }))} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700">Selo Promo</span>
                      <Switch checked={Boolean(form.is_promo)} onCheckedChange={(v) => setForm((p) => ({ ...p, is_promo: v }))} />
                    </label>
                    <div className="col-span-2 grid grid-cols-2 gap-2 pt-1">
                      <Field label="Qtd Estoque">
                        <input
                          type="number"
                          className={inputClass}
                          value={form.stock_quantity ?? ''}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              stock_quantity: e.target.value === '' ? null : parseInt(e.target.value, 10) || 0,
                            }))
                          }
                          placeholder="Ilimitado"
                        />
                      </Field>
                      <Field label="Ordem Exibição">
                        <input
                          type="number"
                          className={inputClass}
                          value={form.order ?? 0}
                          onChange={(e) => setForm((p) => ({ ...p, order: parseInt(e.target.value, 10) || 0 }))}
                        />
                      </Field>
                    </div>
                  </div>
                </div>
              </div>

              {/* Colors, Sizes, Materials & Customization */}
              <div className="pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Cores Disponíveis">
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        className={inputClass}
                        value={newColor}
                        onChange={(e) => setNewColor(e.target.value)}
                        placeholder="Ex: Preto, Laranja, Branco"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addChip('colors', newColor, setNewColor);
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => addChip('colors', newColor, setNewColor)}
                        className="px-3 h-10 rounded-xl bg-gray-900 text-white text-xs font-bold shrink-0"
                      >
                        Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(form.colors || []).map((c, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 text-xs font-medium text-gray-700"
                        >
                          {c}
                          <button type="button" onClick={() => removeChip('colors', idx)} className="text-gray-400 hover:text-red-500">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </Field>

                <Field label="Opções de Materiais">
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        className={inputClass}
                        value={newMaterial}
                        onChange={(e) => setNewMaterial(e.target.value)}
                        placeholder="Ex: PLA, PETG, Resina"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addChip('materials', newMaterial, setNewMaterial);
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => addChip('materials', newMaterial, setNewMaterial)}
                        className="px-3 h-10 rounded-xl bg-gray-900 text-white text-xs font-bold shrink-0"
                      >
                        Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(form.materials || []).map((m, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 text-xs font-medium text-gray-700"
                        >
                          {m}
                          <button type="button" onClick={() => removeChip('materials', idx)} className="text-gray-400 hover:text-red-500">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </Field>

                <Field label="Tamanhos (com acréscimo R$)">
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        className={inputClass}
                        value={newSizeName}
                        onChange={(e) => setNewSizeName(e.target.value)}
                        placeholder="Ex: 15cm"
                      />
                      <input
                        className={`${inputClass} w-28`}
                        type="number"
                        step="0.01"
                        value={newSizeExtra}
                        onChange={(e) => setNewSizeExtra(e.target.value)}
                        placeholder="+ R$ 0"
                      />
                      <button
                        type="button"
                        onClick={addSizeOption}
                        className="px-3 h-10 rounded-xl bg-gray-900 text-white text-xs font-bold shrink-0"
                      >
                        Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(form.sizes || []).map((s, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 text-xs font-medium text-orange-700"
                        >
                          {s.nome} {s.adicional > 0 ? `(+R$ ${s.adicional.toFixed(2)})` : ''}
                          <button type="button" onClick={() => removeSizeOption(idx)} className="text-orange-400 hover:text-red-500">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </Field>

                <div className="space-y-2 bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-700 uppercase">Aceita Personalização?</span>
                    <Switch
                      checked={Boolean(form.accepts_customization)}
                      onCheckedChange={(v) => setForm((p) => ({ ...p, accepts_customization: v }))}
                    />
                  </div>
                  {form.accepts_customization && (
                    <input
                      className={inputClass}
                      value={form.customization_instructions || ''}
                      onChange={(e) => setForm((p) => ({ ...p, customization_instructions: e.target.value }))}
                      placeholder="Instruções: Ex: Informe nome e fonte desejada"
                    />
                  )}
                </div>
              </div>

              {productFilters.length > 0 && (
                <Field label="Filtros do Catálogo">
                  <div className="flex flex-wrap gap-2">
                    {productFilters.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => toggleFilter(f.name)}
                        className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                          form.filters?.includes(f.name)
                            ? 'bg-primary text-white'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              {/* Variations Section */}
              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Variações com Foto</h3>
                    <p className="text-xs text-gray-400">Modelos ou cores com imagem e preço próprios</p>
                  </div>
                  <button
                    type="button"
                    onClick={addVariation}
                    className="flex items-center gap-1.5 bg-gray-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-gray-800 transition-all"
                  >
                    <Plus className="h-3.5 w-3.5" /> Adicionar Variação
                  </button>
                </div>

                <div className="mb-4 bg-primary/5 p-3.5 rounded-2xl border border-primary/10">
                  <Field
                    label="Nome da Opção Principal"
                    description="Nome da opção para a foto principal (Ex: Padrão)"
                  >
                    <input
                      className={inputClass}
                      value={form.main_variation_name || ''}
                      onChange={(e) => setForm((p) => ({ ...p, main_variation_name: e.target.value }))}
                      placeholder="Ex: Vermelho, Padrão..."
                    />
                  </Field>
                </div>

                <div className="space-y-3">
                  {(form.variations || []).map((v, idx) => (
                    <div key={v.id} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 relative group">
                      <button
                        type="button"
                        onClick={() => removeVariation(idx)}
                        className="absolute -top-2 -right-2 h-6 w-6 bg-white border border-gray-200 rounded-full flex items-center justify-center text-red-500 shadow-sm hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                        <div className="sm:col-span-3 flex items-center gap-2">
                          <div className="relative h-12 w-12 rounded-xl border border-gray-200 bg-white overflow-hidden shrink-0">
                            {v.image_url ? (
                              <Image src={v.image_url} alt={v.name} fill className="object-contain" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center text-gray-300">
                                <Upload className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <label className="text-[11px] font-semibold text-primary cursor-pointer hover:underline">
                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e, idx)} />
                            {uploadingVar === idx ? '...' : 'Foto'}
                          </label>
                        </div>
                        <div className="sm:col-span-4">
                          <input
                            className={inputClass}
                            value={v.name}
                            onChange={(e) => updateVariation(idx, { name: e.target.value })}
                            placeholder="Nome da variação"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            className={inputClass}
                            type="number"
                            step="0.01"
                            value={v.price_override || ''}
                            onChange={(e) =>
                              updateVariation(idx, { price_override: parseFloat(e.target.value) || undefined })
                            }
                            placeholder="Preço R$"
                          />
                        </div>
                        <div className="sm:col-span-2 flex justify-end">
                          <Switch checked={v.active} onCheckedChange={(val) => updateVariation(idx, { active: val })} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="pt-6 border-t border-gray-100 mt-6">
              <button
                onClick={closeModal}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmit}
                disabled={saveMutation.isPending}
                className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-all shadow-sm disabled:opacity-50"
              >
                {editing ? 'Salvar alterações' : 'Criar produto'}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DeleteConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={() => productToDelete && deleteMutation.mutate(productToDelete)}
          loading={deleteMutation.isPending}
        />
      </div>
    </AdminLayout>
  );
}
