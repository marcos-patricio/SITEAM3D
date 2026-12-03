'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { Plus, Search, Save, MessageCircle, QrCode, Trash2, ArrowLeft, Printer, Zap, DollarSign, Package, FileText, User, ShoppingCart, X, Copy, CheckCircle2, Edit } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import { generatePixPayload } from '@/lib/pix';
import { Switch } from '@/components/ui/switch';

import { Order, OrderStatus } from '@/lib/types';
import { buildWhatsAppLink } from '@/lib/whatsapp';

interface Filament { id: number; color: string; pricePerKg: number; grams: number; }
interface Energy { watts: number; minutes: number; pricePerKwh: number; }
interface OtherCost { id: number; description: string; value: number; }

export default function VendasPage() {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [activeTab, setActiveTab] = useState<'erp' | 'site'>('erp');
  const [sales, setSales] = useState<any[]>([]);
  const [siteOrders, setSiteOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [storeSettings, setStoreSettings] = useState<any>(null);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [saleToDelete, setSaleToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Pix Modal State
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixPayload, setPixPayload] = useState('');
  const [copied, setCopied] = useState(false);

  // Form State
  const [customer, setCustomer] = useState({ id: '', name: '', whatsapp: '', cpf: '' });
  const [product, setProduct] = useState({ id: '', name: '', type: 'custom', description: '' });
  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [filaments, setFilaments] = useState<Filament[]>([{ id: 1, color: '', pricePerKg: 120, grams: 0 }]);
  const [energy, setEnergy] = useState<Energy>({ watts: 250, minutes: 0, pricePerKwh: 0.95 });
  const [otherCosts, setOtherCosts] = useState<OtherCost[]>([{ id: 1, description: 'Embalagem', value: 0 }]);
  const [pricing, setPricing] = useState({ profitMode: 'percent', profitValue: 100, finalPrice: 0 });
  const [saleStatus, setSaleStatus] = useState('draft');
  const [sourceChannel, setSourceChannel] = useState('whatsapp');
  const [deadline, setDeadline] = useState('3 dias úteis');
  const [publishToSite, setPublishToSite] = useState(false);
  const [productionStatus, setProductionStatus] = useState('novo');
  const [paymentStatus, setPaymentStatus] = useState('pendente');
  const [priority, setPriority] = useState('normal');
  const [internalNotes, setInternalNotes] = useState('');

  // Calculations
  const filamentTotal = filaments.reduce((acc, f) => acc + (f.pricePerKg / 1000) * (f.grams || 0), 0);
  const energyTotal = (energy.watts / 1000) * ((energy.minutes || 0) / 60) * energy.pricePerKwh;
  const otherCostsTotal = otherCosts.reduce((acc, c) => acc + Number(c.value || 0), 0);
  const totalCost = filamentTotal + energyTotal + otherCostsTotal;

  const suggestedPrice = pricing.profitMode === 'percent'
    ? totalCost * (1 + Number(pricing.profitValue || 0) / 100)
    : totalCost + Number(pricing.profitValue || 0);

  const finalPriceBeforeDiscount = pricing.finalPrice;
  const finalPriceAfterDiscount = Math.max(0, finalPriceBeforeDiscount - discountAmount);

  const margin = finalPriceAfterDiscount > 0 ? ((finalPriceAfterDiscount - totalCost) / finalPriceAfterDiscount) * 100 : 0;

  async function fetchProducts() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('active', true)
        .order('name');
      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    }
  }

  async function fetchSettings() {
    try {
      const { data, error } = await supabase.from('store_settings').select('*').maybeSingle();
      
      if (data) {
        setStoreSettings(data);
        setEnergy(prev => ({ ...prev, pricePerKwh: data.default_kwh_cost || 0.95 }));
        setPricing(prev => ({ ...prev, profitValue: data.default_profit_margin || 100 }));
        setDeadline(`${data.default_production_deadline_days || 3} dias úteis`);
      } else {
        // Fallback to defaults if no data
        setEnergy(prev => ({ ...prev, pricePerKwh: 0.95 }));
        setPricing(prev => ({ ...prev, profitValue: 100 }));
        setDeadline(`3 dias úteis`);
      }
    } catch (err) {
      // Completely silent fallback to prevent any UI blocking
      setEnergy(prev => ({ ...prev, pricePerKwh: 0.95 }));
      setPricing(prev => ({ ...prev, profitValue: 100 }));
      setDeadline(`3 dias úteis`);
    }
  }

  async function fetchSales() {
    try {
      // setLoading(true); // Redundant, defaults to true
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          customers (*)
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setSales(data || []);
    } catch (error: any) {
      toast.error('Erro ao carregar vendas: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchSiteOrders() {
    try {
      setLoadingOrders(true);
      const res = await fetch('/api/admin/orders');
      const data = await res.json();
      if (res.ok) {
        setSiteOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Erro ao carregar pedidos do site:', err);
    } finally {
      setLoadingOrders(false);
    }
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao atualizar pedido');
      toast.success('Status do pedido atualizado!');
      fetchSiteOrders();
      fetchSales();
    } catch (err: any) {
      toast.error(err.message || 'Erro ao atualizar status');
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchSales();
      fetchSiteOrders();
      fetchSettings();
      fetchProducts();
    });
  }, []);

  const resetForm = () => {
    setEditingSaleId(null);
    setCustomer({ id: '', name: '', whatsapp: '', cpf: '' });
    setProduct({ id: '', name: '', type: 'custom', description: '' });
    setCouponCode('');
    setDiscountAmount(0);
    setFilaments([{ id: Date.now(), color: '', pricePerKg: 120, grams: 0 }]);
    setEnergy({ watts: 250, minutes: 0, pricePerKwh: 0.95 });
    setOtherCosts([{ id: Date.now(), description: 'Embalagem', value: 0 }]);
    setPricing({ profitMode: 'percent', profitValue: 100, finalPrice: 0 });
    setSaleStatus('draft');
    setSourceChannel('whatsapp');
    setDeadline('3 dias úteis');
    setPublishToSite(false);
    setProductionStatus('novo');
    setPaymentStatus('pendente');
    setPriority('normal');
    setInternalNotes('');
  };

  const handleDeleteClick = (id: string) => {
    setSaleToDelete(id);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!saleToDelete) return;
    
    try {
      setDeleting(true);
      const { error } = await supabase.from('sales').delete().eq('id', saleToDelete);
      if (error) throw error;
      
      toast.success('Venda excluída com sucesso!');
      setShowDeleteModal(false);
      setSaleToDelete(null);
      fetchSales();
    } catch (error: any) {
      toast.error('Erro ao excluir venda: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = async (sale: any) => {
    try {
      setLoading(true);
      setEditingSaleId(sale.id);
      
      // Populate basic info
      setCustomer({
        id: sale.customer_id || '',
        name: sale.customers?.full_name || sale.customers?.name || '',
        whatsapp: sale.whatsapp_number_used || sale.customers?.whatsapp || '',
        cpf: sale.customers?.cpf || ''
      });
      
      setProduct({
        id: sale.product_id || '',
        name: sale.product_name_snapshot || '',
        type: sale.products?.product_type || 'custom',
        description: sale.product_description_snapshot || ''
      });
      
      setCouponCode(sale.coupon_code || '');
      setDiscountAmount(sale.discount_amount || 0);
      setSaleStatus(sale.sale_status || 'draft');
      setSourceChannel(sale.source_channel || 'whatsapp');
      setDeadline(sale.delivery_deadline_text || '3 dias úteis');
      setProductionStatus(sale.production_status || 'novo');
      setPaymentStatus(sale.payment_status || 'pendente');
      setPriority(sale.priority || 'normal');
      setInternalNotes(sale.internal_notes || sale.notes || '');
      
      setPricing({
        profitMode: sale.profit_mode || 'percent',
        profitValue: sale.profit_value || 100,
        // Reconstruímos o preço original somando o desconto ao valor final salvo
        finalPrice: (sale.final_sale_price || 0) + (sale.discount_amount || 0)
      });

      // Fetch related costs
      const [filamentsRes, energyRes, costsRes] = await Promise.all([
        supabase.from('sale_filaments').select('*').eq('sale_id', sale.id),
        supabase.from('sale_energy_costs').select('*').eq('sale_id', sale.id).maybeSingle(),
        supabase.from('sale_costs').select('*').eq('sale_id', sale.id)
      ]);

      if (filamentsRes.data && filamentsRes.data.length > 0) {
        setFilaments(filamentsRes.data.map((f: any) => ({
          id: f.id,
          color: f.color_name,
          pricePerKg: f.price_per_kg,
          grams: f.grams_used
        })));
      } else {
        setFilaments([{ id: Date.now(), color: '', pricePerKg: 120, grams: 0 }]);
      }

      if (energyRes.data) {
        setEnergy({
          watts: energyRes.data.printer_power_watts,
          minutes: energyRes.data.print_time_minutes,
          pricePerKwh: energyRes.data.energy_rate_per_kwh
        });
      }

      if (costsRes.data && costsRes.data.length > 0) {
        setOtherCosts(costsRes.data.map((c: any) => ({
          id: c.id,
          description: c.description,
          value: c.total_cost
        })));
      } else {
        setOtherCosts([{ id: Date.now(), description: 'Embalagem', value: 0 }]);
      }

      setView('form');
    } catch (error) {
      console.error('Erro ao carregar dados da venda:', error);
      toast.error('Erro ao carregar dados da venda.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!customer.name || !product.name) {
      toast.error('Preencha o nome do cliente e do produto.');
      return;
    }

    try {
      setSaving(true);
      
      // 1. Upsert Customer
      let customerId = customer.id;
      if (!customerId) {
        // Check if customer with this CPF already exists
        if (customer.cpf) {
          const { data: existingCust } = await supabase
            .from('customers')
            .select('id')
            .eq('cpf', customer.cpf)
            .maybeSingle();
          
          if (existingCust) {
            customerId = existingCust.id;
            // Update existing customer info
            await supabase
              .from('customers')
              .update({ 
                name: customer.name, 
                full_name: customer.name, 
                whatsapp: customer.whatsapp 
              })
              .eq('id', customerId);
          }
        }

        if (!customerId) {
          const { data: newCust, error: custErr } = await supabase
            .from('customers')
            .insert({ 
              name: customer.name, 
              full_name: customer.name, 
              whatsapp: customer.whatsapp, 
              cpf: customer.cpf 
            })
            .select()
            .single();
          if (custErr) throw custErr;
          customerId = newCust.id;
        }
      } else {
        // Update existing customer
        await supabase
          .from('customers')
          .update({ 
            name: customer.name, 
            full_name: customer.name, 
            whatsapp: customer.whatsapp, 
            cpf: customer.cpf 
          })
          .eq('id', customerId);
      }

      // 2. Upsert Product (if custom or new)
      let productId = product.id;
      if (!productId) {
        // Generate a slug for the product
        const slug = product.name.toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/--+/g, '-')
          .trim() + '-' + Date.now().toString().slice(-4);

        const { data: newProd, error: prodErr } = await supabase
          .from('products')
          .insert({ 
            name: product.name, 
            slug: slug,
            product_type: product.type, 
            description: product.description,
            price: pricing.finalPrice, // Coluna antiga
            default_sale_price: pricing.finalPrice, // Coluna nova
            active: publishToSite
          })
          .select()
          .single();
        if (prodErr) throw prodErr;
        productId = newProd.id;
      }

      // 3. Upsert Sale
      const finalMargin = finalPriceAfterDiscount > 0 ? ((finalPriceAfterDiscount - totalCost) / finalPriceAfterDiscount) * 100 : 0;
      let sale;

      if (editingSaleId) {
        const { data: updatedSale, error: saleErr } = await supabase
          .from('sales')
          .update({
            customer_id: customerId,
            product_id: productId,
            product_name_snapshot: product.name,
            product_description_snapshot: product.description,
            sale_status: saleStatus,
            production_status: productionStatus,
            payment_status: paymentStatus,
            priority: priority,
            internal_notes: internalNotes,
            source_channel: sourceChannel,
            subtotal_cost: totalCost,
            profit_mode: pricing.profitMode,
            profit_value: pricing.profitValue,
            suggested_sale_price: suggestedPrice,
            final_sale_price: finalPriceAfterDiscount,
            estimated_profit_amount: finalPriceAfterDiscount - totalCost,
            estimated_profit_margin: finalMargin,
            delivery_deadline_text: deadline,
            whatsapp_number_used: customer.whatsapp,
            coupon_code: couponCode,
            discount_amount: discountAmount,
            items: JSON.stringify(product),
            notes: product.description
          })
          .eq('id', editingSaleId)
          .select()
          .single();
        
        if (saleErr) throw saleErr;
        sale = updatedSale;

        // Delete old related records to re-insert
        await Promise.all([
          supabase.from('sale_filaments').delete().eq('sale_id', editingSaleId),
          supabase.from('sale_energy_costs').delete().eq('sale_id', editingSaleId),
          supabase.from('sale_costs').delete().eq('sale_id', editingSaleId)
        ]);
      } else {
        const { data: newSale, error: saleErr } = await supabase
          .from('sales')
          .insert({
            sale_number: `PED-${Date.now().toString().slice(-6)}`,
            customer_id: customerId,
            product_id: productId,
            product_name_snapshot: product.name,
            product_description_snapshot: product.description,
            sale_status: saleStatus,
            production_status: productionStatus,
            payment_status: paymentStatus,
            priority: priority,
            internal_notes: internalNotes,
            source_channel: sourceChannel,
            subtotal_cost: totalCost,
            profit_mode: pricing.profitMode,
            profit_value: pricing.profitValue,
            suggested_sale_price: suggestedPrice,
            final_sale_price: finalPriceAfterDiscount,
            estimated_profit_amount: finalPriceAfterDiscount - totalCost,
            estimated_profit_margin: finalMargin,
            delivery_deadline_text: deadline,
            whatsapp_number_used: customer.whatsapp,
            coupon_code: couponCode,
            discount_amount: discountAmount,
            items: JSON.stringify(product),
            notes: product.description
          })
          .select()
          .single();
        
        if (saleErr) throw saleErr;
        sale = newSale;
      }

      // 4. Insert Filaments
      if (filaments.length > 0) {
        const filamentsData = filaments.map(f => ({
          sale_id: sale.id,
          color_name: f.color || 'Padrão',
          price_per_kg: f.pricePerKg,
          price_per_gram: f.pricePerKg / 1000,
          grams_used: f.grams,
          total_cost: (f.pricePerKg / 1000) * f.grams
        }));
        await supabase.from('sale_filaments').insert(filamentsData);
      }

      // 5. Insert Energy
      await supabase.from('sale_energy_costs').insert({
        sale_id: sale.id,
        printer_power_watts: energy.watts,
        print_time_minutes: energy.minutes,
        energy_rate_per_kwh: energy.pricePerKwh,
        consumption_kwh: (energy.watts / 1000) * (energy.minutes / 60),
        total_energy_cost: energyTotal
      });

      // 6. Insert Other Costs
      if (otherCosts.length > 0) {
        const costsData = otherCosts.map(c => ({
          sale_id: sale.id,
          cost_type: 'other',
          description: c.description || 'Custo extra',
          total_cost: c.value
        }));
        await supabase.from('sale_costs').insert(costsData);
      }

      // 7. Decrement Stock
      if (productId) {
        // Find stock item linked to this product
        const { data: stockItem } = await supabase
          .from('stock_items')
          .select('id, quantity')
          .eq('product_id', productId)
          .maybeSingle();
        
        if (stockItem) {
          const newQuantity = Math.max(0, Number(stockItem.quantity) - 1);
          
          // Update stock quantity
          await supabase
            .from('stock_items')
            .update({ quantity: newQuantity })
            .eq('id', stockItem.id);
          
          // Register movement
          await supabase
            .from('stock_movements')
            .insert({
              stock_item_id: stockItem.id,
              movement_type: 'out',
              quantity: 1,
              reference_type: 'sale',
              note: `Venda ${sale.sale_number}`
            });
        }
      }

      toast.success('Venda salva com sucesso!');
      setView('list');
      fetchSales();
    } catch (error: any) {
      toast.error('Erro ao salvar venda: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const formWhatsAppUrl = buildWhatsAppLink(
    customer.whatsapp,
    `Olá, ${customer.name}! Tudo bem?\n\nSegue o resumo do seu pedido:\n\n📦 *Produto:* ${product.name}\n💰 *Valor total:* R$ ${pricing.finalPrice.toFixed(2).replace('.', ',')}\n⏱️ *Prazo estimado:* ${deadline}\n\nSe estiver tudo certo, me avise para eu enviar a chave Pix!`
  );

  const handleGeneratePix = () => {
    if (!storeSettings?.pix_key || !storeSettings?.pix_receiver_name || !storeSettings?.pix_receiver_city) {
      toast.error('Configure sua Chave Pix, Nome e Cidade nas Configurações primeiro.');
      return;
    }
    if (finalPriceAfterDiscount <= 0) {
      toast.error('O valor final da venda deve ser maior que zero.');
      return;
    }

    const payload = generatePixPayload(
      storeSettings.pix_key,
      storeSettings.pix_receiver_name,
      storeSettings.pix_receiver_city,
      finalPriceAfterDiscount,
      `PED${Date.now().toString().slice(-6)}`
    );
    
    setPixPayload(payload);
    setShowPixModal(true);
  };

  const copyPix = () => {
    navigator.clipboard.writeText(pixPayload);
    setCopied(true);
    toast.success('Código Pix copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  const validateCoupon = async (code: string) => {
    if (!code) {
      setDiscountAmount(0);
      return;
    }

    const normalizedCode = code.toUpperCase().trim();
    
    if (normalizedCode === 'BEMVINDO') {
      if (!customer.cpf) {
        toast.error('Informe o CPF do cliente para validar este cupom.');
        setCouponCode('');
        return;
      }

      try {
        // Check if this CPF already has any sale
        const { data: existingSales, error } = await supabase
          .from('sales')
          .select('id, customers!inner(cpf)')
          .eq('customers.cpf', customer.cpf)
          .limit(1);

        if (error) throw error;

        if (existingSales && existingSales.length > 0) {
          toast.error('Este cupom é válido apenas para a primeira compra deste CPF.');
          setCouponCode('');
          setDiscountAmount(0);
          return;
        }

        // Apply 10% discount for BEMVINDO
        const discount = pricing.finalPrice * 0.1;
        setDiscountAmount(discount);
        toast.success('Cupom BEMVINDO aplicado! 10% de desconto.');
      } catch (error) {
        console.error('Erro ao validar cupom:', error);
        toast.error('Erro ao validar cupom.');
      }
    } else {
      toast.error('Cupom inválido.');
      setCouponCode('');
      setDiscountAmount(0);
    }
  };

  const handleCpfBlur = async () => {
    if (!customer.cpf || customer.id) return;

    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('cpf', customer.cpf)
        .maybeSingle();
      
      if (data) {
        setCustomer({
          id: data.id,
          name: data.full_name || data.name || '',
          whatsapp: data.whatsapp || '',
          cpf: data.cpf || ''
        });
        toast.info('Cliente encontrado pelo CPF.');
      }
    } catch (error) {
      console.error('Erro ao buscar cliente por CPF:', error);
    }
  };

  if (loading && view === 'list') {
    return (
      <AdminLayout>
        <div className="p-6 flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto">
        {view === 'list' ? (
          <>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Vendas (ERP) & Pedidos Online</h1>
                <p className="text-gray-500 text-sm mt-1">Gerencie seus pedidos do site, vendas manuais, custos e clientes.</p>
              </div>
              <button
                onClick={() => { resetForm(); setView('form'); }}
                className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-colors self-start"
              >
                <Plus className="h-4 w-4" /> Nova Venda
              </button>
            </div>

            <div className="flex gap-2 mb-5">
              <button
                onClick={() => setActiveTab('erp')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'erp' ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                Vendas ERP ({sales.length})
              </button>
              <button
                onClick={() => setActiveTab('site')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'site' ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                Pedidos do Site ({siteOrders.length})
              </button>
            </div>

            {activeTab === 'erp' ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-100">
                      <tr>
                        <th className="px-6 py-4">Pedido</th>
                        <th className="px-6 py-4">Cliente</th>
                        <th className="px-6 py-4">Produto</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Valor Final</th>
                        <th className="px-6 py-4 text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {sales.map((sale) => {
                        const phone = sale.whatsapp_number_used || sale.customers?.whatsapp || '';
                        const waText = `Olá, ${sale.customers?.full_name || sale.customers?.name || 'Cliente'}! Tudo bem?\n\nSegue o resumo do seu pedido:\n\n📦 *Produto:* ${sale.product_name_snapshot}\n💰 *Valor total:* R$ ${sale.final_sale_price?.toFixed(2).replace('.', ',')}\n⏱️ *Prazo estimado:* ${sale.delivery_deadline_text}\n\nSe estiver tudo certo, me avise para eu enviar a chave Pix!`;
                        const waUrl = buildWhatsAppLink(phone, waText);

                        return (
                          <tr key={sale.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 font-medium text-gray-900">{sale.sale_number}</td>
                            <td className="px-6 py-4">{sale.customers?.full_name || sale.customers?.name || 'N/A'}</td>
                            <td className="px-6 py-4">{sale.product_name_snapshot}</td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1">
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                                  sale.sale_status === 'completed' ? 'text-green-600 bg-green-50' : 
                                  sale.sale_status === 'paid' ? 'text-blue-600 bg-blue-50' : 
                                  sale.sale_status === 'in_production' ? 'text-orange-600 bg-orange-50' : 
                                  'text-gray-600 bg-gray-50'
                                }`}>
                                  {sale.sale_status}
                                </span>
                                {sale.production_status && sale.production_status !== 'novo' && (
                                  <span className="text-[9px] font-bold text-orange-500 uppercase flex items-center gap-1">
                                    <div className="h-1 w-1 rounded-full bg-orange-500" />
                                    {sale.production_status}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right font-medium text-gray-900">
                              R$ {sale.final_sale_price?.toFixed(2).replace('.', ',')}
                            </td>
                            <td className="px-6 py-4 text-center">
                              <div className="inline-flex items-center gap-1">
                                {phone ? (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 text-[#25D366] hover:bg-[#25D366]/10 rounded-lg transition-colors"
                                    title="Enviar WhatsApp"
                                  >
                                    <MessageCircle className="h-4 w-4" />
                                  </a>
                                ) : (
                                  <span className="p-2 text-gray-300" title="Sem WhatsApp">
                                    <MessageCircle className="h-4 w-4" />
                                  </span>
                                )}
                                <button 
                                  onClick={() => handleEdit(sale)}
                                  className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                  title="Editar Venda"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button 
                                  onClick={() => handleDeleteClick(sale.id)}
                                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Excluir Venda"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {sales.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                            Nenhuma venda registrada ainda.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {loadingOrders ? (
                  <div className="bg-white rounded-xl border border-gray-100 p-10 text-center text-gray-400">
                    Carregando pedidos do site...
                  </div>
                ) : siteOrders.length === 0 ? (
                  <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
                    Nenhum pedido recebido pelo site ainda.
                  </div>
                ) : (
                  siteOrders.map((order) => (
                    <div key={order.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-3">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-900 text-white">
                              {order.reference_code}
                            </span>
                            <h3 className="font-bold text-gray-900">{order.customer_name}</h3>
                            <span className="text-xs text-gray-500">{order.customer_whatsapp}</span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1">
                            Entrega: {order.delivery_mode} {order.city ? `• ${order.city}` : ''} {order.cep ? `(CEP ${order.cep})` : ''} •{' '}
                            {new Date(order.created_at).toLocaleString('pt-BR')}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                            className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700"
                          >
                            <option value="iniciado pelo site">Iniciado pelo site</option>
                            <option value="aguardando confirmação">Aguardando confirmação</option>
                            <option value="confirmado">Confirmado</option>
                            <option value="em produção">Em produção</option>
                            <option value="pronto">Pronto</option>
                            <option value="enviado">Enviado</option>
                            <option value="entregue">Entregue</option>
                            <option value="cancelado">Cancelado</option>
                          </select>
                          <a
                            href={buildWhatsAppLink(
                              order.customer_whatsapp,
                              `Olá ${order.customer_name}! Sobre seu pedido ${order.reference_code} na AM3D Impressões:`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-9 px-3 rounded-xl bg-[#25D366] text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </a>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {(order.items || []).map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 px-3 py-2 rounded-xl">
                            <div>
                              <span className="font-semibold text-gray-800">{item.quantity}x {item.name}</span>
                              {[item.variation_name, item.color, item.size, item.material, item.customization]
                                .filter(Boolean)
                                .length > 0 && (
                                <p className="text-[11px] text-gray-500">
                                  {[item.variation_name, item.color, item.size, item.material, item.customization]
                                    .filter(Boolean)
                                    .join(' • ')}
                                </p>
                              )}
                            </div>
                            <span className="font-bold text-gray-800">
                              {item.on_request || item.subtotal === null
                                ? 'Sob consulta'
                                : `R$ ${Number(item.subtotal).toFixed(2).replace('.', ',')}`}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between text-xs pt-1 text-gray-500">
                        <span>{order.notes ? `Obs: ${order.notes}` : ''}</span>
                        <span className="text-sm font-bold text-gray-900">
                          Total: {order.total === null ? 'Sob consulta' : `R$ ${Number(order.total).toFixed(2).replace('.', ',')}`}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-4 mb-6">
              <button onClick={() => { setView('list'); resetForm(); }} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{editingSaleId ? 'Editar Venda' : 'Nova Venda'}</h1>
                <p className="text-gray-500 text-sm mt-1">
                  {editingSaleId ? `Editando pedido ${sales.find(s => s.id === editingSaleId)?.sale_number}` : 'Preencha os dados para calcular o custo e gerar o pedido.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Coluna Esquerda: Dados da Venda */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Bloco 1 & 2: Cliente e Info */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <User className="h-5 w-5 text-primary" /> Dados do Cliente & Venda
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">CPF do Cliente</label>
                      <input 
                        type="text" 
                        value={customer.cpf} 
                        onChange={e => setCustomer({...customer, cpf: e.target.value})} 
                        onBlur={handleCpfBlur}
                        className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" 
                        placeholder="000.000.000-00" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Cliente</label>
                      <input type="text" value={customer.name} onChange={e => setCustomer({...customer, name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" placeholder="Ex: João Silva" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp</label>
                      <input type="text" value={customer.whatsapp} onChange={e => setCustomer({...customer, whatsapp: e.target.value})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" placeholder="(11) 99999-9999" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Cupom de Desconto</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={couponCode} 
                          onChange={e => setCouponCode(e.target.value)} 
                          className="flex-1 border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none uppercase" 
                          placeholder="Ex: BEMVINDO" 
                        />
                        <button 
                          onClick={() => validateCoupon(couponCode)}
                          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                        >
                          Aplicar
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status da Venda</label>
                      <select value={saleStatus} onChange={e => setSaleStatus(e.target.value)} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white">
                        <option value="draft">Rascunho / Orçamento</option>
                        <option value="awaiting_payment">Aguardando Pagamento</option>
                        <option value="paid">Pago (Em fila)</option>
                        <option value="in_production">Em Produção</option>
                        <option value="completed">Concluído</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status Produção</label>
                      <select value={productionStatus} onChange={e => setProductionStatus(e.target.value)} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white font-medium">
                        <option value="novo">Novo pedido</option>
                        <option value="em_producao">Em produção</option>
                        <option value="produzido">Produzido</option>
                        <option value="pronto_envio">Pronto para envio</option>
                        <option value="enviado">Enviado</option>
                        <option value="finalizado">Finalizado</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status Pagamento</label>
                      <select value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white font-medium">
                        <option value="pendente">Pendente</option>
                        <option value="parcial">Parcialmente pago</option>
                        <option value="pago">Pago</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prioridade</label>
                      <select value={priority} onChange={e => setPriority(e.target.value)} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white font-medium">
                        <option value="normal">Normal</option>
                        <option value="alta">Alta</option>
                        <option value="urgente">Urgente</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Canal de Venda</label>
                      <select value={sourceChannel} onChange={e => setSourceChannel(e.target.value)} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white">
                        <option value="whatsapp">WhatsApp</option>
                        <option value="instagram">Instagram</option>
                        <option value="site">Site</option>
                        <option value="manual">Manual / Presencial</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Bloco 3: Produto */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Package className="h-5 w-5 text-primary" /> Produto
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Selecionar Produto Existente</label>
                      <select 
                        className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white"
                        onChange={(e) => {
                          const selected = products.find(p => p.id === e.target.value);
                          if (selected) {
                            setProduct({
                              id: selected.id,
                              name: selected.name,
                              type: selected.product_type || 'standard',
                              description: selected.description || ''
                            });
                            setPricing(prev => ({ ...prev, finalPrice: Number(selected.price || selected.default_sale_price || 0) }));
                          } else {
                            setProduct({ id: '', name: '', type: 'custom', description: '' });
                          }
                        }}
                      >
                        <option value="">-- Produto Customizado --</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Produto (ou Customizado)</label>
                      <input type="text" value={product.name} onChange={e => setProduct({...product, name: e.target.value})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" placeholder="Ex: Chaveiro Personalizado" />
                      {!product.id && (
                        <div className="flex items-center gap-2 mt-2">
                          <Switch checked={publishToSite} onCheckedChange={setPublishToSite} />
                          <span className="text-xs text-gray-500">Publicar no catálogo do site?</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Produto</label>
                      <select value={product.type} onChange={e => setProduct({...product, type: e.target.value})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white">
                        <option value="custom">Customizado (3D)</option>
                        <option value="standard">Padrão (Revenda)</option>
                        <option value="service">Serviço</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prazo de Entrega</label>
                      <input type="text" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" placeholder="Ex: 3 dias úteis" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Descrição / Detalhes</label>
                    <textarea value={product.description} onChange={e => setProduct({...product, description: e.target.value})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none h-20 resize-none" placeholder="Cores, nomes para gravar, etc..." />
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Observações Internas (Somente Admin)</label>
                    <textarea value={internalNotes} onChange={e => setInternalNotes(e.target.value)} className="w-full border border-orange-100 bg-orange-50/20 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-200 focus:border-orange-300 outline-none h-20 resize-none text-sm" placeholder="Anotações para produção ou financeiro..." />
                  </div>
                </div>

                {/* Bloco 4: Filamentos */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <Printer className="h-5 w-5 text-primary" /> Filamentos (Material)
                    </h2>
                    <button onClick={() => setFilaments([...filaments, { id: Date.now(), color: '', pricePerKg: 120, grams: 0 }])} className="text-sm text-primary font-medium hover:underline flex items-center gap-1">
                      <Plus className="h-4 w-4" /> Adicionar Cor
                    </button>
                  </div>
                  <div className="space-y-3">
                    {filaments.map((f, index) => (
                      <div key={f.id} className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
                        <div className="flex-1">
                          <label className="block text-xs text-gray-500 mb-1">Cor / Material</label>
                          <input type="text" value={f.color} onChange={e => { const newF = [...filaments]; newF[index].color = e.target.value; setFilaments(newF); }} className="w-full border border-gray-200 rounded-md px-3 py-1.5 text-sm outline-none" placeholder="Ex: PLA Preto" />
                        </div>
                        <div className="w-24">
                          <label className="block text-xs text-gray-500 mb-1">Preço/Kg (R$)</label>
                          <input type="number" value={f.pricePerKg} onChange={e => { const newF = [...filaments]; newF[index].pricePerKg = Number(e.target.value); setFilaments(newF); }} className="w-full border border-gray-200 rounded-md px-3 py-1.5 text-sm outline-none" />
                        </div>
                        <div className="w-24">
                          <label className="block text-xs text-gray-500 mb-1">Gramas (g)</label>
                          <input type="number" value={f.grams} onChange={e => { const newF = [...filaments]; newF[index].grams = Number(e.target.value); setFilaments(newF); }} className="w-full border border-gray-200 rounded-md px-3 py-1.5 text-sm outline-none" />
                        </div>
                        <div className="w-24 pt-5 text-right font-medium text-gray-700 text-sm">
                          R$ {((f.pricePerKg / 1000) * f.grams).toFixed(2).replace('.', ',')}
                        </div>
                        <div className="pt-5">
                          <button onClick={() => setFilaments(filaments.filter(item => item.id !== f.id))} className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bloco 5: Energia */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Zap className="h-5 w-5 text-primary" /> Energia Elétrica
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Potência da Impressora (W)</label>
                      <input type="number" value={energy.watts} onChange={e => setEnergy({...energy, watts: Number(e.target.value)})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tempo de Impressão (Min)</label>
                      <input type="number" value={energy.minutes} onChange={e => setEnergy({...energy, minutes: Number(e.target.value)})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Valor do kWh (R$)</label>
                      <input type="number" step="0.01" value={energy.pricePerKwh} onChange={e => setEnergy({...energy, pricePerKwh: Number(e.target.value)})} className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" />
                    </div>
                  </div>
                </div>

                {/* Bloco 6: Outros Custos */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" /> Outros Custos
                    </h2>
                    <button onClick={() => setOtherCosts([...otherCosts, { id: Date.now(), description: '', value: 0 }])} className="text-sm text-primary font-medium hover:underline flex items-center gap-1">
                      <Plus className="h-4 w-4" /> Adicionar Custo
                    </button>
                  </div>
                  <div className="space-y-3">
                    {otherCosts.map((c, index) => (
                      <div key={c.id} className="flex items-center gap-3">
                        <div className="flex-1">
                          <input type="text" value={c.description} onChange={e => { const newC = [...otherCosts]; newC[index].description = e.target.value; setOtherCosts(newC); }} className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm outline-none" placeholder="Ex: Embalagem, Etiqueta, Argola..." />
                        </div>
                        <div className="w-32">
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">R$</span>
                            <input type="number" value={c.value} onChange={e => { const newC = [...otherCosts]; newC[index].value = Number(e.target.value); setOtherCosts(newC); }} className="w-full border border-gray-200 rounded-md pl-8 pr-3 py-2 text-sm outline-none" />
                          </div>
                        </div>
                        <button onClick={() => setOtherCosts(otherCosts.filter(item => item.id !== c.id))} className="p-2 text-red-500 hover:bg-red-50 rounded-md transition-colors">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Coluna Direita: Precificação e Ações */}
              <div className="space-y-6">
                
                {/* Bloco 7: Precificação */}
                <div className="bg-gray-900 rounded-xl shadow-lg p-6 text-white sticky top-6">
                  <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" /> Precificação
                  </h2>
                  
                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>Custo Filamento:</span>
                      <span>R$ {filamentTotal.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>Custo Energia:</span>
                      <span>R$ {energyTotal.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>Outros Custos:</span>
                      <span>R$ {otherCostsTotal.toFixed(2).replace('.', ',')}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-sm text-green-400 font-medium">
                        <span>Desconto ({couponCode}):</span>
                        <span>- R$ {discountAmount.toFixed(2).replace('.', ',')}</span>
                      </div>
                    )}
                    <div className="pt-4 border-t border-gray-800 flex justify-between font-medium text-white">
                      <span>Custo Total:</span>
                      <span>R$ {totalCost.toFixed(2).replace('.', ',')}</span>
                    </div>
                  </div>

                  <div className="space-y-4 bg-gray-800 p-4 rounded-lg mb-6">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Margem de Lucro</label>
                      <div className="flex gap-2">
                        <select value={pricing.profitMode} onChange={e => setPricing({...pricing, profitMode: e.target.value})} className="bg-gray-700 border-none rounded-md px-2 py-1.5 text-sm text-white outline-none w-1/3">
                          <option value="percent">%</option>
                          <option value="fixed">R$</option>
                        </select>
                        <input type="number" value={pricing.profitValue} onChange={e => setPricing({...pricing, profitValue: Number(e.target.value)})} className="bg-gray-700 border-none rounded-md px-3 py-1.5 text-sm text-white outline-none w-2/3" />
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">Preço Sugerido:</span>
                      <span className="text-primary font-bold">R$ {suggestedPrice.toFixed(2).replace('.', ',')}</span>
                    </div>
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-300 mb-2">Preço Final de Venda (R$)</label>
                    <input 
                      type="number" 
                      value={pricing.finalPrice} 
                      onChange={e => setPricing({...pricing, finalPrice: Number(e.target.value)})} 
                      className="w-full bg-white text-gray-900 border-none rounded-lg px-4 py-3 text-xl font-bold focus:ring-2 focus:ring-primary outline-none" 
                    />
                    {discountAmount > 0 && (
                      <div className="mt-2 text-sm text-primary font-bold">
                        Total com desconto: R$ {finalPriceAfterDiscount.toFixed(2).replace('.', ',')}
                      </div>
                    )}
                    <div className="mt-2 text-xs text-gray-400 text-right">
                      Margem real: <span className={margin >= 0 ? 'text-green-400' : 'text-red-400'}>{margin.toFixed(1)}%</span>
                    </div>
                  </div>

                  {/* Bloco 8: Ações */}
                  <div className="space-y-3">
                    <button 
                      onClick={handleSave}
                      disabled={saving}
                      className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {saving ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <><Save className="h-5 w-5" /> {editingSaleId ? 'Atualizar Venda' : 'Salvar Venda'}</>}
                    </button>
                    
                    {customer.whatsapp ? (
                      <a
                        href={formWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
                      >
                        <MessageCircle className="h-5 w-5" /> Enviar WhatsApp
                      </a>
                    ) : (
                      <button
                        disabled
                        className="w-full bg-[#25D366] text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 opacity-50"
                      >
                        <MessageCircle className="h-5 w-5" /> Enviar WhatsApp
                      </button>
                    )}

                    <button 
                      onClick={handleGeneratePix}
                      className="w-full bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
                    >
                      <QrCode className="h-5 w-5" /> Gerar Pix
                    </button>
                  </div>

                </div>
              </div>
            </div>

          </>
        )}

        {/* Pix Modal */}
        {showPixModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl relative">
              <button 
                onClick={() => setShowPixModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
              
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <QrCode className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Pagamento via Pix</h3>
                <p className="text-gray-500 text-sm mt-1">Escaneie o QR Code ou copie o código</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl flex justify-center mb-6 border border-gray-100">
                <QRCodeSVG value={pixPayload} size={200} level="M" includeMargin={true} />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Pix Copia e Cola</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    readOnly 
                    value={pixPayload} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-600 outline-none"
                  />
                  <button 
                    onClick={copyPix}
                    className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg transition-colors flex items-center justify-center"
                  >
                    {copied ? <CheckCircle2 className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Deletar Venda */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl">
              <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                <Trash2 className="h-8 w-8 text-red-500" />
              </div>
              
              <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">
                Excluir Venda?
              </h3>
              <p className="text-gray-500 text-center mb-8">
                Esta ação removerá permanentemente o pedido e todos os custos associados. O estoque não será devolvido automaticamente.
              </p>

              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 px-6 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all flex items-center justify-center gap-2 shadow-sm shadow-red-200"
                >
                  {deleting ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <Trash2 className="h-5 w-5" />}
                  Excluir
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
