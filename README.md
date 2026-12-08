# KasirHPP Pro — Aplikasi Web & PWA Kasir (POS) + Kalkulator HPP Resep

Aplikasi kasir (Point of Sale) sekaligus kalkulator Harga Pokok Penjualan (HPP) berbasis resep (*Bill of Materials*), responsif untuk Laptop & HP, mendukung PWA (*installable*), mode offline (*offline persistence*), dan sinkronisasi real-time via Supabase.

## Fitur Utama
- **Mode Demo Instan (Tanpa Login)** menggunakan `localStorage` dan data contoh siap pakai.
- **Autentikasi & Hak Akses**: Peran **Admin/Owner** (akses penuh) dan **Kasir** (POS, riwayat hari ini, cetak struk; menyembunyikan modal/HPP).
- **Master Bahan Baku & Kemasan**: Konversi satuan otomatis (`kg -> gram`, `liter -> ml`, `pack -> pcs/gram/ml`), peringatan stok menipis, dan **Auto-Recalculate HPP**.
- **Produk, Resep & Kalkulator HPP**: Simulasi margin real-time (indikator Merah/Kuning/Hijau) + tombol rekomendasi harga jual (30%, 40%, 50%).
- **Kasir POS Adaptif**: Validasi stok porsi maksimal otomatis dari bahan baku, catatan item, diskon nominal/persen, biaya tambahan, multi-pembayaran (Tunai + kembalian cepat, QRIS, Transfer Bank), struk thermal 58mm/80mm, dan kirim struk via WhatsApp.
- **Restock & Operasional**: Perhitungan *Weighted Average Cost* saat restock dan pencatatan pengeluaran operasional.
- **Laporan Laba Rugi**: Filter periode, 5 kartu ringkasan, grafik tren harian, performa menu, ekspor CSV, dan cetak laporan PDF.

## Cara Menjalankan di Lokal
1. Ekstrak folder proyek dan masuk ke direktori:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env` lalu isi kredensial Supabase Anda (opsional jika hanya ingin mencoba Mode Demo):
   ```bash
   cp .env.example .env
   ```
3. Jalankan `supabase_schema.sql` di **SQL Editor** Supabase Anda.
4. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
5. Untuk mem-build versi produksi PWA:
   ```bash
   npm run build
   ```
