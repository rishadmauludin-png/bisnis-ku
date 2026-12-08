import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';

export default function LoginView() {
  const { loginWithSupabase } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithSupabase(email, password);
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa email & kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 md:p-6">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-slate-200/20">
        {/* Panel Kiri: Foto Modern & Branding */}
        <div className="md:col-span-6 relative min-h-[220px] md:min-h-[520px] flex flex-col justify-between p-6 md:p-8 text-white">
          <img
            src="/images/hero-cafe.jpg"
            alt="KasirHPP Pro"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-emerald-950/40" />

          <div className="relative z-10 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/90 backdrop-blur flex items-center justify-center shadow-lg">
              <Store className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-lg tracking-tight">KasirHPP Pro</span>
          </div>

          <div className="relative z-10 space-y-2 mt-8">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-emerald-500/25 border border-emerald-400/30 text-emerald-200 px-3 py-1 rounded-full backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" /> Cloud POS & HPP Otomatis
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold leading-tight">
              Kelola Kasir, Resep & Laba Bersih dalam Satu Layar.
            </h2>
            <p className="text-xs md:text-sm text-slate-200/90">
              Tersinkronisasi real-time antar perangkat dengan dukungan E-Menu QR, KDS Dapur, dan mode offline.
            </p>
          </div>
        </div>

        {/* Panel Kanan: Form Login */}
        <div className="md:col-span-6 p-6 md:p-10 flex flex-col justify-center space-y-6 bg-white">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Selamat Datang</h1>
            <p className="text-sm text-slate-500 mt-1">
              Masuk menggunakan akun Admin/Owner atau Kasir Anda.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-2xl">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Email Akun
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@usahaanda.id"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white font-bold py-3.5 rounded-2xl transition shadow-lg shadow-emerald-600/20"
            >
              {loading ? 'Memverifikasi...' : 'Masuk ke KasirHPP Pro'}
            </button>

            {!isSupabaseConfigured && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                Kredensial Supabase belum terpasang di Environment Variables.
              </p>
            )}
          </form>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-2 border-t border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Terenkripsi & Sinkronisasi Real-Time Supabase</span>
          </div>
        </div>
      </div>
    </div>
  );
}
