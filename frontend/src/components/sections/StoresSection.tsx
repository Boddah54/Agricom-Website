import React from 'react';
import { MapPin, Clock, Navigation, MessageCircle, Building2 } from 'lucide-react';
import type { SiteConfig, StoreInfo } from '../../types';
import { buildWhatsAppUrl } from '../../lib/format';

interface StoresSectionProps {
  siteConfig: SiteConfig | null;
}

const DEFAULT_STORES: StoreInfo[] = [
  {
    id: 'irece',
    badge: 'Matriz',
    name: 'Agricom Irecê',
    address: 'Av. Santos Lopes, 883, Centro',
    cityState: 'Irecê - BA',
    coverage: 'Território de Irecê, Lapão, João Dourado, América Dourada e região',
    hours: 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00',
    mapsQuery: 'Av. Santos Lopes, 883, Centro, Irecê - BA',
  },
  {
    id: 'petrolina',
    badge: 'Filial',
    name: 'Agricom Petrolina / Vale do São Francisco',
    address: 'Av. da Integração, 10C, Palhinhas',
    cityState: 'Petrolina - PE',
    coverage: 'Petrolina, Juazeiro, Projeto Senador Nilo Coelho, Maniçoba e Curaçá',
    hours: 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00',
    mapsQuery: 'Av. da Integração, 10C, Palhinhas, Petrolina - PE',
  },
];

export const StoresSection: React.FC<StoresSectionProps> = ({ siteConfig }) => {
  const stores: StoreInfo[] =
    siteConfig?.stores && siteConfig.stores.length > 0
      ? siteConfig.stores
      : siteConfig
        ? []
        : DEFAULT_STORES;

  if (stores.length === 0) {
    return <section id="lojas" className="py-2" aria-hidden="true" />;
  }

  const gridClass =
    stores.length >= 3
      ? 'grid md:grid-cols-2 lg:grid-cols-3 gap-6'
      : stores.length === 1
        ? 'grid max-w-2xl gap-6'
        : 'grid md:grid-cols-2 gap-6';

  return (
    <section id="lojas" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold uppercase tracking-wider">
            Nossas Lojas
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
            Estrutura física próxima da sua lavoura.
          </h2>
          <p className="mt-3 text-[16px] text-[#515154]">
            Visite nossa matriz e filiais para atendimento presencial, retirada de insumos e
            consultoria agronômica.
          </p>
        </div>

        <div className={gridClass}>
          {stores.map((store) => {
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              store.mapsQuery || `${store.address}, ${store.cityState}`
            )}`;
            const whatsappNumber = store.whatsappNumber || siteConfig?.whatsappNumber || '';
            const unitWhatsappUrl = whatsappNumber
              ? buildWhatsAppUrl(
                  whatsappNumber,
                  `Olá! Gostaria de falar com a unidade ${store.name} (${store.cityState}).`
                )
              : siteConfig?.whatsappLink || '#';
            const isMatriz = store.badge.toLowerCase().includes('matriz');
            const badgeClass = isMatriz
              ? 'bg-[#EAF5EE] text-[#1B7A43]'
              : 'bg-[#EEF4FF] text-[#1D4ED8]';

            return (
              <article
                key={store.id}
                className="ios-card ios-card-hover rounded-[28px] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {store.imageUrl && (
                    <div className="relative h-52 sm:h-56 overflow-hidden bg-[#F5F5F7]">
                      <img
                        src={store.imageUrl}
                        alt={`Fachada da unidade ${store.name}`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold backdrop-blur-md bg-white/90 ${
                          isMatriz ? 'text-[#1B7A43]' : 'text-[#1D4ED8]'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        {store.badge}
                      </span>
                    </div>
                  )}

                  <div className="p-6 sm:p-8">
                    <div className="flex items-center justify-between gap-3">
                      {!store.imageUrl ? (
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold ${badgeClass}`}
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          {store.badge}
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="text-[13px] font-medium text-[#6E6E73]">
                        {store.cityState}
                      </span>
                    </div>

                    <h3 className="mt-4 text-2xl font-bold tracking-tight text-[#1D1D1F]">
                      {store.name}
                    </h3>

                    <div className="mt-5 space-y-3 text-[14px] text-[#515154]">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-[#1B7A43] mt-0.5 shrink-0" />
                        <div>
                          <p className="font-semibold text-[#1D1D1F]">{store.address}</p>
                          <p className="text-[#6E6E73]">{store.cityState}</p>
                        </div>
                      </div>

                      {store.hours && (
                        <div className="flex items-start gap-3">
                          <Clock className="w-4 h-4 text-[#1B7A43] mt-0.5 shrink-0" />
                          <p>{store.hours}</p>
                        </div>
                      )}

                      {store.coverage && (
                        <div className="rounded-2xl bg-[#F5F5F7] px-4 py-3 text-[13px] text-[#515154]">
                          <strong className="text-[#1D1D1F]">Área de cobertura: </strong>
                          {store.coverage}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-6 sm:px-8 pb-6 sm:pb-8">
                  <div className="pt-5 border-t border-black/[0.06] flex flex-wrap gap-3">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F5F5F7] hover:bg-black/[0.06] text-[#1D1D1F] text-[14px] font-semibold transition-colors"
                    >
                      <Navigation className="w-4 h-4 text-[#1B7A43]" />
                      <span>Como chegar</span>
                    </a>

                    <a
                      href={unitWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[14px] font-semibold transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Falar com esta loja</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
