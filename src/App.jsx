import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import CustomerAndDebtView from './components/CustomerAndDebtView';
import EMenuCustomerView from './components/EMenuCustomerView';
import FinanceNotesView from './components/FinanceNotesView';
import HomeView from './components/HomeView';
import InventoryView from './components/InventoryView';
import KitchenAndOrdersView from './components/KitchenAndOrdersView';
import Layout from './components/Layout';
import LoginView from './components/LoginView';
import OperationsView from './components/OperationsView';
import PosView from './components/PosView';
import ProductsView from './components/ProductsView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import ShiftAndVoucherView from './components/ShiftAndVoucherView';
import StaffAndOutletView from './components/StaffAndOutletView';
import TablesAndMenuView from './components/TablesAndMenuView';
import WarehouseView from './components/WarehouseView';

function MainApp() {
  const { user } = useApp();
  const [activeTab, setActiveTab] = useState('home');
  const [eMenuPreviewTable, setEMenuPreviewTable] = useState(null);
  const [preloadedOrder, setPreloadedOrder] = useState(null);

  if (typeof window !== 'undefined' && window.location.hash.startsWith('#/emenu')) {
    const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const tableInfo = { id: params.get('meja'), name: params.get('nama') || 'Meja QR' };
    return <EMenuCustomerView tableInfo={tableInfo} />;
  }

  if (eMenuPreviewTable) {
    return <EMenuCustomerView tableInfo={eMenuPreviewTable} onBackToAdmin={() => setEMenuPreviewTable(null)} />;
  }

  if (!user) return <LoginView />;

  const isAdmin = user.role === 'admin';
  const cashierAllowed = ['pos', 'tables', 'kds', 'shift-voucher', 'attendance', 'operations'];
  const safeTab = !isAdmin && !cashierAllowed.includes(activeTab) ? 'pos' : activeTab;

  const handlePayOrderInPos = (order) => {
    setPreloadedOrder(order);
    setActiveTab('pos');
  };

  return (
    <Layout activeTab={safeTab} setActiveTab={setActiveTab}>
      {safeTab === 'home' && isAdmin && <HomeView setActiveTab={setActiveTab} />}
      {safeTab === 'pos' && <PosView preloadedOrder={preloadedOrder} clearPreloadedOrder={() => setPreloadedOrder(null)} />}
      {safeTab === 'tables' && <TablesAndMenuView onOpenEMenuPreview={(tbl) => setEMenuPreviewTable(tbl)} onPayOrderInPos={handlePayOrderInPos} />}
      {safeTab === 'kds' && <KitchenAndOrdersView onPayOrderInPos={handlePayOrderInPos} />}
      {safeTab === 'inventory' && isAdmin && <InventoryView />}
      {safeTab === 'warehouse' && isAdmin && <WarehouseView />}
      {safeTab === 'products' && isAdmin && <ProductsView />}
      {safeTab === 'shift-voucher' && <ShiftAndVoucherView />}
      {safeTab === 'customers' && isAdmin && <CustomerAndDebtView />}
      {safeTab === 'finance-notes' && isAdmin && <FinanceNotesView />}
      {safeTab === 'staff-outlet' && isAdmin && <StaffAndOutletView />}
      {safeTab === 'attendance' && <StaffAndOutletView isCashierView={!isAdmin} />}
      {safeTab === 'operations' && <OperationsView />}
      {safeTab === 'reports' && isAdmin && <ReportsView />}
      {safeTab === 'settings' && isAdmin && <SettingsView />}
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}
