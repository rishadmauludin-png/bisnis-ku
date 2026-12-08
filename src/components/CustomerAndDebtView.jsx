import React, { useMemo, useState } from 'react';
import { Award, BookOpen, MessageCircle, Plus, Search, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function CustomerAndDebtView() {
  const { customers, loyaltyConfig, setLoyaltyConfig, debts, addDebt, payDebtInstallment, storeSettings } = useApp();
  const [tab, setTab] = useState('customers');
  const [search, setSearch] = useState('');
  const [promoMsg, setPromoMsg] = useState('');

  // Form Utang
  const [debtCust, setDebtCust] = useState('');
  const [debtPhone, setDebtPhone] = useState('');
  const [debtAmt, setDebtAmt] = useState('');
  const [debtDue, setDebtDue] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));

  const filteredCustomers = useMemo(
    () =>
      customers.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.phone.includes(search)
      ),
    [customers, search]
  );

  const handleAddDebt = (e) => {
    e.preventDefault();
    addDebt({
      customerName: debtCust.trim(),
      phone: debtPhone.trim(),
      totalAmount: Number(debtAmt) || 0,
      dueDate: debtDue
    });
    setDebtCust('');
    setDebtPhone('');
    setDebtAmt('');
  };

  const sendWaReminder = (d) => {
    const sisa = d.totalAmount - d.paidAmount;
    const text = `Halo ${d.customerName}, pengingat tagihan dari *${storeSettings.storeName}* sebesar *${formatRupiah(sisa)}* (jatuh tempo: ${d.dueDate}). Terima kasih.`;
    const phone = d.phone.replace(/^0/, '62');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const sendWaPromo = (c) => {
    if (!promoMsg.trim()) return;
    const phone = c.phone.replace(/^0/, '62');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(promoMsg)}`, '_blank');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-emerald-600" />
          Pelanggan, Poin Loyalitas, Buku Utang & WhatsApp
        </h1>
        <p className="text-sm text-slate-500">
          Pelanggan tercatat otomatis saat memasukkan nomor HP di kasir. Kelola poin reward, kasbon, dan kirim pesan WA.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('customers')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'customers' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600'}`}
        >
          Daftar Pelanggan ({customers.length})
        </button>
        <button
          onClick={() => setTab('debts')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'debts' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600'}`}
        >
          Buku Utang / Kasbon ({debts.filter((d) => d.status !== 'lunas').length})
        </button>
      </div>

      {tab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                Aturan Poin Loyalitas
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Dapat 1 Poin setiap belanja (Rp)</label>
                <input
                  type="number"
                  min="1000"
                  value={loyaltyConfig.earnPerRp}
                  onChange={(e) => setLoyaltyConfig({ ...loyaltyConfig, earnPerRp: Number(e.target.value) || 10000 })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nilai tukar 1 Poin (Rp)</label>
                <input
                  type="number"
                  min="1"
                  value={loyaltyConfig.pointValueRp}
                  onChange={(e) => setLoyaltyConfig({ ...loyaltyConfig, pointValueRp: Number(e.target.value) || 100 })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-emerald-600" />
                Template Promo WhatsApp
              </h2>
              <textarea
                rows="3"
                value={promoMsg}
                onChange={(e) => setPromoMsg(e.target.value)}
                placeholder="Tulis pesan promo untuk dikirim ke pelanggan..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
              />
              <p className="text-[11px] text-slate-500">Klik tombol "Kirim Promo WA" pada daftar pelanggan di kanan.</p>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pelanggan (nama / nomor HP)..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm outline-none"
              />
            </div>

            {filteredCustomers.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                Belum ada pelanggan. Masukkan nomor HP pelanggan saat transaksi di kasir untuk mulai mengumpulkan poin.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredCustomers.map((c) => (
                  <div key={c.id} className="p-3.5 bg-slate-50 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-bold text-slate-900">{c.name} • <span className="text-slate-600 font-normal">{c.phone}</span></p>
                      <p className="text-xs text-slate-500">
                        {c.visitCount}x belanja • Total {formatRupiah(c.totalSpent)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold">
                        {c.points} Poin
                      </span>
                      <button
                        onClick={() => sendWaPromo(c)}
                        className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg"
                      >
                        Kirim Promo WA
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'debts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleAddDebt} className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600" />
              Catat Buku Utang / Kasbon
            </h2>
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Pelanggan</label>
              <input required type="text" value={debtCust} onChange={(e) => setDebtCust(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Nomor WhatsApp</label>
              <input required type="text" value={debtPhone} onChange={(e) => setDebtPhone(e.target.value)} placeholder="0812..." className="w-full px-3 py-2 border rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Nominal Utang (Rp)</label>
              <input required type="number" min="1" value={debtAmt} onChange={(e) => setDebtAmt(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Jatuh Tempo</label>
              <input required type="date" value={debtDue} onChange={(e) => setDebtDue(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm" />
            </div>
            <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Simpan Catatan Utang
            </button>
          </form>

          <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900">Daftar Tagihan & Cicilan</h2>
            {debts.length === 0 ? (
              <p className="text-center py-8 text-slate-400 text-sm">Belum ada catatan utang pelanggan.</p>
            ) : (
              <div className="space-y-2.5">
                {debts.map((d) => {
                  const sisa = d.totalAmount - d.paidAmount;
                  return (
                    <div key={d.id} className="p-3.5 bg-slate-50 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-bold text-slate-900">
                          {d.customerName} ({d.phone}) •{' '}
                          <span className={d.status === 'lunas' ? 'text-emerald-700' : 'text-red-600'}>
                            {d.status === 'lunas' ? 'LUNAS' : `Sisa ${formatRupiah(sisa)}`}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          Total: {formatRupiah(d.totalAmount)} • Terbayar: {formatRupiah(d.paidAmount)} • Jatuh Tempo: {d.dueDate}
                        </p>
                      </div>
                      {d.status !== 'lunas' && (
                        <div className="flex gap-2">
                          <button onClick={() => payDebtInstallment(d.id, sisa)} className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg">
                            Lunasi
                          </button>
                          <button onClick={() => sendWaReminder(d)} className="px-3 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-lg">
                            Ingatkan WA
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
