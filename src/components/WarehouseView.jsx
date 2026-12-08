import React, { useState } from 'react';
import { ClipboardCheck, History, Warehouse } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatNumber } from '../utils/businessMath';

export default function WarehouseView() {
  const { ingredients, ingredientsMap, mutations, recordStockMutation } = useApp();
  const [ingId, setIngId] = useState(ingredients[0]?.id || '');
  const [mutType, setMutType] = useState('masuk');
  const [qtyInput, setQtyInput] = useState('');
  const [notes, setNotes] = useState('');

  const selIng = ingredientsMap[ingId] || ingredients[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selIng) return;
    recordStockMutation({
      ingredientId: selIng.id,
      mutationType: mutType,
      qtyInput,
      notes
    });
    setQtyInput('');
    setNotes('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Warehouse className="w-6 h-6 text-emerald-600" />
          Stok Gudang, Mutasi & Opname Digital
        </h1>
        <p className="text-sm text-slate-500">
          Catat stok masuk/keluar manual, lakukan opname stok fisik, dan pantau riwayat mutasi barang.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-600" />
            Catat Mutasi / Opname Stok
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Bahan Baku</label>
            <select
              value={selIng?.id || ''}
              onChange={(e) => setIngId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
            >
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} (Stok Sistem: {formatNumber(i.stock)} {i.useUnit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'masuk', label: 'Stok Masuk' },
              { id: 'keluar', label: 'Stok Keluar' },
              { id: 'opname', label: 'Opname Fisik' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMutType(t.id)}
                className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                  mutType === t.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {mutType === 'opname'
                ? `Stok Fisik Aktual (${selIng?.useUnit || ''})`
                : `Jumlah ${mutType === 'masuk' ? 'Masuk' : 'Keluar'} (${selIng?.useUnit || ''})`}
            </label>
            <input
              required
              type="number"
              min="0"
              step="any"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              placeholder={mutType === 'opname' ? 'Masukkan jumlah stok fisik hasil hitung' : '0'}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500"
            />
            {mutType === 'opname' && selIng && qtyInput !== '' && (
              <p className="text-xs text-slate-600 mt-1">
                Selisih: <strong>{formatNumber(Number(qtyInput) - selIng.stock)} {selIng.useUnit}</strong>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Bahan rusak/tumpah, opname akhir hari"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>

          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm">
            Simpan Mutasi Stok
          </button>
        </form>

        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-600" />
            Riwayat Mutasi Barang
          </h2>
          {mutations.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Belum ada riwayat mutasi.</p>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
              {mutations.map((m) => (
                <div key={m.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {m.ingredientName} •{' '}
                      <span className="uppercase text-xs font-bold text-emerald-700">{m.mutationType}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatNumber(m.beforeStock)} → {formatNumber(m.afterStock)} • {new Date(m.createdAt).toLocaleString('id-ID')}
                    </p>
                    {m.notes && <p className="text-xs text-slate-600 mt-0.5">{m.notes}</p>}
                  </div>
                  <span className={`font-bold ${m.qtyChange >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {m.qtyChange >= 0 ? `+${formatNumber(m.qtyChange)}` : formatNumber(m.qtyChange)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
