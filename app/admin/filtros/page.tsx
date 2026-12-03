'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/admin/AdminLayout';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { ProductFilter } from '@/lib/types';
import DeleteConfirmDialog from '@/components/admin/DeleteConfirmDialog';

const inputClass = "w-full h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all";

export default function AdminFilters() {
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [filterToDelete, setFilterToDelete] = useState<string | null>(null);
  const [editing, setEditing] = useState<ProductFilter | null>(null);
  const [form, setForm] = useState<Partial<ProductFilter>>({ name: '', active: true });

  const queryClient = useQueryClient();
  const inv = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-filters'] });
    queryClient.invalidateQueries({ queryKey: ['product-filters'] });
  };

  const { data: filters, isLoading, isError, error } = useQuery<ProductFilter[]>({ 
    queryKey: ['admin-filters'], 
    queryFn: async () => {
      const { data, error } = await supabase.from('product_filters').select('*');
      if (error) throw error;
      return data as ProductFilter[];
    }
  });

  const createMutation = useMutation({ 
    mutationFn: async (data: Partial<ProductFilter>) => {
      const cleanData = { ...data };
      delete (cleanData as any).id;
      const { error } = await supabase.from('product_filters').insert([cleanData]);
      if (error) throw error;
    }, 
    onSuccess: () => { inv(); toast.success('Filtro criado!'); setModalOpen(false); },
    onError: (error: any) => {
      toast.error('Erro ao criar filtro: ' + error.message);
    }
  });

  const updateMutation = useMutation({ 
    mutationFn: async ({ id, data }: { id: string, data: Partial<ProductFilter> }) => {
      const cleanData = { ...data };
      delete (cleanData as any).id;
      const { error } = await supabase.from('product_filters').update(cleanData).eq('id', id);
      if (error) throw error;
    }, 
    onSuccess: () => { inv(); toast.success('Atualizado!'); setModalOpen(false); },
    onError: (error: any) => {
      toast.error('Erro ao atualizar filtro: ' + error.message);
    }
  });

  const deleteMutation = useMutation({ 
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('product_filters').delete().eq('id', id);
      if (error) throw error;
    }, 
    onSuccess: () => { 
      inv(); 
      toast.success('Excluído!'); 
      setDeleteDialogOpen(false);
      setFilterToDelete(null);
    },
    onError: (error: any) => {
      toast.error('Erro ao excluir filtro: ' + error.message);
    }
  });

  const openNew = () => { setEditing(null); setForm({ name: '', active: true }); setModalOpen(true); };
  const openEdit = (f: ProductFilter) => { setEditing(f); setForm({ ...f }); setModalOpen(true); };
  
  const handleDeleteClick = (id: string) => {
    setFilterToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (filterToDelete) {
      deleteMutation.mutate(filterToDelete);
    }
  };

  const handleSubmit = () => {
    if (!form.name) { toast.error('Nome é obrigatório'); return; }
    editing ? updateMutation.mutate({ id: editing.id, data: form }) : createMutation.mutate(form);
  };

  return (
    <AdminLayout>
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Filtros</h1>
            <p className="text-gray-400 text-sm mt-0.5">Tags para organizar os produtos</p>
          </div>
          <button onClick={openNew} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-all shadow-sm shadow-primary/25">
            <Plus className="h-4 w-4" /> Novo Filtro
          </button>
        </div>
        <p className="text-xs text-gray-400 mb-5 bg-orange-50 border border-orange-100 rounded-xl px-4 py-2.5 inline-block">
          💡 Crie filtros como &quot;Articulado&quot;, &quot;Personalizado&quot;, &quot;Miniatura&quot; para ajudar clientes a encontrar produtos.
        </p>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {isLoading ? (
            <div className="divide-y divide-gray-50">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 shrink-0" />
                  <div className="flex-1 h-4 bg-gray-100 rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="text-center py-16 text-red-500">
              <p className="font-medium">Erro ao carregar filtros</p>
              <p className="text-xs mt-1">{(error as any)?.message}</p>
            </div>
          ) : (filters || []).length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <SlidersHorizontal className="h-12 w-12 mx-auto mb-3 text-gray-200" />
              <p className="font-medium">Nenhum filtro cadastrado</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {(filters || []).map(f => (
                <div key={f.id} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 text-sm">{f.name}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${f.active !== false ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                    {f.active !== false ? 'Ativo' : 'Inativo'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(f)} className="p-2 rounded-xl text-gray-400 hover:text-primary hover:bg-orange-50 transition-colors"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => handleDeleteClick(f.id)} className="p-2 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-sm bg-white border-0 rounded-3xl shadow-2xl">
            <DialogHeader><DialogTitle className="font-heading text-xl">{editing ? 'Editar Filtro' : 'Novo Filtro'}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Nome *</label>
                <input className={inputClass} value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Ex: Articulado" />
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
          description="Esta ação excluirá permanentemente este filtro."
        />
      </div>
    </AdminLayout>
  );
}
