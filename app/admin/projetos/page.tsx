'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AdminLayout from '@/components/admin/AdminLayout';
import DeleteConfirmDialog from '@/components/admin/DeleteConfirmDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Project } from '@/lib/types';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Layers, Upload, Loader2 } from 'lucide-react';

const inputClass =
  'w-full h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all';

export default function AdminProjectsPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState<Partial<Project>>({
    title: '',
    description: '',
    category: '',
    material: 'PLA',
    image_url: '',
    images: [],
    order: 0,
    active: true,
  });

  const { data: projects = [], isLoading, isError, error } = useQuery<Project[]>({
    queryKey: ['admin-projects'],
    queryFn: async () => {
      const res = await fetch('/api/admin/projects');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao carregar projetos');
      return data.projects || [];
    },
  });

  const inv = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: Partial<Project>) => {
      const method = editing ? 'PUT' : 'POST';
      const body = editing ? { ...payload, id: editing.id } : payload;
      const res = await fetch('/api/admin/projects', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar projeto');
      return data.project;
    },
    onSuccess: () => {
      inv();
      toast.success(editing ? 'Projeto atualizado!' : 'Projeto criado!');
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err: any) => toast.error(err.message || 'Erro ao salvar'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/projects?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao excluir projeto');
    },
    onSuccess: () => {
      inv();
      toast.success('Projeto excluído!');
      setDeleteId(null);
    },
    onError: (err: any) => toast.error(err.message || 'Erro ao excluir'),
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      category: '',
      material: 'PLA',
      image_url: '',
      images: [],
      order: 0,
      active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({ ...p, images: p.images || [] });
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'projects');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao enviar imagem');
      setForm((prev) => ({ ...prev, image_url: data.url }));
      toast.success('Imagem enviada!');
    } catch (err: any) {
      toast.error(err.message || 'Erro no upload');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = () => {
    if (!form.title?.trim()) {
      toast.error('Informe o título do projeto.');
      return;
    }
    saveMutation.mutate(form);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Projetos 3D (Portfólio)</h1>
            <p className="text-sm text-gray-500">Peças personalizadas exibidas na página /projetos</p>
          </div>
          <button
            onClick={openNew}
            className="bg-primary text-white px-5 py-2.5 rounded-2xl font-bold flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
          >
            <Plus size={18} /> Novo Projeto
          </button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : isError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-600 text-sm">
            {(error as any)?.message || 'Erro ao carregar projetos'}
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center text-gray-400">
            <Layers className="h-12 w-12 mx-auto mb-3 opacity-25" />
            <p className="font-medium">Nenhum projeto cadastrado</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all group"
              >
                <div className="relative h-44 bg-gray-100">
                  {proj.image_url ? (
                    <Image
                      src={proj.image_url}
                      alt={proj.title}
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-300">
                      <Layers className="h-10 w-10" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    <button
                      onClick={() => openEdit(proj)}
                      className="p-2 rounded-xl bg-white/90 text-gray-700 hover:text-primary shadow-sm"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteId(proj.id)}
                      className="p-2 rounded-xl bg-white/90 text-gray-700 hover:text-red-500 shadow-sm"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-gray-900 truncate">{proj.title}</h3>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        proj.active ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {proj.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2 min-h-[32px]">
                    {proj.description || 'Sem descrição'}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-50 text-[11px] text-gray-400">
                    <span>{[proj.category, proj.material].filter(Boolean).join(' • ') || 'Portfólio 3D'}</span>
                    <span>Ordem: {proj.order}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="w-[min(calc(100vw-1.5rem),520px)] bg-white border-0 rounded-3xl shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="px-6 pt-6 pb-2">
              <DialogTitle className="font-heading text-xl">
                {editing ? 'Editar Projeto 3D' : 'Novo Projeto 3D'}
              </DialogTitle>
            </DialogHeader>
            <div className="px-6 py-3 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                  Título *
                </label>
                <input
                  className={inputClass}
                  value={form.title || ''}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ex: Troféu Personalizado Corrida"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Categoria
                  </label>
                  <input
                    className={inputClass}
                    value={form.category || ''}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    placeholder="Ex: Troféus, Brindes..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Material
                  </label>
                  <input
                    className={inputClass}
                    value={form.material || ''}
                    onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))}
                    placeholder="Ex: PLA Silk, PETG"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={form.description || ''}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Detalhes técnicos, acabamento e personalização..."
                  className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                  Foto do Projeto
                </label>
                <div className="flex items-center gap-2">
                  <input
                    className={`${inputClass} flex-1`}
                    value={form.image_url || ''}
                    onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                    placeholder="URL da imagem"
                  />
                  <label className="h-10 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    Upload
                  </label>
                </div>
                {form.image_url && (
                  <div className="relative mt-2 h-32 w-full rounded-2xl overflow-hidden border border-gray-100 bg-gray-50">
                    <Image
                      src={form.image_url}
                      alt="Preview"
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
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
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                    Status
                  </label>
                  <div className="h-10 flex items-center justify-between px-3 bg-gray-50 rounded-xl border border-gray-100">
                    <span className="text-xs font-semibold text-gray-600">Visível no site</span>
                    <Switch checked={form.active !== false} onCheckedChange={(v) => setForm((p) => ({ ...p, active: v }))} />
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="p-5 bg-gray-50 border-t border-gray-100">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-gray-700"
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmit}
                disabled={saveMutation.isPending}
                className="bg-primary text-white px-6 py-2 rounded-xl font-bold hover:bg-primary/90 disabled:opacity-50"
              >
                {editing ? 'Salvar Alterações' : 'Criar Projeto'}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DeleteConfirmDialog
          open={!!deleteId}
          onOpenChange={(open) => !open && setDeleteId(null)}
          onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
          loading={deleteMutation.isPending}
          description="Tem certeza que deseja excluir este projeto do portfólio?"
        />
      </div>
    </AdminLayout>
  );
}
