'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/admin/AdminLayout';
import { Category, Product, StoreSettings } from '@/lib/types';
import { DEFAULT_SITE_SETTINGS } from '@/lib/constants';
import MobileHome from '@/components/home/MobileHome';
import DesktopHome from '@/components/home/DesktopHome';
import { Switch } from '@/components/ui/switch';
import {
  Save,
  Loader2,
  Settings,
  Smartphone,
  Monitor,
  MapPin,
  Truck,
  Instagram,
  Facebook,
  QrCode,
  Zap,
  Percent,
  Clock,
  Upload,
  Eye,
  EyeOff,
  Palette,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';

const inputClass =
  'w-full h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all';
const labelClass = 'block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5';

type TabId = 'geral' | 'frete' | 'erp' | 'desktop' | 'mobile';

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState<TabId>('geral');
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<StoreSettings>>({ ...DEFAULT_SITE_SETTINGS });
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery<StoreSettings | null>({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('store_settings').select('*').maybeSingle();
      if (error) throw error;
      return data as StoreSettings | null;
    },
  });

  const { data: previewCategories = [] } = useQuery<Category[]>({
    queryKey: ['admin-preview-categories'],
    enabled: showPreview,
    queryFn: async () => {
      const { data } = await supabase
        .from('categories')
        .select('*')
        .eq('active', true)
        .order('order', { ascending: true });
      return (data || []) as Category[];
    },
  });

  const { data: previewProducts = [] } = useQuery<Product[]>({
    queryKey: ['admin-preview-products'],
    enabled: showPreview && previewMode === 'desktop',
    queryFn: async () => {
      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false })
        .limit(8);
      return (data || []) as Product[];
    },
  });

  const initialized = React.useRef(false);
  useEffect(() => {
    if (settings && !initialized.current) {
      const timer = setTimeout(() => {
        setForm({ ...DEFAULT_SITE_SETTINGS, ...settings });
        initialized.current = true;
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<StoreSettings>) => {
      const id = data.id && data.id !== 'undefined' ? data.id : '00000000-0000-0000-0000-000000000000';
      const { id: _id, created_at: _created, ...rest } = data as any;
      const { error } = await supabase.from('store_settings').upsert({ id, ...rest });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['store-settings'] });
      toast.success('Configurações salvas com sucesso!');
    },
    onError: (err: any) => {
      toast.error('Erro ao salvar: ' + err.message);
    },
  });

  const handleUploadAsset = async (
    field: 'desktop_hero_image_url' | 'mobile_hero_image_url' | 'mobile_banner_image_url',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'branding');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao enviar imagem');
      setForm((p) => ({ ...p, [field]: data.url }));
      toast.success('Imagem atualizada!');
    } catch (err: any) {
      toast.error(err.message || 'Erro no upload');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(form);
  };

  const previewSettings: StoreSettings = {
    ...DEFAULT_SITE_SETTINGS,
    ...form,
  } as StoreSettings;

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Configurações da Loja</h1>
            <p className="text-gray-400 text-sm mt-0.5">
              Personalize Desktop, Mobile, Frete, Pix e parâmetros do ERP em um só lugar
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold px-4 py-2.5 rounded-xl text-sm transition-all"
            >
              {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPreview ? 'Ocultar Prévia' : 'Pré-visualizar'}
            </button>
            <button
              onClick={handleSubmit}
              disabled={updateMutation.isPending}
              className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-all shadow-sm shadow-primary/25 disabled:opacity-50"
            >
              {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar Alterações
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'geral' as const, label: 'Geral & Contatos', icon: Settings },
            { id: 'frete' as const, label: 'Frete & Retirada', icon: Truck },
            { id: 'erp' as const, label: 'ERP, PIX & Cupons', icon: QrCode },
            { id: 'desktop' as const, label: 'Visual Desktop', icon: Monitor },
            { id: 'mobile' as const, label: 'Visual Mobile', icon: Smartphone },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'desktop') setPreviewMode('desktop');
                if (tab.id === 'mobile') setPreviewMode('mobile');
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-gray-900 text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className={`grid gap-6 ${showPreview ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1 max-w-4xl'}`}>
          {/* Settings Form Column */}
          <form onSubmit={handleSubmit} className={showPreview ? 'xl:col-span-7 space-y-6' : 'space-y-6'}>
            {activeTab === 'geral' && (
              <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                    <Settings className="h-5 w-5 text-primary" />
                  </div>
                  <h2 className="text-lg font-heading font-bold text-gray-900">Informações Gerais & Contatos</h2>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className={labelClass}>Nome da Loja</label>
                    <input
                      className={inputClass}
                      value={form.store_name || ''}
                      onChange={(e) => setForm((p) => ({ ...p, store_name: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>WhatsApp (código + DDD + número)</label>
                    <div className="relative">
                      <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        className={`${inputClass} pl-10`}
                        value={form.whatsapp || ''}
                        onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
                        placeholder="5511999999999"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>E-mail de Contato</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        className={`${inputClass} pl-10`}
                        value={form.contact_email || ''}
                        onChange={(e) => setForm((p) => ({ ...p, contact_email: e.target.value }))}
                        placeholder="contato@am3dimpressoes.com.br"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>@ do Instagram</label>
                    <input
                      className={inputClass}
                      value={form.instagram_handle || ''}
                      onChange={(e) => setForm((p) => ({ ...p, instagram_handle: e.target.value }))}
                      placeholder="@am3d.impressoes"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Instagram (URL)</label>
                    <div className="relative">
                      <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        className={`${inputClass} pl-10`}
                        value={form.instagram_url || ''}
                        onChange={(e) => setForm((p) => ({ ...p, instagram_url: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Facebook (URL)</label>
                    <div className="relative">
                      <Facebook className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        className={`${inputClass} pl-10`}
                        value={form.facebook_url || ''}
                        onChange={(e) => setForm((p) => ({ ...p, facebook_url: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Endereço / Localização</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        className={`${inputClass} pl-10`}
                        value={form.address || ''}
                        onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Mensagem de Atendimento</label>
                    <input
                      className={inputClass}
                      value={form.support_message || ''}
                      onChange={(e) => setForm((p) => ({ ...p, support_message: e.target.value }))}
                      placeholder="Atendimento rápido via WhatsApp de segunda a sábado."
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'frete' && (
              <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                    <Truck className="h-5 w-5 text-primary" />
                  </div>
                  <h2 className="text-lg font-heading font-bold text-gray-900">Frete & Retirada</h2>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className={labelClass}>Valor do Frete Fixo (R$)</label>
                    <input
                      className={inputClass}
                      type="number"
                      step="0.01"
                      value={form.shipping_cost ?? 0}
                      onChange={(e) => setForm((p) => ({ ...p, shipping_cost: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Frete Grátis a partir de (R$)</label>
                    <input
                      className={inputClass}
                      type="number"
                      step="0.01"
                      value={form.free_shipping_threshold ?? 0}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, free_shipping_threshold: parseFloat(e.target.value) || 0 }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>CEP de Origem</label>
                    <input
                      className={inputClass}
                      value={form.origin_zip || ''}
                      onChange={(e) => setForm((p) => ({ ...p, origin_zip: e.target.value }))}
                      placeholder="00000-000"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Dias Extras de Envio</label>
                    <input
                      className={inputClass}
                      type="number"
                      value={form.extra_shipping_days ?? 0}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, extra_shipping_days: parseInt(e.target.value, 10) || 0 }))
                      }
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Endereço para Retirada Local</label>
                    <input
                      className={inputClass}
                      value={form.pickup_address || ''}
                      onChange={(e) => setForm((p) => ({ ...p, pickup_address: e.target.value }))}
                      placeholder="Endereço completo ou bairro para retirada combinada"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <label className="flex items-center justify-between gap-2 text-xs font-bold text-gray-700">
                    <span>Retirada no Local</span>
                    <Switch
                      checked={form.pickup_enabled !== false}
                      onCheckedChange={(v) => setForm((p) => ({ ...p, pickup_enabled: v }))}
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-xs font-bold text-gray-700">
                    <span>Frete Fixo</span>
                    <Switch
                      checked={form.fixed_shipping_enabled !== false}
                      onCheckedChange={(v) => setForm((p) => ({ ...p, fixed_shipping_enabled: v }))}
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-xs font-bold text-gray-700">
                    <span>Frete a Combinar</span>
                    <Switch
                      checked={form.shipping_on_request_enabled !== false}
                      onCheckedChange={(v) => setForm((p) => ({ ...p, shipping_on_request_enabled: v }))}
                    />
                  </label>
                </div>
              </div>
            )}

            {activeTab === 'erp' && (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                      <Zap className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="text-lg font-heading font-bold text-gray-900">ERP & Impressão 3D</h2>
                  </div>
                  <div className="grid md:grid-cols-3 gap-5">
                    <div>
                      <label className={labelClass}>Custo kWh (R$)</label>
                      <div className="relative">
                        <Zap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          className={`${inputClass} pl-10`}
                          type="number"
                          step="0.01"
                          value={form.default_kwh_cost ?? 0}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, default_kwh_cost: parseFloat(e.target.value) || 0 }))
                          }
                        />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Margem Padrão (%)</label>
                      <div className="relative">
                        <Percent className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          className={`${inputClass} pl-10`}
                          type="number"
                          step="0.1"
                          value={form.default_profit_margin ?? 0}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, default_profit_margin: parseFloat(e.target.value) || 0 }))
                          }
                        />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Prazo Padrão (Dias)</label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          className={`${inputClass} pl-10`}
                          type="number"
                          value={form.default_production_deadline_days ?? 3}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              default_production_deadline_days: parseInt(e.target.value, 10) || 0,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                      <QrCode className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="text-lg font-heading font-bold text-gray-900">PIX, Cupom & Faixa Topo</h2>
                  </div>

                  <div className="grid md:grid-cols-2 gap-5">
                    <div className="md:col-span-2">
                      <label className={labelClass}>Chave Pix</label>
                      <input
                        className={inputClass}
                        value={form.pix_key || ''}
                        onChange={(e) => setForm((p) => ({ ...p, pix_key: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Nome do Recebedor</label>
                      <input
                        className={inputClass}
                        value={form.pix_receiver_name || ''}
                        onChange={(e) => setForm((p) => ({ ...p, pix_receiver_name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Cidade do Recebedor</label>
                      <input
                        className={inputClass}
                        value={form.pix_receiver_city || ''}
                        onChange={(e) => setForm((p) => ({ ...p, pix_receiver_city: e.target.value }))}
                      />
                    </div>

                    <div className="flex items-center justify-between bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
                      <span className="text-xs font-bold text-gray-700">Desconto PIX ativo</span>
                      <Switch
                        checked={Boolean(form.pix_discount_enabled)}
                        onCheckedChange={(v) => setForm((p) => ({ ...p, pix_discount_enabled: v }))}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Percentual Desconto PIX (%)</label>
                      <input
                        className={inputClass}
                        type="number"
                        step="0.5"
                        value={form.pix_discount_percent ?? 5}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, pix_discount_percent: parseFloat(e.target.value) || 0 }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
                      <span className="text-xs font-bold text-gray-700">Popup Cupom Boas-vindas</span>
                      <Switch
                        checked={Boolean(form.welcome_coupon_enabled)}
                        onCheckedChange={(v) => setForm((p) => ({ ...p, welcome_coupon_enabled: v }))}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Código Cupom</label>
                        <input
                          className={`${inputClass} uppercase`}
                          value={form.welcome_coupon_code || ''}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, welcome_coupon_code: e.target.value.toUpperCase() }))
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Desconto (%)</label>
                        <input
                          className={inputClass}
                          type="number"
                          value={form.welcome_coupon_discount ?? 10}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, welcome_coupon_discount: parseFloat(e.target.value) || 0 }))
                          }
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className={labelClass}>Texto da Faixa Promocional (Desktop)</label>
                      <input
                        className={inputClass}
                        value={form.banner_text || ''}
                        onChange={(e) => setForm((p) => ({ ...p, banner_text: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'desktop' && (
              <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                    <Monitor className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-heading font-bold text-gray-900">Visual Desktop</h2>
                    <p className="text-xs text-gray-400">Textos e imagem principal da loja em telas maiores</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className={labelClass}>Selo do Hero</label>
                    <input
                      className={inputClass}
                      value={form.desktop_badge_text || ''}
                      onChange={(e) => setForm((p) => ({ ...p, desktop_badge_text: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Título Principal</label>
                    <input
                      className={inputClass}
                      value={form.desktop_hero_headline || ''}
                      onChange={(e) => setForm((p) => ({ ...p, desktop_hero_headline: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Destaque Laranja</label>
                    <input
                      className={inputClass}
                      value={form.desktop_hero_highlight || ''}
                      onChange={(e) => setForm((p) => ({ ...p, desktop_hero_highlight: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Subtítulo do Hero</label>
                    <input
                      className={inputClass}
                      value={form.desktop_hero_subheadline || ''}
                      onChange={(e) => setForm((p) => ({ ...p, desktop_hero_subheadline: e.target.value }))}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className={labelClass}>Imagem Destaque Desktop</label>
                    <div className="flex items-center gap-2">
                      <input
                        className={`${inputClass} flex-1`}
                        value={form.desktop_hero_image_url || ''}
                        onChange={(e) => setForm((p) => ({ ...p, desktop_hero_image_url: e.target.value }))}
                      />
                      <label className="h-10 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadAsset('desktop_hero_image_url', e)}
                        />
                        {uploadingField === 'desktop_hero_image_url' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        Upload
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'mobile' && (
              <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                    <Palette className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-heading font-bold text-gray-900">Visual Mobile (App Escuro)</h2>
                    <p className="text-xs text-gray-400">
                      Cabeçalho centralizado, imagem 3D principal, banner de orçamento e paleta escura
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label className={labelClass}>Subtítulo BrandHeader</label>
                    <input
                      className={inputClass}
                      value={form.mobile_hero_subtitle || ''}
                      onChange={(e) => setForm((p) => ({ ...p, mobile_hero_subtitle: e.target.value }))}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className={labelClass}>Imagem Principal Mobile (BrandHeader)</label>
                    <div className="flex items-center gap-2">
                      <input
                        className={`${inputClass} flex-1`}
                        value={form.mobile_hero_image_url || ''}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_hero_image_url: e.target.value }))}
                      />
                      <label className="h-10 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadAsset('mobile_hero_image_url', e)}
                        />
                        {uploadingField === 'mobile_hero_image_url' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        Upload
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Título Banner Orçamento</label>
                    <input
                      className={inputClass}
                      value={form.mobile_banner_title || ''}
                      onChange={(e) => setForm((p) => ({ ...p, mobile_banner_title: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Destaque Banner Orçamento</label>
                    <input
                      className={inputClass}
                      value={form.mobile_banner_highlight || ''}
                      onChange={(e) => setForm((p) => ({ ...p, mobile_banner_highlight: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Descrição Banner Orçamento</label>
                    <input
                      className={inputClass}
                      value={form.mobile_banner_description || ''}
                      onChange={(e) => setForm((p) => ({ ...p, mobile_banner_description: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Imagem Banner Orçamento Mobile</label>
                    <div className="flex items-center gap-2">
                      <input
                        className={`${inputClass} flex-1`}
                        value={form.mobile_banner_image_url || ''}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_banner_image_url: e.target.value }))}
                      />
                      <label className="h-10 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadAsset('mobile_banner_image_url', e)}
                        />
                        {uploadingField === 'mobile_banner_image_url' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        Upload
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Cor Destaque Mobile</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.mobile_primary_color || '#ffad47'}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_primary_color: e.target.value }))}
                        className="h-10 w-12 rounded-xl border border-gray-200 cursor-pointer"
                      />
                      <input
                        className={`${inputClass} font-mono`}
                        value={form.mobile_primary_color || '#ffad47'}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_primary_color: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Fundo Principal Mobile</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.mobile_bg_color || '#121212'}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_bg_color: e.target.value }))}
                        className="h-10 w-12 rounded-xl border border-gray-200 cursor-pointer"
                      />
                      <input
                        className={`${inputClass} font-mono`}
                        value={form.mobile_bg_color || '#121212'}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_bg_color: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Cor dos Cards Mobile</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.mobile_card_color || '#1f1f1f'}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_card_color: e.target.value }))}
                        className="h-10 w-12 rounded-xl border border-gray-200 cursor-pointer"
                      />
                      <input
                        className={`${inputClass} font-mono`}
                        value={form.mobile_card_color || '#1f1f1f'}
                        onChange={(e) => setForm((p) => ({ ...p, mobile_card_color: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </form>

          {/* Live Preview Column */}
          {showPreview && (
            <div className="xl:col-span-5 space-y-3">
              <div className="bg-white rounded-3xl border border-gray-100 p-4 sticky top-4">
                <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-100">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Prévia em Tempo Real
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                        previewMode === 'mobile'
                          ? 'bg-gray-900 text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" /> Mobile (390px)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                        previewMode === 'desktop'
                          ? 'bg-gray-900 text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" /> Desktop
                    </button>
                  </div>
                </div>

                {previewMode === 'mobile' ? (
                  <div className="mx-auto w-[340px] max-w-full rounded-[2rem] border-4 border-gray-800 overflow-hidden shadow-2xl">
                    <div
                      className="am3d-mobile-theme p-3.5 max-h-[640px] overflow-y-auto no-scrollbar pointer-events-none select-none"
                      style={{
                        backgroundColor: previewSettings.mobile_bg_color || '#121212',
                      }}
                    >
                      <MobileHome categories={previewCategories} settings={previewSettings} />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-gray-200 overflow-hidden max-h-[640px] overflow-y-auto bg-white">
                    <div className="origin-top-left scale-[0.42] w-[238%] pointer-events-none select-none">
                      <DesktopHome
                        featuredProducts={previewProducts.filter((p) => p.featured)}
                        allProducts={previewProducts}
                        categories={previewCategories}
                        settings={previewSettings}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
