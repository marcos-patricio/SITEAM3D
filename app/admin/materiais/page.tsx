'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { 
  Search, Plus, Loader2, Trash2, Edit, X, Save, 
  Droplets, Package, Ruler, Hash, DollarSign
} from 'lucide-react';
import { toast } from 'sonner';

export default function MateriaisPage() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [filaments, setFilaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [showFilamentModal, setShowFilamentModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<any>(null);
  const [editingFilament, setEditingFilament] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  // Form State for Material
  const [materialForm, setMaterialForm] = useState({
    name: '',
    material_type: 'filament',
    unit: 'kg',
    default_unit_cost: 0,
    description: ''
  });

  // Form State for Filament Price
  const [filamentForm, setFilamentForm] = useState({
    material_id: '',
    color_name: '',
    brand_name: '',
    filament_type: 'PLA',
    price_per_kg: 0
  });

  async function fetchData() {
    try {
      const [matsRes, filsRes] = await Promise.all([
        supabase.from('materials').select('*').order('name'),
        supabase.from('filament_prices').select('*, materials(name)').order('created_at', { ascending: false })
      ]);

      if (matsRes.error) throw matsRes.error;
      setMaterials(matsRes.data || []);
      setFilaments(filsRes.data || []);
    } catch (error: any) {
      toast.error('Erro ao carregar dados: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => fetchData());
  }, []);

  const handleOpenMaterialModal = (material?: any) => {
    if (material) {
      setEditingMaterial(material);
      setMaterialForm({
        name: material.name,
        material_type: material.material_type,
        unit: material.unit,
        default_unit_cost: material.default_unit_cost,
        description: material.description || ''
      });
    } else {
      setEditingMaterial(null);
      setMaterialForm({
        name: '',
        material_type: 'filament',
        unit: 'kg',
        default_unit_cost: 0,
        description: ''
      });
    }
    setShowMaterialModal(true);
  };

  const handleSaveMaterial = async () => {
    if (!materialForm.name) {
      toast.error('O nome é obrigatório.');
      return;
    }

    try {
      setSaving(true);
      if (editingMaterial) {
        const { error } = await supabase
          .from('materials')
          .update(materialForm)
          .eq('id', editingMaterial.id);
        if (error) throw error;
        toast.success('Material atualizado!');
      } else {
        const { error } = await supabase
          .from('materials')
          .insert([materialForm]);
        if (error) throw error;
        toast.success('Material cadastrado!');
      }
      setShowMaterialModal(false);
      fetchData();
    } catch (error: any) {
      toast.error('Erro ao salvar material: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenFilamentModal = (filament?: any) => {
    if (filament) {
      setEditingFilament(filament);
      setFilamentForm({
        material_id: filament.material_id,
        color_name: filament.color_name,
        brand_name: filament.brand_name || '',
        filament_type: filament.filament_type || 'PLA',
        price_per_kg: filament.price_per_kg
      });
    } else {
      setEditingFilament(null);
      setFilamentForm({
        material_id: materials.find(m => m.material_type === 'filament')?.id || '',
        color_name: '',
        brand_name: '',
        filament_type: 'PLA',
        price_per_kg: 0
      });
    }
    setShowFilamentModal(true);
  };

  const handleSaveFilament = async () => {
    if (!filamentForm.material_id || !filamentForm.color_name) {
      toast.error('Preencha os campos obrigatórios.');
      return;
    }

    try {
      setSaving(true);
      const pricePerGram = filamentForm.price_per_kg / 1000;
      const data = { ...filamentForm, price_per_gram: pricePerGram };

      if (editingFilament) {
        const { error } = await supabase
          .from('filament_prices')
          .update(data)
          .eq('id', editingFilament.id);
        if (error) throw error;
        toast.success('Preço de filamento atualizado!');
      } else {
        const { error } = await supabase
          .from('filament_prices')
          .insert([data]);
        if (error) throw error;
        toast.success('Preço de filamento cadastrado!');
      }
      setShowFilamentModal(false);
      fetchData();
    } catch (error: any) {
      toast.error('Erro ao salvar filamento: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    if (!confirm('Excluir este material?')) return;
    try {
      const { error } = await supabase.from('materials').delete().eq('id', id);
      if (error) throw error;
      toast.success('Material excluído!');
      fetchData();
    } catch (error: any) {
      toast.error('Erro: ' + error.message);
    }
  };

  const handleDeleteFilament = async (id: string) => {
    if (!confirm('Excluir este preço de filamento?')) return;
    try {
      const { error } = await supabase.from('filament_prices').delete().eq('id', id);
      if (error) throw error;
      toast.success('Filamento excluído!');
      fetchData();
    } catch (error: any) {
      toast.error('Erro: ' + error.message);
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Materiais & Custos</h1>
            <p className="text-gray-400 text-sm mt-0.5">Gerencie insumos e precificação base</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => handleOpenMaterialModal()}
              className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 font-semibold px-4 py-2.5 rounded-xl text-sm hover:bg-gray-50 transition-all"
            >
              <Plus className="h-4 w-4" /> Material Geral
            </button>
            <button 
              onClick={() => handleOpenFilamentModal()}
              className="flex items-center gap-2 bg-primary text-white font-semibold px-4 py-2.5 rounded-xl text-sm hover:bg-primary/90 transition-all shadow-sm shadow-primary/25"
            >
              <Plus className="h-4 w-4" /> Preço Filamento
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Materiais Gerais */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" /> Materiais & Insumos
            </h2>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/50">
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nome</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tipo</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Custo Base</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {loading ? (
                    <tr><td colSpan={4} className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></td></tr>
                  ) : materials.length === 0 ? (
                    <tr><td colSpan={4} className="p-8 text-center text-gray-400">Nenhum material cadastrado.</td></tr>
                  ) : (
                    materials.map(mat => (
                      <tr key={mat.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-900">{mat.name}</td>
                        <td className="px-6 py-4 text-sm text-gray-500 capitalize">{mat.material_type}</td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-700">R$ {mat.default_unit_cost?.toFixed(2)} / {mat.unit}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => handleOpenMaterialModal(mat)} className="p-1.5 text-gray-400 hover:text-primary"><Edit className="h-4 w-4" /></button>
                            <button onClick={() => handleDeleteMaterial(mat.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Preços de Filamentos */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Droplets className="h-5 w-5 text-primary" /> Preços de Filamentos
            </h2>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/50">
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Cor / Marca</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tipo</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Preço/kg</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {loading ? (
                    <tr><td colSpan={4} className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></td></tr>
                  ) : filaments.length === 0 ? (
                    <tr><td colSpan={4} className="p-8 text-center text-gray-400">Nenhum filamento cadastrado.</td></tr>
                  ) : (
                    filaments.map(fil => (
                      <tr key={fil.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-900">{fil.color_name}</div>
                          <div className="text-xs text-gray-400">{fil.brand_name || 'Sem marca'}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">{fil.filament_type}</td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-700">R$ {fil.price_per_kg?.toFixed(2)}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => handleOpenFilamentModal(fil)} className="p-1.5 text-gray-400 hover:text-primary"><Edit className="h-4 w-4" /></button>
                            <button onClick={() => handleDeleteFilament(fil.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Material */}
      {showMaterialModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative">
            <button onClick={() => setShowMaterialModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            <h3 className="text-xl font-bold text-gray-900 mb-6">{editingMaterial ? 'Editar Material' : 'Novo Material'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                <input type="text" value={materialForm.name} onChange={e => setMaterialForm({...materialForm, name: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20" placeholder="Ex: Caixa de Papelão P" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select value={materialForm.material_type} onChange={e => setMaterialForm({...materialForm, material_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20">
                    <option value="filament">Filamento</option>
                    <option value="packaging">Embalagem</option>
                    <option value="label">Etiqueta</option>
                    <option value="glue">Cola / Adesivo</option>
                    <option value="accessory">Acessório</option>
                    <option value="other">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unidade</label>
                  <select value={materialForm.unit} onChange={e => setMaterialForm({...materialForm, unit: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20">
                    <option value="kg">Quilo (kg)</option>
                    <option value="g">Grama (g)</option>
                    <option value="unit">Unidade (un)</option>
                    <option value="meter">Metro (m)</option>
                    <option value="ml">Mililitro (ml)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Custo por Unidade (R$)</label>
                <input type="number" step="0.0001" value={materialForm.default_unit_cost} onChange={e => setMaterialForm({...materialForm, default_unit_cost: Number(e.target.value)})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
            </div>
            <div className="mt-8 flex gap-3">
              <button onClick={() => setShowMaterialModal(false)} className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all">Cancelar</button>
              <button onClick={handleSaveMaterial} disabled={saving} className="flex-1 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm shadow-primary/25">
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Filament Price */}
      {showFilamentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative">
            <button onClick={() => setShowFilamentModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            <h3 className="text-xl font-bold text-gray-900 mb-6">{editingFilament ? 'Editar Preço Filamento' : 'Novo Preço Filamento'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vincular a Material</label>
                <select value={filamentForm.material_id} onChange={e => setFilamentForm({...filamentForm, material_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20">
                  <option value="">Selecione um material...</option>
                  {materials.filter(m => m.material_type === 'filament').map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cor</label>
                  <input type="text" value={filamentForm.color_name} onChange={e => setFilamentForm({...filamentForm, color_name: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20" placeholder="Ex: Preto" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo (PLA/PETG...)</label>
                  <input type="text" value={filamentForm.filament_type} onChange={e => setFilamentForm({...filamentForm, filament_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20" placeholder="Ex: PLA" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marca</label>
                <input type="text" value={filamentForm.brand_name} onChange={e => setFilamentForm({...filamentForm, brand_name: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20" placeholder="Ex: 3D Fila" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Preço por Quilo (R$)</label>
                <input type="number" step="0.01" value={filamentForm.price_per_kg} onChange={e => setFilamentForm({...filamentForm, price_per_kg: Number(e.target.value)})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
            </div>
            <div className="mt-8 flex gap-3">
              <button onClick={() => setShowFilamentModal(false)} className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all">Cancelar</button>
              <button onClick={handleSaveFilament} disabled={saving} className="flex-1 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm shadow-primary/25">
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
