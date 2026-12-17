import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Flame,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Ticket,
  Trash2,
  User,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calcMaxPortions, formatRupiah } from '../utils/businessMath';

export default function PosView({ preloadedOrder, clearPreloadedOrder }) {
  const {
    products,
    ingredientsMap,
    storeSettings,
    tables,
    vouchers,
    taxAndDiscount,
    transactions,
    outlets,
    activeOutletId,
    setActiveOutletId,
    processCheckout,
    createOrder
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [cart, setCart] = useState([]);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const [selectedTableId, setSelectedTableId] = useState('');
  const [linkedOrderId, setLinkedOrderId] = useState(null);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);

  const [discountType, setDiscountType] = useState('nominal');
  const [discountValue, setDiscountValue] = useState(taxAndDiscount.globalDiscountRp || 0);
  const [extraFee, setExtraFee] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [cashReceived, setCashReceived] = useState('');
  const [receiptTx, setReceiptTx] = useState(null);
  const [paperSize, setPaperSize] = useState('58');

  useEffect(() => {
    if (preloadedOrder) {
      setCart(preloadedOrder.items.map((i) => ({ ...i })));
      setSelectedTableId(preloadedOrder.tableId || '');
      setCustomerName(preloadedOrder.customerName || '');
      setLinkedOrderId(preloadedOrder.id);
      clearPreloadedOrder?.();
    }
  }, [preloadedOrder]);

  const defaultOutletId = outlets[0]?.id || 'out-1';
  const activeProducts = useMemo(() => products.filter((p) => {
    if (!p.isActive) return false;
    const assigned = Array.isArray(p.outletIds) && p.outletIds.length > 0 ? p.outletIds : [defaultOutletId];
    return assigned.includes(activeOutletId);
  }), [products, activeOutletId, defaultOutletId]);
  const categories = useMemo(() => ['Semua', '🔥 Terlaris', ...Array.from(new Set(activeProducts.map((p) => p.category)))], [activeProducts]);
  const [viewMode, setViewMode] = useState('grid');
  const soldCounts = useMemo(() => {
    const m = {};
    for (const tx of transactions || []) {
      for (const it of tx.items || []) m[it.productId] = (m[it.productId] || 0) + (it.qty || 0);
    }
    return m;
  }, [transactions]);

  const cartReservedMap = useMemo(() => {
    const reserved = {};
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      for (const r of prod?.recipe || []) reserved[r.ingredientId] = (reserved[r.ingredientId] || 0) + r.qty * item.qty;
    }
    return reserved;
  }, [cart, products]);

  const filteredProducts = useMemo(() => activeProducts.filter((p) =>
    (selectedCategory === 'Semua' || selectedCategory === '🔥 Terlaris' || p.category === selectedCategory) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => selectedCategory === '🔥 Terlaris' ? (soldCounts[b.id] || 0) - (soldCounts[a.id] || 0) : 0), [activeProducts, selectedCategory, search, soldCounts]);

  const getEffectivePrice = (prod) => {
    const prodDisc = Number(taxAndDiscount.productDiscounts?.[prod.id]) || 0;
    return Math.max(0, prod.sellPrice - prodDisc);
  };

  const addToCart = (product) => {
    if (calcMaxPortions(product, ingredientsMap, cartReservedMap) <= 0) return;
    const price = getEffectivePrice(product);
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) return prev.map((i) => (i.productId === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { productId: product.id, name: product.name, price, qty: 1, note: '' }];
    });
  };

  const updateCartQty = (productId, delta) => {
    if (delta > 0) {
      const prod = products.find((p) => p.id === productId);
      if (calcMaxPortions(prod, ingredientsMap, cartReservedMap) <= 0) return;
    }
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0));
  };

  const updateCartNote = (productId, note) => {
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, note } : i)));
  };

  const handleApplyVoucher = () => {
    const code = voucherCodeInput.toUpperCase().trim();
    const todayStr = new Date().toISOString().slice(0, 10);
    const found = vouchers.find((v) => v.code === code && v.isActive && (!v.validUntil || v.validUntil >= todayStr));
    if (!found) {
      setAppliedVoucher(null);
      return;
    }
    setAppliedVoucher(found);
    setDiscountType(found.discountType);
    setDiscountValue(found.discountValue);
  };

  const subtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.qty, 0), [cart]);
  const discountAmount = useMemo(() => {
    const val = Number(discountValue) || 0;
    return discountType === 'percent' ? Math.min(subtotal, Math.round((subtotal * val) / 100)) : Math.min(subtotal, val);
  }, [subtotal, discountType, discountValue]);

  const globalTaxAmount = useMemo(() => {
    const pct = Number(taxAndDiscount.globalTaxPercent) || 0;
    return Math.round(((subtotal - discountAmount) * pct) / 100);
  }, [subtotal, discountAmount, taxAndDiscount.globalTaxPercent]);

  const totalExtra = (Number(extraFee) || 0) + globalTaxAmount;
  const total = Math.max(0, subtotal - discountAmount + totalExtra);
  const cashNum = paymentMethod === 'Tunai' ? Number(cashReceived) || 0 : total;
  const changeAmount = Math.max(0, cashNum - total);
  const canCheckout = cart.length > 0 && (paymentMethod !== 'Tunai' || cashNum >= total);

  const handleCheckout = () => {
    if (!canCheckout) return;
    const tx = processCheckout({
      cartItems: cart, discountType, discountValue: Number(discountValue) || 0, discountAmount,
      extraFee: totalExtra, subtotal, total, paymentMethod, cashReceived: cashNum, changeAmount,
      voucherCode: appliedVoucher?.code || null, tableId: selectedTableId || null, linkedOrderId,
      customerPhone, customerName
    });
    setReceiptTx(tx);
    setCart([]);
    setDiscountValue(taxAndDiscount.globalDiscountRp || 0);
    setExtraFee(0);
    setCashReceived('');
    setSelectedTableId('');
    setLinkedOrderId(null);
    setCustomerPhone('');
    setCustomerName('');
    setAppliedVoucher(null);
    setVoucherCodeInput('');
    setMobileCartOpen(false);
  };

  const handleSendToKitchen = () => {
    if (cart.length === 0) return;
    const tbl = tables.find((t) => t.id === selectedTableId);
    createOrder({
      source: 'kasir',
      tableId: tbl?.id || null,
      tableName: tbl?.name || 'Takeaway',
      customerName: customerName.trim() || (tbl ? `Tamu ${tbl.name}` : 'Pelanggan'),
      items: cart
    });
    setCart([]);
    setSelectedTableId('');
    setMobileCartOpen(false);
  };

  const handleWhatsAppShare = (tx) => {
    const lines = [
      `*${storeSettings.storeName}*`, storeSettings.address, `No: ${tx.invoiceNo}`,
      '--------------------------------',
      ...tx.items.map((i) => `${i.name} x${i.qty} = ${formatRupiah(i.price * i.qty)}${i.note ? ` (${i.note})` : ''}`),
      '--------------------------------',
      `*TOTAL: ${formatRupiah(tx.total)}*`, `Metode: ${tx.paymentMethod}`, storeSettings.receiptFooter
    ].join('\n');
    const targetPhone = tx.customerPhone ? tx.customerPhone.replace(/^0/, '62') : '';
    window.open(`https://wa.me/${targetPhone}?text=${encodeURIComponent(lines)}`, '_blank');
  };

  const renderCartPanel = () => (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-emerald-600" />
          <h2 className="font-bold text-slate-900">Keranjang</h2>
        </div>
        <select
          value={selectedTableId}
          onChange={(e) => setSelectedTableId(e.target.value)}
          className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 font-semibold"
        >
          <option value="">Takeaway / Langsung</option>
          {tables.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({t.status})</option>
          ))}
        </select>
        {cart.length > 0 && (
          <button onClick={() => setCart([])} className="text-xs text-red-600 hover:underline">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[260px]">
        {cart.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-sm">Belum ada menu dipilih.</div>
        ) : (
          cart.map((item) => {
            const prod = products.find((p) => p.id === item.productId);
            const moreAvailable = prod ? calcMaxPortions(prod, ingredientsMap, cartReservedMap) > 0 : true;
            return (
              <div key={item.productId} className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-emerald-700 font-medium">{formatRupiah(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button onClick={() => updateCartQty(item.productId, -1)} className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
                    <span className="w-7 text-center font-bold text-sm">{item.qty}</span>
                    <button onClick={() => updateCartQty(item.productId, 1)} disabled={!moreAvailable} className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center disabled:opacity-40"><Plus className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <input type="text" value={item.note} onChange={(e) => updateCartNote(item.productId, e.target.value)} placeholder="Catatan item..." className="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none" />
              </div>
            );
          })
        )}
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-2.5">
        {/* Pelanggan (Poin Loyalitas) */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="relative">
            <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Nama Pelanggan" className="w-full pl-8 pr-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none" />
          </div>
          <input type="text" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="No HP (Poin WA)" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none" />
        </div>

        {/* Voucher */}
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Ticket className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input type="text" value={voucherCodeInput} onChange={(e) => setVoucherCodeInput(e.target.value)} placeholder="Kode Voucher (HEMAT10)" className="w-full pl-8 pr-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg uppercase outline-none" />
          </div>
          <button type="button" onClick={handleApplyVoucher} className="px-3 py-1.5 bg-slate-800 text-white text-xs font-semibold rounded-lg">Pakai</button>
        </div>
        {appliedVoucher && <p className="text-[11px] text-emerald-700 font-semibold">Voucher {appliedVoucher.code} aktif!</p>}

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Diskon ({discountType === 'percent' ? '%' : 'Rp'})</label>
            <div className="flex">
              <button type="button" onClick={() => setDiscountType((t) => (t === 'nominal' ? 'percent' : 'nominal'))} className="px-2 py-1.5 bg-slate-200 text-slate-700 text-xs font-bold rounded-l-lg">{discountType === 'percent' ? '%' : 'Rp'}</button>
              <input type="number" min="0" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-r-lg outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Biaya Tambahan (Rp)</label>
            <input type="number" min="0" value={extraFee} onChange={(e) => setExtraFee(e.target.value)} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none" />
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatRupiah(subtotal)}</span></div>
          {discountAmount > 0 && <div className="flex justify-between text-red-600"><span>Diskon</span><span>-{formatRupiah(discountAmount)}</span></div>}
          {globalTaxAmount > 0 && <div className="flex justify-between text-slate-600"><span>Pajak Global ({taxAndDiscount.globalTaxPercent}%)</span><span>{formatRupiah(globalTaxAmount)}</span></div>}
          <div className="flex justify-between font-bold text-base text-slate-900 pt-1 border-t border-slate-200"><span>Total Bayar</span><span className="text-emerald-700">{formatRupiah(total)}</span></div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[{ id: 'Tunai', icon: Banknote }, { id: 'QRIS', icon: QrCode }, { id: 'Transfer Bank', icon: CreditCard }].map((m) => {
            const Icon = m.icon;
            return (
              <button key={m.id} type="button" onClick={() => setPaymentMethod(m.id)} className={`flex flex-col items-center py-2 px-1 rounded-xl border text-xs font-semibold ${paymentMethod === m.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200'}`}>
                <Icon className="w-4 h-4 mb-0.5" />{m.id === 'Transfer Bank' ? 'Transfer' : m.id}
              </button>
            );
          })}
        </div>

        {paymentMethod === 'Tunai' && (
          <div className="space-y-2 bg-white p-2.5 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Uang Diterima</span>
              <input type="number" min="0" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} placeholder="0" className="w-32 text-right font-bold text-sm px-2.5 py-1 border border-slate-300 rounded-lg" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setCashReceived(String(total))} className="px-2 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-lg">Uang Pas</button>
              {[20000, 50000, 100000].map((nom) => (
                <button key={nom} type="button" onClick={() => setCashReceived(String(nom))} className="px-2 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg">{formatRupiah(nom)}</button>
              ))}
            </div>
            <div className="flex justify-between text-xs font-semibold pt-1 border-t">
              <span className="text-slate-500">Kembalian</span>
              <span className="text-emerald-700">{formatRupiah(changeAmount)}</span>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <button type="button" onClick={handleCheckout} disabled={!canCheckout} className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold rounded-xl shadow-sm">
            Bayar & Cetak Struk ({formatRupiah(total)})
          </button>
          <button type="button" onClick={handleSendToKitchen} disabled={cart.length === 0} className="w-full py-2 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-800 border border-amber-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5">
            <Flame className="w-4 h-4" />
            Simpan ke Meja & Kirim ke Dapur (Bayar Nanti)
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 no-print">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari menu..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${selectedCategory === cat ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{cat}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((prod) => {
              const maxPortions = calcMaxPortions(prod, ingredientsMap, cartReservedMap);
              const isOutOfStock = maxPortions <= 0;
              const inCart = cart.find((c) => c.productId === prod.id);
              const effectivePrice = getEffectivePrice(prod);
              return (
                <button key={prod.id} type="button" disabled={isOutOfStock} onClick={() => addToCart(prod)} className={`group text-left rounded-2xl border overflow-hidden transition flex flex-col justify-between ${isOutOfStock ? 'bg-slate-100 opacity-60 cursor-not-allowed' : 'bg-white border-slate-200/80 hover:border-emerald-500 hover:shadow-lg'}`}>
                  <div className="relative w-full aspect-[4/3] bg-slate-100 overflow-hidden">
                    {prod.imageUrl ? (
                      <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">{prod.icon || '🍽️'}</div>
                    )}
                    <span className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm backdrop-blur-sm ${isOutOfStock ? 'bg-red-600 text-white' : maxPortions <= 5 ? 'bg-amber-400 text-slate-950' : 'bg-white/90 text-emerald-800'}`}>
                      {isOutOfStock ? 'Stok Habis' : `Sisa ${maxPortions}`}
                    </span>
                    {inCart && (
                      <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center shadow-md">
                        {inCart.qty}
                      </span>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between w-full">
                    <h3 className="font-bold text-sm text-slate-900 line-clamp-2">{prod.name}</h3>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-extrabold text-emerald-700 text-sm">{formatRupiah(effectivePrice)}</span>
                      {effectivePrice < prod.sellPrice && (
                        <span className="text-[10px] line-through text-slate-400">{formatRupiah(prod.sellPrice)}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-6 no-print">{renderCartPanel()}</div>
      </div>

      <div className="lg:hidden fixed bottom-20 inset-x-4 z-20 no-print">
        <button type="button" onClick={() => setMobileCartOpen(true)} className="w-full bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-2xl shadow-lg flex items-center justify-between">
          <span className="flex items-center gap-2"><ShoppingBag className="w-5 h-5" />Keranjang ({cart.reduce((s, i) => s + i.qty, 0)} item)</span>
          <span>{formatRupiah(total)}</span>
        </button>
      </div>

      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex items-end no-print">
          <div className="w-full max-h-[90vh] bg-white rounded-t-3xl p-4 overflow-y-auto">
            <div className="flex justify-end mb-2"><button onClick={() => setMobileCartOpen(false)} className="p-2 bg-slate-100 rounded-full"><X className="w-5 h-5" /></button></div>
            {renderCartPanel()}
          </div>
        </div>
      )}

      {receiptTx && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between no-print">
              <div className="flex items-center gap-2 text-emerald-700 font-bold"><CheckCircle2 className="w-5 h-5" />Transaksi Berhasil</div>
              <button onClick={() => setReceiptTx(null)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex items-center justify-between bg-slate-100 p-2 rounded-xl text-xs no-print">
              <span className="font-medium text-slate-600">Ukuran Kertas Thermal:</span>
              <div className="flex gap-1">
                {['58', '80'].map((sz) => (
                  <button key={sz} onClick={() => setPaperSize(sz)} className={`px-3 py-1 rounded-lg font-semibold ${paperSize === sz ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}>{sz}mm</button>
                ))}
              </div>
            </div>
            <div className={`print-area thermal-${paperSize} mx-auto bg-white border border-dashed border-slate-300 p-4 rounded-xl font-mono text-xs space-y-2 text-slate-900`}>
              <div className="text-center space-y-0.5 border-b border-dashed border-slate-300 pb-2">
                {storeSettings.logoUrl && <img src={storeSettings.logoUrl} alt="Logo" className="w-10 h-10 object-contain mx-auto mb-1" />}
                <p className="font-bold text-sm">{storeSettings.storeName}</p>
                <p className="text-[11px]">{storeSettings.address}</p>
                <p className="text-[11px]">WA: {storeSettings.whatsapp}</p>
              </div>
              <div className="text-[11px] space-y-0.5 border-b border-dashed border-slate-300 pb-2">
                <p>No: {receiptTx.invoiceNo}</p>
                <p>Tgl: {new Date(receiptTx.createdAt).toLocaleString('id-ID')}</p>
                <p>Kasir: {receiptTx.cashierName}</p>
              </div>
              <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2">
                {receiptTx.items.map((item, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between"><span>{item.name}</span><span>{formatRupiah(item.price * item.qty)}</span></div>
                    <div className="text-[10px] text-slate-500">{item.qty} x {formatRupiah(item.price)}{item.note ? ` (${item.note})` : ''}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(receiptTx.subtotal)}</span></div>
                {receiptTx.discountAmount > 0 && <div className="flex justify-between"><span>Diskon</span><span>-{formatRupiah(receiptTx.discountAmount)}</span></div>}
                {receiptTx.extraFee > 0 && <div className="flex justify-between"><span>Pajak / Biaya</span><span>{formatRupiah(receiptTx.extraFee)}</span></div>}
                <div className="flex justify-between font-bold text-xs pt-1 border-t border-dashed border-slate-300"><span>TOTAL</span><span>{formatRupiah(receiptTx.total)}</span></div>
                <div className="flex justify-between"><span>Bayar ({receiptTx.paymentMethod})</span><span>{formatRupiah(receiptTx.cashReceived)}</span></div>
                {receiptTx.paymentMethod === 'Tunai' && <div className="flex justify-between font-bold"><span>Kembalian</span><span>{formatRupiah(receiptTx.changeAmount)}</span></div>}
              </div>
              <p className="text-center text-[10px] pt-2 border-t border-dashed border-slate-300">{storeSettings.receiptFooter}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 no-print">
              <button onClick={() => window.print()} className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm"><Printer className="w-4 h-4" />Cetak Struk</button>
              <button onClick={() => handleWhatsAppShare(receiptTx)} className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm"><MessageCircle className="w-4 h-4" />Kirim WhatsApp</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
