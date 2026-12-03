import React, { useEffect, useState } from 'react';
import {
  CloudSun,
  TrendingUp,
  RefreshCw,
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
  Settings2,
  ChevronDown,
  ChevronUp,
  Search,
} from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import { formatDateTimeBR } from '../../lib/format';
import type {
  MarketQuote,
  QuoteParserType,
  QuoteRegionConfig,
  QuotesResponse,
  QuoteTrend,
  SyncLog,
  WeatherResponse,
} from '../../types';

interface AdminMarketWeatherTabProps {
  syncLogs: SyncLog[];
  onUpdated: () => void;
}

interface RegionSyncResultItem {
  region: string;
  name: string;
  status: string;
  updatedCount: number;
  sourceUsed: string;
  message: string;
}

export const AdminMarketWeatherTab: React.FC<AdminMarketWeatherTabProps> = ({
  syncLogs,
  onUpdated,
}) => {
  const [regions, setRegions] = useState<QuoteRegionConfig[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<string>('irece');
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [quotesUpdatedAt, setQuotesUpdatedAt] = useState<string | null>(null);
  const [weatherUpdatedAt, setWeatherUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshingWeather, setRefreshingWeather] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingOne, setSyncingOne] = useState(false);
  const [savingBatch, setSavingBatch] = useState(false);
  const [savingSource, setSavingSource] = useState(false);
  const [showSourceConfig, setShowSourceConfig] = useState(true);
  const [lastSyncReport, setLastSyncReport] = useState<RegionSyncResultItem[]>([]);
  const [cropFilter, setCropFilter] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Estado do formulário de configuração da fonte da região selecionada
  const [sourceDraft, setSourceDraft] = useState<{
    name: string;
    short_name: string;
    source_label: string;
    source_url: string;
    fallback_url: string;
    parser_type: QuoteParserType;
    fallback_parser_type: QuoteParserType;
    auto_sync_enabled: boolean;
    is_active: boolean;
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [qRes, wRes] = await Promise.all([
        apiFetch<QuotesResponse>('/api/admin/quotes'),
        apiFetch<WeatherResponse>('/api/weather'),
      ]);
      setRegions(qRes.regions || []);
      setQuotes(qRes.all || []);
      setQuotesUpdatedAt(qRes.lastUpdated);
      setWeatherUpdatedAt(wRes.lastUpdated);
    } catch {
      setFeedback({ type: 'error', text: 'Erro ao carregar dados de cotações e clima.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const reg = regions.find((r) => r.slug === selectedRegion);
    if (reg) {
      setSourceDraft({
        name: reg.name,
        short_name: reg.short_name,
        source_label: reg.source_label,
        source_url: reg.source_url,
        fallback_url: reg.fallback_url,
        parser_type: reg.parser_type,
        fallback_parser_type: reg.fallback_parser_type,
        auto_sync_enabled: Boolean(reg.auto_sync_enabled),
        is_active: Boolean(reg.is_active),
      });
    }
  }, [regions, selectedRegion]);

  const handleRefreshWeather = async () => {
    setRefreshingWeather(true);
    setFeedback(null);
    try {
      const res = await apiFetch<WeatherResponse>('/api/admin/weather/refresh', {
        method: 'POST',
      });
      setWeatherUpdatedAt(res.lastUpdated);
      setFeedback({
        type: res.error ? 'error' : 'success',
        text: res.error
          ? `Open-Meteo com falha parcial (${res.error}). Cache preservado.`
          : 'Climatologia de Irecê e Vale do São Francisco atualizada via Open-Meteo!',
      });
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Falha ao atualizar climatologia.',
      });
    } finally {
      setRefreshingWeather(false);
    }
  };

  const handleSyncQuotes = async (regionSlug?: string) => {
    if (regionSlug) setSyncingOne(true);
    else setSyncingAll(true);
    setFeedback(null);

    try {
      const res = await apiFetch<
        QuotesResponse & {
          syncResult: {
            status: string;
            message: string;
            resultsByRegion?: RegionSyncResultItem[];
          };
        }
      >('/api/admin/quotes/sync', {
        method: 'POST',
        body: JSON.stringify(regionSlug ? { region: regionSlug } : {}),
      });
      setRegions(res.regions || []);
      setQuotes(res.all || []);
      setQuotesUpdatedAt(res.lastUpdated);
      setLastSyncReport(res.syncResult.resultsByRegion || []);
      setFeedback({
        type: 'success',
        text: res.syncResult.message,
      });
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Falha ao sincronizar cotações.',
      });
    } finally {
      setSyncingAll(false);
      setSyncingOne(false);
    }
  };

  const handleSaveSourceConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceDraft) return;
    setSavingSource(true);
    setFeedback(null);
    try {
      const res = await apiFetch<QuotesResponse>(`/api/admin/quote-regions/${selectedRegion}`, {
        method: 'PUT',
        body: JSON.stringify(sourceDraft),
      });
      setRegions(res.regions || []);
      setQuotes(res.all || []);
      setFeedback({
        type: 'success',
        text: `Configurações da fonte de "${sourceDraft.name}" salvas e sincronizadas com o site!`,
      });
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar configuração da fonte.',
      });
    } finally {
      setSavingSource(false);
    }
  };

  const regionQuotes = quotes.filter((q) => q.region === selectedRegion);
  const activeRegionMeta = regions.find((r) => r.slug === selectedRegion);

  const updateField = (id: number, field: keyof MarketQuote, value: string | number) => {
    setQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, [field]: value } : q)));
  };

  const handleSaveRegionQuotes = async () => {
    setSavingBatch(true);
    setFeedback(null);
    try {
      const payload = regionQuotes.map((q) => ({
        id: q.id,
        unit: q.unit,
        min_price: Number(q.min_price) || 0,
        avg_price: Number(q.avg_price) || 0,
        max_price: Number(q.max_price) || 0,
        variation_pct: Number(q.variation_pct) || 0,
        trend: q.trend as QuoteTrend,
        notes: q.notes || '',
      }));

      const res = await apiFetch<QuotesResponse>('/api/admin/quotes/batch', {
        method: 'PUT',
        body: JSON.stringify({ region: selectedRegion, quotes: payload }),
      });
      setRegions(res.regions || []);
      setQuotes(res.all || []);
      setQuotesUpdatedAt(res.lastUpdated);
      setFeedback({
        type: 'success',
        text: `Cotações de "${activeRegionMeta?.name || selectedRegion}" salvas e refletidas no site público!`,
      });
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar cotações.',
      });
    } finally {
      setSavingBatch(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cards de Status e Ações Globais */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="ios-card rounded-[24px] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 text-[#1B7A43] font-semibold text-[14px]">
              <CloudSun className="w-5 h-5" />
              <span>Climatologia Agrícola (Open-Meteo)</span>
            </div>
            <p className="mt-3 text-[13px] text-[#6E6E73] flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Última atualização:{' '}
              <strong className="text-[#1D1D1F]">{formatDateTimeBR(weatherUpdatedAt)}</strong>
            </p>
            <p className="mt-1 text-[13px] text-[#515154]">
              26 cidades monitoradas (14 em Irecê - BA + 12 no Vale do São Francisco).
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefreshWeather}
            disabled={refreshingWeather}
            className="mt-5 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] disabled:opacity-60 text-white text-[14px] font-semibold transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshingWeather ? 'animate-spin' : ''}`} />
            <span>
              {refreshingWeather ? 'Consultando Open-Meteo...' : 'Atualizar Climatologia Agora'}
            </span>
          </button>
        </div>

        <div className="ios-card rounded-[24px] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 text-[#1B7A43] font-semibold text-[14px]">
              <TrendingUp className="w-5 h-5" />
              <span>Cotações Multi-Praça ({regions.length || 6} Regiões)</span>
            </div>
            <p className="mt-3 text-[13px] text-[#6E6E73] flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Última atualização:{' '}
              <strong className="text-[#1D1D1F]">{formatDateTimeBR(quotesUpdatedAt)}</strong>
            </p>
            <p className="mt-1 text-[13px] text-[#515154]">
              Irecê Notícias, AMA Juazeiro e CONAB/PROHORT (Salvador, Goiânia, Uberlândia e Paulo Afonso).
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSyncQuotes()}
            disabled={syncingAll}
            className="mt-5 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1D1D1F] hover:bg-black disabled:opacity-60 text-white text-[14px] font-semibold transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${syncingAll ? 'animate-spin' : ''}`} />
            <span>
              {syncingAll
                ? 'Sincronizando todas as regiões...'
                : 'Sincronizar Todas as Regiões Agora'}
            </span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 p-4 rounded-2xl border text-[14px] ${
            feedback.type === 'success'
              ? 'bg-[#EAF5EE] border-[#1B7A43]/20 text-[#146034]'
              : 'bg-[#FEF2F2] border-[#DC2626]/20 text-[#991B1B]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {lastSyncReport.length > 0 && (
        <div className="ios-card rounded-[24px] p-5 space-y-2.5">
          <h4 className="text-[14px] font-bold text-[#1D1D1F]">
            Resultado por Região (Última Sincronização)
          </h4>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {lastSyncReport.map((item) => (
              <div
                key={item.region}
                className="rounded-2xl bg-[#F5F5F7] p-3.5 border border-black/[0.05] text-[12px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#1D1D1F]">{item.name}</strong>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold uppercase text-[10px] ${
                      item.status === 'success'
                        ? 'bg-[#EAF5EE] text-[#1B7A43]'
                        : item.status === 'fallback'
                          ? 'bg-[#FFF7E6] text-[#B45309]'
                          : 'bg-black/[0.07] text-[#515154]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-[#515154]">{item.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Seletor das 6 Regiões + Configuração da Fonte + Edição das Cotações */}
      <div className="ios-card rounded-[28px] p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#1D1D1F]">
              Gerenciar Praça, Fonte e Cotações
            </h3>
            <p className="text-[13px] text-[#6E6E73]">
              Selecione qualquer uma das {regions.length || 6} regiões para configurar sua fonte ou
              ajustar preços.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSyncQuotes(selectedRegion)}
              disabled={syncingOne || loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#F5F5F7] hover:bg-black/[0.06] text-[#1D1D1F] text-[13px] font-semibold"
            >
              <RefreshCw className={`w-4 h-4 ${syncingOne ? 'animate-spin' : ''}`} />
              <span>{syncingOne ? 'Sincronizando...' : 'Sincronizar Esta Praça'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveRegionQuotes}
              disabled={savingBatch || loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] disabled:opacity-60 text-white text-[13px] font-semibold"
            >
              <Save className="w-4 h-4" />
              <span>{savingBatch ? 'Salvando...' : 'Salvar Preços da Praça'}</span>
            </button>
          </div>
        </div>

        {/* Pills das 6 regiões */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {regions.map((reg) => {
            const active = selectedRegion === reg.slug;
            return (
              <button
                key={reg.slug}
                type="button"
                onClick={() => setSelectedRegion(reg.slug)}
                className={`shrink-0 px-3.5 py-2 rounded-2xl text-[13px] font-semibold transition-all border ${
                  active
                    ? 'bg-[#1B7A43] text-white border-[#1B7A43] shadow-xs'
                    : 'bg-[#F5F5F7] text-[#515154] border-black/[0.05] hover:text-[#1D1D1F]'
                }`}
              >
                <span>{reg.name}</span>
                {reg.is_active === 0 && (
                  <span className="ml-1.5 text-[10px] opacity-80">(Oculta)</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Configuração da Fonte da Região Selecionada */}
        {sourceDraft && (
          <div className="rounded-3xl bg-[#F5F5F7] border border-black/[0.05] p-5">
            <button
              type="button"
              onClick={() => setShowSourceConfig((prev) => !prev)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2.5">
                <Settings2 className="w-4 h-4 text-[#1B7A43]" />
                <div>
                  <span className="text-[14px] font-bold text-[#1D1D1F]">
                    Configuração de Fonte &amp; Sincronização — {activeRegionMeta?.name}
                  </span>
                  {activeRegionMeta?.last_sync_at && (
                    <span className="block text-[12px] text-[#6E6E73]">
                      Último sync: {formatDateTimeBR(activeRegionMeta.last_sync_at)} ·{' '}
                      {activeRegionMeta.last_sync_message}
                    </span>
                  )}
                </div>
              </div>
              {showSourceConfig ? (
                <ChevronUp className="w-4 h-4 text-[#6E6E73]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#6E6E73]" />
              )}
            </button>

            {showSourceConfig && (
              <form onSubmit={handleSaveSourceConfig} className="mt-4 pt-4 border-t border-black/[0.06] space-y-4">
                <div className="grid md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Nome da Praça</label>
                    <input
                      type="text"
                      required
                      value={sourceDraft.name}
                      onChange={(e) => setSourceDraft({ ...sourceDraft, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-black/[0.06] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Nome Curto (Tabela)</label>
                    <input
                      type="text"
                      required
                      value={sourceDraft.short_name}
                      onChange={(e) =>
                        setSourceDraft({ ...sourceDraft, short_name: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-black/[0.06] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">
                      Rótulo da Fonte (Site Público)
                    </label>
                    <input
                      type="text"
                      required
                      value={sourceDraft.source_label}
                      onChange={(e) =>
                        setSourceDraft({ ...sourceDraft, source_label: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-black/[0.06] text-[13px]"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[12px] font-semibold mb-1">
                      URL da Fonte Primária
                    </label>
                    <input
                      type="text"
                      value={sourceDraft.source_url}
                      onChange={(e) =>
                        setSourceDraft({ ...sourceDraft, source_url: e.target.value })
                      }
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl bg-white border border-black/[0.06] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Leitor Primário</label>
                    <select
                      value={sourceDraft.parser_type}
                      onChange={(e) =>
                        setSourceDraft({
                          ...sourceDraft,
                          parser_type: e.target.value as QuoteParserType,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-black/[0.06] text-[13px]"
                    >
                      <option value="irece_noticias">Irecê Notícias (Mercado de Irecê)</option>
                      <option value="agrolink_localidade">Agrolink (Praça / Município)</option>
                      <option value="ceasajuazeiro">AMA Juazeiro (Tabela Oficial)</option>
                      <option value="prohort_ceasa">CONAB / PROHORT CEASA</option>
                      <option value="generic_html">HTML Genérico (R$)</option>
                      <option value="manual">Somente Manual (Admin)</option>
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[12px] font-semibold mb-1">
                      URL Secundária (Fallback Automático)
                    </label>
                    <input
                      type="text"
                      value={sourceDraft.fallback_url}
                      onChange={(e) =>
                        setSourceDraft({ ...sourceDraft, fallback_url: e.target.value })
                      }
                      placeholder="https://... (opcional)"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-black/[0.06] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">
                      Leitor Secundário
                    </label>
                    <select
                      value={sourceDraft.fallback_parser_type}
                      onChange={(e) =>
                        setSourceDraft({
                          ...sourceDraft,
                          fallback_parser_type: e.target.value as QuoteParserType,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-black/[0.06] text-[13px]"
                    >
                      <option value="irece_noticias">Irecê Notícias (Mercado de Irecê)</option>
                      <option value="agrolink_localidade">Agrolink (Praça / Município)</option>
                      <option value="ceasajuazeiro">AMA Juazeiro (Tabela Oficial)</option>
                      <option value="prohort_ceasa">CONAB / PROHORT CEASA</option>
                      <option value="generic_html">HTML Genérico (R$)</option>
                      <option value="manual">Sem fallback</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap items-center gap-5 text-[13px]">
                    <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={sourceDraft.auto_sync_enabled}
                        onChange={(e) =>
                          setSourceDraft({ ...sourceDraft, auto_sync_enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#1B7A43]"
                      />
                      <span>Incluir na sincronização automática</span>
                    </label>

                    <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={sourceDraft.is_active}
                        onChange={(e) =>
                          setSourceDraft({ ...sourceDraft, is_active: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#1B7A43]"
                      />
                      <span>Exibir esta praça no site público</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSource}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1D1D1F] hover:bg-black text-white text-[13px] font-semibold"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingSource ? 'Salvando...' : 'Salvar Fonte da Região'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Busca rápida e tabela das culturas da região selecionada */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-[#515154]">
            Editando <strong className="text-[#1D1D1F]">{regionQuotes.length} culturas</strong> em{' '}
            {activeRegionMeta?.name || selectedRegion}
          </span>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              placeholder="Buscar cultura na tabela..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06] text-[13px]"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 rounded-2xl bg-[#F5F5F7] animate-pulse" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-black/[0.06] text-[12px] font-semibold uppercase text-[#6E6E73]">
                  <th className="py-3 px-3">Cultura</th>
                  <th className="py-3 px-2">Unidade</th>
                  <th className="py-3 px-2">Mín (R$)</th>
                  <th className="py-3 px-2">Médio (R$)</th>
                  <th className="py-3 px-2">Máx (R$)</th>
                  <th className="py-3 px-2">Var. (%)</th>
                  <th className="py-3 px-2">Tendência</th>
                  <th className="py-3 px-2">Observação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] text-[13px]">
                {regionQuotes
                  .filter(
                    (q) =>
                      !cropFilter.trim() ||
                      q.crop_name.toLowerCase().includes(cropFilter.trim().toLowerCase())
                  )
                  .map((q) => (
                  <tr key={q.id}>
                    <td className="py-3 px-3 font-semibold text-[#1D1D1F]">{q.crop_name}</td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={q.unit}
                        onChange={(e) => updateField(q.id, 'unit', e.target.value)}
                        className="w-28 px-2.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.01"
                        value={q.min_price}
                        onChange={(e) => updateField(q.id, 'min_price', Number(e.target.value))}
                        className="w-24 px-2.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.01"
                        value={q.avg_price}
                        onChange={(e) => updateField(q.id, 'avg_price', Number(e.target.value))}
                        className="w-24 px-2.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06] font-semibold"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.01"
                        value={q.max_price}
                        onChange={(e) => updateField(q.id, 'max_price', Number(e.target.value))}
                        className="w-24 px-2.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.1"
                        value={q.variation_pct}
                        onChange={(e) =>
                          updateField(q.id, 'variation_pct', Number(e.target.value))
                        }
                        className="w-20 px-2.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={q.trend}
                        onChange={(e) => updateField(q.id, 'trend', e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06]"
                      >
                        <option value="up">Alta</option>
                        <option value="stable">Estável</option>
                        <option value="down">Queda</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={q.notes}
                        onChange={(e) => updateField(q.id, 'notes', e.target.value)}
                        className="w-56 px-2.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Histórico recente de sincronizações */}
      <div className="ios-card rounded-[24px] p-6">
        <h3 className="text-[15px] font-bold text-[#1D1D1F] mb-3">
          Histórico Recente de Atualizações
        </h3>
        {syncLogs.length === 0 ? (
          <p className="text-[13px] text-[#6E6E73]">
            Nenhuma sincronização registrada ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {syncLogs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl bg-[#F5F5F7] px-4 py-3 text-[13px]"
              >
                <div>
                  <span className="font-semibold text-[#1D1D1F] uppercase text-[11px] mr-2 px-2 py-0.5 rounded-full bg-white">
                    {log.module === 'weather' ? 'Clima' : 'Cotações'} · {log.status}
                  </span>
                  <span className="text-[#515154]">{log.message}</span>
                </div>
                <span className="text-[12px] text-[#6E6E73] shrink-0">
                  {formatDateTimeBR(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
