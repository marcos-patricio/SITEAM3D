'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import StoreLayout from '@/components/store/StoreLayout';
import { useViewport } from '@/hooks/use-viewport';
import { Project } from '@/lib/types';
import { Layers, ArrowRight, FileText } from 'lucide-react';

function ProjetosContent() {
  const { isMobile } = useViewport();
  const dark = isMobile;

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['public-projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('active', true)
        .order('order', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) return [];
      return data as Project[];
    },
  });

  return (
    <div className={dark ? 'space-y-4' : 'min-h-screen bg-gray-50/60 pb-20'}>
      {!dark ? (
        <div className="bg-gradient-to-b from-orange-50 to-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider mb-2">
                <Layers className="h-3.5 w-3.5" /> Portfólio AM3D
              </span>
              <h1 className="text-3xl md:text-4xl font-heading font-bold text-gray-900">
                Projetos Realizados
              </h1>
              <p className="text-gray-500 mt-1 text-sm">
                Peças sob encomenda, protótipos e personalizações criadas no estúdio AM3D.
              </p>
            </div>
            <Link
              href="/orcamento"
              className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-5 py-3 rounded-xl text-sm shadow-sm hover:bg-primary/90"
            >
              Orçar meu projeto <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div>
          <h1 className="text-[20px] font-bold text-white">Projetos</h1>
          <p className="mt-1 text-[12px] text-white/55">
            Trabalhos personalizados produzidos na AM3D.
          </p>
        </div>
      )}

      <div className={dark ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 py-8'}>
        {isLoading ? (
          <div className={dark ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'}>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={dark ? 'h-56 rounded-2xl bg-[#1f1f1f] animate-pulse' : 'h-72 rounded-3xl bg-white animate-pulse'}
              />
            ))}
          </div>
        ) : projects.length > 0 ? (
          <div className={dark ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'}>
            {projects.map((proj) => (
              <article
                key={proj.id}
                className={
                  dark
                    ? 'overflow-hidden rounded-2xl border border-white/10 bg-[#1f1f1f]'
                    : 'overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow'
                }
              >
                <div className={`relative aspect-[4/3] w-full ${dark ? 'bg-[#161616]' : 'bg-gray-100'}`}>
                  {proj.image_url ? (
                    <Image
                      src={proj.image_url}
                      alt={proj.title}
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center opacity-25">
                      <Layers className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div className={dark ? 'p-3.5' : 'p-5'}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    {proj.category && (
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          dark ? 'text-[#ffad47]' : 'text-primary'
                        }`}
                      >
                        {proj.category}
                      </span>
                    )}
                    {proj.material && (
                      <span className={`text-[10px] ${dark ? 'text-white/45' : 'text-gray-400'}`}>
                        {proj.material}
                      </span>
                    )}
                  </div>
                  <h2 className={`font-bold ${dark ? 'text-sm text-white' : 'text-lg text-gray-900'}`}>
                    {proj.title}
                  </h2>
                  {proj.description && (
                    <p className={`mt-1 text-xs leading-relaxed ${dark ? 'text-white/60' : 'text-gray-500'}`}>
                      {proj.description}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div
            className={
              dark
                ? 'rounded-2xl border border-white/10 bg-[#1f1f1f] p-6 text-center'
                : 'rounded-3xl border border-gray-100 bg-white p-12 text-center'
            }
          >
            <Layers className={`h-10 w-10 mx-auto mb-3 ${dark ? 'text-[#ffad47]/60' : 'text-primary/40'}`} />
            <h2 className={`font-bold text-base ${dark ? 'text-white' : 'text-gray-900'}`}>
              Em breve novos projetos publicados
            </h2>
            <p className={`text-xs mt-1 max-w-sm mx-auto ${dark ? 'text-white/55' : 'text-gray-500'}`}>
              Você já pode enviar sua ideia ou arquivo 3D para produzirmos sua peça personalizada.
            </p>
            <Link
              href="/orcamento"
              className={`mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold ${
                dark ? 'bg-[#ffad47] text-[#0b0b0b]' : 'bg-primary text-white'
              }`}
            >
              <FileText className="h-4 w-4" /> Solicitar Orçamento
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProjetosPage() {
  return (
    <Suspense fallback={null}>
      <StoreLayout>
        <ProjetosContent />
      </StoreLayout>
    </Suspense>
  );
}
