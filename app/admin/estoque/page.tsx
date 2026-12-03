'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { 
  Search, Box, Plus, Loader2, Trash2, Edit, X, Save, 
  ArrowUpRight, ArrowDownLeft, History, AlertTriangle, Filter
} from 'lucide-react';
import { toast } from 'sonner';

export default function EstoquePage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  // Form State for Item
  const [formData, setFormData] = useState({
    item_name: '',
    stock_type: 'product',
    quantity: 0,
    unit: 'unit',
    minimum_quantity: 0,
    location_note: '',
    notes: '',
    category_id: null as string | null,
    product_id: null as string | null
  });

  // Form State for Movement
  const [movementData, setMovementData] = useState({
    movement_type: 'in',
    quantity: 0,
    reference_type: 'manual',
    note: ''
  });

  async function fetchData() {
    try {
      // setLoading(true); // Redundant, defaults to true
      const [itemsRes, catsRes, prodsRes] = await Promise.all([
        supabase.from('stock_items').select('*, categories(name), products(name)').order('item_name'),
        supabase.from('categories').select('*').order('name'),
        supabase.from('products').select('*').order('name')
      ]);

      if (itemsRes.error) throw itemsRes.error;
      setItems(itemsRes.data || []);
      setCategories(catsRes.data || []);
      setProducts(prodsRes.data || []);
    } catch (error: any) {
      toast.error('Erro ao carregar dados: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => fetchData());
  }, []);

  const handleOpenModal = (item?: any) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        item_name: item.item_name,
        stock_type: item.stock_type,
        quantity: item.quantity,
        unit: item.unit,
        minimum_quantity: item.minimum_quantity || 0,
        location_note: item.location_note || '',
        notes: item.notes || '',
        category_id: item.category_id,
        product_id: item.product_id
      });
    } else {
      setEditingItem(null);
      setFormData({
        item_name: '',
        stock_type: 'product',
        quantity: 0,
        unit: 'unit',
        minimum_quantity: 0,
        location_note: '',
        notes: '',
        category_id: null,
        product_id: null
      });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.item_name) {
      toast.error('O nome do item é obrigatório.');
      return;
    }

    try {
      setSaving(true);
      if (editingItem) {
        const { error } = await supabase
          .from('stock_items')
          .update(formData)
          .eq('id', editingItem.id);
        if (error) throw error;
        toast.success('Item atualizado com sucesso!');
      } else {
        const { error } = await supabase
          .from('stock_items')
          .insert([formData]);
        if (error) throw error;
        toast.success('Item cadastrado com sucesso!');
      }
      setShowModal(false);
      fetchData();
    } catch (error: any) {
      toast.error('Erro ao salvar item: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenMovement = (item: any) => {
    setSelectedItem(item);
    setMovementData({
      movement_type: 'in',
      quantity: 0,
      reference_type: 'manual',
      note: ''
    });
    setShowMovementModal(true);
  };

  const handleSaveMovement = async () => {
    if (movementData.quantity <= 0) {
      toast.error('A quantidade deve ser maior que zero.');
      return;
    }

    try {
      setSaving(true);
      
      // 1. Create Movement Record
      const { error: moveError } = await supabase
        .from('stock_movements')
        .insert([{
          stock_item_id: selectedItem.id,
          movement_type: movementData.movement_type,
          quantity: movementData.quantity,
          reference_type: movementData.reference_type,
          note: movementData.note
        }]);
      
      if (moveError) throw moveError;

      // 2. Update Stock Item Quantity
      const newQuantity = movementData.movement_type === 'in' 
        ? selectedItem.quantity + movementData.quantity 
        : selectedItem.quantity - movementData.quantity;

      const { error: itemError } = await supabase
        .from('stock_items')
        .update({ quantity: newQuantity })
        .eq('id', selectedItem.id);

      if (itemError) throw itemError;

      toast.success('Movimentação registrada com sucesso!');
      setShowMovementModal(false);
      fetchData();
    } catch (error: any) {
      toast.error('Erro ao registrar movimentação: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setItemToDelete(id);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;

    try {
      setDeleting(true);
      const { error } = await supabase
        .from('stock_items')
        .delete()
        .eq('id', itemToDelete);
      if (error) throw error;
      toast.success('Item excluído com sucesso!');
      setShowDeleteModal(false);
      setItemToDelete(null);
      fetchData();
    } catch (error: any) {
      toast.error('Erro ao excluir item: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  const filteredItems = items.filter(item => 
    item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.location_note?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-heading font-bold text-gray-900">Estoque</h1>
            <p className="text-gray-400 text-sm mt-0.5">Controle de produtos prontos e insumos</p>
          </div>
          <button 
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-all shadow-sm shadow-primary/25"
          >
            <Plus className="h-4 w-4" />
            Novo Item
          </button>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Box className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Itens</p>
                <p className="text-2xl font-bold text-gray-900">{items.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Estoque Baixo</p>
                <p className="text-2xl font-bold text-gray-900">
                  {items.filter(i => i.quantity <= (i.minimum_quantity || 0)).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Buscar no estoque..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50">
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Item</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tipo</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Quantidade</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Localização</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                      Nenhum item no estoque.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const isLow = item.quantity <= (item.minimum_quantity || 0);
                    return (
                      <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-semibold text-gray-900">{item.item_name}</div>
                            {item.products && <div className="text-xs text-gray-400">Vinculado a: {item.products.name}</div>}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                            item.stock_type === 'product' ? 'bg-blue-50 text-blue-600' :
                            item.stock_type === 'material' ? 'bg-orange-50 text-orange-600' :
                            'bg-gray-50 text-gray-600'
                          }`}>
                            {item.stock_type === 'product' ? 'Produto' : 
                             item.stock_type === 'material' ? 'Material' : 
                             item.stock_type === 'packaging' ? 'Embalagem' : 'Outro'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className={`font-bold ${isLow ? 'text-red-500' : 'text-gray-900'}`}>
                              {item.quantity} {item.unit}
                            </span>
                            {isLow && <AlertTriangle className="h-4 w-4 text-red-500" />}
                          </div>
                          {item.minimum_quantity > 0 && (
                            <div className="text-xs text-gray-400">Mín: {item.minimum_quantity} {item.unit}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {item.location_note || '-'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button 
                              onClick={() => handleOpenMovement(item)}
                              title="Movimentar Estoque"
                              className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
                            >
                              <History className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleOpenModal(item)}
                              className="p-2 text-gray-400 hover:text-primary hover:bg-orange-50 rounded-lg transition-all"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteClick(item.id)}
                              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Item */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl relative">
            <button onClick={() => setShowModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-bold text-gray-900 mb-6">{editingItem ? 'Editar Item' : 'Novo Item no Estoque'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Item</label>
                <input 
                  type="text" 
                  value={formData.item_name}
                  onChange={(e) => setFormData({...formData, item_name: e.target.value})}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                  placeholder="Ex: Vaso Decorativo G"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Estoque</label>
                  <select 
                    value={formData.stock_type}
                    onChange={(e) => setFormData({...formData, stock_type: e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    <option value="product">Produto</option>
                    <option value="material">Material</option>
                    <option value="packaging">Embalagem</option>
                    <option value="other">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vincular a Produto (Opcional)</label>
                  <select 
                    value={formData.product_id || ''}
                    onChange={(e) => setFormData({...formData, product_id: e.target.value || null})}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    <option value="">Nenhum</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unidade</label>
                  <select 
                    value={formData.unit}
                    onChange={(e) => setFormData({...formData, unit: e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    <option value="unit">Unidade (un)</option>
                    <option value="g">Grama (g)</option>
                    <option value="kg">Quilo (kg)</option>
                    <option value="meter">Metro (m)</option>
                    <option value="ml">Mililitro (ml)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Qtd. Atual</label>
                  <input 
                    type="number" 
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Qtd. Mínima</label>
                  <input 
                    type="number" 
                    value={formData.minimum_quantity}
                    onChange={(e) => setFormData({...formData, minimum_quantity: Number(e.target.value)})}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Localização (Prateleira/Gaveta)</label>
                  <input 
                    type="text" 
                    value={formData.location_note}
                    onChange={(e) => setFormData({...formData, location_note: e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                    placeholder="Ex: Prateleira A2"
                  />
                </div>
              </div>
            </div>
            <div className="mt-8 flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all">Cancelar</button>
              <button onClick={handleSave} disabled={saving} className="flex-1 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm shadow-primary/25">
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Movimentação */}
      {showMovementModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative">
            <button onClick={() => setShowMovementModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Movimentar Estoque</h3>
            <p className="text-sm text-gray-400 mb-6">{selectedItem?.item_name}</p>
            
            <div className="space-y-4">
              <div className="flex p-1 bg-gray-50 rounded-xl">
                <button 
                  onClick={() => setMovementData({...movementData, movement_type: 'in'})}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
                    movementData.movement_type === 'in' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4" /> Entrada
                </button>
                <button 
                  onClick={() => setMovementData({...movementData, movement_type: 'out'})}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
                    movementData.movement_type === 'out' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <ArrowDownLeft className="h-4 w-4" /> Saída
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantidade ({selectedItem?.unit})</label>
                <input 
                  type="number" 
                  value={movementData.quantity}
                  onChange={(e) => setMovementData({...movementData, quantity: Number(e.target.value)})}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Motivo</label>
                <select 
                  value={movementData.reference_type}
                  onChange={(e) => setMovementData({...movementData, reference_type: e.target.value})}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none"
                >
                  <option value="manual">Ajuste Manual</option>
                  <option value="purchase">Compra de Insumo</option>
                  <option value="production">Produção Própria</option>
                  <option value="loss">Perda / Descarte</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Observação</label>
                <textarea 
                  value={movementData.note}
                  onChange={(e) => setMovementData({...movementData, note: e.target.value})}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none h-20 resize-none"
                  placeholder="Opcional..."
                />
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button onClick={() => setShowMovementModal(false)} className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all">Cancelar</button>
              <button onClick={handleSaveMovement} disabled={saving} className="flex-1 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm shadow-primary/25">
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Deletar Item */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mb-6 mx-auto">
              <Trash2 className="h-8 w-8 text-red-500" />
            </div>
            
            <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">
              Excluir Item do Estoque?
            </h3>
            <p className="text-gray-500 text-center mb-8">
              Esta ação removerá permanentemente o item do controle de estoque. As movimentações passadas vinculadas a este item também podem ser afetadas.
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
                {deleting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Trash2 className="h-5 w-5" />}
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
