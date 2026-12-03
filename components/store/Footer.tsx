'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Phone, Mail, Instagram } from 'lucide-react';
import { BRAND_LOGO_URL } from '@/lib/constants';
import { StoreSettings } from '@/lib/types';
import { buildWhatsAppLink } from '@/lib/whatsapp';

export default function Footer({ settings }: { settings?: Partial<StoreSettings> | null }) {
  const whatsappLink = buildWhatsAppLink(settings?.whatsapp || '5547933851551');
  const email = settings?.contact_email || 'am3dimpressoesofc@gmail.com';
  const instagramUrl = settings?.instagram_url || 'https://www.instagram.com/am3dimpressoes/';

  return (
    <footer className="bg-gray-900 text-gray-300 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 md:gap-10">
          {/* Brand */}
          <div className="sm:col-span-2 md:col-span-1">
            <div className="relative h-14 w-14 mb-4 rounded-xl bg-white p-2 shadow-inner flex items-center justify-center">
              <div className="relative h-full w-full rounded-full overflow-hidden">
                <Image
                  src={BRAND_LOGO_URL}
                  alt="AM3D Impressões"
                  fill
                  className="object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
            <p className="text-xs md:text-sm text-gray-400 leading-relaxed max-w-xs">
              Impressão 3D de alta qualidade. Peças personalizadas, articuladas, decorativas e muito mais.
            </p>
            <div className="flex gap-3 mt-5">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram AM3D"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-primary transition-colors"
              >
                <Instagram className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-heading font-semibold text-white text-sm mb-4 uppercase tracking-wider">Navegação</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/" className="hover:text-primary transition-colors">Início</Link></li>
              <li><Link href="/produtos" className="hover:text-primary transition-colors">Produtos</Link></li>
              <li><Link href="/categorias" className="hover:text-primary transition-colors">Categorias</Link></li>
              <li><Link href="/orcamento" className="hover:text-primary transition-colors">Orçamento Rápido</Link></li>
              <li><Link href="/projetos" className="hover:text-primary transition-colors">Projetos</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-heading font-semibold text-white text-sm mb-4 uppercase tracking-wider">Informações</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/como-funciona" className="hover:text-primary transition-colors">Como Funciona</Link></li>
              <li><Link href="/contato" className="hover:text-primary transition-colors">Atendimento</Link></li>
              <li><span className="text-gray-400">Frete e entrega</span></li>
              <li><Link href="/admin" className="text-gray-500 hover:text-primary transition-colors text-xs">Área Administrativa</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading font-semibold text-white text-sm mb-4 uppercase tracking-wider">Contato</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2 text-gray-400">
                <Phone className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
                <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                  {settings?.whatsapp || '47 93385-1551'}
                </a>
              </li>
              <li className="flex items-start gap-2 text-gray-400">
                <Mail className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
                <a href={`mailto:${email}`} className="hover:text-primary transition-colors">
                  {email}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} AM3D Impressões. Todos os direitos reservados.</p>
          <p>Impressão 3D de alta precisão</p>
        </div>
      </div>
    </footer>
  );
}
