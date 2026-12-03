import React, { useMemo, useState } from 'react';
import { Search, ExternalLink, PackageCheck } from 'lucide-react';
import type { Supplier } from '../../types';

interface SuppliersSectionProps {
  suppliers: Supplier[];
  loading: boolean;
}

export const SuppliersSection: React.FC<SuppliersSectionProps> = ({ suppliers, loading }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(suppliers.map((s) => s.category).filter(Boolean)));
    return ['Todos', ...unique];
  }, [suppliers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchCat = selectedCategory === 'Todos' || s.category === selectedCategory;
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [suppliers, search, selectedCategory]);

  return (
    <section id="fornecedores" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold uppercase tracking-wider">
              Parceiros &amp; Marcas
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
              Fornecedores homologados pela Agricom.
            </h2>
            <p className="mt-3 text-[16px] text-[#515154]">
              Portfólio completo de empresas líderes em genética, nutrição vegetal,
              biológicos, defensivos e irrigação.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#86868B] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar marca ou segmento..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-black/[0.08] text-[14px] text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
            />
          </div>
        </div>

        {/* Pills de categorias estilo iOS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-medium transition-all ${
                  active
                    ? 'bg-[#1B7A43] text-white shadow-xs'
                    : 'bg-white text-[#515154] border border-black/[0.06] hover:bg-black/[0.03]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="ios-card rounded-[24px] p-6 h-44 animate-pulse bg-white/70"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="ios-card rounded-[28px] p-10 text-center">
            <PackageCheck className="w-10 h-10 text-[#86868B] mx-auto mb-3" />
            <h3 className="text-[17px] font-semibold text-[#1D1D1F]">
              Nenhum fornecedor encontrado
            </h3>
            <p className="mt-1 text-[14px] text-[#6E6E73]">
              Tente limpar os filtros ou buscar por outro nome de marca.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filtered.map((supplier) => {
              const initials = supplier.name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || '')
                .join('');

              return (
                <article
                  key={supplier.id}
                  className="ios-card ios-card-hover rounded-[24px] p-5 sm:p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-col items-start">
                      {supplier.logo_url ? (
                        <div className="h-20 sm:h-24 flex items-center mb-4">
                          <img
                            src={supplier.logo_url}
                            alt={`Logo ${supplier.name}`}
                            className="max-h-20 sm:max-h-24 max-w-[220px] w-auto h-auto object-contain"
                          />
                        </div>
                      ) : (
                        <div
                          className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-[16px] mb-4 shadow-xs"
                          style={{ backgroundColor: supplier.accent_color || '#1B7A43' }}
                        >
                          {initials}
                        </div>
                      )}

                      <div className="min-w-0 w-full">
                        <h3 className="text-[17px] font-bold text-[#1D1D1F] truncate">
                          {supplier.name}
                        </h3>
                        <span className="inline-block mt-0.5 text-[12px] font-medium text-[#1B7A43]">
                          {supplier.category}
                        </span>
                      </div>
                    </div>

                    {supplier.description && (
                      <p className="mt-3.5 text-[14px] leading-relaxed text-[#515154]">
                        {supplier.description}
                      </p>
                    )}
                  </div>

                  {supplier.website_url && (
                    <div className="mt-4 pt-3 border-t border-black/[0.05]">
                      <a
                        href={supplier.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B7A43] hover:underline"
                      >
                        <span>Site oficial</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
