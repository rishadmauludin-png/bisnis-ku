import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShoppingBag, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function EMenuCustomerView({ tableInfo, onBackToAdmin }) {
  const { products, storeSettings, createOrder } = useApp();
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const activeProducts = products.filter((p) => p.isActive);

  const addItem = (p) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.productId === p.id);
      if (ex) return prev.map((i) => (i.productId === p.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { productId: p.id, name: p.name, price: p.sellPrice, qty: 1, note: '' }];
    });
  };

  const updateQty = (pid, delta) => {
    setCart((prev) => prev.map((i) => (i.productId === pid ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0));
  };

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    createOrder({
      source: 'emenu',
      tableId: tableInfo?.id || null,
      tableName: tableInfo?.name || 'Meja E-Menu',
      customerName: customerName.trim() || 'Pelanggan QR',
      items: cart
    });
    setCart([]);
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <header className="bg-emerald-600 text-white px-4 py-4 sticky top-0 z-20 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Store className="w-6 h-6" />
          <div>
            <h1 className="font-bold text-base">{storeSettings.storeName}</h1>
            <p className="text-xs text-emerald-100">E-Menu Digital • {tableInfo?.name || 'Pesan Mandiri'}</p>
          </div>
        </div>
        {onBackToAdmin && (
          <button onClick={onBackToAdmin} className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg flex items-center gap-1 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke POS
          </button>
        )}
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-4">
        {submitted ? (
          <div className="bg-white rounded-2xl border border-emerald-200 p-6 text-center space-y-3 shadow-sm">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="font-bold text-lg text-slate-900">Pesanan Terkirim ke Dapur!</h2>
            <p className="text-sm text-slate-600">
              Mohon tunggu sebentar, pesanan Anda sedang disiapkan. Pembayaran dapat dilakukan di kasir.
            </p>
            <button onClick={() => setSubmitted(false)} className="px-5 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl text-sm">
              Pesan Menu Lagi
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeProducts.map((p) => {
                const inC = cart.find((c) => c.productId === p.id);
                return (
                  <div key={p.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-3xl">{p.icon || '🍽️'}</span>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 truncate">{p.name}</p>
                        <p className="text-xs font-semibold text-emerald-700">{formatRupiah(p.sellPrice)}</p>
                      </div>
                    </div>
                    {inC ? (
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => updateQty(p.id, -1)} className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="font-bold text-sm w-5 text-center">{inC.qty}</span>
                        <button onClick={() => updateQty(p.id, 1)} className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    ) : (
                      <button onClick={() => addItem(p)} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-xl">
                        + Pesan
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {cart.length > 0 && (
              <form onSubmit={handleSubmit} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2"><ShoppingBag className="w-4 h-4 text-emerald-600" /> Ringkasan Pesanan</h3>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama Anda (misal: Andi)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                />
                <button type="submit" className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm">
                  Kirim Pesanan ({formatRupiah(total)})
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
