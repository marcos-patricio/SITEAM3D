'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { 
  Clock, 
  User, 
  Package, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  MoreVertical, 
  ChevronUp, 
  ChevronDown, 
  FileText, 
  Truck,
  Flag,
  DollarSign,
  Search,
  Filter,
  Loader2,
  Calendar,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  LayoutGrid,
  List
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';

const PRODUCTION_STATUSES = [
  { value: 'novo', label: 'Novo pedido', color: 'bg-blue-100 text-blue-700', icon: FileText },
  { value: 'em_producao', label: 'Em produção', color: 'bg-orange-100 text-orange-700', icon: TrendingUp },
  { value: 'produzido', label: 'Produzido', color: 'bg-purple-100 text-purple-700', icon: Package },
  { value: 'pronto_envio', label: 'Pronto para envio', color: 'bg-indigo-100 text-indigo-700', icon: Truck },
  { value: 'enviado', label: 'Enviado', color: 'bg-teal-100 text-teal-700', icon: Truck },
  { value: 'finalizado', label: 'Finalizado', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
];

const PAYMENT_STATUSES = [
  { value: 'pago', label: 'Pago', color: 'bg-green-100 text-green-700' },
  { value: 'pendente', label: 'Pendente', color: 'bg-red-100 text-red-700' },
  { value: 'parcial', label: 'Parcialmente pago', color: 'bg-yellow-100 text-yellow-700' },
];

const PRIORITIES = [
  { value: 'normal', label: 'Normal', color: 'bg-gray-100 text-gray-700' },
  { value: 'alta', label: 'Alta', color: 'bg-orange-100 text-orange-600' },
  { value: 'urgente', label: 'Urgente', color: 'bg-red-100 text-red-600' },
];

const STEPS = [
  { id: 'recebido', label: 'Pedido recebido' },
  { id: 'pagamento', label: 'Financeiro' },
  { id: 'producao', label: 'Em produção' },
  { id: 'produzido', label: 'Produzido' },
  { id: 'pronto', label: 'Pronto p/ envio' },
  { id: 'enviado', label: 'Enviado' },
  { id: 'finalizado', label: 'Finalizado' },
];

export default function ProducaoPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewType, setViewType] = useState<'grid' | 'list'>('grid');

  async function fetchProductionOrders() {
    try {
      // Buscamos pedidos que não estejam finalizados (novo até enviado)
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          customers(name, full_name, whatsapp)
        `)
        .not('production_status', 'eq', 'finalizado')
        .not('sale_status', 'eq', 'completed')
        .order('priority', { ascending: false }) 
        .order('production_order_index', { ascending: true })
        .order('created_at', { ascending: true });

      if (error) throw error;
      
      // Mapeamento extra para garantir compatibilidade legada
      const normalizedData = (data || []).map(order => ({
        ...order,
        production_status: order.production_status || (order.sale_status === 'in_production' ? 'em_producao' : 'novo'),
        payment_status: order.payment_status || (order.sale_status === 'paid' ? 'pago' : 'pendente'),
        priority: order.priority || 'normal'
      }));

      setOrders(normalizedData);
    } catch (error: any) {
      toast.error('Erro ao buscar pedidos em produção: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => fetchProductionOrders());
  }, []);

  async function updateOrderStatus(orderId: string, updates: any) {
    try {
      const { error } = await supabase
        .from('sales')
        .update({
          ...updates
        })
        .eq('id', orderId);

      if (error) throw error;
      
      toast.success('Pedido atualizado!');
      fetchProductionOrders();
    } catch (error: any) {
      toast.error('Erro ao atualizar pedido: ' + error.message);
    }
  }

  const getStepProgress = (order: any) => {
    const statusMap: Record<string, number> = {
      'novo': 0,
      'em_producao': 2,
      'produzido': 3,
      'pronto_envio': 4,
      'enviado': 5,
      'finalizado': 6
    };

    let currentStep = statusMap[order.production_status] || 0;
    
    // O passo de pagamento depende do payment_status
    // Se estiver pago, o passo 1 está completo
    const isPaid = order.payment_status === 'pago';
    
    return { currentStep, isPaid };
  };

  const filteredOrders = orders.filter(o => 
    o.sale_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (o.customers?.name || o.customers?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.product_name_snapshot.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-gray-900 flex items-center gap-2">
              <Package className="h-8 w-8 text-primary" />
              Fila de Produção
            </h1>
            <p className="text-gray-500 mt-1">Gerencie a fabricação e envio dos seus produtos personalizados.</p>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="bg-white p-1 rounded-xl border border-gray-100 flex shadow-sm">
              <button 
                onClick={() => setViewType('grid')}
                className={`p-2 rounded-lg transition-all ${viewType === 'grid' ? 'bg-primary/10 text-primary shadow-inner' : 'text-gray-400 hover:bg-gray-50'}`}
              >
                <LayoutGrid className="h-5 w-5" />
              </button>
              <button 
                onClick={() => setViewType('list')}
                className={`p-2 rounded-lg transition-all ${viewType === 'list' ? 'bg-primary/10 text-primary shadow-inner' : 'text-gray-400 hover:bg-gray-50'}`}
              >
                <List className="h-5 w-5" />
              </button>
            </div>
            <button 
              onClick={fetchProductionOrders}
              className="p-3 bg-white border border-gray-100 rounded-xl text-gray-500 hover:text-primary transition-all shadow-sm group"
              title="Atualizar fila"
            >
              <Clock className={`h-5 w-5 ${loading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
            </button>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
            <p className="text-xs font-bold text-blue-500 uppercase tracking-wider mb-1">Em Fila</p>
            <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
          </div>
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
            <p className="text-xs font-bold text-red-500 uppercase tracking-wider mb-1">Urgentes</p>
            <p className="text-2xl font-bold text-gray-900">{orders.filter(o => o.priority === 'urgente').length}</p>
          </div>
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
            <p className="text-xs font-bold text-orange-500 uppercase tracking-wider mb-1">Produzidos</p>
            <p className="text-2xl font-bold text-gray-900">{orders.filter(o => o.production_status === 'produzido').length}</p>
          </div>
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
            <p className="text-xs font-bold text-green-500 uppercase tracking-wider mb-1">Prontos p/ Envio</p>
            <p className="text-2xl font-bold text-gray-900">{orders.filter(o => o.production_status === 'pronto_envio').length}</p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input 
            type="text"
            placeholder="Buscar por pedido, cliente ou produto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white border border-gray-100 rounded-3xl shadow-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-medium text-gray-700"
          />
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white/50 rounded-3xl border border-dashed border-gray-200">
            <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
            <p className="text-gray-500 font-medium italic">Organizando a fila de impressão...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm text-center px-6">
            <div className="bg-gray-50 p-6 rounded-full mb-4">
              <Package className="h-10 w-10 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Fila Vazia</h3>
            <p className="text-gray-500 max-w-xs mx-auto">Não há pedidos com status &quot;Em produção&quot; no momento.</p>
          </div>
        ) : (
          <div className={viewType === 'grid' ? "grid grid-cols-1 lg:grid-cols-2 gap-6" : "space-y-6"}>
            <AnimatePresence mode="popLayout">
              {filteredOrders.map((order, index) => {
                const { currentStep, isPaid } = getStepProgress(order);
                const pStatus = PRODUCTION_STATUSES.find(s => s.value === order.production_status);
                const payStatus = PAYMENT_STATUSES.find(s => s.value === order.payment_status);
                const priority = PRIORITIES.find(p => p.value === order.priority);

                return (
                  <motion.div
                    layout
                    key={order.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all overflow-hidden flex flex-col group"
                  >
                    {/* Upper Info */}
                    <div className="p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl bg-gray-50 border border-gray-100 group-hover:bg-primary/5 transition-colors`}>
                            <FileText className="h-5 w-5 text-gray-400 group-hover:text-primary transition-colors" />
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400">Pedido</span>
                            <h3 className="text-lg font-heading font-bold text-gray-900">#{order.sale_number}</h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Priority dropdown-like tags */}
                          <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${priority?.color} border border-black/5 flex items-center gap-1.5`}>
                            <Flag className="h-3 w-3" />
                            {priority?.label}
                          </div>
                          <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${payStatus?.color} border border-black/5 flex items-center gap-1.5`}>
                            <DollarSign className="h-3 w-3" />
                            {payStatus?.label}
                          </div>
                        </div>
                      </div>

                      {/* Main Data Card */}
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-50">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                            <User className="h-3 w-3" /> Cliente
                          </p>
                          <p className="text-sm font-bold text-gray-900 truncate">{order.customers?.full_name || order.customers?.name || 'Cliente Avulso'}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{order.customers?.whatsapp || '-'}</p>
                        </div>
                        <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-50">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                            <Package className="h-3 w-3" /> Produto
                          </p>
                          <p className="text-sm font-bold text-gray-900 truncate" title={order.product_name_snapshot}>{order.product_name_snapshot}</p>
                          <p className="text-xs text-gray-500 mt-0.5">Qtd: {order.quantity || 1}</p>
                        </div>
                      </div>

                      {/* Progress Bar Component */}
                      <div className="mb-6 px-2">
                        <div className="flex justify-between mb-2">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Progresso do Pedido</span>
                          <span className="text-[10px] font-bold text-primary uppercase tracking-widest">
                            {Math.round(((isPaid ? currentStep + 1 : currentStep) / STEPS.length) * 100)}%
                          </span>
                        </div>
                        <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
                          {/* Background segments divider visuals */}
                          <div className="absolute inset-0 flex">
                            {STEPS.map((_, i) => (
                              <div key={i} className="flex-1 border-r border-white/50 last:border-0"></div>
                            ))}
                          </div>
                          {/* Active progress */}
                          <motion.div 
                            className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary/80 to-primary shadow-sm"
                            initial={{ width: 0 }}
                            animate={{ width: `${((isPaid ? currentStep + 1 : currentStep) / STEPS.length) * 100}%` }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                          />
                        </div>
                        {/* Step labels - simplified for desktop */}
                        <div className="mt-3 flex justify-between px-1">
                          {STEPS.map((step, i) => {
                            const isPast = i < currentStep || (i === 1 && isPaid);
                            const isCurrent = i === currentStep || (i === 1 && isPaid && currentStep < 1);
                            return (
                              <div key={i} className="flex flex-col items-center gap-1.5 group/step">
                                <div className={`h-2.5 w-2.5 rounded-full border-2 transition-all duration-300 ${isPast ? 'bg-primary border-primary' : isCurrent ? 'bg-white border-primary animate-pulse shadow-[0_0_8px_rgba(var(--primary-rgb),0.5)]' : 'bg-gray-200 border-gray-200'}`} />
                                <span className={`hidden md:block text-[8px] font-bold uppercase whitespace-nowrap transition-colors ${isPast || isCurrent ? 'text-gray-900' : 'text-gray-300'}`}>
                                  {step.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs">
                        <div className="flex items-center gap-1.5 text-gray-500">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Compra: {format(parseISO(order.created_at), 'dd/MM/yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-500">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Prazo: {order.delivery_deadline_text || 'Não definido'}</span>
                        </div>
                        {order.internal_notes && (
                          <div className="flex items-center gap-1.5 text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-100 flex-1">
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span className="truncate italic">&quot;{(order.internal_notes || order.notes).slice(0, 50)}...&quot;</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-auto p-4 bg-gray-50/80 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {/* Reorder actions */}
                        <div className="flex flex-col gap-1">
                          <button 
                            disabled={index === 0}
                            onClick={() => updateOrderStatus(order.id, { production_order_index: (order.production_order_index || 0) - 1 })}
                            className="p-1 hover:bg-white rounded border border-transparent hover:border-gray-200 disabled:opacity-20 transition-all"
                          >
                            <ChevronUp className="h-4 w-4 text-gray-400" />
                          </button>
                          <button 
                            disabled={index === orders.length - 1}
                            onClick={() => updateOrderStatus(order.id, { production_order_index: (order.production_order_index || 0) + 1 })}
                            className="p-1 hover:bg-white rounded border border-transparent hover:border-gray-200 disabled:opacity-20 transition-all"
                          >
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                          </button>
                        </div>

                        <select 
                          value={order.priority}
                          onChange={(e) => updateOrderStatus(order.id, { priority: e.target.value })}
                          className={`bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold outline-none focus:border-primary transition-all shadow-sm h-10`}
                        >
                          {PRIORITIES.map(p => (
                            <option key={p.value} value={p.value}>{p.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2 flex-1 md:flex-initial">
                        {order.production_status === 'em_producao' && (
                          <button 
                            onClick={() => updateOrderStatus(order.id, { production_status: 'produzido' })}
                            className="flex-1 md:flex-initial bg-purple-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-purple-700 transition-all shadow-sm shadow-purple-200 flex items-center justify-center gap-2"
                          >
                            <CheckCircle2 className="h-4 w-4" /> Marcar Produzido
                          </button>
                        )}
                        {order.production_status === 'produzido' && (
                          <button 
                            onClick={() => updateOrderStatus(order.id, { production_status: 'pronto_envio' })}
                            className="flex-1 md:flex-initial bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-200 flex items-center justify-center gap-2"
                          >
                            <Package className="h-4 w-4" /> Pronto p/ Envio
                          </button>
                        )}
                        {order.production_status === 'pronto_envio' && (
                          <button 
                            onClick={() => updateOrderStatus(order.id, { production_status: 'enviado' })}
                            className="flex-1 md:flex-initial bg-teal-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-teal-700 transition-all shadow-sm shadow-indigo-200 flex items-center justify-center gap-2"
                          >
                            <Truck className="h-4 w-4" /> Registrar Envio
                          </button>
                        )}
                        
                        <div className="relative group/more">
                          <button className="p-2.5 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all h-10 w-10 flex items-center justify-center">
                            <MoreVertical className="h-5 w-5" />
                          </button>
                          
                          {/* Quick Menu Popover */}
                          <div className="absolute bottom-full right-0 mb-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-2xl p-2 opacity-0 invisible group-hover/more:opacity-100 group-hover/more:visible transition-all z-10">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-3 py-2 mb-1 border-b border-gray-50">Ações Rápidas</p>
                            <button 
                              onClick={() => updateOrderStatus(order.id, { production_status: 'finalizado' })}
                              className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-xl text-xs font-medium text-gray-700 flex items-center gap-2"
                            >
                              <CheckCircle2 className="h-4 w-4 text-green-500" /> Finalizar Pedido
                            </button>
                            <button 
                              onClick={() => {
                                const newNote = prompt('Adicionar observação interna:', order.internal_notes || '');
                                if (newNote !== null) updateOrderStatus(order.id, { internal_notes: newNote });
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-xl text-xs font-medium text-gray-700 flex items-center gap-2"
                            >
                              <MessageSquare className="h-4 w-4 text-primary" /> Observação Interna
                            </button>
                            <div className="h-px bg-gray-50 my-1" />
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-3 py-2 mb-1">Status Pagamento</p>
                            {PAYMENT_STATUSES.map(s => (
                              <button 
                                key={s.value}
                                onClick={() => updateOrderStatus(order.id, { payment_status: s.value })}
                                className={`w-full text-left px-3 py-2 hover:bg-gray-50 rounded-xl text-xs font-medium flex items-center gap-2 ${order.payment_status === s.value ? 'bg-gray-50 font-bold' : 'text-gray-700'}`}
                              >
                                <div className={`h-2 w-2 rounded-full ${s.value === 'pago' ? 'bg-green-500' : s.value === 'pendente' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                                {s.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
