import React, { useMemo, useState } from 'react';
import { ArrowDownCircle, Edit3, History, PlusCircle, Receipt, Trash2, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calcWeightedAverageRestock,
  getConversionFactor,
  formatNumber,
  formatRupiah,
  formatUnitCost
} from '../utils/businessMath';

export default function OperationsView() {
  const {
    user,
    ingredients,
    ingredientsMap,
    restocks,
    expenses,
    transactions,
    recordRestock,
    updateRestock,
    deleteRestock,
    addExpense,
    updateExpense,
    deleteExpense
  } = useApp();

  const isAdmin = user?.role === 'admin';
  const [subTab, setSubTab] = useState(isAdmin ? 'restock' : 'history');

  // Form Restock
  const [ingId, setIngId] = useState(ingredients[0]?.id || '');
  const RESTOCK_UNITS = ['kg', 'gram', 'ons', 'liter', 'ml', 'pcs', 'pack', 'ikat', 'box', 'dus', 'botol', 'sachet', 'lusin'];
  const [buyQty, setBuyQty] = useState(1);
  const [restockUnit, setRestockUnit] = useState(ingredients[0]?.buyUnit || 'kg');
  const [customFactor, setCustomFactor] = useState(ingredients[0]?.conversionFactor || 1000);
  const [buyPricePerUnit, setBuyPricePerUnit] = useState(ingredients[0]?.buyPrice || 0);
  const [restockNotes, setRestockNotes] = useState('');
  const [editingRestockId, setEditingRestockId] = useState(null);

  // Form Pengeluaran Operasional
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState('Utilitas');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expNotes, setExpNotes] = useState('');
  const [editingExpId, setEditingExpId] = useState(null);

  const selectedIng = ingredientsMap[ingId];
  const isAutoUnit = (u, useU) =>
    u === useU ||
    (u === 'kg' && useU === 'gram') ||
    (u === 'ons' && useU === 'gram') ||
    (u === 'liter' && useU === 'ml') ||
    (u === 'lusin' && useU === 'pcs');

  const effectiveFactor = useMemo(() => {
    if (!selectedIng) return 1;
    return getConversionFactor(restockUnit, selectedIng.useUnit, customFactor);
  }, [selectedIng, restockUnit, customFactor]);

  const wacPreview = useMemo(() => {
    if (!selectedIng) return null;
    return calcWeightedAverageRestock({
      currentStock: selectedIng.stock,
      currentUnitCost: selectedIng.unitCost,
      buyQty,
      buyPricePerUnit,
      conversionFactor: effectiveFactor
    });
  }, [selectedIng, buyQty, buyPricePerUnit, effectiveFactor]);

  const handleRestockSubmit = (e) => {
    e.preventDefault();
    if (editingRestockId) {
      updateRestock({ id: editingRestockId, buyQty, buyUnit: restockUnit, conversionFactor: effectiveFactor, buyPricePerUnit, notes: restockNotes });
      setEditingRestockId(null);
      setRestockNotes('');
      return;
    }
    if (!ingId) return;
    recordRestock({ ingredientId: ingId, buyQty, buyUnit: restockUnit, conversionFactor: effectiveFactor, buyPricePerUnit, notes: restockNotes });
    setRestockNotes('');
  };

  const startEditRestock = (r) => {
    setEditingRestockId(r.id);
    setIngId(r.ingredientId || '');
    setBuyQty(r.buyQty);
    setRestockUnit(r.buyUnit || ingredientsMap[r.ingredientId]?.buyUnit || 'kg');
    setCustomFactor(r.conversionFactor || ingredientsMap[r.ingredientId]?.conversionFactor || 1);
    setBuyPricePerUnit(r.buyPricePerUnit);
    setRestockNotes(r.notes || '');
  };

  const cancelEditRestock = () => {
    setEditingRestockId(null);
    setRestockNotes('');
  };

  const handleExpenseSubmit = (e) => {
    e.preventDefault();
    if (editingExpId) {
      const existing = expenses.find((x) => x.id === editingExpId);
      updateExpense({
        id: editingExpId,
        title: expTitle.trim(),
        category: expCat,
        amount: Number(expAmount) || 0,
        expenseDate: expDate,
        notes: expNotes.trim(),
        createdAt: existing?.createdAt
      });
      setEditingExpId(null);
    } else {
      addExpense({
        title: expTitle.trim(),
        category: expCat,
        amount: Number(expAmount) || 0,
        expenseDate: expDate,
        notes: expNotes.trim()
      });
    }
    setExpTitle('');
    setExpAmount('');
    setExpNotes('');
  };

  const startEditExpense = (exp) => {
    setEditingExpId(exp.id);
    setExpTitle(exp.title || '');
    setExpCat(exp.category || 'Utilitas');
    setExpAmount(exp.amount || '');
    setExpDate(exp.expenseDate || new Date().toISOString().slice(0, 10));
    setExpNotes(exp.notes || '');
  };

  const cancelEditExpense = () => {
    setEditingExpId(null);
    setExpTitle('');
    setExpAmount('');
    setExpNotes('');
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayTransactions = useMemo(
    () => transactions.filter((t) => t.createdAt.slice(0, 10) === todayStr),
    [transactions, todayStr]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Wallet className="w-6 h-6 text-emerald-600" />
          {isAdmin ? 'Restock Bahan, Pengeluaran & Riwayat' : 'Riwayat Transaksi Hari Ini'}
        </h1>
        <p className="text-sm text-slate-500">
          {isAdmin
            ? 'Catat pembelian ulang bahan baku (Weighted Average Cost) dan biaya operasional.'
            : 'Daftar transaksi kasir yang tercatat hari ini.'}
        </p>
      </div>

      {isAdmin && (
        <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
          {[
            { id: 'restock', label: 'Restock Bahan (WAC)', icon: ArrowDownCircle },
            { id: 'expenses', label: 'Pengeluaran Operasional', icon: PlusCircle },
            { id: 'history', label: 'Riwayat Transaksi Hari Ini', icon: History }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
                  subTab === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: RESTOCK BAHAN */}
      {isAdmin && subTab === 'restock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleRestockSubmit}
            className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"
          >
            <h2 className="font-bold text-slate-900">{editingRestockId ? "Edit Riwayat Restock" : "Catat Restock Bahan Baku"}</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Bahan</label>
              <select
                value={ingId}
                onChange={(e) => {
                  const id = e.target.value;
                  setIngId(id);
                  if (ingredientsMap[id]) {
                    setBuyPricePerUnit(ingredientsMap[id].buyPrice);
                    setRestockUnit(ingredientsMap[id].buyUnit || 'kg');
                    setCustomFactor(ingredientsMap[id].conversionFactor || 1);
                  }
                }}
                disabled={Boolean(editingRestockId)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white disabled:opacity-60"
              >
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Stok: {formatNumber(i.stock)} {i.useUnit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Satuan Beli
                </label>
                <select
                  value={restockUnit}
                  onChange={(e) => {
                    const nextU = e.target.value;
                    setRestockUnit(nextU);
                    if (selectedIng) {
                      const autoF = getConversionFactor(nextU, selectedIng.useUnit, customFactor);
                      setCustomFactor(autoF);
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white font-semibold"
                >
                  {RESTOCK_UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jumlah Beli ({restockUnit})
                </label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="any"
                  value={buyQty}
                  onChange={(e) => setBuyQty(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Harga / {restockUnit}
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={buyPricePerUnit}
                  onChange={(e) => setBuyPricePerUnit(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>

            {selectedIng && !isAutoUnit(restockUnit, selectedIng.useUnit) && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Isi per 1 {restockUnit} (dalam {selectedIng.useUnit})
                </label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="any"
                  value={customFactor}
                  onChange={(e) => setCustomFactor(e.target.value)}
                  placeholder={`Contoh: 500 (${selectedIng.useUnit})`}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan (Opsional)</label>
              <input
                type="text"
                value={restockNotes}
                onChange={(e) => setRestockNotes(e.target.value)}
                placeholder="Misal: Beli di Pasar Baru"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>

            {wacPreview && selectedIng && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-1">
                <p className="font-bold text-emerald-800">Simulasi HPP Rata-Rata Tertimbang (WAC):</p>
                <p>
                  Tambahan stok: +{formatNumber(wacPreview.addedUseQty)} {selectedIng.useUnit} → Total:{' '}
                  <strong>{formatNumber(wacPreview.newStock)} {selectedIng.useUnit}</strong>
                </p>
                <p>
                  Harga satuan lama: {formatUnitCost(selectedIng.unitCost)} → Baru:{' '}
                  <strong>{formatUnitCost(wacPreview.newUnitCost)} / {selectedIng.useUnit}</strong>
                </p>
              </div>
            )}

            <div className="flex gap-2">
              {editingRestockId && (
                <button
                  type="button"
                  onClick={cancelEditRestock}
                  className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-sm"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm"
              >
                {editingRestockId ? 'Simpan Perubahan Restock' : 'Simpan Restock & Update HPP'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900">Riwayat Restock Terakhir</h2>
            {restocks.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">Belum ada pencatatan restock.</p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {restocks.map((r) => (
                  <div key={r.id} className={`p-3 rounded-xl border text-sm flex justify-between items-center gap-2 ${editingRestockId === r.id ? 'bg-emerald-50 border-emerald-400' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{r.ingredientName}</p>
                      <p className="text-xs text-slate-500">
                        +{r.buyQty} {r.buyUnit} @ {formatRupiah(r.buyPricePerUnit)} •{' '}
                        {new Date(r.createdAt).toLocaleString('id-ID')}
                        {r.notes ? ` • ${r.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-emerald-700">{formatRupiah(r.totalSpend)}</span>
                      <button
                        type="button"
                        onClick={() => startEditRestock(r)}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-100 rounded-lg"
                        title="Edit restock"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingRestockId === r.id) cancelEditRestock();
                          deleteRestock(r.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        title="Hapus restock"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PENGELUARAN OPERASIONAL */}
      {isAdmin && subTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleExpenseSubmit}
            className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"
          >
            <h2 className="font-bold text-slate-900">{editingExpId ? "Edit Pengeluaran Operasional" : "Catat Pengeluaran Operasional"}</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Pengeluaran</label>
              <input
                required
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Contoh: Listrik, Gaji Harian, Sewa"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                <select
                  value={expCat}
                  onChange={(e) => setExpCat(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                >
                  <option>Utilitas</option>
                  <option>Gaji & Tenaga Kerja</option>
                  <option>Sewa Tempat</option>
                  <option>Transportasi</option>
                  <option>Operasional Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nominal (Rp)</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal</label>
              <input
                required
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div className="flex gap-2">
              {editingExpId && (
                <button
                  type="button"
                  onClick={cancelEditExpense}
                  className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-sm"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm"
              >
                {editingExpId ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900">Daftar Pengeluaran</h2>
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {expenses.map((exp) => (
                <div key={exp.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-sm ${editingExpId === exp.id ? 'bg-emerald-50 border-emerald-400' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{exp.title}</p>
                    <p className="text-xs text-slate-500">
                      {exp.category} • {exp.expenseDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-red-600">{formatRupiah(exp.amount)}</span>
                    <button
                      type="button"
                      onClick={() => startEditExpense(exp)}
                      className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-100 rounded-lg"
                      title="Edit pengeluaran"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingExpId === exp.id) cancelEditExpense();
                        deleteExpense(exp.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      title="Hapus pengeluaran"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RIWAYAT TRANSAKSI HARI INI */}
      {subTab === 'history' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-600" />
              Transaksi Hari Ini ({todayTransactions.length})
            </h2>
          </div>
          {todayTransactions.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Belum ada transaksi hari ini.</p>
          ) : (
            <div className="space-y-2.5">
              {todayTransactions.map((tx) => (
                <div key={tx.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">
                      {tx.invoiceNo} • <span className="text-emerald-700">{tx.paymentMethod}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(tx.createdAt).toLocaleTimeString('id-ID')} • Kasir: {tx.cashierName}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      {tx.items.map((i) => `${i.name} (x${i.qty})`).join(', ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900 text-base">{formatRupiah(tx.total)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
