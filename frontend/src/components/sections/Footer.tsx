import React from 'react';
import { Instagram, MessageCircle } from 'lucide-react';
import { AgricomLogo } from '../AgricomLogo';
import { NAV_ITEMS } from '../Navbar';
import type { SiteConfig } from '../../types';

interface FooterProps {
  siteConfig: SiteConfig | null;
}

export const Footer: React.FC<FooterProps> = ({ siteConfig }) => {
  return (
    <footer className="mt-10 border-t border-black/[0.06] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-3">
            <AgricomLogo size="lg" />
            <p className="text-[14px] text-[#515154] leading-relaxed max-w-sm">
              Agricom Produtos Agrícolas LTDA — Soluções completas para o produtor rural em
              Irecê - BA e no Vale do São Francisco.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2 text-[13px] text-[#515154]">
            <p className="font-semibold text-[#1D1D1F] text-[14px] mb-2">Unidades</p>
            {siteConfig ? (
              siteConfig.stores.map((store) => (
                <p key={store.id}>
                  <strong>{store.badge} {store.cityState.split(' - ')[0]}:</strong>{' '}
                  {store.address}, {store.cityState}
                </p>
              ))
            ) : (
              <>
                <p>
                  <strong>Matriz Irecê:</strong> Av. Santos Lopes, 883, Centro, Irecê - BA
                </p>
                <p>
                  <strong>Filial Petrolina:</strong> Av. da Integração, 10C, Palhinhas, Petrolina - PE
                </p>
              </>
            )}
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="font-semibold text-[#1D1D1F] text-[14px]">Navegação</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-[#515154]">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="hover:text-[#1B7A43] transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              {siteConfig?.whatsappLink && (
                <a
                  href={siteConfig.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold hover:bg-[#1B7A43] hover:text-white transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              )}
              <a
                href={siteConfig?.instagramUrl || 'https://www.instagram.com/'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F5F5F7] text-[#1D1D1F] text-[12px] font-semibold hover:bg-black/[0.08] transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                Instagram
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-black/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#6E6E73]">
          <p>
            © {new Date().getFullYear()} Agricom Produtos Agrícolas LTDA. Todos os direitos
            reservados.
          </p>
          <p>
            {siteConfig && siteConfig.stores.length > 0
              ? siteConfig.stores.map((s) => s.cityState).join(' · ')
              : 'Irecê - BA · Petrolina - PE'}
          </p>
        </div>
      </div>
    </footer>
  );
};
