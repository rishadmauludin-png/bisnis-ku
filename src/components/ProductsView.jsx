import React, { useMemo, useState } from 'react';
import { Calculator, ChefHat, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calcProductHPP,
  calcRecommendedPrice,
  formatNumber,
  formatRupiah
} from '../utils/businessMath';

const ICONS = ['🍗', '🍖', '🍚', '🍜', '🍔', '🍟', '🧋', '☕', '🍵', '🍰', '🥗', '🍽️'];

const EMPTY_PRODUCT = {
  id: '',
  name: '',
  category: 'Makanan Berat',
  sellPrice: '',
  overheadCost: 1000,
  icon: '🍽️',
  imageUrl: '',
  isActive: true,
  outletIds: [],
  recipe: []
};

export default function ProductsView() {
  const { products, ingredients, ingredientsMap, outlets, activeOutletId, saveProduct, deleteProduct } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [filterOutlet, setFilterOutlet] = useState('all');

  const openAdd = () => {
    setForm({
      ...EMPTY_PRODUCT,
      recipe: ingredients.length > 0 ? [{ ingredientId: ingredients[0].id, qty: 100 }] : []
    });
    setModalOpen(true);
  };

  const openEdit = (prod) => {
    setForm({ ...prod, outletIds: Array.isArray(prod.outletIds) ? [...prod.outletIds] : [], recipe: prod.recipe ? [...prod.recipe] : [] });
    setModalOpen(true);
  };

  const addRecipeRow = () => {
    if (ingredients.length === 0) return;
    setForm((prev) => ({
      ...prev,
      recipe: [...prev.recipe, { ingredientId: ingredients[0].id, qty: 1 }]
    }));
  };

  const updateRecipeRow = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      recipe: prev.recipe.map((r, i) =>
        i === index ? { ...r, [field]: field === 'qty' ? Number(value) : value } : r
      )
    }));
  };

  const removeRecipeRow = (index) => {
    setForm((prev) => ({
      ...prev,
      recipe: prev.recipe.filter((_, i) => i !== index)
    }));
  };

  const simHpp = useMemo(
    () => calcProductHPP(form, ingredientsMap),
    [form, ingredientsMap]
  );

  const getMarginBadge = (margin) => {
    if (margin < 20) return { label: 'Rendah (<20%)', cls: 'bg-red-100 text-red-700' };
    if (margin <= 35) return { label: 'Sedang (20–35%)', cls: 'bg-amber-100 text-amber-700' };
    return { label: 'Sehat (>35%)', cls: 'bg-emerald-100 text-emerald-700' };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveProduct({
      id: form.id || `prod-${Date.now()}`,
      name: form.name.trim(),
      category: form.category.trim() || 'Umum',
      sellPrice: Number(form.sellPrice) || 0,
      overheadCost: Number(form.overheadCost) || 0,
      icon: form.icon || '🍽️',
      imageUrl: form.imageUrl || '',
      isActive: Boolean(form.isActive),
      outletIds: Array.isArray(form.outletIds) ? form.outletIds : [],
      recipe: form.recipe.filter((r) => r.ingredientId && Number(r.qty) > 0)
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ChefHat className="w-6 h-6 text-emerald-600" />
            Produk, Resep & Kalkulator HPP
          </h1>
          <p className="text-sm text-slate-500">
            Susun takaran resep (BOM) dan simulasikan harga jual serta margin keuntungan real-time.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilterOutlet('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${filterOutlet === 'all' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
        >
          Semua Cabang ({products.length})
        </button>
        {outlets.map((o) => {
          const count = products.filter((p) => !p.outletIds || p.outletIds.length === 0 || p.outletIds.includes(o.id)).length;
          return (
            <button
              key={o.id}
              onClick={() => setFilterOutlet(o.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${filterOutlet === o.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
            >
              {o.name} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {products
          .filter((p) => filterOutlet === 'all' || !p.outletIds || p.outletIds.length === 0 || p.outletIds.includes(filterOutlet))
          .map((prod) => {
          const hpp = calcProductHPP(prod, ingredientsMap);
          const badge = getMarginBadge(hpp.marginPercent);
          return (
            <div
              key={prod.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {prod.imageUrl ? <img src={prod.imageUrl} alt={prod.name} className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200" /> : <span className="text-3xl">{prod.icon || '🍽️'}</span>}
                    <div>
                      <h3 className="font-bold text-slate-900">{prod.name}</h3>
                      <p className="text-xs text-slate-500">
                        {prod.category} • {prod.isActive ? 'Aktif' : 'Nonaktif'}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                        {!prod.outletIds || prod.outletIds.length === 0
                          ? 'Semua Cabang'
                          : prod.outletIds.map((id) => outlets.find((o) => o.id === id)?.name).filter(Boolean).join(', ') || 'Cabang Khusus'}
                      </p>
                    </div>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${badge.cls}`}>
                    Margin {formatNumber(hpp.marginPercent, 1)}%
                  </span>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Biaya Bahan + Kemasan</span>
                    <span className="font-medium">{formatRupiah(hpp.materialCost)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Biaya Operasional / Unit</span>
                    <span className="font-medium">{formatRupiah(hpp.overheadCost)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Total HPP</span>
                    <span>{formatRupiah(hpp.totalHpp)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-700">
                    <span>Harga Jual</span>
                    <span>{formatRupiah(prod.sellPrice)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Profit Kotor / Unit</span>
                    <span>{formatRupiah(hpp.grossProfit)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  {prod.recipe?.length || 0} item bahan resep
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(prod)}
                    className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Resep & Harga
                  </button>
                  <button
                    onClick={() => deleteProduct(prod.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Produk & Kalkulator HPP */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-lg text-slate-900">
                {form.id ? 'Edit Produk & Resep HPP' : 'Tambah Produk & Resep HPP'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Kiri: Info & Penyusun Resep */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Produk</label>
                    <input
                      required
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Contoh: Nasi Ayam Geprek"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Menu</label>
                    <input
                      required
                      type="text"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Ikon Menu</label>
                    <select
                      value={form.icon}
                      onChange={(e) => setForm({ ...form, icon: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                    >
                      {ICONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic} Ikon Menu
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Jual (Rp)</label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.sellPrice}
                      onChange={(e) => setForm({ ...form, sellPrice: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold text-emerald-700 outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Biaya Operasional / Unit (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.overheadCost}
                      onChange={(e) => setForm({ ...form, overheadCost: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                    />
                  </div>
                </div>

                {/* Penyusun Resep (BOM) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                      Komposisi Resep (Bill of Materials)
                    </label>
                    <button
                      type="button"
                      onClick={addRecipeRow}
                      className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Bahan
                    </button>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {form.recipe.map((row, idx) => {
                      const ing = ingredientsMap[row.ingredientId];
                      const lineCost = ing ? ing.unitCost * (Number(row.qty) || 0) : 0;
                      return (
                        <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                          <select
                            value={row.ingredientId}
                            onChange={(e) => updateRecipeRow(idx, 'ingredientId', e.target.value)}
                            className="flex-1 text-xs px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg outline-none"
                          >
                            {ingredients.map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.name} ({i.useUnit})
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            value={row.qty}
                            onChange={(e) => updateRecipeRow(idx, 'qty', e.target.value)}
                            className="w-20 text-xs px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-right"
                          />
                          <span className="text-[11px] text-slate-500 w-10">
                            {ing?.useUnit || ''}
                          </span>
                          <span className="text-xs font-semibold text-slate-700 w-20 text-right">
                            {formatRupiah(lineCost)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeRecipeRow(idx)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Foto Menu (Upload atau Pilih Galeri)</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input type="file" accept="image/*" onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const rd = new FileReader();
                      rd.onload = () => setForm((prev) => ({ ...prev, imageUrl: String(rd.result || '') }));
                      rd.readAsDataURL(f);
                    }} className="text-xs text-slate-600" />
                    {['/images/ayam-geprek.jpg', '/images/ayam-crispy.jpg', '/images/kopi-aren.jpg', '/images/americano.jpg'].map((img) => (
                      <button key={img} type="button" onClick={() => setForm((prev) => ({ ...prev, imageUrl: img }))} className={`w-9 h-9 rounded-lg overflow-hidden border-2 ${form.imageUrl === img ? 'border-emerald-600' : 'border-transparent'}`}>
                        <img src={img} alt="preset" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Ketersediaan Menu per Cabang</label>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, outletIds: [] }))}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${(!form.outletIds || form.outletIds.length === 0) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-300'}`}
                    >
                      Semua Cabang
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {outlets.map((o) => {
                      const checked = Array.isArray(form.outletIds) && form.outletIds.includes(o.id);
                      return (
                        <label key={o.id} className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border cursor-pointer ${checked ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold' : 'bg-white border-slate-200 text-slate-700'}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setForm((prev) => {
                                const current = Array.isArray(prev.outletIds) ? prev.outletIds : [];
                                return {
                                  ...prev,
                                  outletIds: e.target.checked
                                    ? [...current, o.id]
                                    : current.filter((id) => id !== o.id)
                                };
                              });
                            }}
                          />
                          {o.name}
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-500">Biarkan tidak dicentang (Semua Cabang) jika menu dijual di semua outlet.</p>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded text-emerald-600"
                  />
                  Tampilkan menu ini di Layar Kasir (Aktif)
                </label>
              </div>

              {/* Kanan: Panel Simulasi HPP & Margin Real-Time */}
              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Calculator className="w-5 h-5 text-emerald-600" />
                    Simulasi HPP & Margin Real-Time
                  </div>

                  <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Total Biaya Bahan + Kemasan</span>
                      <span className="font-semibold">{formatRupiah(simHpp.materialCost)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Biaya Operasional / Unit</span>
                      <span className="font-semibold">{formatRupiah(simHpp.overheadCost)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-base text-slate-900 pt-2 border-t border-slate-100">
                      <span>Total HPP per Unit</span>
                      <span>{formatRupiah(simHpp.totalHpp)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-emerald-700">
                      <span>Profit Kotor per Unit</span>
                      <span>{formatRupiah(simHpp.grossProfit)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                      <span className="font-semibold text-slate-700">Margin Keuntungan</span>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          getMarginBadge(simHpp.marginPercent).cls
                        }`}
                      >
                        {formatNumber(simHpp.marginPercent, 1)}% ({getMarginBadge(simHpp.marginPercent).label})
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-600">
                      Tombol Rekomendasi Harga Jual (Target Margin):
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {[30, 40, 50].map((target) => {
                        const rec = calcRecommendedPrice(simHpp.totalHpp, target);
                        return (
                          <button
                            key={target}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, sellPrice: rec }))}
                            className="p-2 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 rounded-xl text-center transition"
                          >
                            <span className="block text-[11px] text-slate-500">Margin {target}%</span>
                            <span className="block text-xs font-bold text-emerald-700">
                              {formatRupiah(rec)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-xl"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm"
                  >
                    Simpan Produk
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
