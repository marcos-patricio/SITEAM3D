'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import { useViewport } from '@/hooks/use-viewport';
import { DEFAULT_SITE_SETTINGS, STORE_SETTINGS_PUBLIC_COLUMNS } from '@/lib/constants';
import { buildWhatsAppLink } from '@/lib/whatsapp';
import { StoreSettings } from '@/lib/types';
import { MessageCircle, Instagram, Mail, MapPin, FileText, ChevronRight } from 'lucide-react';

function ContatoContent() {
  const { isMobile } = useViewport();
  const dark = isMobile;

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

  const config = settings || DEFAULT_SITE_SETTINGS;
  const whatsappUrl = buildWhatsAppLink(
    config.whatsapp,
    config.support_message || 'Olá! Vim pelo site da AM3D Impressões e gostaria de atendimento.'
  );
  const email = config.contact_email || 'am3dimpressoesofc@gmail.com';
  const instagramUrl = config.instagram_url || 'https://www.instagram.com/am3dimpressoes/';
  const instagramHandle = config.instagram_handle || '@am3dimpressoes';

  return (
    <div className={dark ? 'space-y-4' : 'min-h-screen bg-gray-50/60 pb-20'}>
      {!dark ? (
        <div className="bg-gradient-to-b from-orange-50 to-white border-b border-gray-100">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
            <h1 className="text-3xl md:text-4xl font-heading font-bold text-gray-900">Contato & Atendimento</h1>
            <p className="text-gray-500 mt-1.5 text-sm">
              Fale diretamente com a equipe da AM3D Impressões para dúvidas, encomendas e suporte.
            </p>
          </div>
        </div>
      ) : (
        <div>
          <h1 className="text-[20px] font-bold text-white">Contato</h1>
          <p className="mt-1 text-[12px] text-white/55">Canais oficiais da AM3D Impressões.</p>
        </div>
      )}

      <div className={dark ? 'space-y-2.5' : 'max-w-4xl mx-auto px-4 sm:px-6 py-8 grid md:grid-cols-2 gap-4'}>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={
            dark
              ? 'flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1f1f1f] p-4 hover:border-[#ffad47]/60'
              : 'flex items-center gap-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm hover:border-primary/40 transition-all'
          }
        >
          <div className={dark ? 'h-10 w-10 rounded-xl bg-[#ffad47]/15 flex items-center justify-center shrink-0' : 'h-12 w-12 rounded-2xl bg-green-50 flex items-center justify-center shrink-0'}>
            <MessageCircle className={dark ? 'h-5 w-5 text-[#ffad47]' : 'h-6 w-6 text-green-600'} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${dark ? 'text-white/45' : 'text-gray-400'}`}>WhatsApp</p>
            <p className={`font-bold truncate ${dark ? 'text-sm text-white' : 'text-base text-gray-900'}`}>
              {config.whatsapp || '47 93385-1551'}
            </p>
          </div>
          <ChevronRight className={`h-4 w-4 ${dark ? 'text-white/35' : 'text-gray-400'}`} />
        </a>

        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={
            dark
              ? 'flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1f1f1f] p-4 hover:border-[#ffad47]/60'
              : 'flex items-center gap-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm hover:border-primary/40 transition-all'
          }
        >
          <div className={dark ? 'h-10 w-10 rounded-xl bg-[#ffad47]/15 flex items-center justify-center shrink-0' : 'h-12 w-12 rounded-2xl bg-orange-50 flex items-center justify-center shrink-0'}>
            <Instagram className={dark ? 'h-5 w-5 text-[#ffad47]' : 'h-6 w-6 text-primary'} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${dark ? 'text-white/45' : 'text-gray-400'}`}>Instagram</p>
            <p className={`font-bold truncate ${dark ? 'text-sm text-white' : 'text-base text-gray-900'}`}>
              {instagramHandle}
            </p>
          </div>
          <ChevronRight className={`h-4 w-4 ${dark ? 'text-white/35' : 'text-gray-400'}`} />
        </a>

        <a
          href={`mailto:${email}`}
          className={
            dark
              ? 'flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1f1f1f] p-4 hover:border-[#ffad47]/60'
              : 'flex items-center gap-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm hover:border-primary/40 transition-all'
          }
        >
          <div className={dark ? 'h-10 w-10 rounded-xl bg-[#ffad47]/15 flex items-center justify-center shrink-0' : 'h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center shrink-0'}>
            <Mail className={dark ? 'h-5 w-5 text-[#ffad47]' : 'h-6 w-6 text-blue-600'} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${dark ? 'text-white/45' : 'text-gray-400'}`}>E-mail</p>
            <p className={`font-bold truncate ${dark ? 'text-sm text-white' : 'text-base text-gray-900'}`}>{email}</p>
          </div>
          <ChevronRight className={`h-4 w-4 ${dark ? 'text-white/35' : 'text-gray-400'}`} />
        </a>

        <div
          className={
            dark
              ? 'flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1f1f1f] p-4'
              : 'flex items-center gap-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm'
          }
        >
          <div className={dark ? 'h-10 w-10 rounded-xl bg-[#ffad47]/15 flex items-center justify-center shrink-0' : 'h-12 w-12 rounded-2xl bg-purple-50 flex items-center justify-center shrink-0'}>
            <MapPin className={dark ? 'h-5 w-5 text-[#ffad47]' : 'h-6 w-6 text-purple-600'} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${dark ? 'text-white/45' : 'text-gray-400'}`}>Localização / Retirada</p>
            <p className={`font-bold ${dark ? 'text-xs text-white' : 'text-sm text-gray-900'}`}>
              {config.pickup_address || config.address || 'Joinville, SC'}
            </p>
          </div>
        </div>

        <Link
          href="/orcamento"
          className={
            dark
              ? 'flex items-center justify-center gap-2 rounded-xl bg-[#ffad47] px-4 py-3.5 text-[13px] font-semibold text-[#0b0b0b]'
              : 'md:col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-primary text-white font-bold py-4 text-sm shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all'
          }
        >
          <FileText className="h-4 w-4" />
          Solicitar Orçamento Personalizado
        </Link>
      </div>
    </div>
  );
}

export default function ContatoPage() {
  return (
    <Suspense fallback={null}>
      <StoreLayout>
        <ContatoContent />
      </StoreLayout>
    </Suspense>
  );
}
