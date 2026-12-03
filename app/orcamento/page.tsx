'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import { useViewport } from '@/hooks/use-viewport';
import { DEFAULT_SITE_SETTINGS, STORE_SETTINGS_PUBLIC_COLUMNS } from '@/lib/constants';
import { buildWhatsAppLink } from '@/lib/whatsapp';
import { Category, StoreSettings } from '@/lib/types';
import { Check, ChevronRight, Loader2, Paperclip, MessageCircle, FileText } from 'lucide-react';
import { toast } from 'sonner';

function OrcamentoContent() {
  const searchParams = useSearchParams();
  const produtoParam = searchParams.get('produto') || '';
  const { isMobile } = useViewport();

  const [form, setForm] = useState({
    name: '',
    whatsapp: '',
    email: '',
    category_slug: '',
    quantity: '1',
    deadline: '',
    description: produtoParam ? `Gostaria de um orçamento para a peça "${produtoParam}".` : '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('whatsapp', form.whatsapp);
      if (form.email) fd.append('email', form.email);
      if (form.category_slug) fd.append('category_slug', form.category_slug);
      fd.append('quantity', form.quantity || '1');
      if (form.deadline) fd.append('deadline', form.deadline);
      fd.append('description', form.description);
      if (file) fd.append('file', file);

      const res = await fetch('/api/quotes', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erro ao enviar orçamento.');
        return;
      }

      setSubmittedRef(json.referenceCode || 'Enviado');
      toast.success('Orçamento enviado com sucesso!');
    } catch {
      toast.error('Erro de conexão ao enviar orçamento.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = buildWhatsAppLink(
    settings?.whatsapp,
    `Olá! Acabei de enviar o orçamento ${submittedRef || ''} pelo site da AM3D.`
  );

  const dark = isMobile;
  const inputCls = dark
    ? 'w-full rounded-xl border border-white/10 bg-[#161616] px-3.5 py-2.5 text-[13px] text-white placeholder:text-white/25 focus:border-[#ffad47]/60 focus:outline-none'
    : 'w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';
  const labelCls = dark
    ? 'mb-1 block text-[10.5px] font-medium uppercase tracking-[0.1em] text-white/50'
    : 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500';

  return (
    <div className={dark ? 'space-y-4' : 'min-h-screen bg-gray-50/60 pb-20'}>
      {!dark && (
        <div className="bg-gradient-to-b from-orange-50 to-white border-b border-gray-100">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider mb-2">
              <FileText className="h-3.5 w-3.5" /> Orçamento Sob Medida
            </span>
            <h1 className="text-3xl md:text-4xl font-heading font-bold text-gray-900">
              Solicitar Orçamento 3D
            </h1>
            <p className="text-gray-500 mt-1.5 text-sm">
              Envie seu arquivo STL, OBJ, 3MF, PDF ou foto de referência e retornamos com prazo e valor pelo WhatsApp.
            </p>
          </div>
        </div>
      )}

      {dark && (
        <div>
          <h1 className="text-[20px] font-bold text-white">Orçamento Rápido</h1>
          <p className="mt-1 text-[12px] text-white/60">
            Envie seu arquivo ou descreva a peça e retornamos pelo WhatsApp.
          </p>
        </div>
      )}

      <div className={dark ? '' : 'max-w-3xl mx-auto px-4 sm:px-6 py-8'}>
        {submittedRef ? (
          <div
            className={
              dark
                ? 'rounded-2xl border border-white/10 bg-[#1f1f1f] p-6 text-center'
                : 'rounded-3xl border border-gray-100 bg-white p-8 md:p-10 text-center shadow-sm'
            }
          >
            <span
              className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                dark ? 'bg-[#ffad47]/15' : 'bg-orange-50'
              }`}
            >
              <Check className={`h-6 w-6 ${dark ? 'text-[#ffad47]' : 'text-primary'}`} />
            </span>
            <h2 className={`mt-4 text-lg font-bold ${dark ? 'text-white' : 'text-gray-900'}`}>
              Orçamento {submittedRef} recebido!
            </h2>
            <p className={`mx-auto mt-1.5 max-w-sm text-xs leading-relaxed ${dark ? 'text-white/60' : 'text-gray-500'}`}>
              Recebemos sua solicitação. Nossa equipe vai analisar as medidas e retornar pelo WhatsApp informado.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold ${
                    dark
                      ? 'bg-[#ffad47] text-[#0b0b0b] w-full sm:w-auto'
                      : 'bg-green-500 text-white hover:bg-green-600'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  Acompanhar no WhatsApp
                </a>
              )}
              <Link
                href="/"
                className={`text-xs font-semibold ${dark ? 'text-[#ffad47]' : 'text-primary hover:underline'}`}
              >
                Voltar ao início
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className={
              dark
                ? 'flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#1f1f1f] p-4'
                : 'flex flex-col gap-5 rounded-3xl border border-gray-100 bg-white p-6 md:p-8 shadow-sm'
            }
          >
            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="block">
                <span className={labelCls}>Seu nome *</span>
                <input
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Nome e sobrenome"
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>WhatsApp *</span>
                <input
                  required
                  value={form.whatsapp}
                  onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
                  placeholder="(47) 99999-9999"
                  inputMode="tel"
                  className={inputCls}
                />
              </label>
            </div>

            <label className="block">
              <span className={labelCls}>E-mail (opcional)</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="voce@email.com"
                className={inputCls}
              />
            </label>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="block">
                <span className={labelCls}>Tipo de peça</span>
                <select
                  value={form.category_slug}
                  onChange={(e) => setForm((p) => ({ ...p, category_slug: e.target.value }))}
                  className={inputCls}
                >
                  <option value="">Não sei ainda</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug || c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="prototipo">Protótipo / Peça Técnica</option>
                  <option value="outro">Outro tipo</option>
                </select>
              </label>

              <label className="block">
                <span className={labelCls}>Quantidade</span>
                <input
                  value={form.quantity}
                  onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                  placeholder="1"
                  className={inputCls}
                />
              </label>
            </div>

            <label className="block">
              <span className={labelCls}>Prazo desejado (opcional)</span>
              <input
                value={form.deadline}
                onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                placeholder="Ex.: até 10 dias"
                className={inputCls}
              />
            </label>

            <label className="block">
              <span className={labelCls}>Descrição da peça *</span>
              <textarea
                required
                minLength={10}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Informe medidas aproximadas, cor desejada, finalidade e qualquer referência."
                className={`${inputCls} min-h-[110px] resize-y`}
              />
            </label>

            <label className="block cursor-pointer">
              <span className={labelCls}>Arquivo 3D ou imagem (opcional)</span>
              <span
                className={
                  dark
                    ? 'flex items-center gap-2 rounded-xl border border-dashed border-white/15 bg-[#141414] px-3.5 py-3 text-[12.5px] text-white/55'
                    : 'flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-500 hover:border-primary transition-colors'
                }
              >
                <Paperclip className={`h-4 w-4 shrink-0 ${dark ? 'text-[#ffad47]' : 'text-primary'}`} />
                <span className="truncate">
                  {file ? file.name : 'Anexar STL, OBJ, 3MF, PDF ou foto (máx. 15MB)'}
                </span>
              </span>
              <input
                type="file"
                accept=".stl,.obj,.3mf,.pdf,image/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className={
                dark
                  ? 'mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ffad47] px-4 py-3.5 text-[13px] font-semibold text-[#0b0b0b] disabled:opacity-60'
                  : 'mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary/90 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-primary/25 disabled:opacity-60'
              }
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enviando orçamento...
                </>
              ) : (
                <>
                  Enviar orçamento
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className={`text-center text-[11px] ${dark ? 'text-white/40' : 'text-gray-400'}`}>
              Arquivos enviados são armazenados em área privada apenas para avaliação do seu pedido.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function OrcamentoPage() {
  return (
    <Suspense fallback={null}>
      <StoreLayout>
        <OrcamentoContent />
      </StoreLayout>
    </Suspense>
  );
}
