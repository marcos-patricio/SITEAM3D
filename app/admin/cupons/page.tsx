'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/admin/AdminLayout';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, Tag, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Coupon } from '@/lib/types';
import DeleteConfirmDialog from '@/components/admin/DeleteConfirmDialog';

const inputClass = "w-full h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function AdminCoupons() {
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [couponToDelete, setCouponToDelete] = useState<string | null>(null);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<Partial<Coupon>>({ code: '', discount_type: 'percentage', discount_value: 0, active: true, min_purchase: 0 });

  const queryClient = useQueryClient();
  const inv = () => queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });

  const { data: coupons, isLoading, isError, error } = useQuery<Coupon[]>({ 
    queryKey: ['admin-coupons'], 
    queryFn: async () => {
      const { data, error } = await supabase.from('coupons').select('*');
      if (error) throw error;
      return data as Coupon[];
    }
  });

  const createMutation = useMutation({ 
    mutationFn: async (data: Partial<Coupon>) => {
      const cleanData = { ...data };
      delete (cleanData as any).id;
      const { error } = await supabase.from('coupons').insert([cleanData]);
      if (error) throw error;
    }, 
    onSuccess: () => { inv(); toast.success('Cupom criado!'); setModalOpen(false); },
    onError: (error: any) => {
      toast.error('Erro ao criar cupom: ' + error.message);
    }
  });

  const updateMutation = useMutation({ 
    mutationFn: async ({ id, data }: { id: string, data: Partial<Coupon> }) => {
      const cleanData = { ...data };
      delete (cleanData as any).id;
      const { error } = await supabase.from('coupons').update(cleanData).eq('id', id);
      if (error) throw error;
    }, 
    onSuccess: () => { inv(); toast.success('Atualizado!'); setModalOpen(false); },
    onError: (error: any) => {
      toast.error('Erro ao atualizar cupom: ' + error.message);
    }
  });

  const deleteMutation = useMutation({ 
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('coupons').delete().eq('id', id);
      if (error) throw error;
    }, 
    onSuccess: () => { 
      inv(); 
      toast.success('Excluído!'); 
      setDeleteDialogOpen(false);
      setCouponToDelete(null);
    },
    onError: (error: any) => {
      toast.error('Erro ao excluir cupom: ' + error.message);
    }
  });

  const openNew = () => { setEditing(null); setForm({ code: '', discount_type: 'percentage', discount_value: 0, active: true, min_purchase: 0 }); setModalOpen(true); };
  const openEdit = (c: Coupon) => { setEditing(c); setForm({ ...c }); setModalOpen(true); };
  
  const handleDeleteClick = (id: string) => {
    setCouponToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (couponToDelete) {
      deleteMutation.mutate(couponToDelete);
    }
  };

  const handleSubmit = () => {
    if (!form.code || form.discount_value === undefined) { toast.error('Código e desconto são obrigatórios'); return; }
    const data = { ...form, code: form.code.toUpperCase() };
    if (editing?.id) {
      updateMutation.mutate({ id: editing.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const copyCode = (code: string) => { navigator.clipboard.writeText(code); toast.success('Código copiado!'); };

  return (
    <AdminLayout>
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Cupons</h1>
            <p className="text-gray-400 text-sm mt-0.5">{(coupons || []).length} cupom(ns) cadastrado(s)</p>
          </div>
          <button onClick={openNew} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-all shadow-sm shadow-primary/25">
            <Plus className="h-4 w-4" /> Novo Cupom
          </button>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {isLoading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
                <div className="w-10 h-10 rounded-xl bg-gray-100 mb-3" />
                <div className="h-4 bg-gray-100 rounded w-1/2 mb-2" />
                <div className="h-6 bg-gray-100 rounded w-1/3 mb-4" />
                <div className="flex gap-2">
                  <div className="flex-1 h-8 bg-gray-100 rounded-xl" />
                  <div className="w-8 h-8 bg-gray-100 rounded-xl" />
                </div>
              </div>
            ))
          ) : isError ? (
            <div className="col-span-full text-center py-16 text-red-500">
              <p className="font-medium">Erro ao carregar cupons</p>
              <p className="text-xs mt-1">{(error as any)?.message}</p>
            </div>
          ) : (coupons || []).length === 0 ? (
            <div className="col-span-full text-center py-16 text-gray-400 bg-white rounded-2xl border border-gray-100">
              <Tag className="h-12 w-12 mx-auto mb-3 text-gray-200" />
              <p className="font-medium">Nenhum cupom cadastrado</p>
            </div>
          ) : (
            (coupons || []).map(c => (
              <div key={c.id} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                    <Tag className="h-5 w-5 text-primary" />
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${c.active ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                    {c.active ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-mono font-bold text-lg text-gray-900 tracking-wider">{c.code}</p>
                  <button onClick={() => copyCode(c.code)} className="text-gray-300 hover:text-primary transition-colors"><Copy className="h-3.5 w-3.5" /></button>
                </div>
                <p className="text-primary font-bold text-2xl font-heading">
                  {c.discount_type === 'percentage' ? `${c.discount_value}%` : `R$ ${c.discount_value.toFixed(2).replace('.', ',')}`}
                  <span className="text-sm font-medium text-gray-400 ml-1">OFF</span>
                </p>
                {c.min_purchase > 0 && <p className="text-xs text-gray-400 mt-1">Pedido mínimo: R$ {c.min_purchase.toFixed(2).replace('.', ',')}</p>}
                <div className="flex gap-2 mt-4">
                  <button onClick={() => openEdit(c)} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:border-primary hover:text-primary transition-colors">
                    <Pencil className="h-3.5 w-3.5" /> Editar
                  </button>
                  <button onClick={() => c.id && handleDeleteClick(c.id)} className="p-2 rounded-xl border border-gray-200 text-gray-400 hover:border-red-200 hover:text-red-500 hover:bg-red-50 transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-sm bg-white border-0 rounded-3xl shadow-2xl">
            <DialogHeader><DialogTitle className="font-heading text-xl">{editing ? 'Editar Cupom' : 'Novo Cupom'}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Código *</label>
                <input className={`${inputClass} font-mono tracking-widest`} value={form.code} onChange={(e) => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="BEMVINDO" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Tipo de Desconto</label>
                <Select value={form.discount_type} onValueChange={(v: any) => setForm(p => ({ ...p, discount_type: v }))}>
                  <SelectTrigger className="h-10 rounded-xl border-gray-200">
                    <SelectValue placeholder="Selecionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Porcentagem (%)</SelectItem>
                    <SelectItem value="fixed">Valor Fixo (R$)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  {form.discount_type === 'percentage' ? 'Desconto (%) *' : 'Desconto (R$) *'}
                </label>
                <input className={inputClass} type="number" value={form.discount_value} onChange={(e) => setForm(p => ({ ...p, discount_value: parseFloat(e.target.value) || 0 }))} placeholder="10" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Valor mínimo (R$)</label>
                <input className={inputClass} type="number" step="0.01" value={form.min_purchase} onChange={(e) => setForm(p => ({ ...p, min_purchase: parseFloat(e.target.value) || 0 }))} placeholder="0,00" />
              </div>
              <div className="flex items-center justify-between py-2">
                <p className="text-sm font-medium text-gray-700">Ativo</p>
                <Switch checked={form.active} onCheckedChange={(v) => setForm(p => ({ ...p, active: v }))} />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <button onClick={() => setModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
              <button onClick={handleSubmit} className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-all shadow-sm">{editing ? 'Salvar' : 'Criar'}</button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <DeleteConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={confirmDelete}
          loading={deleteMutation.isPending}
          description="Esta ação excluirá permanentemente este cupom de desconto."
        />
    </AdminLayout>
  );
}
