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

export const DEFAULT_STORE_SETTINGS = {
  id: 1,
  storeName: 'Kedai Nusantara & Kopi',
  address: 'Jl. Braga No. 45, Bandung',
  whatsapp: '6281234567890',
  receiptFooter: 'Terima kasih! Kritik & saran hubungi WhatsApp kami.',
  logoUrl: ''
};

export const DEMO_INGREDIENTS = [
  {
    id: 'ing-1',
    name: 'Ayam Fillet Dada',
    category: 'Bahan Utama',
    buyPrice: 48000,
    buyUnit: 'kg',
    useUnit: 'gram',
    conversionFactor: 1000,
    unitCost: 48,
    stock: 4200,
    minStock: 1000
  },
  {
    id: 'ing-2',
    name: 'Beras Pulen Premium',
    category: 'Bahan Utama',
    buyPrice: 75000,
    buyUnit: 'kg',
    useUnit: 'gram',
    conversionFactor: 5000,
    unitCost: 15,
    stock: 9500,
    minStock: 2000
  },
  {
    id: 'ing-3',
    name: 'Tepung Bumbu Krispi',
    category: 'Bumbu/Saus',
    buyPrice: 18000,
    buyUnit: 'kg',
    useUnit: 'gram',
    conversionFactor: 1000,
    unitCost: 18,
    stock: 1800,
    minStock: 500
  },
  {
    id: 'ing-4',
    name: 'Minyak Goreng',
    category: 'Bahan Utama',
    buyPrice: 19000,
    buyUnit: 'liter',
    useUnit: 'ml',
    conversionFactor: 1000,
    unitCost: 19,
    stock: 2500,
    minStock: 600
  },
  {
    id: 'ing-5',
    name: 'Sambal Bawang Korek',
    category: 'Bumbu/Saus',
    buyPrice: 28000,
    buyUnit: 'kg',
    useUnit: 'gram',
    conversionFactor: 1000,
    unitCost: 28,
    stock: 420,
    minStock: 500
  },
  {
    id: 'ing-6',
    name: 'Biji Kopi Arabika House Blend',
    category: 'Bahan Utama',
    buyPrice: 160000,
    buyUnit: 'kg',
    useUnit: 'gram',
    conversionFactor: 1000,
    unitCost: 160,
    stock: 1200,
    minStock: 300
  },
  {
    id: 'ing-7',
    name: 'Susu UHT Full Cream',
    category: 'Bahan Utama',
    buyPrice: 21000,
    buyUnit: 'liter',
    useUnit: 'ml',
    conversionFactor: 1000,
    unitCost: 21,
    stock: 3000,
    minStock: 800
  },
  {
    id: 'ing-8',
    name: 'Gula Aren Cair',
    category: 'Bumbu/Saus',
    buyPrice: 32000,
    buyUnit: 'liter',
    useUnit: 'ml',
    conversionFactor: 1000,
    unitCost: 32,
    stock: 1400,
    minStock: 300
  },
  {
    id: 'ing-9',
    name: 'Box Kemasan Kraft M',
    category: 'Kemasan',
    buyPrice: 45000,
    buyUnit: 'pack',
    useUnit: 'pcs',
    conversionFactor: 50,
    unitCost: 900,
    stock: 75,
    minStock: 20
  },
  {
    id: 'ing-10',
    name: 'Cup Plastik 16oz + Lid',
    category: 'Kemasan',
    buyPrice: 35000,
    buyUnit: 'pack',
    useUnit: 'pcs',
    conversionFactor: 50,
    unitCost: 700,
    stock: 80,
    minStock: 25
  },
  {
    id: 'ing-11',
    name: 'Stiker Logo & Kantong Kresek',
    category: 'Kemasan',
    buyPrice: 20000,
    buyUnit: 'pack',
    useUnit: 'pcs',
    conversionFactor: 100,
    unitCost: 200,
    stock: 150,
    minStock: 30
  }
];

export const DEMO_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Nasi Ayam Geprek Sambal Bawang',
    category: 'Makanan Berat',
    sellPrice: 22000,
    overheadCost: 1200,
    icon: '🍗',
    isActive: true,
    recipe: [
      { ingredientId: 'ing-1', qty: 120 },
      { ingredientId: 'ing-2', qty: 150 },
      { ingredientId: 'ing-3', qty: 35 },
      { ingredientId: 'ing-4', qty: 30 },
      { ingredientId: 'ing-5', qty: 25 },
      { ingredientId: 'ing-9', qty: 1 },
      { ingredientId: 'ing-11', qty: 1 }
    ]
  },
  {
    id: 'prod-2',
    name: 'Ayam Crispy Tanpa Nasi',
    category: 'Makanan Berat',
    sellPrice: 16000,
    overheadCost: 1000,
    icon: '🍖',
    isActive: true,
    recipe: [
      { ingredientId: 'ing-1', qty: 130 },
      { ingredientId: 'ing-3', qty: 40 },
      { ingredientId: 'ing-4', qty: 35 },
      { ingredientId: 'ing-5', qty: 20 },
      { ingredientId: 'ing-9', qty: 1 }
    ]
  },
  {
    id: 'prod-3',
    name: 'Es Kopi Susu Gula Aren',
    category: 'Minuman',
    sellPrice: 18000,
    overheadCost: 800,
    icon: '🧋',
    isActive: true,
    recipe: [
      { ingredientId: 'ing-6', qty: 18 },
      { ingredientId: 'ing-7', qty: 140 },
      { ingredientId: 'ing-8', qty: 25 },
      { ingredientId: 'ing-10', qty: 1 },
      { ingredientId: 'ing-11', qty: 1 }
    ]
  },
  {
    id: 'prod-4',
    name: 'Americano Dingin',
    category: 'Minuman',
    sellPrice: 15000,
    overheadCost: 600,
    icon: '☕',
    isActive: true,
    recipe: [
      { ingredientId: 'ing-6', qty: 18 },
      { ingredientId: 'ing-10', qty: 1 }
    ]
  }
];

export const DEMO_TRANSACTIONS = [
  {
    id: 'tx-101',
    invoiceNo: 'INV-261206-01',
    createdAt: isoDaysAgo(2, 12, 15),
    cashierName: 'Rina (Kasir)',
    items: [
      { productId: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', qty: 4, price: 22000, hppSnapshot: 11810, note: 'Pedas sedang' },
      { productId: 'prod-3', name: 'Es Kopi Susu Gula Aren', qty: 3, price: 18000, hppSnapshot: 8320, note: '' }
    ],
    subtotal: 142000,
    discountType: 'nominal',
    discountValue: 0,
    discountAmount: 0,
    extraFee: 0,
    total: 142000,
    totalHpp: 72200,
    grossProfit: 69800,
    paymentMethod: 'QRIS',
    cashReceived: 142000,
    changeAmount: 0
  },
  {
    id: 'tx-102',
    invoiceNo: 'INV-261207-01',
    createdAt: isoDaysAgo(1, 13, 40),
    cashierName: 'Rina (Kasir)',
    items: [
      { productId: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', qty: 5, price: 22000, hppSnapshot: 11810, note: '' },
      { productId: 'prod-2', name: 'Ayam Crispy Tanpa Nasi', qty: 2, price: 16000, hppSnapshot: 9885, note: 'Pisah saus' },
      { productId: 'prod-4', name: 'Americano Dingin', qty: 2, price: 15000, hppSnapshot: 4180, note: 'Less ice' }
    ],
    subtotal: 172000,
    discountType: 'nominal',
    discountValue: 5000,
    discountAmount: 5000,
    extraFee: 0,
    total: 167000,
    totalHpp: 87180,
    grossProfit: 79820,
    paymentMethod: 'Tunai',
    cashReceived: 200000,
    changeAmount: 33000
  },
  {
    id: 'tx-103',
    invoiceNo: 'INV-261208-01',
    createdAt: isoDaysAgo(0, 10, 20),
    cashierName: 'Admin Demo',
    items: [
      { productId: 'prod-3', name: 'Es Kopi Susu Gula Aren', qty: 4, price: 18000, hppSnapshot: 8320, note: '' },
      { productId: 'prod-1', name: 'Nasi Ayam Geprek Sambal Bawang', qty: 3, price: 22000, hppSnapshot: 11810, note: '' }
    ],
    subtotal: 138000,
    discountType: 'nominal',
    discountValue: 0,
    discountAmount: 0,
    extraFee: 0,
    total: 138000,
    totalHpp: 68710,
    grossProfit: 69290,
    paymentMethod: 'Transfer Bank',
    cashReceived: 138000,
    changeAmount: 0
  }
];

export const DEMO_EXPENSES = [
  {
    id: 'exp-1',
    title: 'Gas LPG 3kg & Listrik Harian',
    category: 'Utilitas',
    amount: 45000,
    expenseDate: dateOnlyDaysAgo(2),
    notes: 'Tabung gas dapur utama'
  },
  {
    id: 'exp-2',
    title: 'Upah Harian Karyawan Dapur',
    category: 'Gaji & Tenaga Kerja',
    amount: 75000,
    expenseDate: dateOnlyDaysAgo(1),
    notes: 'Shift siang'
  },
  {
    id: 'exp-3',
    title: 'Kuota Internet Kasir & Ongkir Belanja',
    category: 'Operasional Lainnya',
    amount: 25000,
    expenseDate: dateOnlyDaysAgo(0),
    notes: 'Paket data tablet kasir'
  }
];
