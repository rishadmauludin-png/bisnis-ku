import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  ChefHat,
  Download,
  LogOut,
  Package,
  RefreshCw,
  Settings,
  ShoppingCart,
  Store,
  Wallet,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Layout({ activeTab, setActiveTab, children }) {
  const { user, storeSettings, isOnline, pendingSyncCount, syncNow, logout, toast } = useApp();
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

  const navItems = isAdmin
    ? [
        { id: 'pos', label: 'Kasir POS', icon: ShoppingCart },
        { id: 'inventory', label: 'Bahan Baku', icon: Package },
        { id: 'products', label: 'Produk & HPP', icon: ChefHat },
        { id: 'operations', label: 'Restock & Biaya', icon: Wallet },
        { id: 'reports', label: 'Laba Rugi', icon: BarChart3 },
        { id: 'settings', label: 'Pengaturan', icon: Settings }
      ]
    : [
        { id: 'pos', label: 'Kasir POS', icon: ShoppingCart },
        { id: 'operations', label: 'Riwayat Hari Ini', icon: Wallet }
      ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 no-print z-30">
        <div className="p-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 truncate">{storeSettings.storeName}</p>
            <p className="text-xs text-slate-500 capitalize">
              {user?.role === 'admin' ? 'Admin / Owner' : 'Kasir'}
              {user?.isDemo ? ' • Demo' : ''}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2">
          {deferredPrompt && (
            <button
              onClick={handleInstallPwa}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-3 rounded-xl transition"
            >
              <Download className="w-4 h-4" />
              Install Aplikasi (PWA)
            </button>
          )}

          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 text-xs">
            <span className="flex items-center gap-1.5 font-medium">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-amber-700">Mode Offline</span>
                </>
              )}
            </span>
            {pendingSyncCount > 0 && (
              <button
                onClick={syncNow}
                className="flex items-center gap-1 text-amber-700 hover:underline"
                title="Sinkronkan antrean offline"
              >
                <RefreshCw className="w-3 h-3" />
                {pendingSyncCount}
              </button>
            )}
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl font-medium transition"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Store className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm text-slate-900 truncate">{storeSettings.storeName}</h1>
            <p className="text-[11px] text-slate-500">
              {isOnline ? 'Online' : 'Offline Mode'} • {isAdmin ? 'Admin' : 'Kasir'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {deferredPrompt && (
            <button
              onClick={handleInstallPwa}
              className="p-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold flex items-center gap-1"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={logout}
            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-6">
        <div className="max-w-7xl mx-auto p-4 md:p-6">{children}</div>
      </main>

      {/* Bottom Navigation Mobile */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex justify-around items-center h-16 z-30 no-print px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1.5 rounded-lg transition ${
                active ? 'text-emerald-600' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5 truncate max-w-[64px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 no-print max-w-sm bg-slate-900 text-white text-sm px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 animate-fade-in">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.type === 'info' ? 'bg-sky-400' : 'bg-emerald-400'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
