-- ============================================================================
-- SKEMA DATABASE SUPABASE UNTUK KASIRHPP PRO (POS & KALKULATOR HPP RESEP)
-- Jalankan script ini di SQL Editor Dashboard Supabase Anda
-- ============================================================================

-- 1. Tabel Profil Pengguna & Hak Akses (Role: 'admin' atau 'kasir')
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'kasir' CHECK (role IN ('admin', 'kasir')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Pengaturan Toko
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  store_name TEXT NOT NULL DEFAULT 'Kedai Nusantara',
  address TEXT DEFAULT 'Jl. Merdeka No. 10, Bandung',
  whatsapp TEXT DEFAULT '6281234567890',
  receipt_footer TEXT DEFAULT 'Terima kasih sudah berbelanja!',
  logo_url TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Master Bahan Baku & Kemasan
CREATE TABLE IF NOT EXISTS public.ingredients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Bahan Utama', 'Bumbu/Saus', 'Kemasan', 'Lainnya')),
  buy_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  buy_unit TEXT NOT NULL CHECK (buy_unit IN ('kg', 'liter', 'pack', 'pcs', 'ikat')),
  use_unit TEXT NOT NULL CHECK (use_unit IN ('gram', 'ml', 'pcs')),
  conversion_factor NUMERIC(14,4) NOT NULL DEFAULT 1,
  unit_cost NUMERIC(16,6) NOT NULL DEFAULT 0,
  stock NUMERIC(14,4) NOT NULL DEFAULT 0,
  min_stock NUMERIC(14,4) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Produk & Resep (Bill of Materials dalam kolom JSONB)
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  sell_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  overhead_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  icon TEXT DEFAULT '🍽️',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  recipe JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabel Transaksi Kasir (POS) dengan Snapshot HPP
CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY,
  invoice_no TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cashier_name TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_type TEXT DEFAULT 'nominal' CHECK (discount_type IN ('nominal', 'percent')),
  discount_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  extra_fee NUMERIC(14,2) NOT NULL DEFAULT 0,
  total NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_hpp NUMERIC(14,2) NOT NULL DEFAULT 0,
  gross_profit NUMERIC(14,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Tunai', 'QRIS', 'Transfer Bank')),
  cash_received NUMERIC(14,2) DEFAULT 0,
  change_amount NUMERIC(14,2) DEFAULT 0
);

-- 6. Tabel Riwayat Restock Bahan Baku (Weighted Average Cost)
CREATE TABLE IF NOT EXISTS public.restocks (
  id TEXT PRIMARY KEY,
  ingredient_id TEXT REFERENCES public.ingredients(id) ON DELETE SET NULL,
  ingredient_name TEXT NOT NULL,
  buy_qty NUMERIC(14,4) NOT NULL,
  buy_unit TEXT NOT NULL,
  buy_price_per_unit NUMERIC(14,2) NOT NULL,
  added_use_qty NUMERIC(14,4) NOT NULL,
  old_unit_cost NUMERIC(16,6) NOT NULL,
  new_unit_cost NUMERIC(16,6) NOT NULL,
  total_spend NUMERIC(14,2) NOT NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tabel Pengeluaran Operasional
CREATE TABLE IF NOT EXISTS public.expenses (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Aktifkan Realtime Sync untuk semua tabel operasional
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.store_settings,
  public.ingredients,
  public.products,
  public.transactions,
  public.restocks,
  public.expenses;

-- Row Level Security (RLS) dasar untuk pengguna terautentikasi
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read all" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated all store_settings" ON public.store_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated all ingredients" ON public.ingredients FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated all products" ON public.products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated all transactions" ON public.transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated all restocks" ON public.restocks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated all expenses" ON public.expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);
