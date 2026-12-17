import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShoppingBag, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/businessMath';

export default function EMenuCustomerView({ tableInfo, onBackToAdmin }) {
  const { products, storeSettings, outlets, activeOutletId, createOrder } = useApp();
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const defaultOutletId = outlets[0]?.id || 'out-1';
  const activeProducts = products.filter((p) => {
    if (!p.isActive) return false;
    const assigned = Array.isArray(p.outletIds) && p.outletIds.length > 0 ? p.outletIds : [defaultOutletId];
    return assigned.includes(activeOutletId);
  });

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
      <div className="relative h-44 text-white flex flex-col justify-between p-4">
        <img src="/images/hero-cafe.jpg" alt="Store" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-slate-950/40" />
        <div className="relative z-10 flex items-center justify-between">
          <span className="px-3 py-1 bg-emerald-500/90 rounded-full text-xs font-bold">
            {tableInfo?.name || 'Pesan Mandiri'}
          </span>
          {onBackToAdmin && (
            <button onClick={onBackToAdmin} className="text-xs bg-white/20 backdrop-blur px-3 py-1.5 rounded-xl flex items-center gap-1 font-semibold">
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke POS
            </button>
          )}
        </div>
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg">{storeSettings.storeName}</h1>
            <p className="text-xs text-slate-200">{storeSettings.address}</p>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto p-4 space-y-4">
        {submitted ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-6 text-center space-y-3 shadow-sm">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="font-bold text-lg text-slate-900">Pesanan Terkirim ke Dapur!</h2>
            <p className="text-sm text-slate-600">
              Mohon tunggu sebentar, pesanan Anda sedang disiapkan. Pembayaran dilakukan di kasir.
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
                  <div key={p.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-full h-32 object-cover" />
                    ) : (
                      <div className="w-full h-28 bg-slate-100 flex items-center justify-center text-4xl">{p.icon || '🍽️'}</div>
                    )}
                    <div className="p-3.5 flex items-center justify-between gap-2 flex-1">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 truncate">{p.name}</p>
                        <p className="text-xs font-bold text-emerald-700 mt-0.5">{formatRupiah(p.sellPrice)}</p>
                      </div>
                      {inC ? (
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => updateQty(p.id, -1)} className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
                          <span className="font-bold text-sm w-5 text-center">{inC.qty}</span>
                          <button onClick={() => updateQty(p.id, 1)} className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></button>
                        </div>
                      ) : (
                        <button onClick={() => addItem(p)} className="px-3 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-xl">
                          + Pesan
                        </button>
                      )}
                    </div>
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
