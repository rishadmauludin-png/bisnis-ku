import React, { useState } from 'react';
import { NotebookPen, Percent, Plus, Trash2, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function FinanceNotesView() {
  const {
    products,
    taxAndDiscount,
    setTaxAndDiscount,
    notes,
    addNote,
    deleteNote,
    personalFinance,
    addPersonalFinance,
    deletePersonalFinance
  } = useApp();

  const [tab, setTab] = useState('tax');
  const [taxPct, setTaxPct] = useState(taxAndDiscount.globalTaxPercent || 0);
  const [discRp, setDiscRp] = useState(taxAndDiscount.globalDiscountRp || 0);
  const [prodDiscounts, setProdDiscounts] = useState(taxAndDiscount.productDiscounts || {});

  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const [pfTitle, setPfTitle] = useState('');
  const [pfType, setPfType] = useState('keluar');
  const [pfAmt, setPfAmt] = useState('');

  const handleSaveTaxDisc = (e) => {
    e.preventDefault();
    setTaxAndDiscount({
      globalTaxPercent: Number(taxPct) || 0,
      globalDiscountRp: Number(discRp) || 0,
      productDiscounts: prodDiscounts
    });
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    addNote(noteTitle.trim(), noteBody.trim());
    setNoteTitle('');
    setNoteBody('');
  };

  const handleAddPersonal = (e) => {
    e.preventDefault();
    if (!pfTitle.trim()) return;
    addPersonalFinance({ title: pfTitle.trim(), type: pfType, amount: Number(pfAmt) || 0 });
    setPfTitle('');
    setPfAmt('');
  };

  const personalBalance = personalFinance.reduce(
    (s, p) => (p.type === 'masuk' ? s + p.amount : s - p.amount),
    0
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pajak, Diskon & Catatan Keuangan</h1>
        <p className="text-sm text-slate-500">
          Atur pajak/diskon otomatis di kasir, buku catatan internal toko, serta pisahkan uang pribadi dari uang usaha.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'tax', label: 'Pajak & Diskon Global/Produk' },
          { id: 'notes', label: 'Buku Catatan Toko' },
          { id: 'personal', label: 'Keuangan Pribadi' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
              tab === t.id ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'tax' && (
        <form onSubmit={handleSaveTaxDisc} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Percent className="w-5 h-5 text-emerald-600" />
              Pajak & Diskon Global
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pajak Global (%)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={taxPct}
                onChange={(e) => setTaxPct(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Diskon Global Otomatis (Rp)</label>
              <input
                type="number"
                min="0"
                value={discRp}
                onChange={(e) => setDiscRp(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm">
              Simpan Pajak & Diskon
            </button>
          </div>

          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900">Diskon Khusus Produk (Rp / Porsi)</h2>
            <p className="text-xs text-slate-500">Pasang potongan harga promo khusus untuk produk tertentu di kasir.</p>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {products.map((p) => (
                <div key={p.id} className="p-3 bg-slate-50 rounded-xl border flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{p.icon} {p.name}</p>
                    <p className="text-xs text-slate-500">Harga Normal: {formatRupiah(p.sellPrice)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Diskon Rp</span>
                    <input
                      type="number"
                      min="0"
                      value={prodDiscounts[p.id] || 0}
                      onChange={(e) =>
                        setProdDiscounts({ ...prodDiscounts, [p.id]: Number(e.target.value) || 0 })
                      }
                      className="w-24 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-right text-xs font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleAddNote} className="lg:col-span-4 bg-white p-5 rounded-2xl border space-y-3">
            <h2 className="font-bold flex items-center gap-2"><NotebookPen className="w-5 h-5 text-emerald-600" /> Tambah Memo Toko</h2>
            <input required value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Judul catatan..." className="w-full px-3 py-2 border rounded-xl text-sm" />
            <textarea rows="4" value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Isi pengingat / memo internal..." className="w-full px-3 py-2 border rounded-xl text-sm" />
            <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1"><Plus className="w-4 h-4" /> Simpan Catatan</button>
          </form>
          <div className="lg:col-span-8 bg-white p-5 rounded-2xl border space-y-3">
            <h2 className="font-bold">Buku Catatan Internal</h2>
            {notes.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">Belum ada catatan.</p> :
              notes.map((n) => (
                <div key={n.id} className="p-3.5 bg-slate-50 rounded-xl border flex justify-between items-start gap-3">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-1">{n.content}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString('id-ID')}</p>
                  </div>
                  <button onClick={() => deleteNote(n.id)} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))
            }
          </div>
        </div>
      )}

      {tab === 'personal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleAddPersonal} className="lg:col-span-4 bg-white p-5 rounded-2xl border space-y-3">
            <h2 className="font-bold flex items-center gap-2"><Wallet className="w-5 h-5 text-emerald-600" /> Keuangan Pribadi (Terpisah dari Toko)</h2>
            <input required value={pfTitle} onChange={(e) => setPfTitle(e.target.value)} placeholder="Keterangan..." className="w-full px-3 py-2 border rounded-xl text-sm" />
            <select value={pfType} onChange={(e) => setPfType(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm bg-white">
              <option value="keluar">Pengeluaran Pribadi</option>
              <option value="masuk">Pemasukan Pribadi</option>
            </select>
            <input required type="number" min="1" value={pfAmt} onChange={(e) => setPfAmt(e.target.value)} placeholder="Nominal (Rp)" className="w-full px-3 py-2 border rounded-xl text-sm" />
            <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm">Simpan Catatan Pribadi</button>
          </form>
          <div className="lg:col-span-8 bg-white p-5 rounded-2xl border space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-bold">Riwayat Keuangan Pribadi</h2>
              <span className="text-sm font-bold text-emerald-700">Saldo Pribadi: {formatRupiah(personalBalance)}</span>
            </div>
            {personalFinance.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">Belum ada catatan keuangan pribadi.</p> :
              personalFinance.map((p) => (
                <div key={p.id} className="p-3 bg-slate-50 rounded-xl border flex justify-between items-center text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-500">{new Date(p.createdAt).toLocaleString('id-ID')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-bold ${p.type === 'masuk' ? 'text-emerald-700' : 'text-red-600'}`}>
                      {p.type === 'masuk' ? '+' : '-'}{formatRupiah(p.amount)}
                    </span>
                    <button onClick={() => deletePersonalFinance(p.id)} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      )}
    </div>
  );
}
