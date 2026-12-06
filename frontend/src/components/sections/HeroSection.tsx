import React from 'react';
import {
  ArrowRight,
  CloudSun,
  TrendingUp,
  MapPin,
  Sprout,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import type { QuotesResponse, SiteConfig, WeatherResponse } from '../../types';
import { formatCurrencyBRL } from '../../lib/format';

interface HeroSectionProps {
  siteConfig: SiteConfig | null;
  weather: WeatherResponse | null;
  quotes: QuotesResponse | null;
  suppliersCount: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  siteConfig,
  weather,
  quotes,
  suppliersCount,
}) => {
  const ireceTemp = weather?.regions.irece.current.temperature;
  const valeTemp = weather?.regions.vale_sf.current.temperature;
  const topQuoteIrece = quotes?.irece?.[0];
  const topQuoteVale = quotes?.vale_sf?.[0];

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="inicio"
      className="relative pt-28 pb-16 sm:pt-32 sm:pb-20 overflow-hidden"
    >
      {/* Brilho sutil de fundo estilo Apple Light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-gradient-to-b from-[#1B7A43]/[0.09] via-[#34C759]/[0.05] to-transparent blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-black/[0.06] shadow-xs text-[13px] font-medium text-[#1B7A43] mb-5">
              <MapPin className="w-3.5 h-3.5" />
              <span>Irecê - BA &amp; Vale do São Francisco (Petrolina - PE)</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] text-[#1D1D1F] leading-[1.08]">
              Tecnologia e insumos para quem produz no{' '}
              <span className="text-[#1B7A43]">semiárido forte.</span>
            </h1>

            <p className="mt-5 text-[17px] sm:text-[18px] leading-relaxed text-[#515154] max-w-2xl">
              A <strong>Agricom Produtos Agrícolas LTDA</strong> conecta produtores de{' '}
              <strong>Irecê</strong> e do <strong>Vale do São Francisco</strong> às marcas
              líderes em sementes, nutrição, controle biológico e irrigação de precisão.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {siteConfig?.whatsappLink && (
                <a
                  href={siteConfig.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#1B7A43] hover:bg-[#146034] text-white text-[15px] font-semibold shadow-sm shadow-[#1B7A43]/25 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Falar com Consultor</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => scrollTo('cotacoes')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white hover:bg-black/[0.02] border border-black/[0.08] text-[#1D1D1F] text-[15px] font-semibold shadow-xs transition-all"
              >
                <TrendingUp className="w-4 h-4 text-[#1B7A43]" />
                <span>Cotações do Mercado</span>
              </button>

              <button
                type="button"
                onClick={() => scrollTo('climatologia')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/70 hover:bg-white border border-black/[0.06] text-[#515154] hover:text-[#1D1D1F] text-[15px] font-medium transition-all"
              >
                <CloudSun className="w-4 h-4 text-[#1B7A43]" />
                <span>Clima no Campo</span>
              </button>
            </div>

            <div className="mt-9 grid grid-cols-3 gap-4 pt-7 border-t border-black/[0.06] max-w-xl">
              <div>
                <p className="text-2xl font-bold text-[#1D1D1F]">
                  {siteConfig?.stores?.length || 2}{' '}
                  {(siteConfig?.stores?.length || 2) === 1 ? 'Unidade' : 'Unidades'}
                </p>
                <p className="text-[13px] text-[#6E6E73]">Matriz e filiais</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#1D1D1F]">{suppliersCount || 15}+ Marcas</p>
                <p className="text-[13px] text-[#6E6E73]">Parceiros homologados</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#1D1D1F]">
                  {quotes?.regions?.length || 6} Praças
                </p>
                <p className="text-[13px] text-[#6E6E73]">
                  {quotes?.irece?.length || 20} culturas monitoradas
                </p>
              </div>
            </div>
          </div>

          {/* Widgets estilo iOS */}
          <div className="lg:col-span-5 space-y-4">
            <div className="ios-card rounded-[28px] p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#EAF5EE] text-[#1B7A43] flex items-center justify-center">
                    <CloudSun className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#1D1D1F]">
                      Pulso Climático Regional
                    </h2>
                    <p className="text-[12px] text-[#6E6E73]">
                      {weather?.totalCities || 26} cidades via Open-Meteo
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => scrollTo('climatologia')}
                  className="text-[12px] font-semibold text-[#1B7A43] hover:underline inline-flex items-center gap-1"
                >
                  Detalhes <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F5F5F7] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                    Irecê - BA
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[#1D1D1F]">
                    {ireceTemp !== undefined ? `${ireceTemp.toFixed(1)}°C` : '--°C'}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#515154] truncate">
                    {weather?.regions.irece.current.conditionLabel || 'Carregando...'}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F5F5F7] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                    Vale do S. Francisco
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[#1D1D1F]">
                    {valeTemp !== undefined ? `${valeTemp.toFixed(1)}°C` : '--°C'}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#515154] truncate">
                    {weather?.regions.vale_sf.current.conditionLabel || 'Carregando...'}
                  </p>
                </div>
              </div>
            </div>

            <div className="ios-card rounded-[28px] p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#EAF5EE] text-[#1B7A43] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#1D1D1F]">
                      Mercado do Produtor
                    </h2>
                    <p className="text-[12px] text-[#6E6E73]">Referência nas duas praças</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => scrollTo('cotacoes')}
                  className="text-[12px] font-semibold text-[#1B7A43] hover:underline inline-flex items-center gap-1"
                >
                  Ver todas <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-2xl bg-[#F5F5F7] px-4 py-3">
                  <div>
                    <p className="text-[13px] font-semibold text-[#1D1D1F]">
                      {topQuoteIrece ? `${topQuoteIrece.crop_name} · Irecê` : 'Praça Irecê'}
                    </p>
                    <p className="text-[12px] text-[#6E6E73]">
                      {topQuoteIrece?.unit || 'Saca 20 kg'}
                    </p>
                  </div>
                  <span className="text-[15px] font-bold text-[#1B7A43]">
                    {topQuoteIrece ? formatCurrencyBRL(topQuoteIrece.avg_price) : '---'}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#F5F5F7] px-4 py-3">
                  <div>
                    <p className="text-[13px] font-semibold text-[#1D1D1F]">
                      {topQuoteVale
                        ? `${topQuoteVale.crop_name} · Vale do S. Francisco`
                        : 'Praça Vale do São Francisco'}
                    </p>
                    <p className="text-[12px] text-[#6E6E73]">
                      {topQuoteVale?.unit || 'Saca 20 kg'}
                    </p>
                  </div>
                  <span className="text-[15px] font-bold text-[#1B7A43]">
                    {topQuoteVale ? formatCurrencyBRL(topQuoteVale.avg_price) : '---'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/80 border border-black/[0.06] text-[13px] text-[#515154]">
              <ShieldCheck className="w-4 h-4 text-[#1B7A43] shrink-0" />
              <span>
                Assistência agronômica de campo integrada ao portfólio completo da Agricom.
              </span>
              <Sprout className="w-4 h-4 text-[#1B7A43] shrink-0 ml-auto" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
