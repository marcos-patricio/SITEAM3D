'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import StoreLayout from '@/components/store/StoreLayout';
import { useViewport } from '@/hooks/use-viewport';
import { FileUp, MessageSquare, Printer, Truck, Layers, Clock, ArrowRight } from 'lucide-react';

const STEPS = [
  {
    icon: FileUp,
    title: '1. Escolha no catálogo ou envie sua ideia',
    desc: 'Selecione uma peça pronta do catálogo ou envie um arquivo STL, OBJ, 3MF ou foto pelo formulário de orçamento.',
  },
  {
    icon: Layers,
    title: '2. Defina cor, tamanho e material',
    desc: 'Trabalhamos principalmente com PLA (acabamento estético e ecológico) e PETG (maior resistência térmica e mecânica).',
  },
  {
    icon: Printer,
    title: '3. Impressão 3D de alta precisão',
    desc: 'Cada peça passa por fatiamento otimizado, inspeção de acabamento e controle dimensional antes de sair da bancada.',
  },
  {
    icon: Truck,
    title: '4. Entrega ou retirada combinada',
    desc: 'Retire localmente sem custo ou receba via transportadora/Correios com confirmação direta pelo WhatsApp.',
  },
];

function ComoFuncionaContent() {
  const { isMobile } = useViewport();
  const dark = isMobile;

  return (
    <div className={dark ? 'space-y-4' : 'min-h-screen bg-gray-50/60 pb-20'}>
      {!dark ? (
        <div className="bg-gradient-to-b from-orange-50 to-white border-b border-gray-100">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <h1 className="text-3xl md:text-4xl font-heading font-bold text-gray-900">Como Funciona</h1>
            <p className="text-gray-500 mt-1.5 text-sm">
              Da ideia à peça impressa em 3D: processo transparente, materiais e prazos da AM3D Impressões.
            </p>
          </div>
        </div>
      ) : (
        <div>
          <h1 className="text-[20px] font-bold text-white">Como Funciona</h1>
          <p className="mt-1 text-[12px] text-white/55">
            Entenda prazos, materiais e pedidos na AM3D.
          </p>
        </div>
      )}

      <div className={dark ? 'space-y-3' : 'max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8'}>
        <div className={dark ? 'grid grid-cols-1 gap-2.5' : 'grid md:grid-cols-2 gap-5'}>
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className={
                  dark
                    ? 'rounded-2xl border border-white/10 bg-[#1f1f1f] p-3.5 flex gap-3'
                    : 'rounded-3xl border border-gray-100 bg-white p-6 shadow-sm flex gap-4'
                }
              >
                <div
                  className={
                    dark
                      ? 'h-9 w-9 shrink-0 rounded-xl bg-[#ffad47]/15 flex items-center justify-center'
                      : 'h-12 w-12 shrink-0 rounded-2xl bg-orange-50 flex items-center justify-center'
                  }
                >
                  <Icon className={dark ? 'h-4 w-4 text-[#ffad47]' : 'h-6 w-6 text-primary'} />
                </div>
                <div>
                  <h2 className={dark ? 'text-[13px] font-semibold text-white' : 'text-base font-bold text-gray-900'}>
                    {step.title}
                  </h2>
                  <p className={dark ? 'mt-1 text-[11.5px] leading-relaxed text-white/60' : 'mt-1 text-sm text-gray-500 leading-relaxed'}>
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div
          className={
            dark
              ? 'rounded-2xl border border-white/10 bg-[#1f1f1f] p-4 space-y-2.5'
              : 'rounded-3xl border border-gray-100 bg-white p-6 md:p-8 shadow-sm space-y-4'
          }
        >
          <div className="flex items-center gap-2">
            <Clock className={dark ? 'h-4 w-4 text-[#ffad47]' : 'h-5 w-5 text-primary'} />
            <h2 className={dark ? 'text-sm font-bold text-white' : 'text-lg font-bold text-gray-900'}>
              Prazos & Produção
            </h2>
          </div>
          <p className={dark ? 'text-xs text-white/65 leading-relaxed' : 'text-sm text-gray-600 leading-relaxed'}>
            Itens em pronta entrega são despachados em até 2 dias úteis. Peças sob encomenda ou personalizadas levam em média 3 a 7 dias úteis dependendo da complexidade e volume.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href="/orcamento"
              className={
                dark
                  ? 'inline-flex items-center gap-2 rounded-xl bg-[#ffad47] px-4 py-2.5 text-xs font-semibold text-[#0b0b0b]'
                  : 'inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary/90'
              }
            >
              Solicitar Orçamento <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/produtos"
              className={
                dark
                  ? 'inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-white'
                  : 'inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:border-primary'
              }
            >
              <MessageSquare className="h-4 w-4" /> Explorar Catálogo
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ComoFuncionaPage() {
  return (
    <Suspense fallback={null}>
      <StoreLayout>
        <ComoFuncionaContent />
      </StoreLayout>
    </Suspense>
  );
}
