import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calcMaxPortions, formatRupiah } from '../utils/businessMath';

export default function PosView() {
  const { products, ingredientsMap, storeSettings, processCheckout } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [cart, setCart] = useState([]);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Diskon & Biaya Tambahan
  const [discountType, setDiscountType] = useState('nominal');
  const [discountValue, setDiscountValue] = useState(0);
  const [extraFee, setExtraFee] = useState(0);

  // Pembayaran & Struk
  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [cashReceived, setCashReceived] = useState('');
  const [receiptTx, setReceiptTx] = useState(null);
  const [paperSize, setPaperSize] = useState('58');

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const categories = useMemo(
    () => ['Semua', ...Array.from(new Set(activeProducts.map((p) => p.category)))],
    [activeProducts]
  );

  // Hitung bahan yang sedang direservasi oleh keranjang saat ini
  const cartReservedMap = useMemo(() => {
    const reserved = {};
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod?.recipe) continue;
      for (const r of prod.recipe) {
        reserved[r.ingredientId] = (reserved[r.ingredientId] || 0) + r.qty * item.qty;
      }
    }
    return reserved;
  }, [cart, products]);

  const filteredProducts = useMemo(() => {
    return activeProducts.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [activeProducts, selectedCategory, search]);

  const addToCart = (product) => {
    const remainingPortions = calcMaxPortions(product, ingredientsMap, cartReservedMap);
    if (remainingPortions <= 0) return;

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.sellPrice,
          qty: 1,
          note: ''
        }
      ];
    });
  };

  const updateCartQty = (productId, delta) => {
    if (delta > 0) {
      const prod = products.find((p) => p.id === productId);
      const remaining = calcMaxPortions(prod, ingredientsMap, cartReservedMap);
      if (remaining <= 0) return;
    }
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const updateCartNote = (productId, note) => {
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, note } : i)));
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.price * i.qty, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    const val = Number(discountValue) || 0;
    if (discountType === 'percent') {
      return Math.min(subtotal, Math.round((subtotal * val) / 100));
    }
    return Math.min(subtotal, val);
  }, [subtotal, discountType, discountValue]);

  const total = Math.max(0, subtotal - discountAmount + (Number(extraFee) || 0));
  const cashNum = paymentMethod === 'Tunai' ? Number(cashReceived) || 0 : total;
  const changeAmount = Math.max(0, cashNum - total);
  const canCheckout =
    cart.length > 0 && (paymentMethod !== 'Tunai' || cashNum >= total);

  const handleCheckout = () => {
    if (!canCheckout) return;
    const tx = processCheckout({
      cartItems: cart,
      discountType,
      discountValue: Number(discountValue) || 0,
      discountAmount,
      extraFee: Number(extraFee) || 0,
      subtotal,
      total,
      paymentMethod,
      cashReceived: cashNum,
      changeAmount
    });
    setReceiptTx(tx);
    setCart([]);
    setDiscountValue(0);
    setExtraFee(0);
    setCashReceived('');
    setMobileCartOpen(false);
  };

  const handleWhatsAppShare = (tx) => {
    const lines = [
      `*${storeSettings.storeName}*`,
      storeSettings.address,
      `No: ${tx.invoiceNo}`,
      `Tgl: ${new Date(tx.createdAt).toLocaleString('id-ID')}`,
      '--------------------------------',
      ...tx.items.map(
        (i) =>
          `${i.name} x${i.qty} = ${formatRupiah(i.price * i.qty)}${
            i.note ? ` (${i.note})` : ''
          }`
      ),
      '--------------------------------',
      `Subtotal: ${formatRupiah(tx.subtotal)}`,
      tx.discountAmount > 0 ? `Diskon: -${formatRupiah(tx.discountAmount)}` : null,
      tx.extraFee > 0 ? `Biaya Tambahan: ${formatRupiah(tx.extraFee)}` : null,
      `*TOTAL: ${formatRupiah(tx.total)}*`,
      `Metode: ${tx.paymentMethod}`,
      tx.paymentMethod === 'Tunai'
        ? `Bayar: ${formatRupiah(tx.cashReceived)} | Kembali: ${formatRupiah(tx.changeAmount)}`
        : null,
      '',
      storeSettings.receiptFooter
    ]
      .filter(Boolean)
      .join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`, '_blank');
  };

  const renderCartPanel = () => (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-emerald-600" />
          <h2 className="font-bold text-slate-900">Keranjang Pesanan</h2>
        </div>
        {cart.length > 0 && (
          <button
            onClick={() => setCart([])}
            className="text-xs text-red-600 hover:underline flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Kosongkan
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px] md:max-h-[420px]">
        {cart.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            Belum ada menu dipilih. Ketuk produk di sebelah kiri untuk menambahkan.
          </div>
        ) : (
          cart.map((item) => {
            const prod = products.find((p) => p.id === item.productId);
            const moreAvailable = calcMaxPortions(prod, ingredientsMap, cartReservedMap) > 0;
            return (
              <div
                key={item.productId}
                className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-emerald-700 font-medium">
                      {formatRupiah(item.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => updateCartQty(item.productId, -1)}
                      className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 active:scale-95"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center font-bold text-sm">{item.qty}</span>
                    <button
                      onClick={() => updateCartQty(item.productId, 1)}
                      disabled={!moreAvailable}
                      className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-700 disabled:opacity-40 active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={item.note}
                  onChange={(e) => updateCartNote(item.productId, e.target.value)}
                  placeholder="Catatan item (misal: pedas, pisah saus)"
                  className="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                />
              </div>
            );
          })
        )}
      </div>

      {/* Ringkasan & Pembayaran */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Diskon ({discountType === 'percent' ? '%' : 'Rp'})
            </label>
            <div className="flex">
              <button
                type="button"
                onClick={() =>
                  setDiscountType((t) => (t === 'nominal' ? 'percent' : 'nominal'))
                }
                className="px-2 py-1.5 bg-slate-200 text-slate-700 text-xs font-bold rounded-l-lg"
              >
                {discountType === 'percent' ? '%' : 'Rp'}
              </button>
              <input
                type="number"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-r-lg outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Biaya Tambahan / Pajak (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={extraFee}
              onChange={(e) => setExtraFee(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none"
            />
          </div>
        </div>

        <div className="space-y-1 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-red-600">
              <span>Diskon</span>
              <span>-{formatRupiah(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base text-slate-900 pt-1 border-t border-slate-200">
            <span>Total Bayar</span>
            <span className="text-emerald-700">{formatRupiah(total)}</span>
          </div>
        </div>

        {/* Metode Pembayaran */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'Tunai', icon: Banknote },
            { id: 'QRIS', icon: QrCode },
            { id: 'Transfer Bank', icon: CreditCard }
          ].map((m) => {
            const Icon = m.icon;
            const active = paymentMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id)}
                className={`flex flex-col items-center py-2 px-1 rounded-xl border text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                {m.id === 'Transfer Bank' ? 'Transfer' : m.id}
              </button>
            );
          })}
        </div>

        {paymentMethod === 'Tunai' && (
          <div className="space-y-2 bg-white p-3 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Uang Diterima</span>
              <input
                type="number"
                min="0"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                placeholder="0"
                className="w-36 text-right font-bold text-sm px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCashReceived(String(total))}
                className="px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100"
              >
                Uang Pas
              </button>
              {[20000, 50000, 100000].map((nom) => (
                <button
                  key={nom}
                  type="button"
                  onClick={() => setCashReceived(String(nom))}
                  className="px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
                >
                  {formatRupiah(nom)}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs font-semibold pt-1 border-t border-slate-100">
              <span className="text-slate-500">Kembalian</span>
              <span className="text-emerald-700">{formatRupiah(changeAmount)}</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleCheckout}
          disabled={!canCheckout}
          className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold rounded-xl shadow-sm transition active:scale-[0.99]"
        >
          Bayar & Cetak Struk ({formatRupiah(total)})
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Katalog Menu */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 no-print">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu makanan atau minuman..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((prod) => {
              const maxPortions = calcMaxPortions(prod, ingredientsMap, cartReservedMap);
              const isOutOfStock = maxPortions <= 0;
              const inCart = cart.find((c) => c.productId === prod.id);
              return (
                <button
                  key={prod.id}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => addToCart(prod)}
                  className={`text-left p-4 rounded-2xl border transition relative flex flex-col justify-between min-h-[140px] ${
                    isOutOfStock
                      ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      : 'bg-white border-slate-200 hover:border-emerald-500 hover:shadow-md active:scale-[0.98]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-3xl">{prod.icon || '🍽️'}</span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          isOutOfStock
                            ? 'bg-red-100 text-red-700'
                            : maxPortions <= 5
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isOutOfStock ? 'Stok Habis' : `Sisa ${maxPortions} porsi`}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 line-clamp-2">
                      {prod.name}
                    </h3>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-bold text-emerald-700 text-sm">
                      {formatRupiah(prod.sellPrice)}
                    </span>
                    {inCart && (
                      <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                        {inCart.qty}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Keranjang Desktop */}
        <div className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-6 no-print">
          {renderCartPanel()}
        </div>
      </div>

      {/* Tombol Keranjang Mengambang Mobile */}
      <div className="lg:hidden fixed bottom-20 inset-x-4 z-20 no-print">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="w-full bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-2xl shadow-lg flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" />
            Keranjang ({cart.reduce((s, i) => s + i.qty, 0)} item)
          </span>
          <span>{formatRupiah(total)}</span>
        </button>
      </div>

      {/* Drawer Keranjang Mobile */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex items-end no-print">
          <div className="w-full max-h-[90vh] bg-white rounded-t-3xl p-4 overflow-y-auto">
            <div className="flex justify-end mb-2">
              <button
                onClick={() => setMobileCartOpen(false)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderCartPanel()}
          </div>
        </div>
      )}

      {/* Modal Struk Digital & Cetak Thermal */}
      {receiptTx && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between no-print">
              <div className="flex items-center gap-2 text-emerald-700 font-bold">
                <CheckCircle2 className="w-5 h-5" />
                Transaksi Berhasil
              </div>
              <button
                onClick={() => setReceiptTx(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-slate-100 p-2 rounded-xl text-xs no-print">
              <span className="font-medium text-slate-600">Ukuran Kertas Thermal:</span>
              <div className="flex gap-1">
                {['58', '80'].map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setPaperSize(sz)}
                    className={`px-3 py-1 rounded-lg font-semibold ${
                      paperSize === sz ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {sz}mm
                  </button>
                ))}
              </div>
            </div>

            {/* Area Cetak Struk */}
            <div
              className={`print-area thermal-${paperSize} mx-auto bg-white border border-dashed border-slate-300 p-4 rounded-xl font-mono text-xs space-y-2 text-slate-900`}
            >
              <div className="text-center space-y-0.5 border-b border-dashed border-slate-300 pb-2">
                {storeSettings.logoUrl && (
                  <img
                    src={storeSettings.logoUrl}
                    alt="Logo"
                    className="w-10 h-10 object-contain mx-auto mb-1"
                  />
                )}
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
                    <div className="flex justify-between">
                      <span>{item.name}</span>
                      <span>{formatRupiah(item.price * item.qty)}</span>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {item.qty} x {formatRupiah(item.price)}
                      {item.note ? ` (${item.note})` : ''}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRupiah(receiptTx.subtotal)}</span>
                </div>
                {receiptTx.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span>Diskon</span>
                    <span>-{formatRupiah(receiptTx.discountAmount)}</span>
                  </div>
                )}
                {receiptTx.extraFee > 0 && (
                  <div className="flex justify-between">
                    <span>Biaya Tambahan</span>
                    <span>{formatRupiah(receiptTx.extraFee)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-xs pt-1 border-t border-dashed border-slate-300">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receiptTx.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bayar ({receiptTx.paymentMethod})</span>
                  <span>{formatRupiah(receiptTx.cashReceived)}</span>
                </div>
                {receiptTx.paymentMethod === 'Tunai' && (
                  <div className="flex justify-between font-bold">
                    <span>Kembalian</span>
                    <span>{formatRupiah(receiptTx.changeAmount)}</span>
                  </div>
                )}
              </div>

              <p className="text-center text-[10px] pt-2 border-t border-dashed border-slate-300">
                {storeSettings.receiptFooter}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm"
              >
                <Printer className="w-4 h-4" />
                Cetak Struk
              </button>
              <button
                onClick={() => handleWhatsAppShare(receiptTx)}
                className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm"
              >
                <MessageCircle className="w-4 h-4" />
                Kirim WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
