import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  ChefHat,
  Clock,
  Download,
  Flame,
  Grid,
  Home,
  LogOut,
  Moon,
  NotebookPen,
  Package,
  RefreshCw,
  Settings,
  ShoppingCart,
  Store,
  Sun,
  Ticket,
  UserCheck,
  Users,
  Wallet,
  Warehouse,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Layout({ activeTab, setActiveTab, children }) {
  const {
    user,
    storeSettings,
    orders,
    outlets,
    activeOutletId,
    setActiveOutletId,
    theme,
    setTheme,
    quickSettings,
    setQuickSettings,
    isOnline,
    pendingSyncCount,
    syncNow,
    logout,
    toast
  } = useApp();

  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const isAdmin = user?.role === 'admin';
  const activeOrdersCount = orders.filter((o) => o.kdsStatus !== 'selesai').length;
  const isDark = theme === 'dark';

  const navItems = isAdmin
    ? [
        { id: 'home', label: 'Beranda', icon: Home },
        { id: 'pos', label: 'Kasir POS', icon: ShoppingCart },
        { id: 'tables', label: 'Meja & E-Menu', icon: Grid },
        { id: 'kds', label: 'Dapur (KDS)', icon: Flame, badge: activeOrdersCount },
        { id: 'inventory', label: 'Bahan Baku', icon: Package },
        { id: 'warehouse', label: 'Stok Gudang', icon: Warehouse },
        { id: 'products', label: 'Produk & HPP', icon: ChefHat },
        { id: 'shift-voucher', label: 'Shift & Voucher', icon: Ticket },
        { id: 'customers', label: 'Pelanggan & Utang', icon: Users },
        { id: 'finance-notes', label: 'Pajak & Catatan', icon: NotebookPen },
        { id: 'staff-outlet', label: 'Staf & Cabang', icon: UserCheck },
        { id: 'operations', label: 'Restock & Biaya', icon: Wallet },
        { id: 'reports', label: 'Laba Rugi', icon: BarChart3 },
        { id: 'settings', label: 'Pengaturan', icon: Settings }
      ]
    : [
        { id: 'pos', label: 'Kasir POS', icon: ShoppingCart },
        { id: 'tables', label: 'Meja & QR', icon: Grid },
        { id: 'kds', label: 'Dapur (KDS)', icon: Flame, badge: activeOrdersCount },
        { id: 'attendance', label: 'Absen', icon: Clock },
        { id: 'shift-voucher', label: 'Shift Kas', icon: Ticket },
        { id: 'operations', label: 'Riwayat', icon: Wallet }
      ];

  const mobileNavItems = isAdmin
    ? [
        { id: 'home', label: 'Beranda', icon: Home },
        { id: 'reports', label: 'Laporan', icon: BarChart3 },
        { id: 'pos', label: 'Kasir', icon: ShoppingCart, primary: true },
        { id: 'kds', label: 'Pesanan', icon: Flame, badge: activeOrdersCount },
        { id: 'settings', label: 'Pengaturan', icon: Settings }
      ]
    : [
        { id: 'pos', label: 'Kasir', icon: ShoppingCart, primary: true },
        { id: 'tables', label: 'Meja', icon: Grid },
        { id: 'kds', label: 'Dapur', icon: Flame, badge: activeOrdersCount },
        { id: 'attendance', label: 'Absen', icon: Clock },
        { id: 'shift-voucher', label: 'Shift', icon: Ticket }
      ];

  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${isDark ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Sidebar Desktop */}
      <aside className={`hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r no-print z-30 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`p-4 border-b space-y-2 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{storeSettings.storeName}</p>
                <p className="text-[11px] text-slate-500">{isAdmin ? 'Admin / Owner' : 'Kasir'}</p>
              </div>
            </div>
            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 text-amber-400' : 'bg-slate-100 text-slate-600'}`}
              title="Ganti Tema"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
          {outlets.length > 0 && (
            <select
              value={activeOutletId}
              onChange={(e) => setActiveOutletId(e.target.value)}
              className={`w-full text-xs px-2.5 py-1.5 rounded-lg border font-medium ${isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
            >
              {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 font-bold'
                    : isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className={`p-3 border-t space-y-2 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <label className="flex items-center justify-between text-[11px] px-2 cursor-pointer">
            <span>Aktifkan E-Menu QR</span>
            <input
              type="checkbox"
              checked={quickSettings.enableEMenu}
              onChange={(e) => setQuickSettings({ ...quickSettings, enableEMenu: e.target.checked })}
            />
          </label>
          {deferredPrompt && (
            <button onClick={handleInstallPwa} className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white text-xs font-semibold py-2 px-3 rounded-xl">
              <Download className="w-4 h-4" /> Install PWA
            </button>
          )}
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-500/10 text-xs">
            <span className="flex items-center gap-1.5 font-medium">
              {isOnline ? <><Wifi className="w-3.5 h-3.5 text-emerald-500" /><span className="text-emerald-600">Online</span></> : <><WifiOff className="w-3.5 h-3.5 text-amber-500" /><span className="text-amber-600">Offline</span></>}
            </span>
            {pendingSyncCount > 0 && (
              <button onClick={syncNow} className="flex items-center gap-1 text-amber-600 hover:underline">
                <RefreshCw className="w-3 h-3" /> {pendingSyncCount}
              </button>
            )}
          </div>
          <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-500 hover:bg-red-500/10 rounded-xl font-semibold">
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className={`md:hidden border-b px-4 py-3 flex items-center justify-between sticky top-0 z-30 no-print ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0"><Store className="w-4 h-4" /></div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm truncate">{storeSettings.storeName}</h1>
            <p className="text-[11px] text-slate-500 truncate">{isOnline ? 'Online' : 'Offline'} • {outlets.find((o) => o.id === activeOutletId)?.name || 'Utama'}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {outlets.length > 0 && (
            <select
              value={activeOutletId}
              onChange={(e) => setActiveOutletId(e.target.value)}
              className={`max-w-[115px] text-[11px] px-2 py-1 rounded-lg border font-semibold ${isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
            >
              {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          )}
          <button onClick={() => setTheme(isDark ? 'light' : 'dark')} className="p-2 rounded-lg text-slate-500">
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button onClick={logout} className="p-2 text-slate-500 hover:text-red-600 rounded-lg"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      <main className="flex-1 md:pl-64 pb-20 md:pb-6">
        <div className="max-w-7xl mx-auto p-4 md:p-6">{children}</div>
      </main>

      {/* Bottom Navigation Mobile */}
      <nav className={`md:hidden fixed bottom-0 inset-x-0 border-t flex justify-around items-center h-16 z-30 no-print px-1 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center flex-1 py-1.5 rounded-lg transition ${
                item.primary ? 'bg-amber-500 text-white rounded-2xl mx-1 py-2 shadow-sm' : active ? 'text-emerald-600' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5 truncate max-w-[64px]">{item.label}</span>
              {item.badge > 0 && !item.primary && <span className="absolute top-1 right-3 w-2 h-2 bg-amber-500 rounded-full" />}
            </button>
          );
        })}
      </nav>

      {toast && (
        <div className="fixed top-4 right-4 z-50 no-print max-w-sm bg-slate-900 text-white text-sm px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5">
          <span className={`w-2 h-2 rounded-full shrink-0 ${toast.type === 'info' ? 'bg-sky-400' : 'bg-emerald-400'}`} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
