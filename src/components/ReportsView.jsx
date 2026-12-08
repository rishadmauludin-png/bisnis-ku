import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  aggregateFinancialReport,
  buildReportCSV,
  formatRupiah
} from '../utils/businessMath';

export default function ReportsView() {
  const { transactions, expenses, storeSettings } = useApp();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [period, setPeriod] = useState('7days');
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(todayStr);
  const [sortBy, setSortBy] = useState('qty');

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

  const report = useMemo(
    () => aggregateFinancialReport(transactions, expenses, startDate, endDate),
    [transactions, expenses, startDate, endDate]
  );

  const sortedMenu = useMemo(() => {
    return [...report.productPerformance].sort((a, b) =>
      sortBy === 'qty' ? b.qtySold - a.qtySold : b.profit - a.profit
    );
  }, [report.productPerformance, sortBy]);

  const maxTrendVal = useMemo(() => {
    return Math.max(
      1,
      ...report.dailyTrend.map((d) => Math.max(d.omzet, Math.abs(d.netProfit)))
    );
  }, [report.dailyTrend]);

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

  return (
    <div className="space-y-5 print-area">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            Dashboard & Laporan Laba Rugi
          </h1>
          <p className="text-sm text-slate-500">
            {storeSettings.storeName} • Periode {startDate} s/d {endDate}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button
            onClick={handleDownloadCSV}
            className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-3.5 py-2 rounded-xl text-xs"
          >
            <Download className="w-4 h-4" />
            Ekspor CSV (Excel)
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3.5 py-2 rounded-xl text-xs"
          >
            <Printer className="w-4 h-4" />
            Cetak Laporan PDF
          </button>
        </div>
      </div>

      {/* Filter Periode */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        {[
          { id: 'today', label: 'Hari Ini' },
          { id: '7days', label: '7 Hari Terakhir' },
          { id: 'month', label: 'Bulan Ini' },
          { id: 'custom', label: 'Rentang Kustom' }
        ].map((p) => (
          <button
            key={p.id}
            onClick={() => setPeriod(p.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
              period === p.id
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {p.label}
          </button>
        ))}

        {period === 'custom' && (
          <div className="flex items-center gap-2 ml-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
            />
            <span className="text-xs text-slate-500">s/d</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
            />
          </div>
        )}
      </div>

      {/* 5 Kartu Ringkasan Keuangan */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Omzet', value: report.totalOmzet, cls: 'text-slate-900' },
          { label: 'Total HPP Terjual', value: report.totalHpp, cls: 'text-amber-700' },
          { label: 'Laba Kotor', value: report.grossProfit, cls: 'text-sky-700' },
          { label: 'Pengeluaran Ops', value: report.totalExpenses, cls: 'text-red-600' },
          {
            label: 'Laba Bersih',
            value: report.netProfit,
            cls: report.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700',
            highlight: true
          }
        ].map((card) => (
          <div
            key={card.label}
            className={`p-4 rounded-2xl border shadow-sm ${
              card.highlight
                ? 'bg-emerald-50 border-emerald-200 col-span-2 lg:col-span-1'
                : 'bg-white border-slate-200'
            }`}
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className={`text-lg font-bold mt-1 ${card.cls}`}>{formatRupiah(card.value)}</p>
          </div>
        ))}
      </div>

      {/* Grafik & Ringkasan Metode Pembayaran */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Tren Omzet vs Laba Bersih Harian</h2>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-slate-800 inline-block" /> Omzet
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Laba Bersih
              </span>
            </div>
          </div>

          {report.dailyTrend.length === 0 ? (
            <p className="text-sm text-slate-400 py-10 text-center">Belum ada data pada periode ini.</p>
          ) : (
            <div className="h-56 flex items-end gap-3 pt-4 border-b border-slate-200 overflow-x-auto">
              {report.dailyTrend.map((d) => {
                const hOmzet = Math.max(4, Math.round((d.omzet / maxTrendVal) * 160));
                const hProfit = Math.max(4, Math.round((Math.max(0, d.netProfit) / maxTrendVal) * 160));
                return (
                  <div key={d.date} className="flex-1 min-w-[56px] flex flex-col items-center gap-1.5">
                    <div className="flex items-end gap-1 h-40">
                      <div
                        style={{ height: `${hOmzet}px` }}
                        title={`Omzet: ${formatRupiah(d.omzet)}`}
                        className="w-4 bg-slate-800 rounded-t-md"
                      />
                      <div
                        style={{ height: `${hProfit}px` }}
                        title={`Laba Bersih: ${formatRupiah(d.netProfit)}`}
                        className="w-4 bg-emerald-500 rounded-t-md"
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 pb-1">{d.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900">Metode Pembayaran</h2>
          <div className="space-y-2.5">
            {Object.entries(report.paymentSummary).map(([method, data]) => (
              <div key={method} className="p-3 bg-slate-50 rounded-xl flex justify-between items-center text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{method}</p>
                  <p className="text-xs text-slate-500">{data.count} transaksi</p>
                </div>
                <span className="font-bold text-slate-900">{formatRupiah(data.total)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabel Performa Menu */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 overflow-x-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Performa Menu</h2>
          <div className="flex gap-1 text-xs no-print">
            <button
              onClick={() => setSortBy('qty')}
              className={`px-3 py-1 rounded-lg font-semibold ${
                sortBy === 'qty' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Terlaris
            </button>
            <button
              onClick={() => setSortBy('profit')}
              className={`px-3 py-1 rounded-lg font-semibold ${
                sortBy === 'profit' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Profit Tertinggi
            </button>
          </div>
        </div>

        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
              <th className="py-2.5 px-3">Menu</th>
              <th className="py-2.5 px-3 text-right">Terjual</th>
              <th className="py-2.5 px-3 text-right">Omzet</th>
              <th className="py-2.5 px-3 text-right">Total HPP</th>
              <th className="py-2.5 px-3 text-right">Profit Kotor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedMenu.map((m) => (
              <tr key={m.productId}>
                <td className="py-2.5 px-3 font-semibold text-slate-900">{m.name}</td>
                <td className="py-2.5 px-3 text-right">{m.qtySold} porsi</td>
                <td className="py-2.5 px-3 text-right">{formatRupiah(m.revenue)}</td>
                <td className="py-2.5 px-3 text-right text-amber-700">{formatRupiah(m.totalHpp)}</td>
                <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                  {formatRupiah(m.profit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
