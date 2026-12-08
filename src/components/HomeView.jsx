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
      {/* Hero Banner Modern Bergambar */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl text-white min-h-[210px] flex flex-col justify-between p-6 md:p-7">
        <img
          src="/images/hero-cafe.jpg"
          alt="Banner Usaha"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-emerald-950/65" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex bg-white/10 backdrop-blur-md p-1 rounded-full text-xs font-semibold border border-white/15">
            {[
              { id: 'today', label: 'Hari ini' },
              { id: '7days', label: '7 hari' },
              { id: 'month', label: 'Bulan ini' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-4 py-1.5 rounded-full transition ${
                  period === p.id ? 'bg-amber-400 text-slate-950 font-bold shadow-sm' : 'text-slate-100 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setActiveTab('kds')}
            className="flex items-center gap-2 bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/30 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-bold"
          >
            <Bell className="w-4 h-4 text-amber-300" />
            Order Aktif: {pendingOrdersCount}
          </button>
        </div>

        <div className="relative z-10 mt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">
              Omzet {period === 'today' ? 'Hari Ini' : period === '7days' ? '7 Hari Terakhir' : 'Bulan Ini'}
            </p>
            <p className="text-3xl md:text-4xl font-extrabold tracking-tight mt-1">
              {formatRupiah(report.totalOmzet)}
            </p>
            <p className="text-sm text-slate-200 mt-1">
              {report.transactionCount} transaksi • Laba kotor{' '}
              <span className="font-bold text-emerald-300">{formatRupiah(report.grossProfit)}</span>
            </p>
          </div>
          <button
            onClick={() => setActiveTab('pos')}
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-5 py-3 rounded-2xl text-sm shadow-lg shadow-emerald-600/30 flex items-center gap-2 self-start sm:self-auto transition"
          >
            <ShoppingCart className="w-4 h-4" /> Buka Kasir Sekarang
          </button>
        </div>
      </div>

      {/* Checklist 5 Langkah */}
      {!hideChecklist && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 md:p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Siapkan toko dalam 5 langkah</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Lengkapi bahan baku dan resep agar perhitungan laba bersih di beranda akurat sejak transaksi pertama.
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

      {/* Pintasan Fitur */}
      <div className="space-y-3">
        <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <Home className="w-5 h-5 text-emerald-600" />
          Menu Operasional & Fitur Lengkap
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {[
            { tab: 'pos', title: 'Kasir POS', desc: 'Transaksi & cetak struk', icon: ShoppingCart, cls: 'from-emerald-500 to-teal-600 text-white' },
            { tab: 'tables', title: 'Denah Meja & E-Menu', desc: 'Status meja & QR Order', icon: Grid, cls: 'from-sky-500 to-blue-600 text-white' },
            { tab: 'kds', title: 'Layar Dapur (KDS)', desc: `${pendingOrdersCount} antrean aktif`, icon: Flame, cls: 'from-amber-500 to-orange-600 text-white' },
            { tab: 'warehouse', title: 'Stok Gudang', desc: 'Mutasi & opname digital', icon: Warehouse, cls: 'from-indigo-500 to-violet-600 text-white' },
            { tab: 'shift-voucher', title: 'Shift & Laci Kas', desc: 'Buka/tutup shift & selisih', icon: Lock, cls: 'from-purple-500 to-fuchsia-600 text-white' },
            { tab: 'shift-voucher', title: 'Buat Voucher', desc: 'Kode promo diskon', icon: Ticket, cls: 'from-rose-500 to-pink-600 text-white' },
            { tab: 'products', title: 'Resep & HPP', desc: 'Simulasi margin menu', icon: ChefHat, cls: 'from-teal-500 to-emerald-600 text-white' },
            { tab: 'tables', title: 'QR Meja Pelanggan', desc: 'Pesan mandiri dari HP', icon: QrCode, cls: 'from-slate-700 to-slate-900 text-white' }
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <button
                key={i}
                onClick={() => setActiveTab(card.tab)}
                className="group bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-emerald-500 hover:shadow-md text-left transition space-y-3"
              >
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${card.cls} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-900">{card.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{card.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
