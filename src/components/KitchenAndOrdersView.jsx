import React, { useState } from 'react';
import { Bell, CheckCircle, Clock, Flame, ShoppingCart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function KitchenAndOrdersView({ onPayOrderInPos }) {
  const { orders, updateOrderKdsStatus } = useApp();
  const [filter, setFilter] = useState('diproses');

  const filtered = orders.filter((o) => {
    if (filter === 'diproses') return o.kdsStatus === 'menunggu' || o.kdsStatus === 'dimasak';
    if (filter === 'disimpan') return o.paymentStatus === 'belum_bayar';
    return o.kdsStatus === 'siap' || o.kdsStatus === 'selesai';
  });

  const badgeStyle = (st) => {
    if (st === 'menunggu') return 'bg-amber-100 text-amber-800';
    if (st === 'dimasak') return 'bg-sky-100 text-sky-800';
    if (st === 'siap') return 'bg-emerald-100 text-emerald-800';
    return 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Flame className="w-6 h-6 text-amber-500" />
            Manajemen Pesanan & Layar Dapur (KDS)
          </h1>
          <p className="text-sm text-slate-500">
            Pantau pesanan diproses, tersimpan di meja, dan siap diambil secara real-time.
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto">
          {[
            { id: 'diproses', label: `Diproses (${orders.filter((o) => o.kdsStatus === 'menunggu' || o.kdsStatus === 'dimasak').length})` },
            { id: 'disimpan', label: `Disimpan (${orders.filter((o) => o.paymentStatus === 'belum_bayar').length})` },
            { id: 'siap', label: `Siap diambil (${orders.filter((o) => o.kdsStatus === 'siap' || o.kdsStatus === 'selesai').length})` }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                filter === t.id ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
          Tidak ada pesanan di tab ini. Pesanan atau transaksi akan tampil di sini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((ord) => (
            <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{ord.tableName}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {ord.source === 'emenu' ? '📱 E-Menu QR' : '🖥️ Kasir'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{ord.customerName} • {new Date(ord.createdAt).toLocaleTimeString('id-ID')}</p>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase ${badgeStyle(ord.kdsStatus)}`}>{ord.kdsStatus}</span>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-sm">
                  {ord.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900">{item.qty}x {item.name}</span>
                        {item.note && <p className="text-xs text-amber-700">Catatan: {item.note}</p>}
                      </div>
                      <span className="text-xs text-slate-600">{formatRupiah(item.price * item.qty)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-bold text-xs pt-2 border-t border-slate-200">
                    <span>Total ({ord.paymentStatus === 'lunas' ? 'Lunas' : 'Belum Bayar'})</span>
                    <span className="text-emerald-700">{formatRupiah(ord.total)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <button onClick={() => updateOrderKdsStatus(ord.id, 'dimasak')} className="py-2 px-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold flex items-center justify-center gap-1"><Clock className="w-3.5 h-3.5" />Dimasak</button>
                  <button onClick={() => updateOrderKdsStatus(ord.id, 'siap')} className="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1"><Bell className="w-3.5 h-3.5" />Siap</button>
                  <button onClick={() => updateOrderKdsStatus(ord.id, 'selesai')} className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1"><CheckCircle className="w-3.5 h-3.5" />Selesai</button>
                </div>
                {ord.paymentStatus === 'belum_bayar' && (
                  <button onClick={() => onPayOrderInPos(ord)} className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5">
                    <ShoppingCart className="w-3.5 h-3.5" /> Bayar Pesanan di Kasir
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
