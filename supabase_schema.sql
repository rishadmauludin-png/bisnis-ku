-- ============================================================================
-- SKEMA DATABASE SUPABASE UNTUK KASIRHPP PRO (LENGKAP DENGAN FITUR PRO)
-- Jalankan script ini di SQL Editor Dashboard Supabase Anda
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'kasir' CHECK (role IN ('admin', 'kasir')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  store_name TEXT NOT NULL DEFAULT 'Kedai Nusantara',
  address TEXT DEFAULT 'Jl. Merdeka No. 10, Bandung',
  whatsapp TEXT DEFAULT '6281234567890',
  receipt_footer TEXT DEFAULT 'Terima kasih sudah berbelanja!',
  logo_url TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  sell_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  overhead_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  icon TEXT DEFAULT '🍽️',
  image_url TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  recipe JSONB NOT NULL DEFAULT '[]'::jsonb,
  outlet_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS public.expenses (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABEL BARU FITUR PRO:
CREATE TABLE IF NOT EXISTS public.stock_mutations (
  id TEXT PRIMARY KEY,
  ingredient_id TEXT REFERENCES public.ingredients(id) ON DELETE SET NULL,
  ingredient_name TEXT NOT NULL,
  mutation_type TEXT NOT NULL CHECK (mutation_type IN ('masuk', 'keluar', 'opname')),
  qty_change NUMERIC(14,4) NOT NULL,
  before_stock NUMERIC(14,4) NOT NULL,
  after_stock NUMERIC(14,4) NOT NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cash_shifts (
  id TEXT PRIMARY KEY,
  cashier_name TEXT NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  opening_cash NUMERIC(14,2) NOT NULL DEFAULT 0,
  expected_cash NUMERIC(14,2) NOT NULL DEFAULT 0,
  actual_cash NUMERIC(14,2) DEFAULT 0,
  difference NUMERIC(14,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.dining_tables (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'kosong' CHECK (status IN ('kosong', 'menunggu', 'terisi')),
  active_order_id TEXT
);

CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL DEFAULT 'kasir' CHECK (source IN ('kasir', 'emenu')),
  table_id TEXT,
  table_name TEXT,
  customer_name TEXT DEFAULT 'Pelanggan',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total NUMERIC(14,2) NOT NULL DEFAULT 0,
  kds_status TEXT NOT NULL DEFAULT 'menunggu' CHECK (kds_status IN ('menunggu', 'dimasak', 'siap', 'selesai')),
  payment_status TEXT NOT NULL DEFAULT 'belum_bayar' CHECK (payment_status IN ('belum_bayar', 'lunas')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.vouchers (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL DEFAULT 'nominal' CHECK (discount_type IN ('nominal', 'percent')),
  discount_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  valid_until DATE,
  usage_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE IF NOT EXISTS public.outlets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.attendance (
  id TEXT PRIMARY KEY,
  staff_name TEXT NOT NULL,
  outlet_id TEXT,
  outlet_name TEXT DEFAULT '',
  clock_in TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  clock_out TIMESTAMPTZ,
  is_late BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Realtime & RLS
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.store_settings,
  public.ingredients,
  public.products,
  public.transactions,
  public.restocks,
  public.expenses,
  public.stock_mutations,
  public.cash_shifts,
  public.dining_tables,
  public.orders,
  public.vouchers,
  public.outlets,
  public.attendance;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_mutations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dining_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth all store_settings" ON public.store_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all ingredients" ON public.ingredients FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all products" ON public.products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all transactions" ON public.transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all restocks" ON public.restocks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all expenses" ON public.expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all stock_mutations" ON public.stock_mutations FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all cash_shifts" ON public.cash_shifts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all dining_tables" ON public.dining_tables FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all orders" ON public.orders FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all vouchers" ON public.vouchers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all outlets" ON public.outlets FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth all attendance" ON public.attendance FOR ALL TO authenticated USING (true) WITH CHECK (true);
-- Akses publik khusus E-Menu QR (pelanggan tanpa login bisa lihat menu & kirim order)
CREATE POLICY "Anon read products" ON public.products FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Anon read store" ON public.store_settings FOR SELECT TO anon USING (true);
CREATE POLICY "Anon insert orders" ON public.orders FOR INSERT TO anon WITH CHECK (source = 'emenu');
