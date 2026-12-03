'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/admin/AdminLayout';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, FolderOpen, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Category } from '@/lib/types';
import DeleteConfirmDialog from '@/components/admin/DeleteConfirmDialog';

const inputClass =
  'w-full h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all';

const EMOJI_GROUPS = {
  Populares: ['🔑', '🏠', '🦎', '🏰', '📦', '🎁', '🎨', '🧸', '🎮', '🧩', '⭐', '🔥', '✨', '❤️', '💎'],
  Objetos: ['💡', '🛠️', '⚙️', '💎', '🚀', '🤖', '📱', '💻', '📷', '🎧', '🎸', '📚', '✏️', '🔍', '🔒', '🛋️', '🖼️', '🛍️', '🎁', '📦', '🏷️', '📌', '🔧', '🛡️'],
  Animais: ['🐱', '🐶', '🦁', '🐯', '🦄', '🐸', '🐢', '🦎', '🐍', '🐉', '🦕', '🦖', '🐬', '🐙', '🦋'],
  Natureza: ['🌵', '🎄', '🌲', '🌱', '🌿', '🍀', '🍄', '🌹', '🌸', '🌻', '🌙', '⭐', '⚡', '🌈', '🔥'],
};

function generateSlug(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function AdminCategories() {
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [form, setForm] = useState<Partial<Category>>({
    name: '',
    slug: '',
    description: '',
    image_url: '',
    active: true,
    order: 0,
    icon: '📦',
  });
  const [activeEmojiGroup, setActiveEmojiGroup] = useState<string>('Populares');

  const queryClient = useQueryClient();
  const inv = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const { data: categories, isLoading, isError, error } = useQuery<Category[]>({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('order', { ascending: true });
      if (error) throw error;
      return data as Category[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<Category>) => {
      const cleanData = {
        name: (data.name || '').trim(),
        slug: (data.slug || generateSlug(data.name || '')).trim(),
        description: data.description || null,
        icon: data.icon || '📦',
        image_url: data.image_url || null,
        order: Number(data.order) || 0,
        active: data.active !== false,
      };
      const { error } = await supabase.from('categories').insert([cleanData]);
      if (error) throw error;
    },
    onSuccess: () => {
      inv();
      toast.success('Categoria criada!');
      setModalOpen(false);
    },
    onError: (err: any) => {
      toast.error('Erro ao criar categoria: ' + err.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Category> }) => {
      const cleanData = {
        name: (data.name || '').trim(),
        slug: (data.slug || generateSlug(data.name || '')).trim(),
        description: data.description || null,
        icon: data.icon || '📦',
        image_url: data.image_url || null,
        order: Number(data.order) || 0,
        active: data.active !== false,
      };
      const { error } = await supabase.from('categories').update(cleanData).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      inv();
      toast.success('Categoria atualizada!');
      setModalOpen(false);
    },
    onError: (err: any) => {
      toast.error('Erro ao atualizar categoria: ' + err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      inv();
      toast.success('Excluído!');
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    },
    onError: (err: any) => {
      toast.error('Erro ao excluir categoria: ' + err.message);
    },
  });

  const openNew = () => {
    setEditing(null);
    setSlugTouched(false);
    setForm({ name: '', slug: '', description: '', image_url: '', active: true, order: 0, icon: '📦' });
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setSlugTouched(true);
    setForm({ ...c });
    setModalOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'categories');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro no upload');
      setForm((prev) => ({ ...prev, image_url: data.url }));
      toast.success('Imagem da categoria enviada!');
    } catch (err: any) {
      toast.error(err.message || 'Erro ao enviar imagem');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = () => {
    if (!form.name?.trim()) {
      toast.error('Informe o nome da categoria.');
      return;
    }
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-heading font-bold text-gray-900">Gerenciar Categorias</h2>
            <p className="text-sm text-gray-500">Organize seus produtos e imagens para desktop e mobile</p>
          </div>
          <button
            onClick={openNew}
            className="bg-primary text-white px-5 py-2.5 rounded-2xl font-bold flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
          >
            <Plus size={20} />
            Nova Categoria
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            [1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm animate-pulse">
                <div className="w-12 h-12 bg-gray-100 rounded-2xl mb-4" />
                <div className="h-4 bg-gray-100 rounded w-2/3 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-full mb-4" />
              </div>
            ))
          ) : isError ? (
            <div className="col-span-full text-center py-12 text-red-500">
              <p className="font-bold">Erro ao carregar categorias</p>
              <p className="text-xs">{(error as any)?.message}</p>
            </div>
          ) : (categories || []).length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-400">
              <FolderOpen className="mx-auto h-12 w-12 mb-3 opacity-20" />
              <p>Nenhuma categoria encontrada</p>
            </div>
          ) : (
            (categories || []).map((category) => (
              <div
                key={category.id}
                className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    {category.image_url ? (
                      <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-gray-100 border border-gray-100">
                        <Image
                          src={category.image_url}
                          alt={category.name}
                          fill
                          className="object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-2xl">
                        {category.icon || '📦'}
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-gray-900">{category.name}</h3>
                      <p className="text-[11px] font-mono text-gray-400">/{category.slug || generateSlug(category.name)}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEdit(category)}
                      className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      onClick={() => {
                        setCategoryToDelete(category.id);
                        setDeleteDialogOpen(true);
                      }}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-gray-500 line-clamp-2 mb-4 h-8">
                  {category.description || 'Sem descrição'}
                </p>

                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${category.active ? 'bg-green-500' : 'bg-gray-300'}`} />
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      {category.active ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>
                  <span className="text-[10px] font-black bg-gray-100 text-gray-500 px-2 py-1 rounded-lg">
                    ORDEM: {category.order}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="w-[min(calc(100vw-1.5rem),480px)] bg-white border-0 rounded-3xl shadow-2xl p-0 overflow-hidden outline-none">
            <DialogHeader className="px-5 pt-6 pb-2">
              <DialogTitle className="font-heading text-xl">
                {editing ? 'Editar Categoria' : 'Nova Categoria'}
              </DialogTitle>
            </DialogHeader>

            <div className="px-5 py-2 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                  Ícone / Emoji
                </label>
                <div className="bg-gray-50 rounded-2xl border border-gray-100 p-3">
                  <div className="flex gap-1.5 mb-3 overflow-x-auto pb-2 scrollbar-hide">
                    {Object.keys(EMOJI_GROUPS).map((group) => (
                      <button
                        type="button"
                        key={group}
                        onClick={() => setActiveEmojiGroup(group)}
                        className={`text-[9px] uppercase font-black px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap shadow-sm ${
                          activeEmojiGroup === group
                            ? 'bg-primary text-white shadow-primary/20'
                            : 'bg-white text-gray-400 border border-gray-100'
                        }`}
                      >
                        {group}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
                    {Array.from(new Set(EMOJI_GROUPS[activeEmojiGroup as keyof typeof EMOJI_GROUPS])).map((emoji, idx) => (
                      <button
                        type="button"
                        key={`${activeEmojiGroup}-${emoji}-${idx}`}
                        onClick={() => setForm((p) => ({ ...p, icon: emoji }))}
                        className={`w-9 h-9 flex items-center justify-center rounded-xl text-lg transition-all ${
                          form.icon === emoji
                            ? 'bg-primary text-white scale-105 shadow-md shadow-primary/25'
                            : 'bg-white hover:bg-gray-100 border border-gray-100'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Nome *
                  </label>
                  <input
                    className={inputClass}
                    value={form.name || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((p) => ({
                        ...p,
                        name: val,
                        slug: slugTouched ? p.slug : generateSlug(val),
                      }));
                    }}
                    placeholder="Ex: Chaveiros"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Slug da URL
                  </label>
                  <input
                    className={`${inputClass} font-mono text-xs`}
                    value={form.slug || ''}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((p) => ({ ...p, slug: generateSlug(e.target.value) }));
                    }}
                    placeholder="ex: chaveiros"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Descrição
                  </label>
                  <input
                    className={inputClass}
                    value={form.description || ''}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Breve descrição..."
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Imagem do Card Mobile (opcional)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      className={`${inputClass} flex-1`}
                      value={form.image_url || ''}
                      onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                      placeholder="https://... ou /images/..."
                    />
                    <label className="h-10 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                      <input type="file" accept="image/*" className="hidden" onChange={handleUploadImage} />
                      {uploadingImage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      Upload
                    </label>
                  </div>
                  {form.image_url && (
                    <div className="relative mt-2 h-24 w-full rounded-2xl overflow-hidden border border-gray-100 bg-gray-50">
                      <Image
                        src={form.image_url}
                        alt="Pré-visualização"
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-[2]">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Ordem
                  </label>
                  <input
                    type="number"
                    className={inputClass}
                    value={form.order ?? 0}
                    onChange={(e) => setForm((p) => ({ ...p, order: parseInt(e.target.value, 10) || 0 }))}
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Status
                  </label>
                  <div className="h-10 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-100">
                    <Switch checked={form.active !== false} onCheckedChange={(c) => setForm((p) => ({ ...p, active: c }))} />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="p-5 bg-gray-50/50 border-t border-gray-100">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-gray-700 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="bg-primary text-white px-6 py-2 rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                {editing ? 'Salvar Alterações' : 'Criar Categoria'}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DeleteConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={() => categoryToDelete && deleteMutation.mutate(categoryToDelete)}
          loading={deleteMutation.isPending}
          description="Esta ação excluirá permanentemente esta categoria. Os produtos vinculados a ela ficarão sem categoria."
        />
      </div>
    </AdminLayout>
  );
}
