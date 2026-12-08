import React, { useState } from 'react';
import { Download, Moon, Palette, Printer, RotateCcw, Save, Settings, Sun, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function SettingsView() {
  const {
    storeSettings,
    saveStoreSettings,
    resetDemoData,
    ingredients,
    products,
    transactions,
    expenses,
    customers,
    debts,
    quickSettings,
    setQuickSettings,
    theme,
    setTheme,
    accentTheme,
    setAccentTheme
  } = useApp();

  const [form, setForm] = useState({ ...storeSettings });
  const [defaultPaper, setDefaultPaper] = useState('58');

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, logoUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveStoreSettings(form);
  };

  const handleBackupJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      storeSettings,
      ingredients,
      products,
      transactions,
      expenses,
      customers,
      debts
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup-KasirHPP-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed.storeSettings) localStorage.setItem('kasirhpp_settings', JSON.stringify(parsed.storeSettings));
        if (parsed.ingredients) localStorage.setItem('kasirhpp_ingredients', JSON.stringify(parsed.ingredients));
        if (parsed.products) localStorage.setItem('kasirhpp_products', JSON.stringify(parsed.products));
        if (parsed.transactions) localStorage.setItem('kasirhpp_transactions', JSON.stringify(parsed.transactions));
        if (parsed.expenses) localStorage.setItem('kasirhpp_expenses', JSON.stringify(parsed.expenses));
        window.location.reload();
      } catch {
        // invalid JSON file
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-600" />
          Pengaturan Toko, Printer & Backup Data
        </h1>
        <p className="text-sm text-slate-500">
          Kelola profil struk, pengaturan printer thermal, serta ekspor/impor backup data toko.
        </p>
      </div>

      
      {/* Pilih Tema & Warna Aplikasi */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <Palette className="w-5 h-5 text-emerald-600" />
          Pilih Tema & Warna Tampilan
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-700">Mode Tampilan</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setTheme('light')} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${theme === 'light' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700'}`}>
              <Sun className="w-4 h-4" /> Terang
            </button>
            <button type="button" onClick={() => setTheme('dark')} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${theme === 'dark' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700'}`}>
              <Moon className="w-4 h-4" /> Gelap
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <span className="text-sm font-medium text-slate-700 block">Pilih Warna Tema</span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { id: 'emerald', name: 'Emerald Fresh', color: '#059669' },
              { id: 'blue', name: 'Ocean Blue', color: '#2563eb' },
              { id: 'indigo', name: 'Royal Indigo', color: '#4f46e5' },
              { id: 'amber', name: 'Warm Sunset', color: '#d97706' },
              { id: 'rose', name: 'Rose Berry', color: '#e11d48' }
            ].map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() => setAccentTheme(pal.id)}
                className={`p-2.5 rounded-xl border-2 text-left flex items-center gap-2 transition ${
                  accentTheme === pal.id ? 'border-slate-900 bg-slate-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="w-5 h-5 rounded-full shrink-0" style={{ backgroundColor: pal.color }} />
                <span className="text-xs font-bold text-slate-800 truncate">{pal.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Kelola Struk & Profil */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900">Kelola Struk & Profil Usaha</h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Usaha</label>
          <input required type="text" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
          <textarea rows="2" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp</label>
            <input type="text" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Teks Footer Struk</label>
            <input type="text" value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Usaha (Opsional)</label>
          <input type="file" accept="image/*" onChange={handleLogoUpload} className="text-xs text-slate-600" />
          {form.logoUrl && (
            <div className="mt-2 flex items-center gap-3">
              <img src={form.logoUrl} alt="Logo" className="w-12 h-12 object-contain border rounded-xl p-1" />
              <button type="button" onClick={() => setForm({ ...form, logoUrl: '' })} className="text-xs text-red-600 hover:underline">Hapus Logo</button>
            </div>
          )}
        </div>
        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm">
            <Save className="w-4 h-4" /> Simpan Profil & Struk
          </button>
        </div>
      </form>

      {/* Kelola Printer & Otomatisasi */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900 flex items-center gap-2"><Printer className="w-5 h-5 text-emerald-600" /> Kelola Printer Thermal</h2>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>Ukuran Kertas Default:</span>
          <div className="flex gap-2">
            {['58', '80'].map((sz) => (
              <button key={sz} type="button" onClick={() => setDefaultPaper(sz)} className={`px-4 py-1.5 rounded-xl text-xs font-bold border ${defaultPaper === sz ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700'}`}>
                Thermal {sz}mm
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center justify-between text-sm cursor-pointer">
          <span>Cetak otomatis pesanan E-Menu di kasir</span>
          <input type="checkbox" checked={quickSettings.autoPrintEMenu} onChange={(e) => setQuickSettings({ ...quickSettings, autoPrintEMenu: e.target.checked })} />
        </label>
        <label className="flex items-center justify-between text-sm cursor-pointer">
          <span>Cetak otomatis tiket pesanan ke dapur</span>
          <input type="checkbox" checked={quickSettings.autoPrintKitchen} onChange={(e) => setQuickSettings({ ...quickSettings, autoPrintKitchen: e.target.checked })} />
        </label>
      </div>

      {/* Backup & Restore Data */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900">Backup & Restore Data</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleBackupJson} className="inline-flex items-center gap-2 bg-slate-900 text-white font-semibold px-4 py-2.5 rounded-xl text-xs">
            <Download className="w-4 h-4" /> Ekspor Backup (JSON)
          </button>
          <label className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-4 py-2.5 rounded-xl text-xs cursor-pointer">
            <Upload className="w-4 h-4" /> Impor / Restore (JSON)
            <input type="file" accept=".json" onChange={handleRestoreJson} className="hidden" />
          </label>
          <button type="button" onClick={resetDemoData} className="inline-flex items-center gap-2 bg-red-50 text-red-700 font-semibold px-4 py-2.5 rounded-xl text-xs">
            <RotateCcw className="w-4 h-4" /> Reset Data Contoh
          </button>
        </div>
      </div>
    </div>
  );
}
