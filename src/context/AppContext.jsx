import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_STORE_SETTINGS,
  DEMO_EXPENSES,
  DEMO_INGREDIENTS,
  DEMO_PRODUCTS,
  DEMO_TRANSACTIONS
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
  SETTINGS: 'kasirhpp_settings'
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
  } catch {
    // ignore quota errors
  }
}

const mapIngredientFromDb = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  buyPrice: Number(r.buy_price) || 0,
  buyUnit: r.buy_unit,
  useUnit: r.use_unit,
  conversionFactor: Number(r.conversion_factor) || 1,
  unitCost: Number(r.unit_cost) || 0,
  stock: Number(r.stock) || 0,
  minStock: Number(r.min_stock) || 0
});

const mapProductFromDb = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  sellPrice: Number(r.sell_price) || 0,
  overheadCost: Number(r.overhead_cost) || 0,
  icon: r.icon || '🍽️',
  isActive: Boolean(r.is_active),
  recipe: Array.isArray(r.recipe) ? r.recipe : []
});

const mapTransactionFromDb = (r) => ({
  id: r.id,
  invoiceNo: r.invoice_no,
  createdAt: r.created_at,
  cashierName: r.cashier_name,
  items: Array.isArray(r.items) ? r.items : [],
  subtotal: Number(r.subtotal) || 0,
  discountType: r.discount_type || 'nominal',
  discountValue: Number(r.discount_value) || 0,
  discountAmount: Number(r.discount_amount) || 0,
  extraFee: Number(r.extra_fee) || 0,
  total: Number(r.total) || 0,
  totalHpp: Number(r.total_hpp) || 0,
  grossProfit: Number(r.gross_profit) || 0,
  paymentMethod: r.payment_method,
  cashReceived: Number(r.cash_received) || 0,
  changeAmount: Number(r.change_amount) || 0
});

const mapRestockFromDb = (r) => ({
  id: r.id,
  ingredientId: r.ingredient_id,
  ingredientName: r.ingredient_name,
  buyQty: Number(r.buy_qty) || 0,
  buyUnit: r.buy_unit,
  buyPricePerUnit: Number(r.buy_price_per_unit) || 0,
  addedUseQty: Number(r.added_use_qty) || 0,
  oldUnitCost: Number(r.old_unit_cost) || 0,
  newUnitCost: Number(r.new_unit_cost) || 0,
  totalSpend: Number(r.total_spend) || 0,
  notes: r.notes || '',
  createdAt: r.created_at
});

const mapExpenseFromDb = (r) => ({
  id: r.id,
  title: r.title,
  category: r.category,
  amount: Number(r.amount) || 0,
  expenseDate: r.expense_date,
  notes: r.notes || '',
  createdAt: r.created_at
});

const mapSettingsFromDb = (r) => ({
  id: r.id || 1,
  storeName: r.store_name || DEFAULT_STORE_SETTINGS.storeName,
  address: r.address || '',
  whatsapp: r.whatsapp || '',
  receiptFooter: r.receipt_footer || '',
  logoUrl: r.logo_url || ''
});

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => readStorage(STORAGE_KEYS.USER, null));
  const [ingredients, setIngredients] = useState(() =>
    readStorage(STORAGE_KEYS.INGREDIENTS, DEMO_INGREDIENTS)
  );
  const [products, setProducts] = useState(() =>
    readStorage(STORAGE_KEYS.PRODUCTS, DEMO_PRODUCTS)
  );
  const [transactions, setTransactions] = useState(() =>
    readStorage(STORAGE_KEYS.TRANSACTIONS, DEMO_TRANSACTIONS)
  );
  const [restocks, setRestocks] = useState(() =>
    readStorage(STORAGE_KEYS.RESTOCKS, [])
  );
  const [expenses, setExpenses] = useState(() =>
    readStorage(STORAGE_KEYS.EXPENSES, DEMO_EXPENSES)
  );
  const [storeSettings, setStoreSettings] = useState(() =>
    readStorage(STORAGE_KEYS.SETTINGS, DEFAULT_STORE_SETTINGS)
  );

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getOfflineQueue().length);
  const [toast, setToast] = useState(null);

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

  const fetchCloudData = async () => {
    if (!supabase || !user || user.isDemo || !navigator.onLine) return;
    try {
      const [ingRes, prodRes, txRes, rstRes, expRes, setRes] = await Promise.all([
        supabase.from('ingredients').select('*').order('updated_at', { ascending: false }),
        supabase.from('products').select('*').order('updated_at', { ascending: false }),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }),
        supabase.from('restocks').select('*').order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').order('created_at', { ascending: false }),
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle()
      ]);

      if (ingRes.data) setIngredients(ingRes.data.map(mapIngredientFromDb));
      if (prodRes.data) setProducts(prodRes.data.map(mapProductFromDb));
      if (txRes.data) setTransactions(txRes.data.map(mapTransactionFromDb));
      if (rstRes.data) setRestocks(rstRes.data.map(mapRestockFromDb));
      if (expRes.data) setExpenses(expRes.data.map(mapExpenseFromDb));
      if (setRes.data) setStoreSettings(mapSettingsFromDb(setRes.data));
    } catch {
      // Fallback to cached localStorage data when offline
    }
  };

  const syncNow = async () => {
    if (!supabase || !user || user.isDemo || !navigator.onLine) return;
    const res = await flushOfflineQueue();
    setPendingSyncCount(res.remaining);
    if (res.synced > 0) {
      showToast(`${res.synced} perubahan offline berhasil disinkronkan ke cloud.`);
    }
    await fetchCloudData();
  };

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user]);

  // Sinkronisasi Real-Time Supabase saat login cloud aktif
  useEffect(() => {
    if (!supabase || !user || user.isDemo) return;
    fetchCloudData();

    const channel = supabase
      .channel('kasirhpp-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ingredients' }, () => fetchCloudData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => fetchCloudData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => fetchCloudData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restocks' }, () => fetchCloudData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () => fetchCloudData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_settings' }, () => fetchCloudData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const persistRemote = async (table, payload, type = 'upsert', id = null) => {
    if (!supabase || !user || user.isDemo) return;
    if (!navigator.onLine) {
      const count = enqueueOfflineAction({ type, table, payload, id });
      setPendingSyncCount(count);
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
      const count = enqueueOfflineAction({ type, table, payload, id });
      setPendingSyncCount(count);
    }
  };

  const ingredientsMap = useMemo(() => {
    const map = {};
    for (const ing of ingredients) map[ing.id] = ing;
    return map;
  }, [ingredients]);

  const loginDemo = (role = 'admin') => {
    setUser({
      email: role === 'admin' ? 'owner@kedainusantara.id' : 'kasir@kedainusantara.id',
      name: role === 'admin' ? 'Owner Demo' : 'Rina (Kasir Demo)',
      role,
      isDemo: true
    });
    showToast(`Masuk Mode Demo sebagai ${role === 'admin' ? 'Admin/Owner' : 'Kasir'}`);
  };

  const loginWithSupabase = async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Kredensial Supabase belum dikonfigurasi di file .env.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', data.user.id)
      .maybeSingle();

    setUser({
      id: data.user.id,
      email: data.user.email,
      name: profile?.full_name || data.user.email,
      role: profile?.role || 'kasir',
      isDemo: false
    });
    showToast('Berhasil login ke akun Supabase.');
  };

  const logout = async () => {
    if (supabase && user && !user.isDemo) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  const saveIngredient = (item) => {
    const unitCost = calcUnitCost(item.buyPrice, item.conversionFactor);
    const updated = { ...item, unitCost };
    setIngredients((prev) => {
      const exists = prev.some((i) => i.id === updated.id);
      return exists ? prev.map((i) => (i.id === updated.id ? updated : i)) : [updated, ...prev];
    });
    persistRemote('ingredients', {
      id: updated.id,
      name: updated.name,
      category: updated.category,
      buy_price: updated.buyPrice,
      buy_unit: updated.buyUnit,
      use_unit: updated.useUnit,
      conversion_factor: updated.conversionFactor,
      unit_cost: updated.unitCost,
      stock: updated.stock,
      min_stock: updated.minStock,
      updated_at: new Date().toISOString()
    });
    showToast('Bahan baku disimpan & HPP produk otomatis diperbarui.');
  };

  const deleteIngredient = (id) => {
    setIngredients((prev) => prev.filter((i) => i.id !== id));
    persistRemote('ingredients', null, 'delete', id);
    showToast('Bahan baku dihapus.', 'info');
  };

  const saveProduct = (prod) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === prod.id);
      return exists ? prev.map((p) => (p.id === prod.id ? prod : p)) : [prod, ...prev];
    });
    persistRemote('products', {
      id: prod.id,
      name: prod.name,
      category: prod.category,
      sell_price: prod.sellPrice,
      overhead_cost: prod.overheadCost,
      icon: prod.icon,
      is_active: prod.isActive,
      recipe: prod.recipe,
      updated_at: new Date().toISOString()
    });
    showToast('Produk & resep berhasil disimpan.');
  };

  const deleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    persistRemote('products', null, 'delete', id);
    showToast('Produk dihapus.', 'info');
  };

  const processCheckout = ({
    cartItems,
    discountType,
    discountValue,
    discountAmount,
    extraFee,
    subtotal,
    total,
    paymentMethod,
    cashReceived,
    changeAmount
  }) => {
    let totalHpp = 0;
    const txItems = cartItems.map((ci) => {
      const prod = products.find((p) => p.id === ci.productId);
      const hppInfo = calcProductHPP(prod, ingredientsMap);
      totalHpp += hppInfo.totalHpp * ci.qty;
      return {
        productId: ci.productId,
        name: ci.name,
        qty: ci.qty,
        price: ci.price,
        hppSnapshot: hppInfo.totalHpp,
        note: ci.note || ''
      };
    });

    const now = new Date();
    const dateCode = now.toISOString().slice(2, 10).replace(/-/g, '');
    const seq = String(transactions.length + 1).padStart(3, '0');
    const newTx = {
      id: `tx-${Date.now()}`,
      invoiceNo: `INV-${dateCode}-${seq}`,
      createdAt: now.toISOString(),
      cashierName: user?.name || 'Kasir',
      items: txItems,
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      extraFee,
      total,
      totalHpp,
      grossProfit: total - totalHpp,
      paymentMethod,
      cashReceived,
      changeAmount
    };

    const deductions = {};
    for (const ci of cartItems) {
      const prod = products.find((p) => p.id === ci.productId);
      if (!prod?.recipe) continue;
      for (const r of prod.recipe) {
        deductions[r.ingredientId] = (deductions[r.ingredientId] || 0) + r.qty * ci.qty;
      }
    }

    setIngredients((prev) =>
      prev.map((ing) => {
        const deduct = deductions[ing.id] || 0;
        if (deduct === 0) return ing;
        const nextStock = Math.max(0, Number((ing.stock - deduct).toFixed(4)));
        persistRemote('ingredients', {
          id: ing.id,
          name: ing.name,
          category: ing.category,
          buy_price: ing.buyPrice,
          buy_unit: ing.buyUnit,
          use_unit: ing.useUnit,
          conversion_factor: ing.conversionFactor,
          unit_cost: ing.unitCost,
          stock: nextStock,
          min_stock: ing.minStock,
          updated_at: new Date().toISOString()
        });
        return { ...ing, stock: nextStock };
      })
    );

    setTransactions((prev) => [newTx, ...prev]);
    persistRemote('transactions', {
      id: newTx.id,
      invoice_no: newTx.invoiceNo,
      created_at: newTx.createdAt,
      cashier_name: newTx.cashierName,
      items: newTx.items,
      subtotal: newTx.subtotal,
      discount_type: newTx.discountType,
      discount_value: newTx.discountValue,
      discount_amount: newTx.discountAmount,
      extra_fee: newTx.extraFee,
      total: newTx.total,
      total_hpp: newTx.totalHpp,
      gross_profit: newTx.grossProfit,
      payment_method: newTx.paymentMethod,
      cash_received: newTx.cashReceived,
      change_amount: newTx.changeAmount
    });

    showToast(`Transaksi ${newTx.invoiceNo} berhasil & stok otomatis terpotong.`);
    return newTx;
  };

  const recordRestock = ({ ingredientId, buyQty, buyPricePerUnit, notes }) => {
    const ing = ingredientsMap[ingredientId];
    if (!ing) return;

    const wac = calcWeightedAverageRestock({
      currentStock: ing.stock,
      currentUnitCost: ing.unitCost,
      buyQty,
      buyPricePerUnit,
      conversionFactor: ing.conversionFactor
    });

    const updatedIng = {
      ...ing,
      stock: Number(wac.newStock.toFixed(4)),
      unitCost: wac.newUnitCost,
      buyPrice: Math.round(wac.newUnitCost * ing.conversionFactor)
    };

    setIngredients((prev) => prev.map((i) => (i.id === ing.id ? updatedIng : i)));
    persistRemote('ingredients', {
      id: updatedIng.id,
      name: updatedIng.name,
      category: updatedIng.category,
      buy_price: updatedIng.buyPrice,
      buy_unit: updatedIng.buyUnit,
      use_unit: updatedIng.useUnit,
      conversion_factor: updatedIng.conversionFactor,
      unit_cost: updatedIng.unitCost,
      stock: updatedIng.stock,
      min_stock: updatedIng.minStock,
      updated_at: new Date().toISOString()
    });

    const restockRecord = {
      id: `rst-${Date.now()}`,
      ingredientId: ing.id,
      ingredientName: ing.name,
      buyQty: Number(buyQty),
      buyUnit: ing.buyUnit,
      buyPricePerUnit: Number(buyPricePerUnit),
      addedUseQty: wac.addedUseQty,
      oldUnitCost: ing.unitCost,
      newUnitCost: wac.newUnitCost,
      totalSpend: wac.totalSpend,
      notes: notes || '',
      createdAt: new Date().toISOString()
    };

    setRestocks((prev) => [restockRecord, ...prev]);
    persistRemote('restocks', {
      id: restockRecord.id,
      ingredient_id: restockRecord.ingredientId,
      ingredient_name: restockRecord.ingredientName,
      buy_qty: restockRecord.buyQty,
      buy_unit: restockRecord.buyUnit,
      buy_price_per_unit: restockRecord.buyPricePerUnit,
      added_use_qty: restockRecord.addedUseQty,
      old_unit_cost: restockRecord.oldUnitCost,
      new_unit_cost: restockRecord.newUnitCost,
      total_spend: restockRecord.totalSpend,
      notes: restockRecord.notes,
      created_at: restockRecord.createdAt
    });

    showToast(`Restock ${ing.name} dicatat & HPP rata-rata tertimbang diperbarui.`);
  };

  const addExpense = (exp) => {
    const newExp = { ...exp, id: `exp-${Date.now()}`, createdAt: new Date().toISOString() };
    setExpenses((prev) => [newExp, ...prev]);
    persistRemote('expenses', {
      id: newExp.id,
      title: newExp.title,
      category: newExp.category,
      amount: newExp.amount,
      expense_date: newExp.expenseDate,
      notes: newExp.notes || '',
      created_at: newExp.createdAt
    });
    showToast('Pengeluaran operasional dicatat.');
  };

  const deleteExpense = (id) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    persistRemote('expenses', null, 'delete', id);
    showToast('Pengeluaran dihapus.', 'info');
  };

  const saveStoreSettings = (settings) => {
    setStoreSettings(settings);
    persistRemote('store_settings', {
      id: 1,
      store_name: settings.storeName,
      address: settings.address,
      whatsapp: settings.whatsapp,
      receipt_footer: settings.receiptFooter,
      logo_url: settings.logoUrl,
      updated_at: new Date().toISOString()
    });
    showToast('Pengaturan toko disimpan.');
  };

  const resetDemoData = () => {
    setIngredients(DEMO_INGREDIENTS);
    setProducts(DEMO_PRODUCTS);
    setTransactions(DEMO_TRANSACTIONS);
    setRestocks([]);
    setExpenses(DEMO_EXPENSES);
    setStoreSettings(DEFAULT_STORE_SETTINGS);
    showToast('Data demo berhasil direset ke awal.');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        ingredients,
        ingredientsMap,
        products,
        transactions,
        restocks,
        expenses,
        storeSettings,
        isOnline,
        pendingSyncCount,
        toast,
        loginDemo,
        loginWithSupabase,
        logout,
        syncNow,
        saveIngredient,
        deleteIngredient,
        saveProduct,
        deleteProduct,
        processCheckout,
        recordRestock,
        addExpense,
        deleteExpense,
        saveStoreSettings,
        resetDemoData
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
