import React, { useMemo, useState } from 'react';
import { Lock, Plus, Ticket, Trash2, Unlock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function ShiftAndVoucherView() {
  const { user, shifts, transactions, vouchers, openShift, closeShift, saveVoucher, deleteVoucher } = useApp();
  const isAdmin = user?.role === 'admin';

  const activeShift = useMemo(() => shifts.find((s) => s.status === 'open'), [shifts]);
  const [openingCash, setOpeningCash] = useState(200000);
  const [actualCash, setActualCash] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');

  const [vocCode, setVocCode] = useState('');
  const [vocType, setVocType] = useState('nominal');
  const [vocVal, setVocVal] = useState('');
  const [vocUntil, setVocUntil] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );

  const currentShiftCashSales = useMemo(() => {
    if (!activeShift) return 0;
    return transactions
      .filter((t) => t.paymentMethod === 'Tunai' && new Date(t.createdAt) >= new Date(activeShift.openedAt))
      .reduce((s, t) => s + (Number(t.total) || 0), 0);
  }, [activeShift, transactions]);

  const expectedCashNow = (Number(activeShift?.openingCash) || 0) + currentShiftCashSales;

  const handleOpenShift = (e) => {
    e.preventDefault();
    openShift(openingCash, shiftNotes);
    setShiftNotes('');
  };

  const handleCloseShift = (e) => {
    e.preventDefault();
    if (!activeShift) return;
    closeShift(activeShift.id, actualCash, shiftNotes);
    setActualCash('');
    setShiftNotes('');
  };

  const handleSaveVoucher = (e) => {
    e.preventDefault();
    if (!vocCode.trim()) return;
    saveVoucher({
      id: `voc-${Date.now()}`,
      code: vocCode.toUpperCase().trim(),
      discountType: vocType,
      discountValue: Number(vocVal) || 0,
      validUntil: vocUntil,
      usageCount: 0,
      isActive: true
    });
    setVocCode('');
    setVocVal('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Shift & Laci Kas serta Manajemen Voucher</h1>
        <p className="text-sm text-slate-500">
          Kelola modal awal laci kas, hitung selisih kas akhir shift, dan buat kode voucher promo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Shift & Laci Kas */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            {activeShift ? <Unlock className="w-5 h-5 text-emerald-600" /> : <Lock className="w-5 h-5 text-slate-500" />}
            Shift & Laci Kas
          </h2>

          {!activeShift ? (
            <form onSubmit={handleOpenShift} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Modal Awal Laci Kas (Rp)</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Shift</label>
                <input
                  type="text"
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  placeholder="Shift Pagi / Sore"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm">
                Buka Shift Kasir
              </button>
            </form>
          ) : (
            <form onSubmit={handleCloseShift} className="space-y-3">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs space-y-1">
                <p className="font-bold text-emerald-800">Shift Aktif: {activeShift.cashierName}</p>
                <p>Dibuka: {new Date(activeShift.openedAt).toLocaleString('id-ID')}</p>
                <p>Modal Awal: <strong>{formatRupiah(activeShift.openingCash)}</strong></p>
                <p>Penjualan Tunai Shift Ini: <strong>{formatRupiah(currentShiftCashSales)}</strong></p>
                <p className="text-sm pt-1 border-t border-emerald-200">
                  Kas Sistem Seharusnya: <strong>{formatRupiah(expectedCashNow)}</strong>
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Uang Fisik Aktual di Laci (Rp)</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  placeholder="Hitung uang tunai di laci..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold"
                />
                {actualCash !== '' && (
                  <p className={`text-xs font-bold mt-1 ${Number(actualCash) - expectedCashNow >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    Selisih Kas: {formatRupiah(Number(actualCash) - expectedCashNow)}
                  </p>
                )}
              </div>
              <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-sm">
                Tutup Shift & Simpan Rekap
              </button>
            </form>
          )}

          <div className="space-y-2 pt-2 border-t">
            <p className="text-xs font-bold text-slate-500 uppercase">Riwayat Shift</p>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {shifts.map((s) => (
                <div key={s.id} className="p-2.5 bg-slate-50 rounded-xl border text-xs flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900">{s.cashierName} ({s.status === 'open' ? 'Aktif' : 'Selesai'})</p>
                    <p className="text-slate-500">{new Date(s.openedAt).toLocaleString('id-ID')}</p>
                  </div>
                  {s.status === 'closed' && (
                    <span className={`font-bold ${s.difference >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      Selisih: {formatRupiah(s.difference)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Voucher Promo */}
        {isAdmin && (
          <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Ticket className="w-5 h-5 text-emerald-600" />
              Buat & Pantau Voucher Promo
            </h2>

            <form onSubmit={handleSaveVoucher} className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Voucher</label>
                <input
                  required
                  type="text"
                  value={vocCode}
                  onChange={(e) => setVocCode(e.target.value)}
                  placeholder="PROMO20"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm uppercase font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Diskon</label>
                <select
                  value={vocType}
                  onChange={(e) => setVocType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                >
                  <option value="nominal">Potongan Rp</option>
                  <option value="percent">Persentase (%)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nilai Diskon</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={vocVal}
                  onChange={(e) => setVocVal(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Berlaku Sampai</label>
                <input
                  required
                  type="date"
                  value={vocUntil}
                  onChange={(e) => setVocUntil(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <button type="submit" className="col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" />
                Buat Kode Voucher
              </button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto pt-2 border-t">
              {vouchers.map((v) => (
                <div key={v.id} className="p-3 bg-slate-50 rounded-xl border flex items-center justify-between text-sm">
                  <div>
                    <p className="font-bold text-slate-900">
                      {v.code} •{' '}
                      <span className="text-emerald-700">
                        {v.discountType === 'percent' ? `${v.discountValue}%` : formatRupiah(v.discountValue)}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Exp: {v.validUntil} • Dipakai {v.usageCount || 0}x
                    </p>
                  </div>
                  <button onClick={() => deleteVoucher(v.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
