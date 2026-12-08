import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Lightbulb, Printer, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { aggregateFinancialReport, buildReportCSV, formatRupiah } from '../utils/businessMath';

export default function ReportsView() {
  const { transactions, expenses, storeSettings, addExpense } = useApp();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [subTab, setSubTab] = useState('ringkasan');
  const [period, setPeriod] = useState('7days');
  const [paymentFilter, setPaymentFilter] = useState('Semua');
  const [txSearch, setTxSearch] = useState('');
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(todayStr);
  const [sortBy, setSortBy] = useState('qty');

  // Quick expense form inside Pengeluaran tab
  const [expTitle, setExpTitle] = useState('');
  const [expAmt, setExpAmt] = useState('');

  const { startDate, endDate } = useMemo(() => {
    const now = new Date();
    if (period === 'today') return { startDate: todayStr, endDate: todayStr };
    if (period === '7days') {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      return { startDate: s.toISOString().slice(0, 10), endDate: todayStr };
    }
    if (period === 'month') {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startDate: s.toISOString().slice(0, 10), endDate: todayStr };
    }
    return { startDate: customStart, endDate: customEnd };
  }, [period, customStart, customEnd, todayStr]);

  const filteredByPaymentTx = useMemo(() => {
    if (paymentFilter === 'Semua') return transactions;
    return transactions.filter((t) => t.paymentMethod === paymentFilter);
  }, [transactions, paymentFilter]);

  const report = useMemo(
    () => aggregateFinancialReport(filteredByPaymentTx, expenses, startDate, endDate),
    [filteredByPaymentTx, expenses, startDate, endDate]
  );

  const searchedTx = useMemo(() => {
    if (!txSearch.trim()) return report.filteredTx;
    const q = txSearch.toLowerCase();
    return report.filteredTx.filter(
      (t) =>
        t.invoiceNo.toLowerCase().includes(q) ||
        (t.cashierName || '').toLowerCase().includes(q) ||
        t.items.some((i) => i.name.toLowerCase().includes(q))
    );
  }, [report.filteredTx, txSearch]);

  const sortedMenu = useMemo(
    () => [...report.productPerformance].sort((a, b) => (sortBy === 'qty' ? b.qtySold - a.qtySold : b.profit - a.profit)),
    [report.productPerformance, sortBy]
  );

  const maxTrendVal = useMemo(
    () => Math.max(1, ...report.dailyTrend.map((d) => Math.max(d.omzet, d.hpp, Math.abs(d.netProfit)))),
    [report.dailyTrend]
  );

  // Wawasan Cerdas Analisis Bisnis
  const bestMenu = sortedMenu[0];
  const marginRatio = report.totalOmzet > 0 ? ((report.grossProfit / report.totalOmzet) * 100).toFixed(1) : '0.0';

  const handleDownloadCSV = () => {
    const csv = buildReportCSV(report, startDate, endDate);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan-Laba-Rugi-${startDate}-sd-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleQuickExpense = (e) => {
    e.preventDefault();
    if (!expTitle.trim()) return;
    addExpense({ title: expTitle.trim(), category: 'Operasional', amount: Number(expAmt) || 0, expenseDate: todayStr });
    setExpTitle('');
    setExpAmt('');
  };

  return (
    <div className="space-y-5 print-area">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            Laporan Penjualan & Laba Rugi
          </h1>
          <p className="text-sm text-slate-500">{storeSettings.storeName} • {startDate} s/d {endDate}</p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button onClick={handleDownloadCSV} className="inline-flex items-center gap-2 bg-white border border-slate-300 text-slate-700 font-semibold px-3.5 py-2 rounded-xl text-xs">
            <Download className="w-4 h-4" /> Ekspor CSV
          </button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 bg-slate-900 text-white font-semibold px-3.5 py-2 rounded-xl text-xs">
            <Printer className="w-4 h-4" /> Cetak PDF
          </button>
        </div>
      </div>

      {/* 4 Tab Laporan */}
      <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto no-print">
        {[
          { id: 'ringkasan', label: 'Ringkasan' },
          { id: 'transaksi', label: `Transaksi (${report.filteredTx.length})` },
          { id: 'analisis', label: 'Analisis Bisnis' },
          { id: 'pengeluaran', label: `Pengeluaran (${report.filteredExp.length})` }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              subTab === t.id ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter Periode & Metode Pembayaran */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        {[
          { id: 'today', label: 'Hari Ini' },
          { id: '7days', label: '7 Hari Terakhir' },
          { id: 'month', label: 'Bulan Ini' },
          { id: 'custom', label: 'Kustom' }
        ].map((p) => (
          <button key={p.id} onClick={() => setPeriod(p.id)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${period === p.id ? 'bg-amber-500 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {p.label}
          </button>
        ))}

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700"
        >
          <option value="Semua">Semua metode</option>
          <option value="Tunai">Tunai</option>
          <option value="QRIS">QRIS</option>
          <option value="Transfer Bank">Transfer Bank</option>
        </select>

        {period === 'custom' && (
          <div className="flex items-center gap-1.5">
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-2 py-1 bg-white border rounded-lg text-xs" />
            <span className="text-xs">s/d</span>
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-2 py-1 bg-white border rounded-lg text-xs" />
          </div>
        )}
      </div>

      {/* TAB 1: RINGKASAN */}
      {subTab === 'ringkasan' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Total Omzet', value: report.totalOmzet, cls: 'text-slate-900' },
              { label: 'Total HPP Terjual', value: report.totalHpp, cls: 'text-amber-700' },
              { label: 'Laba Kotor', value: report.grossProfit, cls: 'text-sky-700' },
              { label: 'Pengeluaran Ops', value: report.totalExpenses, cls: 'text-red-600' },
              { label: 'Laba Bersih', value: report.netProfit, cls: report.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700', highlight: true }
            ].map((card) => (
              <div key={card.label} className={`p-4 rounded-2xl border shadow-sm ${card.highlight ? 'bg-emerald-50 border-emerald-200 col-span-2 lg:col-span-1' : 'bg-white border-slate-200'}`}>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className={`text-lg font-bold mt-1 ${card.cls}`}>{formatRupiah(card.value)}</p>
              </div>
            ))}
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 overflow-x-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Performa Menu</h2>
              <div className="flex gap-1 text-xs no-print">
                <button onClick={() => setSortBy('qty')} className={`px-3 py-1 rounded-lg font-semibold ${sortBy === 'qty' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Terlaris</button>
                <button onClick={() => setSortBy('profit')} className={`px-3 py-1 rounded-lg font-semibold ${sortBy === 'profit' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Profit Tertinggi</button>
              </div>
            </div>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b text-xs uppercase text-slate-600">
                  <th className="py-2.5 px-3">Menu</th><th className="py-2.5 px-3 text-right">Terjual</th><th className="py-2.5 px-3 text-right">Omzet</th><th className="py-2.5 px-3 text-right">HPP</th><th className="py-2.5 px-3 text-right">Profit Kotor</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sortedMenu.map((m) => (
                  <tr key={m.productId}>
                    <td className="py-2.5 px-3 font-semibold">{m.name}</td>
                    <td className="py-2.5 px-3 text-right">{m.qtySold} porsi</td>
                    <td className="py-2.5 px-3 text-right">{formatRupiah(m.revenue)}</td>
                    <td className="py-2.5 px-3 text-right text-amber-700">{formatRupiah(m.totalHpp)}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-700">{formatRupiah(m.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: TRANSAKSI */}
      {subTab === 'transaksi' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input type="text" value={txSearch} onChange={(e) => setTxSearch(e.target.value)} placeholder="Cari transaksi (No Invoice, Kasir, atau Menu)..." className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm outline-none" />
          </div>
          {searchedTx.length === 0 ? (
            <p className="text-center py-8 text-sm text-slate-400">Belum ada transaksi pada filter ini.</p>
          ) : (
            <div className="space-y-2.5">
              {searchedTx.map((tx) => (
                <div key={tx.id} className="p-3.5 bg-slate-50 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{tx.invoiceNo} • <span className="text-emerald-700">{tx.paymentMethod}</span></p>
                    <p className="text-xs text-slate-500">{new Date(tx.createdAt).toLocaleString('id-ID')} • Kasir: {tx.cashierName}</p>
                    <p className="text-xs text-slate-600 mt-1">{tx.items.map((i) => `${i.name} (x${i.qty})`).join(', ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">{formatRupiah(tx.total)}</p>
                    <p className="text-xs text-emerald-700 font-semibold">Laba: {formatRupiah(tx.grossProfit)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ANALISIS BISNIS (LABA VS MODAL + WAWASAN CERDAS) */}
      {subTab === 'analisis' && (
        <div className="space-y-5">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2">
            <p className="font-bold text-emerald-900 flex items-center gap-2 text-sm">
              <Lightbulb className="w-5 h-5 text-amber-500" />
              Wawasan Cerdas Bisnis Anda
            </p>
            <p className="text-xs text-emerald-800">
              Rata-rata margin laba kotor pada periode ini adalah <strong>{marginRatio}%</strong>.
              {bestMenu ? ` Menu terlaris saat ini adalah "${bestMenu.name}" (${bestMenu.qtySold} porsi, profit ${formatRupiah(bestMenu.profit)}).` : ''}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Grafik Laba vs Modal (HPP) Harian</h2>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-500 inline-block" /> Modal (HPP)</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Laba Bersih</span>
              </div>
            </div>
            {report.dailyTrend.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">Belum ada data pada periode ini.</p>
            ) : (
              <div className="h-56 flex items-end gap-3 pt-4 border-b border-slate-200 overflow-x-auto">
                {report.dailyTrend.map((d) => {
                  const hHpp = Math.max(4, Math.round((d.hpp / maxTrendVal) * 160));
                  const hProfit = Math.max(4, Math.round((Math.max(0, d.netProfit) / maxTrendVal) * 160));
                  return (
                    <div key={d.date} className="flex-1 min-w-[56px] flex flex-col items-center gap-1.5">
                      <div className="flex items-end gap-1 h-40">
                        <div style={{ height: `${hHpp}px` }} title={`Modal HPP: ${formatRupiah(d.hpp)}`} className="w-4 bg-amber-500 rounded-t-md" />
                        <div style={{ height: `${hProfit}px` }} title={`Laba Bersih: ${formatRupiah(d.netProfit)}`} className="w-4 bg-emerald-500 rounded-t-md" />
                      </div>
                      <span className="text-[10px] text-slate-500 pb-1">{d.date.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PENGELUARAN */}
      {subTab === 'pengeluaran' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleQuickExpense} className="lg:col-span-4 bg-white p-5 rounded-2xl border space-y-3">
            <h2 className="font-bold text-slate-900">Catat Pengeluaran</h2>
            <input required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Nama pengeluaran..." className="w-full px-3 py-2 border rounded-xl text-sm" />
            <input required type="number" min="1" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} placeholder="Nominal (Rp)" className="w-full px-3 py-2 border rounded-xl text-sm" />
            <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm">Simpan Pengeluaran</button>
          </form>
          <div className="lg:col-span-8 bg-white p-5 rounded-2xl border space-y-2.5">
            <h2 className="font-bold">Riwayat Pengeluaran ({report.filteredExp.length})</h2>
            {report.filteredExp.length === 0 ? (
              <p className="text-center py-8 text-sm text-slate-400">Pengeluaran masih kosong pada periode ini.</p>
            ) : (
              report.filteredExp.map((e) => (
                <div key={e.id} className="p-3 bg-slate-50 rounded-xl border flex justify-between text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{e.title}</p>
                    <p className="text-xs text-slate-500">{e.category} • {e.expenseDate}</p>
                  </div>
                  <span className="font-bold text-red-600">{formatRupiah(e.amount)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
