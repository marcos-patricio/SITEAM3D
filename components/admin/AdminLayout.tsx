'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { LayoutDashboard, Package, FolderOpen, Tag, Settings, SlidersHorizontal, Menu, X, LogOut, ExternalLink, ChevronRight, Loader2, Users, ShoppingCart, Box, BarChart3, FileText, Layers } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { BRAND_LOGO_URL } from '@/lib/constants';

const navItems = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { path: '/admin/vendas', icon: ShoppingCart, label: 'Vendas (ERP)' },
  { path: '/admin/orcamentos', icon: FileText, label: 'Orçamentos' },
  { path: '/admin/producao', icon: SlidersHorizontal, label: 'Produção' },
  { path: '/admin/clientes', icon: Users, label: 'Clientes' },
  { path: '/admin/produtos', icon: Package, label: 'Produtos' },
  { path: '/admin/projetos', icon: Layers, label: 'Projetos 3D' },
  { path: '/admin/estoque', icon: Box, label: 'Estoque' },
  { path: '/admin/categorias', icon: FolderOpen, label: 'Categorias' },
  { path: '/admin/filtros', icon: SlidersHorizontal, label: 'Filtros' },
  { path: '/admin/cupons', icon: Tag, label: 'Cupons' },
  { path: '/admin/relatorios', icon: BarChart3, label: 'Relatórios' },
  { path: '/admin/logs', icon: Users, label: 'Logs de Acesso' },
  { path: '/admin/configuracoes', icon: Settings, label: 'Configurações' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) throw error;
        
        if (!user) {
          window.location.href = '/admin/login';
        } else {
          // Verificar se o e-mail é o autorizado
          const authorizedEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'marcos.patricio1998@gmail.com').toLowerCase().trim();
          
          if (user.email?.toLowerCase().trim() !== authorizedEmail) {
            // Tenta pegar o IP local antes de logar
            let clientIp = null;
            try {
              const ipRes = await fetch('https://api4.ipify.org?format=json');
              const ipData = await ipRes.json();
              clientIp = ipData.ip;
            } catch (e) {
              console.error('Could not fetch IP from client side');
            }

            // Log unauthorized access attempt
            await fetch('/api/admin/log-login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: user.email, success: false, clientIp }),
            });
            
            toast.error('Acesso não autorizado para este e-mail.');
            await supabase.auth.signOut();
            window.location.href = '/admin/login';
            return;
          }
          setLoading(false);
        }
      } catch (error) {
        await supabase.auth.signOut();
        window.location.href = '/admin/login';
      }
    };
    checkAuth();
  }, [router]);

  const isActive = (item: typeof navItems[0]) => item.exact ? pathname === item.path : pathname.startsWith(item.path);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/admin/login';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 md:hidden backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed md:sticky top-0 left-0 z-50 md:z-auto h-screen w-64 bg-white border-r border-gray-100 flex flex-col transition-transform duration-300 shadow-xl md:shadow-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        {/* Logo */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative h-9 w-9">
              <Image 
                src={BRAND_LOGO_URL} 
                alt="AM3D" 
                fill
                className="object-contain" 
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <p className="font-heading font-bold text-xs text-gray-900">AM3D</p>
              <p className="text-xs text-gray-400">Painel Admin</p>
            </div>
          </div>
          <button className="md:hidden text-gray-400 hover:text-gray-600" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map(item => {
            const active = isActive(item);
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <item.icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-gray-400 group-hover:text-gray-600'}`} />
                {item.label}
                {active && <ChevronRight className="h-3 w-3 ml-auto text-primary" />}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-gray-100 space-y-0.5">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all"
          >
            <ExternalLink className="h-4 w-4 text-gray-400" />
            Ver Loja
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:text-red-500 hover:bg-red-50 transition-all"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-100 h-14 flex items-center px-4 md:hidden shadow-sm">
          <button
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="relative h-7 w-7 ml-2">
            <Image 
              src={BRAND_LOGO_URL} 
              alt="AM3D" 
              fill
              className="object-contain" 
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="ml-1.5 text-xs font-semibold text-gray-400">Admin</span>
        </header>
        <main className="flex-1 p-4 md:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
