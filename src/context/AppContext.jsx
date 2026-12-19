import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_STORE_SETTINGS,
  DEMO_EXPENSES,
  DEMO_INGREDIENTS,
  DEMO_MUTATIONS,
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_SHIFTS,
  DEMO_TABLES,
  DEMO_TRANSACTIONS,
  DEMO_VOUCHERS
} from '../data/demoData';
import {
  enqueueOfflineAction,
  flushOfflineQueue,
  getOfflineQueue,
  isSupabaseConfigured,
  supabase
} from '../lib/supabase';
import {
  calcProductHPP,
  calcUnitCost,
  calcWeightedAverageRestock
} from '../utils/businessMath';

const AppContext = createContext(null);

const STORAGE_KEYS = {
  USER: 'kasirhpp_user',
  INGREDIENTS: 'kasirhpp_ingredients',
  PRODUCTS: 'kasirhpp_products',
  TRANSACTIONS: 'kasirhpp_transactions',
  RESTOCKS: 'kasirhpp_restocks',
  EXPENSES: 'kasirhpp_expenses',
  SETTINGS: 'kasirhpp_settings',
  TABLES: 'kasirhpp_tables',
  ORDERS: 'kasirhpp_orders',
  VOUCHERS: 'kasirhpp_vouchers',
  SHIFTS: 'kasirhpp_shifts',
  MUTATIONS: 'kasirhpp_mutations',
  TAX_DISC: 'kasirhpp_tax_disc',
  NOTES: 'kasirhpp_notes',
  PERSONAL_FIN: 'kasirhpp_personal_fin',
  CUSTOMERS: 'kasirhpp_customers',
  LOYALTY: 'kasirhpp_loyalty',
  DEBTS: 'kasirhpp_debts',
  ATTENDANCE: 'kasirhpp_attendance',
  OUTLETS: 'kasirhpp_outlets',
  ACTIVE_OUTLET: 'kasirhpp_active_outlet',
  THEME: 'kasirhpp_theme',
  ACCENT_THEME: 'kasirhpp_accent_theme',
  QUICK_SETTINGS: 'kasirhpp_quick_settings'
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

const DEFAULT_OUTLETS = [
  { id: 'out-1', name: 'Cabang Pusat (Braga)', address: 'Jl. Braga No. 45, Bandung' },
  { id: 'out-2', name: 'Cabang Dago', address: 'Jl. Ir. H. Juanda No. 88, Bandung' }
];

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => readStorage(STORAGE_KEYS.USER, null));
  const [ingredients, setIngredients] = useState(() => readStorage(STORAGE_KEYS.INGREDIENTS, DEMO_INGREDIENTS));
  const [products, setProducts] = useState(() => readStorage(STORAGE_KEYS.PRODUCTS, DEMO_PRODUCTS));
  const [transactions, setTransactions] = useState(() => readStorage(STORAGE_KEYS.TRANSACTIONS, DEMO_TRANSACTIONS));
  const [restocks, setRestocks] = useState(() => readStorage(STORAGE_KEYS.RESTOCKS, []));
  const [expenses, setExpenses] = useState(() => readStorage(STORAGE_KEYS.EXPENSES, DEMO_EXPENSES));
  const [storeSettings, setStoreSettings] = useState(() => readStorage(STORAGE_KEYS.SETTINGS, DEFAULT_STORE_SETTINGS));
  const [tables, setTables] = useState(() => readStorage(STORAGE_KEYS.TABLES, DEMO_TABLES));
  const [orders, setOrders] = useState(() => readStorage(STORAGE_KEYS.ORDERS, DEMO_ORDERS));
  const [vouchers, setVouchers] = useState(() => readStorage(STORAGE_KEYS.VOUCHERS, DEMO_VOUCHERS));
  const [shifts, setShifts] = useState(() => readStorage(STORAGE_KEYS.SHIFTS, DEMO_SHIFTS));
  const [mutations, setMutations] = useState(() => readStorage(STORAGE_KEYS.MUTATIONS, DEMO_MUTATIONS));

  // Fitur Tambahan: Pajak & Diskon Global/Produk, Catatan & Keuangan Pribadi, Pelanggan & Loyalitas, Utang, Absensi, Multi-Outlet, Tema
  const [taxAndDiscount, setTaxAndDiscount] = useState(() =>
    readStorage(STORAGE_KEYS.TAX_DISC, { globalTaxPercent: 0, globalDiscountRp: 0, productDiscounts: {} })
  );
  const [notes, setNotes] = useState(() => readStorage(STORAGE_KEYS.NOTES, []));
  const [personalFinance, setPersonalFinance] = useState(() => readStorage(STORAGE_KEYS.PERSONAL_FIN, []));
  const [customers, setCustomers] = useState(() => readStorage(STORAGE_KEYS.CUSTOMERS, []));
  const [loyaltyConfig, setLoyaltyConfig] = useState(() =>
    readStorage(STORAGE_KEYS.LOYALTY, { earnPerRp: 10000, pointValueRp: 100 })
  );
  const [debts, setDebts] = useState(() => readStorage(STORAGE_KEYS.DEBTS, []));
  const [attendance, setAttendance] = useState(() => readStorage(STORAGE_KEYS.ATTENDANCE, []));
  const [outlets, setOutlets] = useState(() => readStorage(STORAGE_KEYS.OUTLETS, DEFAULT_OUTLETS));
  const [activeOutletId, setActiveOutletId] = useState(() => readStorage(STORAGE_KEYS.ACTIVE_OUTLET, 'out-1'));
  const [theme, setTheme] = useState(() => readStorage(STORAGE_KEYS.THEME, 'light'));
  const [accentTheme, setAccentTheme] = useState(() => readStorage(STORAGE_KEYS.ACCENT_THEME, 'emerald'));
  const [quickSettings, setQuickSettings] = useState(() =>
    readStorage(STORAGE_KEYS.QUICK_SETTINGS, { enableEMenu: true, autoPrintEMenu: false, autoPrintKitchen: false })
  );

  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getOfflineQueue().length);
  const [toast, setToast] = useState(null);
  const isFetchingRef = useRef(false);
  const fetchTimerRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => { writeStorage(STORAGE_KEYS.USER, user); }, [user]);
  useEffect(() => { writeStorage(STORAGE_KEYS.INGREDIENTS, ingredients); }, [ingredients]);
  useEffect(() => { writeStorage(STORAGE_KEYS.PRODUCTS, products); }, [products]);
  useEffect(() => { writeStorage(STORAGE_KEYS.TRANSACTIONS, transactions); }, [transactions]);
  useEffect(() => { writeStorage(STORAGE_KEYS.RESTOCKS, restocks); }, [restocks]);
  useEffect(() => { writeStorage(STORAGE_KEYS.EXPENSES, expenses); }, [expenses]);
  useEffect(() => { writeStorage(STORAGE_KEYS.SETTINGS, storeSettings); }, [storeSettings]);
  useEffect(() => { writeStorage(STORAGE_KEYS.TABLES, tables); }, [tables]);
  useEffect(() => { writeStorage(STORAGE_KEYS.ORDERS, orders); }, [orders]);
  useEffect(() => { writeStorage(STORAGE_KEYS.VOUCHERS, vouchers); }, [vouchers]);
  useEffect(() => { writeStorage(STORAGE_KEYS.SHIFTS, shifts); }, [shifts]);
  useEffect(() => { writeStorage(STORAGE_KEYS.MUTATIONS, mutations); }, [mutations]);
  useEffect(() => { writeStorage(STORAGE_KEYS.TAX_DISC, taxAndDiscount); }, [taxAndDiscount]);
  useEffect(() => { writeStorage(STORAGE_KEYS.NOTES, notes); }, [notes]);
  useEffect(() => { writeStorage(STORAGE_KEYS.PERSONAL_FIN, personalFinance); }, [personalFinance]);
  useEffect(() => { writeStorage(STORAGE_KEYS.CUSTOMERS, customers); }, [customers]);
  useEffect(() => { writeStorage(STORAGE_KEYS.LOYALTY, loyaltyConfig); }, [loyaltyConfig]);
  useEffect(() => { writeStorage(STORAGE_KEYS.DEBTS, debts); }, [debts]);
  useEffect(() => { writeStorage(STORAGE_KEYS.ATTENDANCE, attendance); }, [attendance]);
  useEffect(() => { writeStorage(STORAGE_KEYS.OUTLETS, outlets); }, [outlets]);
  useEffect(() => { writeStorage(STORAGE_KEYS.ACTIVE_OUTLET, activeOutletId); }, [activeOutletId]);
  useEffect(() => { writeStorage(STORAGE_KEYS.THEME, theme); }, [theme]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.ACCENT_THEME, accentTheme);
    if (typeof document !== 'undefined') document.documentElement.setAttribute('data-accent', accentTheme);
  }, [accentTheme]);
  useEffect(() => { writeStorage(STORAGE_KEYS.QUICK_SETTINGS, quickSettings); }, [quickSettings]);

  const fetchCloudData = async () => {
    if (!supabase || !user || user.isDemo || !navigator.onLine) return;
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const [ingRes, prodRes, txRes, rstRes, expRes, tblRes, ordRes, vocRes, shfRes, mutRes, outRes, attRes, setRes] = await Promise.all([
        supabase.from('ingredients').select('*').order('updated_at', { ascending: false }),
        supabase.from('products').select('*').order('updated_at', { ascending: false }),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }),
        supabase.from('restocks').select('*').order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').order('created_at', { ascending: false }),
        supabase.from('dining_tables').select('*').order('name'),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('vouchers').select('*').order('created_at', { ascending: false }),
        supabase.from('cash_shifts').select('*').order('opened_at', { ascending: false }),
        supabase.from('stock_mutations').select('*').order('created_at', { ascending: false }),
        supabase.from('outlets').select('*').order('created_at', { ascending: true }),
        supabase.from('attendance').select('*').order('clock_in', { ascending: false }),
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle()
      ]);

      if (ingRes.data?.length) setIngredients(ingRes.data.map((r) => ({ id: r.id, name: r.name, category: r.category, buyPrice: Number(r.buy_price), buyUnit: r.buy_unit, useUnit: r.use_unit, conversionFactor: Number(r.conversion_factor), unitCost: Number(r.unit_cost), stock: Number(r.stock), minStock: Number(r.min_stock) })));
      if (prodRes.data?.length) {
        const outletMap = readStorage('kasirhpp_product_outlets', {});
        const firstOutletId = (outRes?.data?.length ? outRes.data[0].id : outlets[0]?.id) || 'out-1';
        setProducts(prodRes.data.map((r) => {
          const resolvedOutlets = Array.isArray(r.outlet_ids) && r.outlet_ids.length > 0
            ? r.outlet_ids
            : (outletMap[r.id]?.length ? outletMap[r.id] : [firstOutletId]);
          outletMap[r.id] = resolvedOutlets;
          return {
            id: r.id,
            name: r.name,
            category: r.category,
            sellPrice: Number(r.sell_price),
            overheadCost: Number(r.overhead_cost),
            icon: r.icon || '🍽️',
            imageUrl: r.image_url || '',
            isActive: Boolean(r.is_active),
            recipe: r.recipe || [],
            outletIds: resolvedOutlets
          };
        }));
        writeStorage('kasirhpp_product_outlets', outletMap);
      }
      if (txRes.data?.length) setTransactions(txRes.data.map((r) => ({ id: r.id, invoiceNo: r.invoice_no, createdAt: r.created_at, cashierName: r.cashier_name, items: r.items || [], subtotal: Number(r.subtotal), discountType: r.discount_type, discountValue: Number(r.discount_value), discountAmount: Number(r.discount_amount), extraFee: Number(r.extra_fee), total: Number(r.total), totalHpp: Number(r.total_hpp), grossProfit: Number(r.gross_profit), paymentMethod: r.payment_method, cashReceived: Number(r.cash_received), changeAmount: Number(r.change_amount) })));
      if (expRes.data?.length) setExpenses(expRes.data.map((r) => ({ id: r.id, title: r.title, category: r.category, amount: Number(r.amount), expenseDate: r.expense_date, notes: r.notes || '', createdAt: r.created_at })));
      if (tblRes.data?.length) setTables(tblRes.data.map((r) => ({ id: r.id, name: r.name, capacity: r.capacity, status: r.status, activeOrderId: r.active_order_id })));
      if (ordRes.data?.length) setOrders(ordRes.data.map((r) => ({ id: r.id, source: r.source, tableId: r.table_id, tableName: r.table_name, customerName: r.customer_name, items: r.items || [], total: Number(r.total), kdsStatus: r.kds_status, paymentStatus: r.payment_status, createdAt: r.created_at })));
      if (vocRes.data?.length) setVouchers(vocRes.data.map((r) => ({ id: r.id, code: r.code, discountType: r.discount_type, discountValue: Number(r.discount_value), validUntil: r.valid_until, usageCount: r.usage_count, isActive: Boolean(r.is_active) })));
      if (shfRes.data?.length) setShifts(shfRes.data.map((r) => ({ id: r.id, cashierName: r.cashier_name, openedAt: r.opened_at, closedAt: r.closed_at, openingCash: Number(r.opening_cash), expectedCash: Number(r.expected_cash), actualCash: Number(r.actual_cash), difference: Number(r.difference), status: r.status, notes: r.notes || '' })));
      if (rstRes.data?.length) setRestocks(rstRes.data.map((r) => ({ id: r.id, ingredientId: r.ingredient_id, ingredientName: r.ingredient_name, buyQty: Number(r.buy_qty), buyUnit: r.buy_unit, buyPricePerUnit: Number(r.buy_price_per_unit), addedUseQty: Number(r.added_use_qty), oldUnitCost: Number(r.old_unit_cost), newUnitCost: Number(r.new_unit_cost), totalSpend: Number(r.total_spend), notes: r.notes || '', createdAt: r.created_at })));
      if (mutRes.data?.length) setMutations(mutRes.data.map((r) => ({ id: r.id, ingredientId: r.ingredient_id, ingredientName: r.ingredient_name, mutationType: r.mutation_type, qtyChange: Number(r.qty_change), beforeStock: Number(r.before_stock), afterStock: Number(r.after_stock), notes: r.notes || '', createdAt: r.created_at })));
      if (outRes.data?.length) {
        setOutlets(outRes.data.map((r) => ({ id: r.id, name: r.name, address: r.address || '' })));
      }
      if (attRes.data?.length) setAttendance(attRes.data.map((r) => ({ id: r.id, staffName: r.staff_name, outletId: r.outlet_id, outletName: r.outlet_name || '', clockIn: r.clock_in, clockOut: r.clock_out, isLate: Boolean(r.is_late) })));
      if (setRes.data) setStoreSettings({ id: 1, storeName: setRes.data.store_name, address: setRes.data.address, whatsapp: setRes.data.whatsapp, receiptFooter: setRes.data.receipt_footer, logoUrl: setRes.data.logo_url || '' });
    } catch (err) {
      console.warn('Sinkronisasi Supabase tertunda:', err?.message || err);
    } finally {
      isFetchingRef.current = false;
    }
  };

  const scheduleCloudRefresh = () => {
    if (fetchTimerRef.current) clearTimeout(fetchTimerRef.current);
    fetchTimerRef.current = setTimeout(() => {
      fetchCloudData();
    }, 800);
  };

  const syncNow = async () => {
    if (!supabase || !user || user.isDemo || !navigator.onLine) return;
    const res = await flushOfflineQueue();
    setPendingSyncCount(res.remaining);
    if (res.synced > 0) showToast(`${res.synced} perubahan offline disinkronkan.`);
    await fetchCloudData();
  };

  useEffect(() => {
    const onOnline = () => { setIsOnline(true); syncNow(); };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user]);

  useEffect(() => {
    if (!supabase || !user || user.isDemo) return;
    fetchCloudData();
    const channel = supabase
      .channel('kasirhpp-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ingredients' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dining_tables' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vouchers' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cash_shifts' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_mutations' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restocks' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'outlets' }, () => scheduleCloudRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => scheduleCloudRefresh())
      .subscribe();
    return () => {
      if (fetchTimerRef.current) clearTimeout(fetchTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [user]);

  const persistRemote = async (table, payload, type = 'upsert', id = null) => {
    if (!supabase || !user || user.isDemo) return;
    if (!navigator.onLine) {
      setPendingSyncCount(enqueueOfflineAction({ type, table, payload, id }));
      return;
    }
    try {
      if (type === 'upsert') {
        const { error } = await supabase.from(table).upsert(payload);
        if (error) throw error;
      } else if (type === 'delete') {
        const { error } = await supabase.from(table).delete().eq('id', id);
        if (error) throw error;
      }
    } catch {
      setPendingSyncCount(enqueueOfflineAction({ type, table, payload, id }));
    }
  };

  const ingredientsMap = useMemo(() => {
    const map = {};
    for (const ing of ingredients) map[ing.id] = ing;
    return map;
  }, [ingredients]);

  const loginDemo = (role = 'admin') => {
    setUser({ email: role === 'admin' ? 'owner@kedainusantara.id' : 'kasir@kedainusantara.id', name: role === 'admin' ? 'Owner Demo' : 'Rina (Kasir Demo)', role, isDemo: true });
    showToast(`Masuk Mode Demo sebagai ${role === 'admin' ? 'Admin/Owner' : 'Kasir'}`);
  };

  const loginWithSupabase = async (email, password) => {
    if (!isSupabaseConfigured || !supabase) throw new Error('Kredensial Supabase belum dikonfigurasi di .env.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const { data: profile } = await supabase.from('profiles').select('role, full_name').eq('id', data.user.id).maybeSingle();
    setUser({ id: data.user.id, email: data.user.email, name: profile?.full_name || data.user.email, role: profile?.role || 'kasir', isDemo: false });
    showToast('Berhasil login ke akun Supabase.');
  };

  const logout = async () => {
    if (supabase && user && !user.isDemo) await supabase.auth.signOut();
    setUser(null);
  };

  const saveIngredient = (item) => {
    const unitCost = calcUnitCost(item.buyPrice, item.conversionFactor);
    const updated = { ...item, unitCost };
    setIngredients((prev) => prev.some((i) => i.id === updated.id) ? prev.map((i) => (i.id === updated.id ? updated : i)) : [updated, ...prev]);
    persistRemote('ingredients', { id: updated.id, name: updated.name, category: updated.category, buy_price: updated.buyPrice, buy_unit: updated.buyUnit, use_unit: updated.useUnit, conversion_factor: updated.conversionFactor, unit_cost: updated.unitCost, stock: updated.stock, min_stock: updated.minStock, updated_at: new Date().toISOString() });
    showToast('Bahan baku disimpan & HPP diperbarui.');
  };

  const deleteIngredient = (id) => {
    setIngredients((prev) => prev.filter((i) => i.id !== id));
    persistRemote('ingredients', null, 'delete', id);
    showToast('Bahan baku dihapus.', 'info');
  };

  const saveProduct = (prod) => {
    const outletMap = readStorage('kasirhpp_product_outlets', {});
    outletMap[prod.id] = Array.isArray(prod.outletIds) && prod.outletIds.length > 0 ? prod.outletIds : [activeOutletId || outlets[0]?.id || 'out-1'];
    writeStorage('kasirhpp_product_outlets', outletMap);
    const normalized = { ...prod, outletIds: outletMap[prod.id] };
    setProducts((prev) => prev.some((p) => p.id === normalized.id) ? prev.map((p) => (p.id === normalized.id ? normalized : p)) : [normalized, ...prev]);
    persistRemote('products', { id: normalized.id, name: normalized.name, category: normalized.category, sell_price: normalized.sellPrice, overhead_cost: normalized.overheadCost, icon: normalized.icon, image_url: normalized.imageUrl || '', is_active: normalized.isActive, recipe: normalized.recipe, outlet_ids: normalized.outletIds, updated_at: new Date().toISOString() });
    showToast('Produk & resep berhasil disimpan.');
  };

  const deleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    persistRemote('products', null, 'delete', id);
    showToast('Produk dihapus.', 'info');
  };

  const recordStockMutation = ({ ingredientId, mutationType, qtyInput, notes: mutNotes }) => {
    const ing = ingredientsMap[ingredientId];
    if (!ing) return;
    const before = Number(ing.stock) || 0;
    const val = Number(qtyInput) || 0;
    let after = before;
    let qtyChange = 0;

    if (mutationType === 'masuk') { after = before + Math.abs(val); qtyChange = Math.abs(val); }
    else if (mutationType === 'keluar') { after = Math.max(0, before - Math.abs(val)); qtyChange = -(before - after); }
    else if (mutationType === 'opname') { after = Math.max(0, val); qtyChange = after - before; }

    const updatedIng = { ...ing, stock: Number(after.toFixed(4)) };
    setIngredients((prev) => prev.map((i) => (i.id === ing.id ? updatedIng : i)));
    persistRemote('ingredients', { id: updatedIng.id, name: updatedIng.name, category: updatedIng.category, buy_price: updatedIng.buyPrice, buy_unit: updatedIng.buyUnit, use_unit: updatedIng.useUnit, conversion_factor: updatedIng.conversionFactor, unit_cost: updatedIng.unitCost, stock: updatedIng.stock, min_stock: updatedIng.minStock, updated_at: new Date().toISOString() });

    const mut = { id: `mut-${Date.now()}`, ingredientId: ing.id, ingredientName: ing.name, mutationType, qtyChange: Number(qtyChange.toFixed(4)), beforeStock: before, afterStock: updatedIng.stock, notes: mutNotes || '', createdAt: new Date().toISOString() };
    setMutations((prev) => [mut, ...prev]);
    persistRemote('stock_mutations', { id: mut.id, ingredient_id: mut.ingredientId, ingredient_name: mut.ingredientName, mutation_type: mut.mutationType, qty_change: mut.qtyChange, before_stock: mut.beforeStock, after_stock: mut.afterStock, notes: mut.notes, created_at: mut.createdAt });
    showToast(`Mutasi stok ${ing.name} (${mutationType}) dicatat.`);
  };

  const processCheckout = ({ cartItems, discountType, discountValue, discountAmount, extraFee, subtotal, total, paymentMethod, cashReceived, changeAmount, voucherCode, tableId, linkedOrderId, customerPhone, customerName }) => {
    let totalHpp = 0;
    const txItems = cartItems.map((ci) => {
      const prod = products.find((p) => p.id === ci.productId);
      const hppInfo = calcProductHPP(prod, ingredientsMap);
      totalHpp += hppInfo.totalHpp * ci.qty;
      return { productId: ci.productId, name: ci.name, qty: ci.qty, price: ci.price, hppSnapshot: hppInfo.totalHpp, note: ci.note || '' };
    });

    const now = new Date();
    const newTx = {
      id: `tx-${Date.now()}`,
      invoiceNo: `INV-${now.toISOString().slice(2, 10).replace(/-/g, '')}-${String(transactions.length + 1).padStart(3, '0')}`,
      createdAt: now.toISOString(),
      cashierName: user?.name || 'Kasir',
      outletId: activeOutletId,
      items: txItems,
      subtotal, discountType, discountValue, discountAmount, extraFee, total, totalHpp,
      grossProfit: total - totalHpp, paymentMethod, cashReceived, changeAmount,
      customerPhone: customerPhone || ''
    };

    const deductions = {};
    for (const ci of cartItems) {
      const prod = products.find((p) => p.id === ci.productId);
      for (const r of prod?.recipe || []) deductions[r.ingredientId] = (deductions[r.ingredientId] || 0) + r.qty * ci.qty;
    }

    setIngredients((prev) => prev.map((ing) => {
      const deduct = deductions[ing.id] || 0;
      if (deduct === 0) return ing;
      const updatedIng = { ...ing, stock: Math.max(0, Number((ing.stock - deduct).toFixed(4))) };
      persistRemote('ingredients', { id: updatedIng.id, name: updatedIng.name, category: updatedIng.category, buy_price: updatedIng.buyPrice, buy_unit: updatedIng.buyUnit, use_unit: updatedIng.useUnit, conversion_factor: updatedIng.conversionFactor, unit_cost: updatedIng.unitCost, stock: updatedIng.stock, min_stock: updatedIng.minStock, updated_at: new Date().toISOString() });
      return updatedIng;
    }));

    setTransactions((prev) => [newTx, ...prev]);
    persistRemote('transactions', { id: newTx.id, invoice_no: newTx.invoiceNo, created_at: newTx.createdAt, cashier_name: newTx.cashierName, items: newTx.items, subtotal: newTx.subtotal, discount_type: newTx.discountType, discount_value: newTx.discountValue, discount_amount: newTx.discountAmount, extra_fee: newTx.extraFee, total: newTx.total, total_hpp: newTx.totalHpp, gross_profit: newTx.grossProfit, payment_method: newTx.paymentMethod, cash_received: newTx.cashReceived, change_amount: newTx.changeAmount });

    // Otomatis catat/tambah poin pelanggan bila nomor HP diisi
    if (customerPhone && customerPhone.trim()) {
      const cleanPhone = customerPhone.trim();
      const earnedPts = Math.floor(total / Math.max(1, Number(loyaltyConfig.earnPerRp) || 10000));
      setCustomers((prev) => {
        const exists = prev.find((c) => c.phone === cleanPhone);
        if (exists) {
          return prev.map((c) => c.phone === cleanPhone ? { ...c, name: customerName || c.name, totalSpent: c.totalSpent + total, points: c.points + earnedPts, visitCount: c.visitCount + 1 } : c);
        }
        return [{ id: `cust-${Date.now()}`, phone: cleanPhone, name: customerName || 'Pelanggan', totalSpent: total, points: earnedPts, visitCount: 1, promoOptIn: true }, ...prev];
      });
    }

    if (voucherCode) setVouchers((prev) => prev.map((v) => v.code === voucherCode ? { ...v, usageCount: (v.usageCount || 0) + 1 } : v));
    if (tableId) setTables((prev) => prev.map((t) => t.id === tableId ? { ...t, status: 'kosong', activeOrderId: null } : t));
    if (linkedOrderId) setOrders((prev) => prev.map((o) => o.id === linkedOrderId ? { ...o, paymentStatus: 'lunas' } : o));

    showToast(`Transaksi ${newTx.invoiceNo} berhasil & stok terpotong.`);
    return newTx;
  };

  const createOrder = ({ source = 'kasir', tableId = null, tableName = 'Takeaway', customerName = 'Pelanggan', items }) => {
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    const ord = { id: `ord-${Date.now()}`, source, tableId, tableName, customerName, items, total, kdsStatus: 'menunggu', paymentStatus: 'belum_bayar', createdAt: new Date().toISOString() };
    setOrders((prev) => [ord, ...prev]);
    persistRemote('orders', { id: ord.id, source: ord.source, table_id: ord.tableId, table_name: ord.tableName, customer_name: ord.customerName, items: ord.items, total: ord.total, kds_status: ord.kdsStatus, payment_status: ord.paymentStatus, created_at: ord.createdAt });
    if (tableId) setTables((prev) => prev.map((t) => t.id === tableId ? { ...t, status: source === 'emenu' ? 'menunggu' : 'terisi', activeOrderId: ord.id } : t));
    showToast(`Pesanan baru (${tableName}) dikirim ke Layar Dapur!`);
    return ord;
  };

  const updateOrderKdsStatus = (orderId, nextStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, kdsStatus: nextStatus } : o)));
    const ord = orders.find((o) => o.id === orderId);
    if (ord) {
      persistRemote('orders', { id: ord.id, source: ord.source, table_id: ord.tableId, table_name: ord.tableName, customer_name: ord.customerName, items: ord.items, total: ord.total, kds_status: nextStatus, payment_status: ord.paymentStatus, created_at: ord.createdAt });
      if (ord.tableId && nextStatus === 'dimasak') setTables((prev) => prev.map((t) => t.id === ord.tableId ? { ...t, status: 'terisi' } : t));
    }
    showToast(`Status dapur diperbarui: ${nextStatus.toUpperCase()}`);
  };

  const saveTable = (tbl) => {
    setTables((prev) => prev.some((t) => t.id === tbl.id) ? prev.map((t) => (t.id === tbl.id ? tbl : t)) : [...prev, tbl]);
    persistRemote('dining_tables', { id: tbl.id, name: tbl.name, capacity: tbl.capacity, status: tbl.status, active_order_id: tbl.activeOrderId });
    showToast('Data meja disimpan.');
  };

  const saveVoucher = (voc) => {
    const clean = { ...voc, code: voc.code.toUpperCase().trim() };
    setVouchers((prev) => prev.some((v) => v.id === clean.id) ? prev.map((v) => (v.id === clean.id ? clean : v)) : [clean, ...prev]);
    persistRemote('vouchers', { id: clean.id, code: clean.code, discount_type: clean.discountType, discount_value: clean.discountValue, valid_until: clean.validUntil, usage_count: clean.usageCount || 0, is_active: clean.isActive });
    showToast(`Voucher ${clean.code} disimpan.`);
  };

  const deleteVoucher = (id) => {
    setVouchers((prev) => prev.filter((v) => v.id !== id));
    persistRemote('vouchers', null, 'delete', id);
    showToast('Voucher dihapus.', 'info');
  };

  const openShift = (openingCash, shiftNotes = '') => {
    const shf = { id: `shf-${Date.now()}`, cashierName: user?.name || 'Kasir', openedAt: new Date().toISOString(), closedAt: null, openingCash: Number(openingCash) || 0, expectedCash: Number(openingCash) || 0, actualCash: 0, difference: 0, status: 'open', notes: shiftNotes };
    setShifts((prev) => [shf, ...prev]);
    persistRemote('cash_shifts', { id: shf.id, cashier_name: shf.cashierName, opened_at: shf.openedAt, opening_cash: shf.openingCash, expected_cash: shf.expectedCash, status: 'open', notes: shf.notes });
    showToast('Shift kasir dibuka.');
  };

  const closeShift = (shiftId, actualCash, shiftNotes = '') => {
    const shf = shifts.find((s) => s.id === shiftId);
    if (!shf) return;
    const cashSales = transactions.filter((t) => t.paymentMethod === 'Tunai' && new Date(t.createdAt) >= new Date(shf.openedAt)).reduce((sum, t) => sum + (Number(t.total) || 0), 0);
    const expectedCash = (Number(shf.openingCash) || 0) + cashSales;
    const actual = Number(actualCash) || 0;
    const difference = actual - expectedCash;
    const closedAt = new Date().toISOString();
    const updated = { ...shf, closedAt, expectedCash, actualCash: actual, difference, status: 'closed', notes: shiftNotes || shf.notes };
    setShifts((prev) => prev.map((s) => (s.id === shiftId ? updated : s)));
    persistRemote('cash_shifts', { id: updated.id, cashier_name: updated.cashierName, opened_at: updated.openedAt, closed_at: updated.closedAt, opening_cash: updated.openingCash, expected_cash: updated.expectedCash, actual_cash: updated.actualCash, difference: updated.difference, status: 'closed', notes: updated.notes });
    showToast('Shift ditutup & selisih kas dihitung.');
  };

  const recordRestock = ({ ingredientId, buyQty, buyUnit, conversionFactor, buyPricePerUnit, notes: rstNotes }) => {
    const ing = ingredientsMap[ingredientId];
    if (!ing) return;
    const usedUnit = buyUnit || ing.buyUnit;
    const usedFactor = Number(conversionFactor) > 0 ? Number(conversionFactor) : ing.conversionFactor;
    const wac = calcWeightedAverageRestock({ currentStock: ing.stock, currentUnitCost: ing.unitCost, buyQty, buyPricePerUnit, conversionFactor: usedFactor });
    const updatedIng = { ...ing, stock: Number(wac.newStock.toFixed(4)), unitCost: wac.newUnitCost, buyPrice: Math.round(wac.newUnitCost * ing.conversionFactor) };
    setIngredients((prev) => prev.map((i) => (i.id === ing.id ? updatedIng : i)));
    persistRemote('ingredients', { id: updatedIng.id, name: updatedIng.name, category: updatedIng.category, buy_price: updatedIng.buyPrice, buy_unit: updatedIng.buyUnit, use_unit: updatedIng.useUnit, conversion_factor: updatedIng.conversionFactor, unit_cost: updatedIng.unitCost, stock: updatedIng.stock, min_stock: updatedIng.minStock, updated_at: new Date().toISOString() });
    const newRst = { id: `rst-${Date.now()}`, ingredientId: ing.id, ingredientName: ing.name, buyQty: Number(buyQty), buyUnit: usedUnit, conversionFactor: usedFactor, buyPricePerUnit: Number(buyPricePerUnit), addedUseQty: wac.addedUseQty, oldUnitCost: ing.unitCost, newUnitCost: wac.newUnitCost, totalSpend: wac.totalSpend, notes: rstNotes || '', createdAt: new Date().toISOString() };
    setRestocks((prev) => [newRst, ...prev]);
    persistRemote('restocks', { id: newRst.id, ingredient_id: newRst.ingredientId, ingredient_name: newRst.ingredientName, buy_qty: newRst.buyQty, buy_unit: newRst.buyUnit, buy_price_per_unit: newRst.buyPricePerUnit, added_use_qty: newRst.addedUseQty, old_unit_cost: newRst.oldUnitCost, new_unit_cost: newRst.newUnitCost, total_spend: newRst.totalSpend, notes: newRst.notes, created_at: newRst.createdAt });
    showToast(`Restock ${ing.name} (+${buyQty} ${usedUnit}) dicatat & HPP WAC diperbarui.`);
  };

  const updateRestock = ({ id, buyQty, buyUnit, conversionFactor, buyPricePerUnit, notes: rstNotes }) => {
    const oldRst = restocks.find((r) => r.id === id);
    if (!oldRst) return;
    const ing = ingredientsMap[oldRst.ingredientId];
    const qtyNum = Number(buyQty) || 0;
    const priceNum = Number(buyPricePerUnit) || 0;
    const usedUnit = buyUnit || oldRst.buyUnit || ing?.buyUnit;
    const usedFactor = Number(conversionFactor) > 0 ? Number(conversionFactor) : (oldRst.conversionFactor || ing?.conversionFactor || 1);
    const totalSpend = qtyNum * priceNum;
    let newAddedUseQty = oldRst.addedUseQty;
    let newUnitCost = oldRst.newUnitCost;

    if (ing) {
      const baseStock = Math.max(0, Number(ing.stock) - (Number(oldRst.addedUseQty) || 0));
      const baseCost = Number(oldRst.oldUnitCost) || Number(ing.unitCost) || 0;
      const wac = calcWeightedAverageRestock({ currentStock: baseStock, currentUnitCost: baseCost, buyQty: qtyNum, buyPricePerUnit: priceNum, conversionFactor: usedFactor });
      newAddedUseQty = wac.addedUseQty;
      newUnitCost = wac.newUnitCost;
      const updatedIng = { ...ing, stock: Number(wac.newStock.toFixed(4)), unitCost: wac.newUnitCost, buyPrice: Math.round(wac.newUnitCost * ing.conversionFactor) };
      setIngredients((prev) => prev.map((i) => (i.id === ing.id ? updatedIng : i)));
      persistRemote('ingredients', { id: updatedIng.id, name: updatedIng.name, category: updatedIng.category, buy_price: updatedIng.buyPrice, buy_unit: updatedIng.buyUnit, use_unit: updatedIng.useUnit, conversion_factor: updatedIng.conversionFactor, unit_cost: updatedIng.unitCost, stock: updatedIng.stock, min_stock: updatedIng.minStock, updated_at: new Date().toISOString() });
    }

    const updatedRst = { ...oldRst, buyQty: qtyNum, buyUnit: usedUnit, conversionFactor: usedFactor, buyPricePerUnit: priceNum, addedUseQty: newAddedUseQty, newUnitCost, totalSpend, notes: rstNotes ?? oldRst.notes };
    setRestocks((prev) => prev.map((r) => (r.id === id ? updatedRst : r)));
    persistRemote('restocks', { id: updatedRst.id, ingredient_id: updatedRst.ingredientId, ingredient_name: updatedRst.ingredientName, buy_qty: updatedRst.buyQty, buy_unit: updatedRst.buyUnit, buy_price_per_unit: updatedRst.buyPricePerUnit, added_use_qty: updatedRst.addedUseQty, old_unit_cost: updatedRst.oldUnitCost, new_unit_cost: updatedRst.newUnitCost, total_spend: updatedRst.totalSpend, notes: updatedRst.notes, created_at: updatedRst.createdAt });
    showToast('Riwayat restock & stok berhasil diperbarui.');
  };

  const deleteRestock = (id) => {
    const oldRst = restocks.find((r) => r.id === id);
    if (oldRst) {
      const ing = ingredientsMap[oldRst.ingredientId];
      if (ing) {
        const revertedStock = Math.max(0, Number((Number(ing.stock) - (Number(oldRst.addedUseQty) || 0)).toFixed(4)));
        const revertedUnitCost = Number(oldRst.oldUnitCost) || ing.unitCost;
        const updatedIng = { ...ing, stock: revertedStock, unitCost: revertedUnitCost, buyPrice: Math.round(revertedUnitCost * ing.conversionFactor) };
        setIngredients((prev) => prev.map((i) => (i.id === ing.id ? updatedIng : i)));
        persistRemote('ingredients', { id: updatedIng.id, name: updatedIng.name, category: updatedIng.category, buy_price: updatedIng.buyPrice, buy_unit: updatedIng.buyUnit, use_unit: updatedIng.useUnit, conversion_factor: updatedIng.conversionFactor, unit_cost: updatedIng.unitCost, stock: updatedIng.stock, min_stock: updatedIng.minStock, updated_at: new Date().toISOString() });
      }
    }
    setRestocks((prev) => prev.filter((r) => r.id !== id));
    persistRemote('restocks', null, 'delete', id);
    showToast('Riwayat restock dihapus & stok dikembalikan.', 'info');
  };

  const addExpense = (exp) => {
    const newExp = { ...exp, id: `exp-${Date.now()}`, createdAt: new Date().toISOString() };
    setExpenses((prev) => [newExp, ...prev]);
    persistRemote('expenses', { id: newExp.id, title: newExp.title, category: newExp.category, amount: newExp.amount, expense_date: newExp.expenseDate, notes: newExp.notes || '', created_at: newExp.createdAt });
    showToast('Pengeluaran operasional dicatat.');
  };

  const updateExpense = (exp) => {
    setExpenses((prev) => prev.map((e) => (e.id === exp.id ? { ...e, ...exp } : e)));
    persistRemote('expenses', { id: exp.id, title: exp.title, category: exp.category, amount: exp.amount, expense_date: exp.expenseDate, notes: exp.notes || '', created_at: exp.createdAt || new Date().toISOString() });
    showToast('Pengeluaran operasional diperbarui.');
  };

  const deleteExpense = (id) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    persistRemote('expenses', null, 'delete', id);
    showToast('Pengeluaran dihapus.', 'info');
  };

  const saveStoreSettings = (settings) => {
    setStoreSettings(settings);
    persistRemote('store_settings', { id: 1, store_name: settings.storeName, address: settings.address, whatsapp: settings.whatsapp, receipt_footer: settings.receiptFooter, logo_url: settings.logoUrl, updated_at: new Date().toISOString() });
    showToast('Pengaturan toko disimpan.');
  };

  const addNote = (title, content) => {
    setNotes((prev) => [{ id: `note-${Date.now()}`, title, content, createdAt: new Date().toISOString() }, ...prev]);
    showToast('Catatan toko disimpan.');
  };
  const deleteNote = (id) => setNotes((prev) => prev.filter((n) => n.id !== id));

  const addPersonalFinance = (entry) => {
    setPersonalFinance((prev) => [{ ...entry, id: `pf-${Date.now()}`, createdAt: new Date().toISOString() }, ...prev]);
    showToast('Catatan keuangan pribadi disimpan.');
  };
  const deletePersonalFinance = (id) => setPersonalFinance((prev) => prev.filter((p) => p.id !== id));

  const addDebt = (debt) => {
    setDebts((prev) => [{ ...debt, id: `dbt-${Date.now()}`, paidAmount: 0, status: 'belum_lunas', createdAt: new Date().toISOString() }, ...prev]);
    showToast('Catatan utang pelanggan disimpan.');
  };
  const payDebtInstallment = (debtId, amount) => {
    setDebts((prev) => prev.map((d) => {
      if (d.id !== debtId) return d;
      const nextPaid = Math.min(d.totalAmount, (Number(d.paidAmount) || 0) + (Number(amount) || 0));
      return { ...d, paidAmount: nextPaid, status: nextPaid >= d.totalAmount ? 'lunas' : 'belum_lunas' };
    }));
    showToast('Pembayaran cicilan utang dicatat.');
  };

  const clockInStaff = (staffName) => {
    const now = new Date();
    const isLate = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 0);
    const activeOutlet = outlets.find((o) => o.id === activeOutletId);
    const newAtt = {
      id: `att-${Date.now()}`,
      staffName,
      outletId: activeOutletId,
      outletName: activeOutlet?.name || 'Cabang Utama',
      clockIn: now.toISOString(),
      clockOut: null,
      isLate
    };
    setAttendance((prev) => [newAtt, ...prev]);
    persistRemote('attendance', { id: newAtt.id, staff_name: newAtt.staffName, outlet_id: newAtt.outletId, outlet_name: newAtt.outletName, clock_in: newAtt.clockIn, clock_out: null, is_late: newAtt.isLate, created_at: newAtt.clockIn });
    showToast(`${staffName} berhasil Clock In di ${activeOutlet?.name || 'Cabang Utama'}${isLate ? ' (Terlambat)' : ''}.`);
  };
  const clockOutStaff = (attId) => {
    const now = new Date();
    if (now.getHours() < 21) {
      showToast('Belum waktunya pulang! Jam pulang minimal pukul 21:00 (9 malam).', 'info');
      return false;
    }
    const targetAtt = attendance.find((a) => a.id === attId);
    const updatedAtt = targetAtt ? { ...targetAtt, clockOut: now.toISOString(), isEarlyOut: false } : null;
    setAttendance((prev) => prev.map((a) => (a.id === attId ? { ...a, clockOut: now.toISOString(), isEarlyOut: false } : a)));
    if (updatedAtt) {
      persistRemote('attendance', { id: updatedAtt.id, staff_name: updatedAtt.staffName, outlet_id: updatedAtt.outletId, outlet_name: updatedAtt.outletName, clock_in: updatedAtt.clockIn, clock_out: updatedAtt.clockOut, is_late: Boolean(updatedAtt.isLate), created_at: updatedAtt.clockIn });
    }
    showToast('Clock Out berhasil dicatat.');
    return true;
  };

  const addOutlet = (name, address) => {
    const newOut = { id: `out-${Date.now()}`, name, address };
    setOutlets((prev) => [...prev, newOut]);
    persistRemote('outlets', { id: newOut.id, name: newOut.name, address: newOut.address || '', created_at: new Date().toISOString() });
    showToast('Cabang/Outlet baru ditambahkan.');
  };

  const updateOutlet = (id, name, address) => {
    setOutlets((prev) => prev.map((o) => (o.id === id ? { ...o, name, address } : o)));
    persistRemote('outlets', { id, name, address: address || '' });
    showToast('Data cabang/outlet berhasil diperbarui.');
  };

  const deleteOutlet = (id) => {
    if (outlets.length <= 1) {
      showToast('Minimal harus ada 1 cabang aktif.', 'info');
      return;
    }
    const remaining = outlets.filter((o) => o.id !== id);
    setOutlets(remaining);
    persistRemote('outlets', null, 'delete', id);
    if (activeOutletId === id) setActiveOutletId(remaining[0].id);
    showToast('Cabang/Outlet dihapus.', 'info');
  };

  const resetDemoData = () => {
    setIngredients(DEMO_INGREDIENTS); setProducts(DEMO_PRODUCTS); setTransactions(DEMO_TRANSACTIONS);
    setRestocks([]); setExpenses(DEMO_EXPENSES); setStoreSettings(DEFAULT_STORE_SETTINGS);
    setTables(DEMO_TABLES); setOrders(DEMO_ORDERS); setVouchers(DEMO_VOUCHERS);
    setShifts(DEMO_SHIFTS); setMutations(DEMO_MUTATIONS);
    showToast('Semua data demo berhasil direset.');
  };

  return (
    <AppContext.Provider
      value={{
        user, ingredients, ingredientsMap, products, transactions, restocks, expenses, storeSettings,
        tables, orders, vouchers, shifts, mutations,
        taxAndDiscount, setTaxAndDiscount, notes, addNote, deleteNote,
        personalFinance, addPersonalFinance, deletePersonalFinance,
        customers, loyaltyConfig, setLoyaltyConfig, debts, addDebt, payDebtInstallment,
        attendance, clockInStaff, clockOutStaff,
        outlets, activeOutletId, setActiveOutletId, addOutlet, updateOutlet, deleteOutlet,
        theme, setTheme, accentTheme, setAccentTheme, quickSettings, setQuickSettings,
        isOnline, pendingSyncCount, toast,
        loginDemo, loginWithSupabase, logout, syncNow,
        saveIngredient, deleteIngredient, saveProduct, deleteProduct,
        recordStockMutation, processCheckout, createOrder, updateOrderKdsStatus,
        saveTable, saveVoucher, deleteVoucher, openShift, closeShift,
        recordRestock, updateRestock, deleteRestock, addExpense, updateExpense, deleteExpense, saveStoreSettings, resetDemoData
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
