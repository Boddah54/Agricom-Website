import React, { useEffect, useState } from 'react';
import {
  CloudSun,
  Package,
  MessageSquare,
  Megaphone,
  Settings,
  LogOut,
  ExternalLink,
  Building2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch, ApiError } from '../../lib/api';
import { AgricomLogo } from '../../components/AgricomLogo';
import { AdminMarketWeatherTab } from './AdminMarketWeatherTab';
import { AdminSuppliersTab } from './AdminSuppliersTab';
import { AdminStoresTab } from './AdminStoresTab';
import { AdminContactsTab } from './AdminContactsTab';
import { AdminPopupsTab } from './AdminPopupsTab';
import { AdminSettingsTab } from './AdminSettingsTab';
import type { SyncLog } from '../../types';

interface AdminDashboardProps {
  user: { id: number; username: string };
  onLogout: () => void;
}

type AdminTab = 'market_weather' | 'suppliers' | 'stores' | 'contacts' | 'popups' | 'settings';

interface OverviewResponse {
  counts: {
    suppliers: number;
    quotes: number;
    activePopups: number;
    newContacts: number;
    totalContacts: number;
    stores?: number;
  };
  timestamps: {
    quotesLastUpdated: string | null;
    weatherLastUpdated: string | null;
  };
  syncLogs: SyncLog[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('market_weather');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);

  const loadOverview = async () => {
    try {
      const res = await apiFetch<OverviewResponse>('/api/admin/overview');
      setOverview(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
      }
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleLogoutClick = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    onLogout();
  };

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'market_weather', label: 'Clima & Cotações', icon: CloudSun },
    {
      id: 'suppliers',
      label: 'Fornecedores',
      icon: Package,
      badge: overview?.counts.suppliers,
    },
    {
      id: 'stores',
      label: 'Lojas / Unidades',
      icon: Building2,
      badge: overview?.counts.stores,
    },
    {
      id: 'contacts',
      label: 'Solicitações',
      icon: MessageSquare,
      badge: overview?.counts.newContacts,
    },
    {
      id: 'popups',
      label: 'Anúncios Popup',
      icon: Megaphone,
      badge: overview?.counts.activePopups,
    },
    { id: 'settings', label: 'Personalização', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 ios-glass border-b border-black/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AgricomLogo />
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[11px] font-semibold">
              Painel Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-[13px] text-[#6E6E73]">
              Logado como <strong className="text-[#1D1D1F]">{user.username}</strong>
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-black/[0.08] text-[13px] font-semibold text-[#1D1D1F] hover:bg-black/[0.03]"
            >
              <span>Ver Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogoutClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] text-[13px] font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Resumo rápido */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ios-card rounded-[22px] p-4 sm:p-5">
            <p className="text-[12px] text-[#6E6E73] font-medium">Fornecedores</p>
            <p className="mt-1 text-2xl font-bold text-[#1D1D1F]">
              {overview?.counts.suppliers ?? '--'}
            </p>
          </div>
          <div className="ios-card rounded-[22px] p-4 sm:p-5">
            <p className="text-[12px] text-[#6E6E73] font-medium">Cotações Monitoradas</p>
            <p className="mt-1 text-2xl font-bold text-[#1D1D1F]">
              {overview?.counts.quotes ?? '--'}
            </p>
          </div>
          <div className="ios-card rounded-[22px] p-4 sm:p-5">
            <p className="text-[12px] text-[#6E6E73] font-medium">Novos Contatos</p>
            <p className="mt-1 text-2xl font-bold text-[#1B7A43]">
              {overview?.counts.newContacts ?? '--'}
            </p>
          </div>
          <div className="ios-card rounded-[22px] p-4 sm:p-5">
            <p className="text-[12px] text-[#6E6E73] font-medium">Popups Ativos</p>
            <p className="mt-1 text-2xl font-bold text-[#1D1D1F]">
              {overview?.counts.activePopups ?? '--'}
            </p>
          </div>
        </div>

        {/* Navegação de abas estilo iOS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-[14px] font-semibold transition-all ${
                  isActive
                    ? 'bg-[#1B7A43] text-white shadow-sm shadow-[#1B7A43]/20'
                    : 'bg-white text-[#515154] border border-black/[0.06] hover:text-[#1D1D1F]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F5F5F7] text-[#1D1D1F]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Conteúdo da aba */}
        <div>
          {activeTab === 'market_weather' && (
            <AdminMarketWeatherTab
              syncLogs={overview?.syncLogs || []}
              onUpdated={loadOverview}
            />
          )}
          {activeTab === 'suppliers' && <AdminSuppliersTab onUpdated={loadOverview} />}
          {activeTab === 'stores' && <AdminStoresTab onUpdated={loadOverview} />}
          {activeTab === 'contacts' && <AdminContactsTab onUpdated={loadOverview} />}
          {activeTab === 'popups' && <AdminPopupsTab onUpdated={loadOverview} />}
          {activeTab === 'settings' && <AdminSettingsTab />}
        </div>
      </main>
    </div>
  );
};
