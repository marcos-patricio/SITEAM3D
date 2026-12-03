'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AdminLayout from '@/components/admin/AdminLayout';
import DeleteConfirmDialog from '@/components/admin/DeleteConfirmDialog';
import { Quote } from '@/lib/types';
import { buildWhatsAppLink } from '@/lib/whatsapp';
import { toast } from 'sonner';
import {
  FileText,
  MessageCircle,
  Trash2,
  Search,
  Download,
  Loader2,
  Save,
  Clock,
  CheckCircle2,
} from 'lucide-react';

const STATUS_LABELS: Record<Quote['status'], { label: string; color: string }> = {
  novo: { label: 'Novo', color: 'bg-orange-50 text-orange-600 border-orange-200' },
  'em análise': { label: 'Em análise', color: 'bg-blue-50 text-blue-600 border-blue-200' },
  concluído: { label: 'Concluído', color: 'bg-green-50 text-green-600 border-green-200' },
};

export default function AdminQuotesPage() {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<'todos' | Quote['status']>('todos');
  const [search, setSearch] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [signedLinks, setSignedLinks] = useState<Record<string, string>>({});
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: quotes = [], isLoading, isError, error } = useQuery<Quote[]>({
    queryKey: ['admin-quotes'],
    queryFn: async () => {
      const res = await fetch('/api/admin/quotes');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao carregar orçamentos');
      return data.quotes || [];
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: { id: string; status?: Quote['status']; admin_notes?: string }) => {
      const res = await fetch('/api/admin/quotes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao atualizar orçamento');
      return data.quote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-quotes'] });
      toast.success('Orçamento atualizado!');
    },
    onError: (err: any) => toast.error(err.message || 'Erro ao atualizar'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/quotes?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao excluir orçamento');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-quotes'] });
      toast.success('Orçamento excluído!');
      setDeleteId(null);
    },
    onError: (err: any) => toast.error(err.message || 'Erro ao excluir'),
  });

  const handleFetchSignedUrl = async (quote: Quote) => {
    if (!quote.file_path) return;
    setLoadingFileId(quote.id);
    try {
      const res = await fetch(`/api/admin/quotes/file?path=${encodeURIComponent(quote.file_path)}`);
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Arquivo indisponível');
      setSignedLinks((prev) => ({ ...prev, [quote.id]: data.url }));
      toast.success('Link de download pronto!');
    } catch (err: any) {
      toast.error(err.message || 'Não foi possível gerar link');
    } finally {
      setLoadingFileId(null);
    }
  };

  const filtered = quotes.filter((q) => {
    if (filterStatus !== 'todos' && q.status !== filterStatus) return false;
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      q.name.toLowerCase().includes(term) ||
      q.reference_code.toLowerCase().includes(term) ||
      q.whatsapp.toLowerCase().includes(term) ||
      q.description.toLowerCase().includes(term)
    );
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Orçamentos 3D</h1>
            <p className="text-sm text-gray-500">
              Solicitações enviadas pelo site com modelos STL, OBJ, 3MF ou imagens
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
            <span className="px-3 py-1.5 rounded-xl bg-orange-50 text-orange-600">
              {quotes.filter((q) => q.status === 'novo').length} novo(s)
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700">
              {quotes.length} total
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(['todos', 'novo', 'em análise', 'concluído'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                  filterStatus === status
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {status === 'todos' ? 'Todos' : STATUS_LABELS[status].label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, código ou WhatsApp..."
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : isError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-600 text-sm">
            {(error as any)?.message || 'Erro ao carregar orçamentos'}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center text-gray-400">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-25" />
            <p className="font-medium">Nenhum orçamento encontrado</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((q) => {
              const badge = STATUS_LABELS[q.status] || STATUS_LABELS.novo;
              const currentNotes = notesDraft[q.id] ?? q.admin_notes ?? '';
              const waMessage = `Olá ${q.name}! Recebemos seu orçamento ${q.reference_code} na AM3D Impressões e estamos analisando os detalhes do seu projeto.`;
              const waHref = buildWhatsAppLink(q.whatsapp, waMessage);

              return (
                <div
                  key={q.id}
                  className="bg-white rounded-3xl border border-gray-100 p-5 md:p-6 shadow-sm space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-900 text-white">
                          {q.reference_code}
                        </span>
                        <h3 className="font-heading font-bold text-gray-900 text-base">{q.name}</h3>
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-1.5">
                        <span>WhatsApp: {q.whatsapp}</span>
                        {q.email && <span>E-mail: {q.email}</span>}
                        {q.category_slug && <span>Categoria: {q.category_slug}</span>}
                        <span>Qtd: {q.quantity || '1'}</span>
                        {q.deadline && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" /> Prazo: {q.deadline}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={q.status}
                        onChange={(e) =>
                          updateMutation.mutate({ id: q.id, status: e.target.value as Quote['status'] })
                        }
                        className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700"
                      >
                        <option value="novo">Novo</option>
                        <option value="em análise">Em análise</option>
                        <option value="concluído">Concluído</option>
                      </select>

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-xl bg-[#25D366] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Responder
                      </a>

                      <button
                        onClick={() => setDeleteId(q.id)}
                        className="h-9 w-9 rounded-xl border border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200 flex items-center justify-center transition-colors"
                        title="Excluir orçamento"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        Descrição do Projeto
                      </p>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{q.description}</p>

                      {q.file_path && (
                        <div className="pt-2 border-t border-gray-200/70 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-gray-600 truncate max-w-[220px]">
                            Anexo: {q.file_name || q.file_path}
                          </span>
                          {signedLinks[q.id] ? (
                            <a
                              href={signedLinks[q.id]}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={q.file_name || undefined}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90"
                            >
                              <Download className="h-3.5 w-3.5" /> Baixar Arquivo
                            </a>
                          ) : (
                            <button
                              onClick={() => handleFetchSignedUrl(q)}
                              disabled={loadingFileId === q.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 disabled:opacity-50"
                            >
                              {loadingFileId === q.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              Gerar link seguro
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="bg-gray-50 rounded-2xl p-4 space-y-2.5">
                      <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        Notas Internas & Valor Orçado
                      </label>
                      <textarea
                        rows={3}
                        value={currentNotes}
                        onChange={(e) => setNotesDraft((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Anote peso estimado, tempo de impressão, preço passado ao cliente..."
                        className="w-full rounded-xl border border-gray-200 bg-white p-3 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                      />
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] text-gray-400">
                          Recebido em {new Date(q.created_at).toLocaleString('pt-BR')}
                        </span>
                        <button
                          onClick={() => updateMutation.mutate({ id: q.id, admin_notes: currentNotes })}
                          disabled={updateMutation.isPending}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 disabled:opacity-50"
                        >
                          <Save className="h-3.5 w-3.5" /> Salvar Notas
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <DeleteConfirmDialog
          open={!!deleteId}
          onOpenChange={(open) => !open && setDeleteId(null)}
          onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
          loading={deleteMutation.isPending}
          description="Tem certeza que deseja excluir este orçamento permanentemente?"
        />
      </div>
    </AdminLayout>
  );
}
