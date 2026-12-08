import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChefHat,
  Flame,
  Grid,
  Home,
  Lock,
  QrCode,
  ShoppingCart,
  Ticket,
  Warehouse,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { aggregateFinancialReport, formatRupiah } from '../utils/businessMath';

export default function HomeView({ setActiveTab }) {
  const { storeSettings, ingredients, products, transactions, orders } = useApp();
  const [period, setPeriod] = useState('today');
  const [hideChecklist, setHideChecklist] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const { startDate, endDate } = useMemo(() => {
    const now = new Date();
    if (period === 'today') return { startDate: todayStr, endDate: todayStr };
    if (period === '7days') {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      return { startDate: s.toISOString().slice(0, 10), endDate: todayStr };
    }
    const s = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: s.toISOString().slice(0, 10), endDate: todayStr };
  }, [period, todayStr]);

  const report = useMemo(
    () => aggregateFinancialReport(transactions, [], startDate, endDate),
    [transactions, startDate, endDate]
  );

  const step1Done = Boolean(storeSettings.storeName && storeSettings.address);
  const step2Done = ingredients.length > 0;
  const step3Done = products.some((p) => Array.isArray(p.recipe) && p.recipe.length > 0);
  const step4Done = products.length > 0;
  const step5Done = transactions.length > 0;

  const steps = [
    { id: 1, title: 'Isi profil usaha', desc: 'Nama toko, alamat & footer struk', done: step1Done, tab: 'settings' },
    { id: 2, title: 'Catat bahan baku', desc: 'Stok & harga satuan pakai', done: step2Done, tab: 'inventory' },
    { id: 3, title: 'Buat resep dan hitung HPP', desc: 'Modal per porsi dihitung otomatis', done: step3Done, tab: 'products' },
    { id: 4, title: 'Tambah produk ke menu', desc: 'Siap dijual di layar kasir', done: step4Done, tab: 'products' },
    { id: 5, title: 'Transaksi pertama di kasir', desc: 'Cetak struk & potong stok otomatis', done: step5Done, tab: 'pos' }
  ];

  const pendingOrdersCount = orders.filter((o) => o.kdsStatus !== 'selesai').length;

  return (
    <div className="space-y-6">
      {/* Kartu Omzet Cepat */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-3xl p-5 md:p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex bg-black/20 p-1 rounded-full text-xs font-semibold">
            {[
              { id: 'today', label: 'Hari ini' },
              { id: '7days', label: '7 hari' },
              { id: 'month', label: 'Bulan ini' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-4 py-1.5 rounded-full transition ${
                  period === p.id ? 'bg-amber-400 text-slate-900 font-bold' : 'text-emerald-50 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setActiveTab('kds')}
            className="flex items-center gap-2 bg-white/15 hover:bg-white/25 px-3.5 py-1.5 rounded-full text-xs font-semibold"
          >
            <Bell className="w-4 h-4" />
            Order Aktif: {pendingOrdersCount}
          </button>
        </div>

        <div>
          <p className="text-emerald-100 text-xs font-medium">
            Omzet {period === 'today' ? 'hari ini' : period === '7days' ? '7 hari terakhir' : 'bulan ini'}
          </p>
          <p className="text-3xl md:text-4xl font-extrabold tracking-tight mt-1">
            {formatRupiah(report.totalOmzet)}
          </p>
          <p className="text-sm text-emerald-100 mt-1">
            {report.transactionCount} transaksi • Laba kotor {formatRupiah(report.grossProfit)}
          </p>
        </div>
      </div>

      {/* Checklist 5 Langkah */}
      {!hideChecklist && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Siapkan toko dalam 5 langkah</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                KasirHPP menghitung laba dari modal tiap menu. Isi bahan dan resep dulu supaya laba di beranda akurat sejak transaksi pertama.
              </p>
            </div>
            <button onClick={() => setHideChecklist(true)} className="p-1 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {steps.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveTab(s.tab)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-xl transition"
              >
                <div className="flex items-center gap-3">
                  {s.done ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                      {s.id}
                    </span>
                  )}
                  <div>
                    <p className={`text-sm font-semibold ${s.done ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {s.title}
                    </p>
                    <p className="text-xs text-slate-500">{s.desc}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pintasan Fitur Operasional & Pro */}
      <div className="space-y-3">
        <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <Home className="w-5 h-5 text-emerald-600" />
          Menu Operasional & Fitur Lengkap
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { tab: 'pos', title: 'Kasir POS', desc: 'Transaksi & cetak struk', icon: ShoppingCart, cls: 'bg-emerald-50 text-emerald-700' },
            { tab: 'tables', title: 'Denah Meja & E-Menu', desc: 'Status meja & QR Order', icon: Grid, cls: 'bg-sky-50 text-sky-700' },
            { tab: 'kds', title: 'Layar Dapur (KDS)', desc: `${pendingOrdersCount} antrean aktif`, icon: Flame, cls: 'bg-amber-50 text-amber-700' },
            { tab: 'warehouse', title: 'Stok Gudang', desc: 'Mutasi & opname digital', icon: Warehouse, cls: 'bg-indigo-50 text-indigo-700' },
            { tab: 'shift-voucher', title: 'Shift & Laci Kas', desc: 'Buka/tutup shift & selisih', icon: Lock, cls: 'bg-purple-50 text-purple-700' },
            { tab: 'shift-voucher', title: 'Buat Voucher', desc: 'Kode promo diskon', icon: Ticket, cls: 'bg-rose-50 text-rose-700' },
            { tab: 'products', title: 'Resep & HPP', desc: 'Simulasi margin menu', icon: ChefHat, cls: 'bg-teal-50 text-teal-700' },
            { tab: 'tables', title: 'QR Meja Pelanggan', desc: 'Pesan mandiri dari HP', icon: QrCode, cls: 'bg-slate-100 text-slate-700' }
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <button
                key={i}
                onClick={() => setActiveTab(card.tab)}
                className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-sm text-left transition space-y-2"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.cls}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-900">{card.title}</p>
                  <p className="text-xs text-slate-500">{card.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
