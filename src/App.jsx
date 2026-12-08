import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import InventoryView from './components/InventoryView';
import Layout from './components/Layout';
import LoginView from './components/LoginView';
import OperationsView from './components/OperationsView';
import PosView from './components/PosView';
import ProductsView from './components/ProductsView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';

function MainApp() {
  const { user } = useApp();
  const [activeTab, setActiveTab] = useState('pos');

  if (!user) return <LoginView />;

  const isAdmin = user.role === 'admin';
  const safeTab = !isAdmin && !['pos', 'operations'].includes(activeTab) ? 'pos' : activeTab;

  return (
    <Layout activeTab={safeTab} setActiveTab={setActiveTab}>
      {safeTab === 'pos' && <PosView />}
      {safeTab === 'inventory' && isAdmin && <InventoryView />}
      {safeTab === 'products' && isAdmin && <ProductsView />}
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
