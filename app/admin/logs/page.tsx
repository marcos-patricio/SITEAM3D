
'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { Shield, Clock, Mail, Globe, CheckCircle2, XCircle, Search, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface LoginLog {
  id: string;
  created_at: string;
  email: string;
  ip_address: string;
  success: boolean;
  user_agent: string;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'success' | 'failure'>('all');

  async function fetchLogs() {
    try {
      const { data, error } = await supabase
        .from('login_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => fetchLogs());
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.email.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         log.ip_address.includes(searchTerm);
    const matchesFilter = filter === 'all' || 
                         (filter === 'success' && log.success) || 
                         (filter === 'failure' && !log.success);
    return matchesSearch && matchesFilter;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900 flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              Logs de Acesso
            </h1>
            <p className="text-sm text-gray-500">Monitoramento de tentativas de login e segurança do painel.</p>
          </div>
          <button 
            onClick={fetchLogs}
            className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <Clock className="h-4 w-4" />
            Atualizar
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por e-mail ou IP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:border-primary outline-none transition-all"
            />
          </div>
          <div className="flex bg-white border border-gray-200 rounded-xl p-1">
            <button
              onClick={() => setFilter('all')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${filter === 'all' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Todos
            </button>
            <button
              onClick={() => setFilter('success')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${filter === 'success' ? 'bg-green-100 text-green-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Sucesso
            </button>
            <button
              onClick={() => setFilter('failure')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${filter === 'failure' ? 'bg-red-100 text-red-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Falhas
            </button>
          </div>
        </div>

        {/* Logs Table */}
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-wider">E-mail</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-wider">IP</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Data/Hora</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Dispositivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-6 py-4">
                        <div className="h-4 bg-gray-100 rounded w-full"></div>
                      </td>
                    </tr>
                  ))
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-400 text-sm">
                      Nenhum log encontrado.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        {log.success ? (
                          <div className="flex items-center gap-1.5 text-green-600 font-medium text-xs">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sucesso
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-red-600 font-medium text-xs">
                            <XCircle className="h-3.5 w-3.5" />
                            Falha
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-sm text-gray-700 font-medium">{log.email}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Globe className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-sm text-gray-600 font-mono">{log.ip_address}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-gray-500">
                          {format(new Date(log.created_at), "dd/MM/yyyy 'às' HH:mm:ss", { locale: ptBR })}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] text-gray-400 truncate max-w-[200px] block" title={log.user_agent}>
                          {log.user_agent}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
