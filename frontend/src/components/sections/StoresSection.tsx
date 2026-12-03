import React from 'react';
import { MapPin, Clock, Navigation, MessageCircle, Building2 } from 'lucide-react';
import type { SiteConfig } from '../../types';
import { buildWhatsAppUrl } from '../../lib/format';

interface StoresSectionProps {
  siteConfig: SiteConfig | null;
}

export const StoresSection: React.FC<StoresSectionProps> = ({ siteConfig }) => {
  const stores = siteConfig?.stores || [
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
            Visite nossa matriz em Irecê ou nossa filial em Petrolina para atendimento
            presencial, retirada de insumos e consultoria agronômica.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {stores.map((store) => {
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              store.mapsQuery
            )}`;
            const unitWhatsappUrl = siteConfig?.whatsappNumber
              ? buildWhatsAppUrl(
                  siteConfig.whatsappNumber,
                  `Olá! Gostaria de falar com a unidade ${store.name} (${store.cityState}).`
                )
              : siteConfig?.whatsappLink || '#';

            return (
              <article
                key={store.id}
                className="ios-card ios-card-hover rounded-[28px] p-6 sm:p-8 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold ${
                        store.id === 'irece'
                          ? 'bg-[#EAF5EE] text-[#1B7A43]'
                          : 'bg-[#EEF4FF] text-[#1D4ED8]'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      {store.badge}
                    </span>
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

                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-[#1B7A43] mt-0.5 shrink-0" />
                      <p>{store.hours}</p>
                    </div>

                    <div className="rounded-2xl bg-[#F5F5F7] px-4 py-3 text-[13px] text-[#515154]">
                      <strong className="text-[#1D1D1F]">Área de cobertura: </strong>
                      {store.coverage}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-black/[0.06] flex flex-wrap gap-3">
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
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
