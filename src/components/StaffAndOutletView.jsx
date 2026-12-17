import React, { useMemo, useState } from 'react';
import { Building2, Clock, Edit3, HelpCircle, LogIn, LogOut, Plus, Trash2, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function StaffAndOutletView({ isCashierView = false }) {
  const {
    user,
    transactions,
    attendance,
    clockInStaff,
    clockOutStaff,
    outlets,
    activeOutletId,
    setActiveOutletId,
    addOutlet,
    updateOutlet,
    deleteOutlet
  } = useApp();

  const [staffNameInput, setStaffNameInput] = useState(user?.name || '');
  const [outletName, setOutletName] = useState('');
  const [outletAddr, setOutletAddr] = useState('');
  const [editingOutletId, setEditingOutletId] = useState(null);

  // Laporan per Kasir
  const cashierReport = useMemo(() => {
    const map = {};
    for (const tx of transactions) {
      const name = tx.cashierName || 'Kasir';
      if (!map[name]) map[name] = { name, count: 0, total: 0 };
      map[name].count += 1;
      map[name].total += Number(tx.total) || 0;
    }
    return Object.values(map);
  }, [transactions]);

  const handleClockIn = (e) => {
    e.preventDefault();
    if (!staffNameInput.trim()) return;
    clockInStaff(staffNameInput.trim());
  };

  const handleAddOutlet = (e) => {
    e.preventDefault();
    if (!outletName.trim()) return;
    if (editingOutletId) {
      updateOutlet(editingOutletId, outletName.trim(), outletAddr.trim());
      setEditingOutletId(null);
    } else {
      addOutlet(outletName.trim(), outletAddr.trim());
    }
    setOutletName('');
    setOutletAddr('');
  };

  const startEditOutlet = (o) => {
    setEditingOutletId(o.id);
    setOutletName(o.name || '');
    setOutletAddr(o.address || '');
  };

  const cancelEditOutlet = () => {
    setEditingOutletId(null);
    setOutletName('');
    setOutletAddr('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          {isCashierView ? 'Absensi Staf & Pilih Cabang' : 'Multi Kasir, Absensi Staf, Multi Outlet & QnA'}
        </h1>
        <p className="text-sm text-slate-500">
          {isCashierView
            ? 'Catat absensi masuk/pulang (Clock In / Out) dan pilih cabang outlet tempat Anda bertugas.'
            : 'Pantau performa per kasir, catat absensi masuk/pulang staf, kelola cabang outlet, dan panduan penggunaan.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Absensi Staf */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600" />
              Absensi Staf (Clock In / Out)
            </h2>
            <span className="text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
              Masuk ≤ 09:00 • Pulang ≥ 21:00
            </span>
          </div>
          <form onSubmit={handleClockIn} className="flex gap-2">
            <input
              required
              type="text"
              value={staffNameInput}
              onChange={(e) => setStaffNameInput(e.target.value)}
              placeholder="Nama Karyawan / Staf..."
              className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-sm"
            />
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5">
              <LogIn className="w-4 h-4" /> Clock In
            </button>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {attendance.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Belum ada catatan absensi hari ini.</p>
            ) : (
              attendance.map((a) => (
                <div key={a.id} className="p-3 bg-slate-50 rounded-xl border flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      {a.staffName}{' '}
                      {a.isLate && <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full ml-1">Terlambat</span>}
                    </p>
                    <p className="text-slate-500">
                      {a.outletName ? `${a.outletName} • ` : ''}Masuk: {new Date(a.clockIn).toLocaleTimeString('id-ID')}
                      {a.clockOut ? ` • Pulang: ${new Date(a.clockOut).toLocaleTimeString('id-ID')}` : ''}
                    </p>
                  </div>
                  {!a.clockOut && (
                    <button
                      onClick={() => clockOutStaff(a.id)}
                      className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-lg flex items-center gap-1"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Clock Out
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Laporan Per Kasir */}
        {!isCashierView && (
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-600" />
            Laporan Performa Per Kasir
          </h2>
          <div className="space-y-2.5">
            {cashierReport.map((c) => (
              <div key={c.name} className="p-3.5 bg-slate-50 rounded-xl border flex items-center justify-between text-sm">
                <div>
                  <p className="font-bold text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.count} transaksi tercatat</p>
                </div>
                <span className="font-bold text-emerald-700">{formatRupiah(c.total)}</span>
              </div>
            ))}
          </div>
        </div>

        )}

        {/* Multi Outlet */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-600" />
            {isCashierView ? 'Pilih Cabang Outlet Aktif' : 'Multi Outlet / Cabang'}
          </h2>
          {!isCashierView && (
          <form onSubmit={handleAddOutlet} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input required value={outletName} onChange={(e) => setOutletName(e.target.value)} placeholder="Nama Cabang" className="px-3 py-2 border rounded-xl text-xs" />
            <input value={outletAddr} onChange={(e) => setOutletAddr(e.target.value)} placeholder="Alamat" className="px-3 py-2 border rounded-xl text-xs" />
            <div className="flex gap-1.5">
              {editingOutletId && (
                <button type="button" onClick={cancelEditOutlet} className="px-3 bg-slate-200 text-slate-700 font-bold py-2 rounded-xl text-xs">
                  Batal
                </button>
              )}
              <button type="submit" className="flex-1 bg-emerald-600 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> {editingOutletId ? 'Simpan' : 'Tambah'}
              </button>
            </div>
          </form>
          )}
          <div className="space-y-2">
            {outlets.map((o) => (
              <div
                key={o.id}
                className={`w-full p-3 rounded-xl border flex items-center justify-between gap-2 text-sm ${
                  editingOutletId === o.id
                    ? 'bg-emerald-50 border-emerald-500'
                    : activeOutletId === o.id
                    ? 'bg-emerald-50/70 border-emerald-400'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveOutletId(o.id)}
                  className="flex-1 text-left min-w-0"
                >
                  <p className="font-bold text-slate-900 truncate">{o.name}</p>
                  <p className="text-xs text-slate-500 truncate">{o.address || '-'}</p>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeOutletId === o.id && <span className="text-[11px] font-bold text-emerald-700 px-2 py-0.5 bg-emerald-100 rounded-full">Aktif</span>}
                  {!isCashierView && (
                    <>
                      <button
                        type="button"
                        onClick={() => startEditOutlet(o)}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-100 rounded-lg"
                        title="Edit nama & alamat cabang"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {outlets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (editingOutletId === o.id) cancelEditOutlet();
                            deleteOutlet(o.id);
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          title="Hapus cabang"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tanya Jawab (QnA) & Tutorial */}
        {!isCashierView && (
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-emerald-600" />
            Tanya Jawab (QnA) & Panduan Cepat
          </h2>
          <div className="space-y-2.5 text-xs text-slate-600">
            <div className="p-3 bg-slate-50 rounded-xl border">
              <p className="font-bold text-slate-900">Bagaimana cara kerja HPP Otomatis?</p>
              <p className="mt-0.5">Isi Master Bahan Baku dulu, lalu masukkan bahan ke dalam Resep Produk. Setiap harga bahan berubah atau restock dengan harga baru, HPP produk otomatis diperbarui.</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border">
              <p className="font-bold text-slate-900">Apakah tetap bisa jualan saat internet mati?</p>
              <p className="mt-0.5">Ya. Transaksi disimpan di memori perangkat dan otomatis disinkronkan ke Supabase saat koneksi kembali online.</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border">
              <p className="font-bold text-slate-900">Bagaimana pelanggan memesan lewat E-Menu QR?</p>
              <p className="mt-0.5">Buka menu Meja & E-Menu, cetak/tampilkan QR meja. Saat pelanggan memesan, pesanan langsung masuk ke Layar Dapur (KDS) dan Denah Meja.</p>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
