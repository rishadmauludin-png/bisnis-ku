import React, { useMemo, useState } from 'react';
import { AlertTriangle, Edit3, Package, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calcUnitCost,
  formatNumber,
  formatRupiah,
  formatUnitCost,
  getConversionFactor
} from '../utils/businessMath';

const CATEGORIES = ['Semua', 'Bahan Utama', 'Bumbu/Saus', 'Kemasan', 'Lainnya'];
const BUY_UNITS = ['kg', 'liter', 'pack', 'pcs', 'ikat'];
const USE_UNITS = ['gram', 'ml', 'pcs'];

const EMPTY_FORM = {
  id: '',
  name: '',
  category: 'Bahan Utama',
  buyPrice: '',
  buyUnit: 'kg',
  useUnit: 'gram',
  conversionFactor: 1000,
  stock: '',
  minStock: ''
};

export default function InventoryView() {
  const { ingredients, saveIngredient, deleteIngredient } = useApp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const filtered = useMemo(() => {
    return ingredients.filter((i) => {
      const matchCat = categoryFilter === 'Semua' || i.category === categoryFilter;
      const matchSearch = i.name.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [ingredients, categoryFilter, search]);

  const lowStockCount = useMemo(
    () => ingredients.filter((i) => Number(i.stock) <= Number(i.minStock)).length,
    [ingredients]
  );

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setForm({ ...item });
    setModalOpen(true);
  };

  const handleUnitChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const autoFactor = getConversionFactor(next.buyUnit, next.useUnit, next.conversionFactor);
      if (
        (next.buyUnit === 'kg' && next.useUnit === 'gram') ||
        (next.buyUnit === 'liter' && next.useUnit === 'ml') ||
        (next.buyUnit === 'pcs' && next.useUnit === 'pcs')
      ) {
        next.conversionFactor = autoFactor;
      }
      return next;
    });
  };

  const previewUnitCost = calcUnitCost(form.buyPrice, form.conversionFactor);

  const handleSubmit = (e) => {
    e.preventDefault();
    saveIngredient({
      id: form.id || `ing-${Date.now()}`,
      name: form.name.trim(),
      category: form.category,
      buyPrice: Number(form.buyPrice) || 0,
      buyUnit: form.buyUnit,
      useUnit: form.useUnit,
      conversionFactor: Number(form.conversionFactor) || 1,
      stock: Number(form.stock) || 0,
      minStock: Number(form.minStock) || 0
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald-600" />
            Master Bahan Baku & Kemasan
          </h1>
          <p className="text-sm text-slate-500">
            Perubahan harga beli otomatis menghitung ulang HPP seluruh produk terkait.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Bahan
        </button>
      </div>

      {lowStockCount > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center gap-2.5 text-sm">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
          <span>
            Ada <strong>{lowStockCount} bahan baku</strong> yang stoknya menipis atau melewati batas minimum.
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama bahan baku atau kemasan..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Desktop */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
              <th className="py-3.5 px-4">Nama Bahan & Kategori</th>
              <th className="py-3.5 px-4">Harga Beli</th>
              <th className="py-3.5 px-4">Konversi</th>
              <th className="py-3.5 px-4">Harga / Satuan Pakai</th>
              <th className="py-3.5 px-4">Stok Saat Ini</th>
              <th className="py-3.5 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const isLow = Number(item.stock) <= Number(item.minStock);
              return (
                <tr key={item.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <span className="inline-block text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md mt-0.5">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-medium">
                    {formatRupiah(item.buyPrice)} / {item.buyUnit}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    1 {item.buyUnit} = {formatNumber(item.conversionFactor)} {item.useUnit}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-700">
                    {formatUnitCost(item.unitCost)} / {item.useUnit}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        {formatNumber(item.stock)} {item.useUnit}
                      </span>
                      {isLow && (
                        <span className="text-[11px] font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                          Stok Menipis
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Min: {formatNumber(item.minStock)} {item.useUnit}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1">
                    <button
                      onClick={() => openEdit(item)}
                      className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteIngredient(item.id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Tambah / Edit Bahan */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-lg text-slate-900">
                {form.id ? 'Edit Bahan Baku' : 'Tambah Bahan Baku Baru'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Bahan</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Ayam Fillet Dada"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none"
                  >
                    {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga Beli per Satuan Beli (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.buyPrice}
                    onChange={(e) => setForm({ ...form, buyPrice: e.target.value })}
                    placeholder="48000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan Beli</label>
                  <select
                    value={form.buyUnit}
                    onChange={(e) => handleUnitChange('buyUnit', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none"
                  >
                    {BUY_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan Pakai Resep</label>
                  <select
                    value={form.useUnit}
                    onChange={(e) => handleUnitChange('useUnit', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none"
                  >
                    {USE_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Isi per 1 {form.buyUnit} (dalam {form.useUnit})
                  </label>
                  <input
                    required
                    type="number"
                    min="0.001"
                    step="any"
                    value={form.conversionFactor}
                    onChange={(e) => setForm({ ...form, conversionFactor: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500"
                  />
                  <p className="text-xs text-emerald-700 font-medium mt-1">
                    Harga satuan pakai otomatis: {formatUnitCost(previewUnitCost)} / {form.useUnit}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stok Saat Ini ({form.useUnit})
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="any"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batas Stok Minimum ({form.useUnit})
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="any"
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
                >
                  Simpan Bahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
