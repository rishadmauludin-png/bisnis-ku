const today = new Date();
const isoDaysAgo = (days, hour = 11, min = 30) => {
  const d = new Date(today);
  d.setDate(d.getDate() - days);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
};
const dateOnlyDaysAgo = (days) => {
  const d = new Date(today);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};
const dateOnlyFuture = (days) => {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const DEFAULT_STORE_SETTINGS = {
  id: 1,
  storeName: 'Kedai Nusantara & Kopi',
  address: 'Jl. Braga No. 45, Bandung',
  whatsapp: '6281234567890',
  receiptFooter: 'Terima kasih! Kritik & saran hubungi WhatsApp kami.',
  logoUrl: ''
};

export const DEMO_INGREDIENTS = [
  { id: 'ing-1', name: 'Ayam Fillet Dada', category: 'Bahan Utama', buyPrice: 48000, buyUnit: 'kg', useUnit: 'gram', conversionFactor: 1000, unitCost: 48, stock: 4200, minStock: 1000 },
  { id: 'ing-2', name: 'Beras Pulen Premium', category: 'Bahan Utama', buyPrice: 75000, buyUnit: 'kg', useUnit: 'gram', conversionFactor: 5000, unitCost: 15, stock: 9500, minStock: 2000 },
  { id: 'ing-3', name: 'Tepung Bumbu Krispi', category: 'Bumbu/Saus', buyPrice: 18000, buyUnit: 'kg', useUnit: 'gram', conversionFactor: 1000, unitCost: 18, stock: 1800, minStock: 500 },
  { id: 'ing-4', name: 'Minyak Goreng', category: 'Bahan Utama', buyPrice: 19000, buyUnit: 'liter', useUnit: 'ml', conversionFactor: 1000, unitCost: 19, stock: 2500, minStock: 600 },
  { id: 'ing-5', name: 'Sambal Bawang Korek', category: 'Bumbu/Saus', buyPrice: 28000, buyUnit: 'kg', useUnit: 'gram', conversionFactor: 1000, unitCost: 28, stock: 420, minStock: 500 },
  { id: 'ing-6', name: 'Biji Kopi Arabika House Blend', category: 'Bahan Utama', buyPrice: 160000, buyUnit: 'kg', useUnit: 'gram', conversionFactor: 1000, unitCost: 160, stock: 1200, minStock: 300 },
  { id: 'ing-7', name: 'Susu UHT Full Cream', category: 'Bahan Utama', buyPrice: 21000, buyUnit: 'liter', useUnit: 'ml', conversionFactor: 1000, unitCost: 21, stock: 3000, minStock: 800 },
  { id: 'ing-8', name: 'Gula Aren Cair', category: 'Bumbu/Saus', buyPrice: 32000, buyUnit: 'liter', useUnit: 'ml', conversionFactor: 1000, unitCost: 32, stock: 1400, minStock: 300 },
  { id: 'ing-9', name: 'Box Kemasan Kraft M', category: 'Kemasan', buyPrice: 45000, buyUnit: 'pack', useUnit: 'pcs', conversionFactor: 50, unitCost: 900, stock: 75, minStock: 20 },
  { id: 'ing-10', name: 'Cup Plastik 16oz + Lid', category: 'Kemasan', buyPrice: 35000, buyUnit: 'pack', useUnit: 'pcs', conversionFactor: 50, unitCost: 700, stock: 80, minStock: 25 },
  { id: 'ing-11', name: 'Stiker Logo & Kantong Kresek', category: 'Kemasan', buyPrice: 20000, buyUnit: 'pack', useUnit: 'pcs', conversionFactor: 100, unitCost: 200, stock: 150, minStock: 30 }
];

export const DEMO_PRODUCTS = [
  {
    id: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', category: 'Makanan Berat', imageUrl: '/images/ayam-geprek.jpg',
    sellPrice: 22000, overheadCost: 1200, icon: '🍗', isActive: true,
    recipe: [
      { ingredientId: 'ing-1', qty: 120 }, { ingredientId: 'ing-2', qty: 150 },
      { ingredientId: 'ing-3', qty: 35 }, { ingredientId: 'ing-4', qty: 30 },
      { ingredientId: 'ing-5', qty: 25 }, { ingredientId: 'ing-9', qty: 1 }, { ingredientId: 'ing-11', qty: 1 }
    ]
  },
  {
    id: 'prod-2', name: 'Ayam Crispy Tanpa Nasi', category: 'Makanan Berat', imageUrl: '/images/ayam-crispy.jpg',
    sellPrice: 16000, overheadCost: 1000, icon: '🍖', isActive: true,
    recipe: [
      { ingredientId: 'ing-1', qty: 130 }, { ingredientId: 'ing-3', qty: 40 },
      { ingredientId: 'ing-4', qty: 35 }, { ingredientId: 'ing-5', qty: 20 }, { ingredientId: 'ing-9', qty: 1 }
    ]
  },
  {
    id: 'prod-3', name: 'Es Kopi Susu Gula Aren', category: 'Minuman', imageUrl: '/images/kopi-aren.jpg',
    sellPrice: 18000, overheadCost: 800, icon: '🧋', isActive: true,
    recipe: [
      { ingredientId: 'ing-6', qty: 18 }, { ingredientId: 'ing-7', qty: 140 },
      { ingredientId: 'ing-8', qty: 25 }, { ingredientId: 'ing-10', qty: 1 }, { ingredientId: 'ing-11', qty: 1 }
    ]
  },
  {
    id: 'prod-4', name: 'Americano Dingin', category: 'Minuman', imageUrl: '/images/americano.jpg',
    sellPrice: 15000, overheadCost: 600, icon: '☕', isActive: true,
    recipe: [{ ingredientId: 'ing-6', qty: 18 }, { ingredientId: 'ing-10', qty: 1 }]
  }
];

export const DEMO_TRANSACTIONS = [
  {
    id: 'tx-101', invoiceNo: 'INV-261206-01', createdAt: isoDaysAgo(2, 12, 15), cashierName: 'Rina (Kasir)',
    items: [
      { productId: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', qty: 4, price: 22000, hppSnapshot: 11810, note: 'Pedas sedang' },
      { productId: 'prod-3', name: 'Es Kopi Susu Gula Aren', qty: 3, price: 18000, hppSnapshot: 8320, note: '' }
    ],
    subtotal: 142000, discountType: 'nominal', discountValue: 0, discountAmount: 0, extraFee: 0,
    total: 142000, totalHpp: 72200, grossProfit: 69800, paymentMethod: 'QRIS', cashReceived: 142000, changeAmount: 0
  },
  {
    id: 'tx-102', invoiceNo: 'INV-261207-01', createdAt: isoDaysAgo(1, 13, 40), cashierName: 'Rina (Kasir)',
    items: [
      { productId: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', qty: 5, price: 22000, hppSnapshot: 11810, note: '' },
      { productId: 'prod-2', name: 'Ayam Crispy Tanpa Nasi', qty: 2, price: 16000, hppSnapshot: 9885, note: 'Pisah saus' },
      { productId: 'prod-4', name: 'Americano Dingin', qty: 2, price: 15000, hppSnapshot: 4180, note: 'Less ice' }
    ],
    subtotal: 172000, discountType: 'nominal', discountValue: 5000, discountAmount: 5000, extraFee: 0,
    total: 167000, totalHpp: 87180, grossProfit: 79820, paymentMethod: 'Tunai', cashReceived: 200000, changeAmount: 33000
  },
  {
    id: 'tx-103', invoiceNo: 'INV-261208-01', createdAt: isoDaysAgo(0, 10, 20), cashierName: 'Admin Demo',
    items: [
      { productId: 'prod-3', name: 'Es Kopi Susu Gula Aren', qty: 4, price: 18000, hppSnapshot: 8320, note: '' },
      { productId: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', qty: 3, price: 22000, hppSnapshot: 11810, note: '' }
    ],
    subtotal: 138000, discountType: 'nominal', discountValue: 0, discountAmount: 0, extraFee: 0,
    total: 138000, totalHpp: 68710, grossProfit: 69290, paymentMethod: 'Transfer Bank', cashReceived: 138000, changeAmount: 0
  }
];

export const DEMO_EXPENSES = [
  { id: 'exp-1', title: 'Gas LPG 3kg & Listrik Harian', category: 'Utilitas', amount: 45000, expenseDate: dateOnlyDaysAgo(2), notes: 'Tabung gas dapur utama' },
  { id: 'exp-2', title: 'Upah Harian Karyawan Dapur', category: 'Gaji & Tenaga Kerja', amount: 75000, expenseDate: dateOnlyDaysAgo(1), notes: 'Shift siang' },
  { id: 'exp-3', title: 'Kuota Internet Kasir & Ongkir Belanja', category: 'Operasional Lainnya', amount: 25000, expenseDate: dateOnlyDaysAgo(0), notes: 'Paket data tablet kasir' }
];

export const DEMO_TABLES = [
  { id: 'tbl-1', name: 'Meja 1', capacity: 2, status: 'kosong', activeOrderId: null },
  { id: 'tbl-2', name: 'Meja 2', capacity: 4, status: 'terisi', activeOrderId: 'ord-1' },
  { id: 'tbl-3', name: 'Meja 3', capacity: 4, status: 'menunggu', activeOrderId: 'ord-2' },
  { id: 'tbl-4', name: 'Meja 4', capacity: 6, status: 'kosong', activeOrderId: null },
  { id: 'tbl-5', name: 'Meja 5 (VIP)', capacity: 8, status: 'kosong', activeOrderId: null },
  { id: 'tbl-6', name: 'Meja Outdoor', capacity: 4, status: 'kosong', activeOrderId: null }
];

export const DEMO_ORDERS = [
  {
    id: 'ord-1',
    source: 'kasir',
    tableId: 'tbl-2',
    tableName: 'Meja 2',
    customerName: 'Budi',
    items: [
      { productId: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', qty: 2, price: 22000, note: 'Extra pedas' },
      { productId: 'prod-3', name: 'Es Kopi Susu Gula Aren', qty: 2, price: 18000, note: '' }
    ],
    total: 80000,
    kdsStatus: 'dimasak',
    paymentStatus: 'belum_bayar',
    createdAt: isoDaysAgo(0, 17, 10)
  },
  {
    id: 'ord-2',
    source: 'emenu',
    tableId: 'tbl-3',
    tableName: 'Meja 3',
    customerName: 'Siti (E-Menu)',
    items: [
      { productId: 'prod-2', name: 'Ayam Crispy Tanpa Nasi', qty: 1, price: 16000, note: '' },
      { productId: 'prod-4', name: 'Americano Dingin', qty: 1, price: 15000, note: 'Less sugar' }
    ],
    total: 31000,
    kdsStatus: 'menunggu',
    paymentStatus: 'belum_bayar',
    createdAt: isoDaysAgo(0, 17, 25)
  }
];

export const DEMO_VOUCHERS = [
  {
    id: 'voc-1',
    code: 'HEMAT10',
    discountType: 'percent',
    discountValue: 10,
    validUntil: dateOnlyFuture(30),
    usageCount: 3,
    isActive: true
  },
  {
    id: 'voc-2',
    code: 'POTONG5RB',
    discountType: 'nominal',
    discountValue: 5000,
    validUntil: dateOnlyFuture(14),
    usageCount: 1,
    isActive: true
  }
];

export const DEMO_SHIFTS = [
  {
    id: 'shf-1',
    cashierName: 'Rina (Kasir Demo)',
    openedAt: isoDaysAgo(0, 8, 0),
    closedAt: null,
    openingCash: 200000,
    expectedCash: 200000,
    actualCash: 0,
    difference: 0,
    status: 'open',
    notes: 'Shift Pagi-Sore'
  }
];

export const DEMO_MUTATIONS = [
  {
    id: 'mut-1',
    ingredientId: 'ing-1',
    ingredientName: 'Ayam Fillet Dada',
    mutationType: 'masuk',
    qtyChange: 2000,
    beforeStock: 2200,
    afterStock: 4200,
    notes: 'Stok masuk supplier pagi',
    createdAt: isoDaysAgo(0, 7, 30)
  }
];
