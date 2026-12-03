'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  TrendingUp, TrendingDown, DollarSign, ShoppingCart, 
  Package, Users, Calendar, Loader2, Download, FileText
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths, eachMonthOfInterval, isSameMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const COLORS = ['#F27D26', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function RelatoriosPage() {
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [salesData, setSalesData] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalProfit: 0,
    totalSales: 0,
    totalCustomers: 0,
    revenueGrowth: 0,
    profitGrowth: 0
  });
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [salesByStatus, setSalesByStatus] = useState<any[]>([]);

  async function fetchReportData() {
    try {
      setLoading(true);
      
      // 1. Fetch Sales
      const { data: sales, error: salesError } = await supabase
        .from('sales')
        .select('*, customers(*)')
        .neq('sale_status', 'cancelled');
      
      if (salesError) throw salesError;
      setSalesData(sales || []);

      // 2. Fetch Customers
      const { count: customerCount, error: custError } = await supabase
        .from('customers')
        .select('*', { count: 'exact', head: true });
      
      if (custError) throw custError;

      // Process Stats
      const now = new Date();
      const currentMonth = startOfMonth(now);
      const lastMonth = startOfMonth(subMonths(now, 1));

      let totalRevenue = 0;
      let totalProfit = 0;
      let currentMonthRevenue = 0;
      let lastMonthRevenue = 0;

      const monthlyMap = new Map();
      const productMap = new Map();
      const statusMap = new Map();

      // Initialize last 6 months
      const last6Months = eachMonthOfInterval({
        start: subMonths(now, 5),
        end: now
      });

      last6Months.forEach(month => {
        monthlyMap.set(format(month, 'MMM', { locale: ptBR }), {
          name: format(month, 'MMM', { locale: ptBR }),
          receita: 0,
          lucro: 0
        });
      });

      sales?.forEach(sale => {
        const saleDate = new Date(sale.created_at);
        const revenue = Number(sale.final_sale_price) || 0;
        const profit = Number(sale.estimated_profit_amount) || 0;

        totalRevenue += revenue;
        totalProfit += profit;

        // Monthly Data
        if (saleDate >= subMonths(now, 5)) {
          const monthKey = format(saleDate, 'MMM', { locale: ptBR });
          if (monthlyMap.has(monthKey)) {
            const current = monthlyMap.get(monthKey);
            monthlyMap.set(monthKey, {
              ...current,
              receita: current.receita + revenue,
              lucro: current.lucro + profit
            });
          }
        }

        // Growth Calculation
        if (isSameMonth(saleDate, currentMonth)) {
          currentMonthRevenue += revenue;
        } else if (isSameMonth(saleDate, lastMonth)) {
          lastMonthRevenue += revenue;
        }

        // Top Products
        const prodName = sale.product_name_snapshot;
        productMap.set(prodName, (productMap.get(prodName) || 0) + 1);

        // Status Distribution
        statusMap.set(sale.sale_status, (statusMap.get(sale.sale_status) || 0) + 1);
      });

      // Format Chart Data
      setMonthlyData(Array.from(monthlyMap.values()));
      
      setTopProducts(
        Array.from(productMap.entries())
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5)
      );

      setSalesByStatus(
        Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }))
      );

      const revenueGrowth = lastMonthRevenue > 0 
        ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
        : 0;

      setStats({
        totalRevenue,
        totalProfit,
        totalSales: sales?.length || 0,
        totalCustomers: customerCount || 0,
        revenueGrowth,
        profitGrowth: 0 // Simplificado
      });

    } catch (error: any) {
      console.error('Erro ao gerar relatórios:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => fetchReportData());
  }, []);

  const handleExportPDF = () => {
    try {
      setExporting(true);
      const doc = new jsPDF();
      const now = new Date();
      const dateStr = format(now, 'dd/MM/yyyy HH:mm');

      // Header
      doc.setFontSize(20);
      doc.setTextColor(242, 125, 38); // Primary color
      doc.text('Relatório de Vendas - 3D ERP', 14, 22);
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Gerado em: ${dateStr}`, 14, 30);

      // Stats Summary
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text('Resumo Geral', 14, 45);
      
      autoTable(doc, {
        startY: 50,
        head: [['Métrica', 'Valor']],
        body: [
          ['Faturamento Total', `R$ ${stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`],
          ['Lucro Estimado', `R$ ${stats.totalProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`],
          ['Total de Vendas', stats.totalSales.toString()],
          ['Clientes Ativos', stats.totalCustomers.toString()],
        ],
        theme: 'striped',
        headStyles: { fillColor: [242, 125, 38] }
      });

      // Sales Table
      doc.text('Detalhamento de Vendas', 14, (doc as any).lastAutoTable.finalY + 15);
      
      const tableData = salesData.map(sale => [
        sale.sale_number,
        sale.customers?.full_name || sale.customers?.name || 'N/A',
        sale.product_name_snapshot,
        sale.sale_status,
        `R$ ${sale.final_sale_price?.toFixed(2).replace('.', ',')}`
      ]);

      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 20,
        head: [['Pedido', 'Cliente', 'Produto', 'Status', 'Valor']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [242, 125, 38] }
      });

      doc.save(`relatorio-vendas-${format(now, 'yyyy-MM-dd')}.pdf`);
    } catch (error) {
      console.error('Erro ao exportar PDF:', error);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Relatórios & Insights</h1>
            <p className="text-gray-400 text-sm mt-0.5">Acompanhe o desempenho do seu negócio</p>
          </div>
          <button 
            onClick={handleExportPDF}
            disabled={exporting}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 font-semibold px-4 py-2.5 rounded-xl text-sm hover:bg-gray-50 transition-all disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Exportar PDF
          </button>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-primary">
                <DollarSign className="h-6 w-6" />
              </div>
              <div className={`flex items-center gap-1 text-xs font-bold ${stats.revenueGrowth >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {stats.revenueGrowth >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {Math.abs(stats.revenueGrowth).toFixed(1)}%
              </div>
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Faturamento Total</p>
            <p className="text-2xl font-bold text-gray-900">R$ {stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center text-green-600">
                <TrendingUp className="h-6 w-6" />
              </div>
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Lucro Estimado</p>
            <p className="text-2xl font-bold text-gray-900">R$ {stats.totalProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <ShoppingCart className="h-6 w-6" />
              </div>
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total de Vendas</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalSales}</p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
                <Users className="h-6 w-6" />
              </div>
            </div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Clientes Ativos</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalCustomers}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Revenue Chart */}
          <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> Desempenho Mensal
            </h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: any) => [`R$ ${value.toFixed(2)}`, '']}
                  />
                  <Bar dataKey="receita" fill="#F27D26" radius={[4, 4, 0, 0]} name="Receita" />
                  <Bar dataKey="lucro" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Lucro" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" /> Top Produtos
            </h3>
            <div className="space-y-6">
              {topProducts.map((prod, idx) => (
                <div key={prod.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-xs font-bold text-gray-400">
                      {idx + 1}
                    </div>
                    <span className="text-sm font-medium text-gray-700 truncate max-w-[150px]">{prod.name}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-900">{prod.value} un</span>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-center text-gray-400 py-8">Sem dados.</p>}
            </div>
          </div>

          {/* Status Distribution */}
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-6">Status das Vendas</h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={salesByStatus}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {salesByStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
