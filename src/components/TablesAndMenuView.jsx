import React, { useState } from 'react';
import { ExternalLink, Grid, Plus, QrCode, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function TablesAndMenuView({ onOpenEMenuPreview, onPayOrderInPos }) {
  const { tables, orders, saveTable } = useApp();
  const [selectedTable, setSelectedTable] = useState(null);
  const [newTableName, setNewTableName] = useState('');
  const [newTableCap, setNewTableCap] = useState(4);

  const getStatusStyle = (status) => {
    if (status === 'terisi') return 'bg-rose-50 border-rose-300 text-rose-800';
    if (status === 'menunggu') return 'bg-amber-50 border-amber-300 text-amber-800';
    return 'bg-emerald-50 border-emerald-200 text-emerald-800';
  };

  const getStatusLabel = (status) => {
    if (status === 'terisi') return 'Terisi';
    if (status === 'menunggu') return 'Menunggu';
    return 'Kosong';
  };

  const handleAddTable = (e) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    saveTable({
      id: `tbl-${Date.now()}`,
      name: newTableName.trim(),
      capacity: Number(newTableCap) || 4,
      status: 'kosong',
      activeOrderId: null
    });
    setNewTableName('');
  };

  const getQrUrl = (table) => {
    const base = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://kasirhpp.app';
    const target = `${base}#/emenu?meja=${encodeURIComponent(table.id)}&nama=${encodeURIComponent(table.name)}`;
    return {
      target,
      qrImg: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(target)}`
    };
  };

  const activeOrderForTable = selectedTable
    ? orders.find((o) => o.id === selectedTable.activeOrderId || (o.tableId === selectedTable.id && o.paymentStatus === 'belum_bayar'))
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Grid className="w-6 h-6 text-emerald-600" />
            Denah Meja Visual & E-Menu QR
          </h1>
          <p className="text-sm text-slate-500">
            Pantau status meja real-time dan buat QR Code agar pelanggan bisa pesan langsung dari HP.
          </p>
        </div>

        <form onSubmit={handleAddTable} className="flex gap-2">
          <input
            type="text"
            value={newTableName}
            onChange={(e) => setNewTableName(e.target.value)}
            placeholder="Nama Meja (misal: Meja 7)"
            className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm outline-none"
          />
          <input
            type="number"
            min="1"
            value={newTableCap}
            onChange={(e) => setNewTableCap(e.target.value)}
            className="w-16 px-2 py-2 bg-white border border-slate-300 rounded-xl text-sm text-center"
            title="Kapasitas kursi"
          />
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Meja
          </button>
        </form>
      </div>

      {/* Legenda Status */}
      <div className="flex flex-wrap gap-3 text-xs font-semibold">
        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">● Kosong</span>
        <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">● Menunggu (Order Masuk / Dapur)</span>
        <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-300">● Terisi</span>
      </div>

      {/* Grid Denah Meja */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {tables.map((tbl) => {
          const ord = orders.find((o) => o.id === tbl.activeOrderId || (o.tableId === tbl.id && o.paymentStatus === 'belum_bayar'));
          return (
            <button
              key={tbl.id}
              onClick={() => setSelectedTable(tbl)}
              className={`p-4 rounded-2xl border-2 text-left transition hover:shadow-md flex flex-col justify-between min-h-[130px] ${getStatusStyle(tbl.status)}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold text-base">{tbl.name}</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/80">
                  {getStatusLabel(tbl.status)}
                </span>
              </div>
              <div className="space-y-1">
                <p className="text-xs flex items-center gap-1 opacity-80">
                  <Users className="w-3.5 h-3.5" /> {tbl.capacity} kursi
                </p>
                {ord && (
                  <p className="text-xs font-bold">
                    Tagihan: {formatRupiah(ord.total)}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Modal Detail Meja & QR E-Menu */}
      {selectedTable && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="font-bold text-lg text-slate-900">{selectedTable.name}</h2>
              <button onClick={() => setSelectedTable(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">Ubah Status Meja Manual</label>
              <div className="grid grid-cols-3 gap-2">
                {['kosong', 'menunggu', 'terisi'].map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      const updated = { ...selectedTable, status: st, activeOrderId: st === 'kosong' ? null : selectedTable.activeOrderId };
                      saveTable(updated);
                      setSelectedTable(updated);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border capitalize ${
                      selectedTable.status === st ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {activeOrderForTable && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2 text-xs">
                <p className="font-bold text-amber-900">Pesanan Aktif ({activeOrderForTable.customerName}):</p>
                <ul className="space-y-0.5 text-amber-800">
                  {activeOrderForTable.items.map((i, idx) => (
                    <li key={idx}>{i.name} x{i.qty} — {formatRupiah(i.price * i.qty)}</li>
                  ))}
                </ul>
                <button
                  onClick={() => {
                    setSelectedTable(null);
                    onPayOrderInPos(activeOrderForTable);
                  }}
                  className="w-full py-2 bg-emerald-600 text-white font-bold rounded-lg mt-1"
                >
                  Proses Bayar di Kasir ({formatRupiah(activeOrderForTable.total)})
                </button>
              </div>
            )}

            {/* E-Menu QR Code */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center space-y-2">
              <p className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5">
                <QrCode className="w-4 h-4 text-emerald-600" />
                QR Code E-Menu ({selectedTable.name})
              </p>
              <img
                src={getQrUrl(selectedTable).qrImg}
                alt={`QR ${selectedTable.name}`}
                className="w-40 h-40 mx-auto rounded-xl border bg-white p-2"
              />
              <p className="text-[11px] text-slate-500">
                Pelanggan scan QR ini untuk memesan langsung dari HP tanpa antre.
              </p>
              <button
                onClick={() => {
                  const tbl = selectedTable;
                  setSelectedTable(null);
                  onOpenEMenuPreview(tbl);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Simulasi Buka E-Menu Pelanggan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
