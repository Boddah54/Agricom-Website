import React, { useState } from 'react';
import { Menu, X, MessageCircle } from 'lucide-react';
import { AgricomLogo } from './AgricomLogo';
import type { SiteConfig } from '../types';

export interface NavItem {
  id: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', label: 'Início' },
  { id: 'sobre', label: 'Sobre Nós' },
  { id: 'lojas', label: 'Lojas' },
  { id: 'fornecedores', label: 'Fornecedores' },
  { id: 'climatologia', label: 'Climatologia' },
  { id: 'cotacoes', label: 'Cotações' },
  { id: 'contato', label: 'Contato' },
];

interface NavbarProps {
  activeSection: string;
  siteConfig: SiteConfig | null;
}

export const Navbar: React.FC<NavbarProps> = ({ activeSection, siteConfig }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavigate = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40">
      <div className="ios-glass border-b border-black/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              handleNavigate('inicio');
            }}
            className="focus:outline-none"
            aria-label="Agricom Produtos Agrícolas - Início"
          >
            <AgricomLogo />
          </a>

          <nav className="hidden lg:flex items-center gap-1 bg-black/[0.035] p-1 rounded-full border border-black/[0.04]">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate(item.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-white text-[#1B7A43] shadow-sm font-semibold'
                      : 'text-[#515154] hover:text-[#1D1D1F]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {siteConfig?.whatsappLink && (
              <a
                href={siteConfig.whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1B7A43] hover:bg-[#146034] text-white text-[13px] font-semibold shadow-sm shadow-[#1B7A43]/20 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden w-10 h-10 rounded-full bg-black/[0.04] hover:bg-black/[0.08] flex items-center justify-center text-[#1D1D1F] transition-colors"
              aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden ios-glass border-b border-black/[0.08] shadow-lg">
          <div className="max-w-7xl mx-auto px-4 py-4 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate(item.id);
                  }}
                  className={`block px-4 py-2.5 rounded-2xl text-[15px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EAF5EE] text-[#1B7A43] font-semibold'
                      : 'text-[#1D1D1F] hover:bg-black/[0.04]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            {siteConfig?.whatsappLink && (
              <a
                href={siteConfig.whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex items-center justify-center gap-2 w-full px-4 py-3 rounded-2xl bg-[#1B7A43] text-white text-[15px] font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Falar no WhatsApp ({siteConfig.whatsappFormatted})</span>
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
