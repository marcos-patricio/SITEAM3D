'use client';

import React, { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { 
  DollarSign, 
  ShoppingCart, 
  Users, 
  Package, 
  TrendingUp, 
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { format, startOfDay, endOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    todayRevenue: 0,
    totalSales: 0,
    pendingOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    productionCount: 0,
    urgentCount: 0,
    readyForShippingCount: 0,
    delayedCount: 0
  });
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchDashboardData() {
    try {
      // Default state is already loading: true
      const todayStart = startOfDay(new Date()).toISOString();
      const todayEnd = endOfDay(new Date()).toISOString();

      // 1. Fetch Sales Stats
      const { data: sales, error: salesError } = await supabase
        .from('sales')
        .select('*');
      
      if (salesError) throw salesError;

      // 2. Fetch Customers Count
      const { count: customerCount } = await supabase
        .from('customers')
        .select('*', { count: 'exact', head: true });

      // 3. Fetch Products Count
      const { count: productCount } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true });

      // Process Stats
      let totalRevenue = 0;
      let todayRevenue = 0;
      let pendingOrders = 0;
      let productionCount = 0;
      let urgentCount = 0;
      let readyForShippingCount = 0;
      let delayedCount = 0;

      const now = new Date();

      sales?.forEach(sale => {
        const revenue = Number(sale.final_sale_price) || 0;
        totalRevenue += revenue;

        if (sale.created_at >= todayStart && sale.created_at <= todayEnd) {
          todayRevenue += revenue;
        }

        if (['draft', 'awaiting_payment', 'paid', 'in_production'].includes(sale.sale_status)) {
          pendingOrders += 1;
        }

        if (sale.production_status === 'em_producao' || sale.sale_status === 'in_production') {
          productionCount += 1;
        }

        if (sale.priority === 'urgente') {
          urgentCount += 1;
        }

        if (sale.production_status === 'pronto_envio') {
          readyForShippingCount += 1;
        }

        // Mock delay check: if in production for more than 5 days
        const createdAt = new Date(sale.created_at);
        const diffDays = Math.ceil(Math.abs(now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
        if ((sale.production_status === 'em_producao' || sale.sale_status === 'in_production') && diffDays > 5) {
          delayedCount += 1;
        }
      });

      setStats({
        totalRevenue,
        todayRevenue,
        totalSales: sales?.length || 0,
        pendingOrders,
        totalCustomers: customerCount || 0,
        totalProducts: productCount || 0,
        productionCount,
        urgentCount,
        readyForShippingCount,
        delayedCount
      });

      // Fetch Recent Sales
      const { data: recent } = await supabase
        .from('sales')
        .select('*, customers(full_name, name)')
        .order('created_at', { ascending: false })
        .limit(5);
      
      setRecentSales(recent || []);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Only call if we actually need to change something
    Promise.resolve().then(() => fetchDashboardData());
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50';
      case 'paid': return 'text-blue-600 bg-blue-50';
      case 'in_production': return 'text-orange-600 bg-orange-50';
      case 'awaiting_payment': return 'text-yellow-600 bg-yellow-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-2xl font-heading font-bold text-gray-900">Dashboard Administrativo</h1>
          <p className="text-gray-400 text-sm mt-0.5">Visão geral do seu negócio em tempo real</p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <a href="/admin/vendas" className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-primary">
                <DollarSign className="h-6 w-6" />
              </div>
              <span className="text-[10px] font-bold text-green-500 bg-green-50 px-2 py-1 rounded-lg flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> HOJE
              </span>
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Vendas Hoje</p>
            <p className="text-2xl font-bold text-gray-900">R$ {stats.todayRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </a>

          <a href="/admin/producao" className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Clock className="h-6 w-6" />
              </div>
              {stats.delayedCount > 0 && (
                <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2 py-1 rounded-lg flex items-center gap-1">
                  {stats.delayedCount} ATRASADOS
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Em Produção</p>
            <p className="text-2xl font-bold text-gray-900">{stats.productionCount}</p>
          </a>

          <a href="/admin/producao" className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2 py-1 rounded-lg flex items-center gap-1">
                URGENTE
              </span>
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pedidos Urgentes</p>
            <p className="text-2xl font-bold text-gray-900">{stats.urgentCount}</p>
          </a>

          <a href="/admin/producao" className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center text-green-600">
                <Package className="h-6 w-6" />
              </div>
              <span className="text-[10px] font-bold text-green-500 bg-green-50 px-2 py-1 rounded-lg flex items-center gap-1">
                PRONTO
              </span>
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Prontos p/ Envio</p>
            <p className="text-2xl font-bold text-gray-900">{stats.readyForShippingCount}</p>
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Sales */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" /> Vendas Recentes
              </h3>
              <a href="/admin/vendas" className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
                Ver todas <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                    <th className="px-6 py-4">Pedido</th>
                    <th className="px-6 py-4">Cliente</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 text-sm font-bold text-gray-900">{sale.sale_number}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {sale.customers?.full_name || sale.customers?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${getStatusColor(sale.sale_status)}`}>
                          {sale.sale_status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">
                        R$ {sale.final_sale_price?.toFixed(2).replace('.', ',')}
                      </td>
                    </tr>
                  ))}
                  {recentSales.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-gray-400 text-sm">
                        Nenhuma venda encontrada.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Actions / Summary */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Ações Rápidas</h3>
              <div className="grid grid-cols-1 gap-3">
                <a href="/admin/vendas" className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 hover:bg-primary/5 hover:text-primary transition-all group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm">
                      <ShoppingCart className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-bold">Nova Venda</span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-all" />
                </a>
                <a href="/admin/produtos" className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 hover:bg-primary/5 hover:text-primary transition-all group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm">
                      <Package className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-bold">Gerenciar Produtos</span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-all" />
                </a>
              </div>
            </div>

            <div className="bg-primary p-6 rounded-3xl shadow-lg shadow-primary/20 text-white relative overflow-hidden">
              <div className="relative z-10">
                <p className="text-xs font-bold opacity-60 uppercase tracking-widest mb-1">Faturamento Total</p>
                <p className="text-3xl font-bold mb-4">R$ {stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                <div className="flex items-center gap-2 text-xs font-bold bg-white/20 w-fit px-3 py-1.5 rounded-full backdrop-blur-sm">
                  <CheckCircle2 className="h-3 w-3" /> Sistema Operacional
                </div>
              </div>
              <div className="absolute -right-4 -bottom-4 opacity-10">
                <TrendingUp className="w-32 h-32" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

