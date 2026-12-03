import React, { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  Scale,
  ShieldCheck,
  Search,
} from 'lucide-react';
import type { MarketQuote, QuotesResponse } from '../../types';
import { formatCurrencyBRL, formatDateTimeBR } from '../../lib/format';

interface QuotesSectionProps {
  quotes: QuotesResponse | null;
  loading: boolean;
}

type CropCategoryFilter = 'all' | 'hortalicas' | 'frutas';

const FRUIT_SLUGS = new Set([
  'mamao',
  'melao',
  'melancia',
  'manga',
  'uva',
  'maracuja',
  'banana',
  'limao',
  'goiaba',
]);

function TrendBadge({ quote }: { quote: MarketQuote }) {
  if (quote.trend === 'up') {
    const label =
      Math.abs(quote.variation_pct) > 0.05
        ? `+${Math.abs(quote.variation_pct).toFixed(1)}%`
        : 'Em alta';
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold">
        <TrendingUp className="w-3.5 h-3.5" />
        {label}
      </span>
    );
  }
  if (quote.trend === 'down') {
    const label =
      Math.abs(quote.variation_pct) > 0.05
        ? `-${Math.abs(quote.variation_pct).toFixed(1)}%`
        : 'Em baixa';
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#DC2626] text-[12px] font-semibold">
        <TrendingDown className="w-3.5 h-3.5" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/[0.05] text-[#515154] text-[12px] font-semibold">
      <Minus className="w-3.5 h-3.5" />
      Estável
    </span>
  );
}

export const QuotesSection: React.FC<QuotesSectionProps> = ({ quotes, loading }) => {
  const regions = quotes?.regions || [];
  const [selectedTab, setSelectedTab] = useState<string>('irece');
  const [categoryFilter, setCategoryFilter] = useState<CropCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (
      selectedTab !== 'compare' &&
      regions.length > 0 &&
      !regions.some((r) => r.slug === selectedTab)
    ) {
      setSelectedTab(regions[0].slug);
    }
  }, [regions, selectedTab]);

  const activeRegionMeta = regions.find((r) => r.slug === selectedTab);
  const rawList =
    selectedTab === 'compare'
      ? []
      : quotes?.byRegion?.[selectedTab] ||
        quotes?.all?.filter((q) => q.region === selectedTab) ||
        [];

  const matchesFilter = (cropSlug: string, cropName: string) => {
    const isFruit = FRUIT_SLUGS.has(cropSlug);
    if (categoryFilter === 'frutas' && !isFruit) return false;
    if (categoryFilter === 'hortalicas' && isFruit) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q && !cropName.toLowerCase().includes(q)) return false;
    return true;
  };

  const activeList = useMemo(
    () => rawList.filter((q) => matchesFilter(q.crop_slug, q.crop_name)),
    [rawList, categoryFilter, searchQuery]
  );

  const baseCrops = useMemo(() => {
    const first =
      regions.length > 0 ? quotes?.byRegion?.[regions[0].slug] || [] : quotes?.irece || [];
    return first.filter((c) => matchesFilter(c.crop_slug, c.crop_name));
  }, [regions, quotes, categoryFilter, searchQuery]);

  const totalCropsCount =
    (regions.length > 0 ? quotes?.byRegion?.[regions[0].slug]?.length : quotes?.irece?.length) ||
    20;

  const regionLatestUpdated =
    rawList.reduce<string | null>((latest, q) => {
      if (!latest || q.updated_at > latest) return q.updated_at;
      return latest;
    }, null) || quotes?.lastUpdated;

  return (
    <section id="cotacoes" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold uppercase tracking-wider">
            Mercado do Produtor
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
            Cotações agrícolas nas principais praças.
          </h2>
          <p className="mt-3 text-[16px] text-[#515154]">
            Acompanhamento de <strong>{totalCropsCount} culturas</strong> (hortaliças, bulbos,
            raízes e frutas) em {regions.length || 6} polos estratégicos do agronegócio.
          </p>
        </div>

        {/* Seletor dinâmico das 6 regiões + comparativo estilo iOS */}
        <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-2">
          <div className="inline-flex p-1 rounded-2xl bg-black/[0.05] border border-black/[0.05]">
            {regions.map((region) => {
              const active = selectedTab === region.slug;
              return (
                <button
                  key={region.slug}
                  type="button"
                  onClick={() => setSelectedTab(region.slug)}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all ${
                    active
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#515154] hover:text-[#1D1D1F]'
                  }`}
                >
                  {region.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedTab('compare')}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all ${
                selectedTab === 'compare'
                  ? 'bg-[#1B7A43] text-white shadow-xs'
                  : 'text-[#1B7A43] hover:bg-white/60'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Comparar Praças
            </button>
          </div>
        </div>

        {/* Filtros de segmento e busca */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-2xl bg-white border border-black/[0.06] self-start">
            {[
              { id: 'all', label: `Todas (${totalCropsCount})` },
              { id: 'hortalicas', label: 'Hortaliças & Raízes' },
              { id: 'frutas', label: 'Frutas' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setCategoryFilter(pill.id as CropCategoryFilter)}
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-semibold transition-all ${
                  categoryFilter === pill.id
                    ? 'bg-[#EAF5EE] text-[#1B7A43]'
                    : 'text-[#515154] hover:text-[#1D1D1F]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar cultura..."
              className="w-full pl-10 pr-4 py-2 rounded-2xl bg-white border border-black/[0.07] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
            />
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white border border-black/[0.06] text-[13px] text-[#515154]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#1B7A43]" />
              Última atualização:{' '}
              <strong className="text-[#1D1D1F]">
                {formatDateTimeBR(
                  selectedTab === 'compare' ? quotes?.lastUpdated : regionLatestUpdated
                )}
              </strong>
            </span>
            {activeRegionMeta && (
              <span className="inline-flex items-center gap-1.5 text-[12px] px-2.5 py-0.5 rounded-full bg-[#EAF5EE] text-[#1B7A43] font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Fonte: {activeRegionMeta.source_label}
              </span>
            )}
          </div>
          <span className="text-[12px] text-[#6E6E73]">
            Valores de atacado (CEASA / Mercado do Produtor)
          </span>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="ios-card rounded-[24px] p-5 h-44 animate-pulse" />
            ))}
          </div>
        ) : selectedTab === 'compare' ? (
          <div className="ios-card rounded-[28px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[880px]">
                <thead>
                  <tr className="border-b border-black/[0.06] bg-[#F9FAFB] text-[12px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                    <th className="py-4 px-5 sticky left-0 bg-[#F9FAFB] z-10">Cultura</th>
                    {regions.map((r) => (
                      <th key={r.slug} className="py-4 px-4">
                        {r.short_name}
                        <span className="block text-[10px] font-normal normal-case text-[#86868B]">
                          {r.state}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] text-[13px]">
                  {baseCrops.map((crop) => (
                    <tr key={crop.crop_slug} className="hover:bg-[#F5F5F7]/60">
                      <td className="py-4 px-5 font-semibold text-[#1D1D1F] sticky left-0 bg-white">
                        {crop.crop_name}
                      </td>
                      {regions.map((r) => {
                        const item = quotes?.byRegion?.[r.slug]?.find(
                          (q) => q.crop_slug === crop.crop_slug
                        );
                        return (
                          <td key={r.slug} className="py-4 px-4">
                            {item ? (
                              <div>
                                <span className="font-bold text-[#1D1D1F]">
                                  {formatCurrencyBRL(item.avg_price)}
                                </span>
                                <span className="block text-[11px] text-[#6E6E73]">
                                  {item.unit}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[#86868B]">---</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeList.length === 0 ? (
          <div className="ios-card rounded-[28px] p-10 text-center text-[14px] text-[#6E6E73]">
            Nenhuma cultura encontrada com o filtro selecionado.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeList.map((quote) => (
              <article
                key={quote.id}
                className="ios-card ios-card-hover rounded-[24px] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[17px] font-bold text-[#1D1D1F]">{quote.crop_name}</h3>
                      <p className="text-[12px] font-medium text-[#6E6E73]">{quote.unit}</p>
                    </div>
                    <TrendBadge quote={quote} />
                  </div>

                  <div className="mt-4">
                    <p className="text-[11px] uppercase tracking-wider text-[#6E6E73] font-semibold">
                      Preço Médio
                    </p>
                    <p className="text-3xl font-bold tracking-tight text-[#1D1D1F]">
                      {formatCurrencyBRL(quote.avg_price)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#F5F5F7] px-3.5 py-2.5 text-[12px]">
                    <div>
                      <span className="text-[#6E6E73]">Mín: </span>
                      <strong className="text-[#1D1D1F]">
                        {formatCurrencyBRL(quote.min_price)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#6E6E73]">Máx: </span>
                      <strong className="text-[#1D1D1F]">
                        {formatCurrencyBRL(quote.max_price)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-black/[0.05] text-[11px] text-[#6E6E73]">
                  {quote.notes && <p className="text-[#515154] mb-1">{quote.notes}</p>}
                  <p className="truncate">Fonte: {quote.source}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
