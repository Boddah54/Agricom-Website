import React, { useMemo, useState } from 'react';
import {
  CloudSun,
  Droplets,
  Wind,
  Sun,
  Sprout,
  Clock,
  CloudRain,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Search,
} from 'lucide-react';
import type { WeatherResponse } from '../../types';
import { formatDateTimeBR, formatShortWeekday } from '../../lib/format';

interface WeatherSectionProps {
  weather: WeatherResponse | null;
  loading: boolean;
}

export const WeatherSection: React.FC<WeatherSectionProps> = ({ weather, loading }) => {
  const [group, setGroup] = useState<'irece' | 'vale_sf'>('irece');
  const [selectedCitySlug, setSelectedCitySlug] = useState<string>('irece');
  const [citySearch, setCitySearch] = useState('');

  const groups = weather?.groups || [];
  const currentGroup = groups.find((g) => g.id === group);
  const groupCities = currentGroup?.cities || [];

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return groupCities;
    return groupCities.filter((c) => c.locationName.toLowerCase().includes(q));
  }, [groupCities, citySearch]);

  const handleGroupChange = (nextGroup: 'irece' | 'vale_sf') => {
    setGroup(nextGroup);
    setCitySearch('');
    const nextCities = groups.find((g) => g.id === nextGroup)?.cities || [];
    if (nextCities[0]) {
      setSelectedCitySlug(nextCities[0].region);
    } else {
      setSelectedCitySlug(nextGroup === 'irece' ? 'irece' : 'petrolina');
    }
  };

  const data =
    weather?.byCity?.[selectedCitySlug] ||
    groupCities[0] ||
    weather?.regions[group];

  const sprayStyle =
    data?.sprayWindow.status === 'favoravel'
      ? {
          bg: 'bg-[#EAF5EE] border-[#1B7A43]/20 text-[#146034]',
          icon: CheckCircle2,
        }
      : data?.sprayWindow.status === 'atencao'
        ? {
            bg: 'bg-[#FFF7E6] border-[#D97706]/25 text-[#92400E]',
            icon: AlertTriangle,
          }
        : {
            bg: 'bg-[#FEF2F2] border-[#DC2626]/20 text-[#991B1B]',
            icon: AlertTriangle,
          };

  const SprayIcon = sprayStyle.icon;

  return (
    <section id="climatologia" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
          <div className="max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold uppercase tracking-wider">
              Climatologia Agrícola por Cidade
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
              Condições de campo município a município.
            </h2>
            <p className="mt-3 text-[16px] text-[#515154]">
              Acompanhamento individualizado para{' '}
              <strong>{weather?.totalCities || 26} cidades</strong> da região de Irecê e do Vale
              do São Francisco (ET₀, vento, umidade, chuva e janela de pulverização).
            </p>
          </div>

          {/* Nível 1: Segmented control iOS das 2 regiões */}
          <div className="inline-flex p-1 rounded-2xl bg-black/[0.05] border border-black/[0.05] self-start">
            <button
              type="button"
              onClick={() => handleGroupChange('irece')}
              className={`px-4 py-2 rounded-xl text-[14px] font-semibold transition-all ${
                group === 'irece'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#515154] hover:text-[#1D1D1F]'
              }`}
            >
              Região de Irecê ({groups.find((g) => g.id === 'irece')?.cities.length || 14})
            </button>
            <button
              type="button"
              onClick={() => handleGroupChange('vale_sf')}
              className={`px-4 py-2 rounded-xl text-[14px] font-semibold transition-all ${
                group === 'vale_sf'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#515154] hover:text-[#1D1D1F]'
              }`}
            >
              Vale do S. Francisco ({groups.find((g) => g.id === 'vale_sf')?.cities.length || 12})
            </button>
          </div>
        </div>

        {/* Nível 2: Seletor de cidades do território */}
        {!loading && groupCities.length > 0 && (
          <div className="mb-6 ios-card rounded-[24px] p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1D1D1F]">
                <MapPin className="w-4 h-4 text-[#1B7A43]" />
                <span>
                  Selecione a cidade ({currentGroup?.name}):
                </span>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  placeholder="Buscar cidade..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F5F5F7] border border-black/[0.06] text-[13px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {filteredCities.map((city) => {
                const isSelected = data?.region === city.region;
                const cityLabel = city.locationName.replace(/\s*-\s*(?:BA|PE)$/i, '');
                return (
                  <button
                    key={city.region}
                    type="button"
                    onClick={() => setSelectedCitySlug(city.region)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-[13px] font-medium transition-all border ${
                      isSelected
                        ? 'bg-[#1B7A43] text-white border-[#1B7A43] shadow-xs font-semibold'
                        : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.04] hover:bg-black/[0.05]'
                    }`}
                  >
                    <span>{cityLabel}</span>
                    <span
                      className={`text-[12px] px-1.5 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-[#1B7A43] font-semibold'
                      }`}
                    >
                      {city.current.temperature.toFixed(0)}°C
                    </span>
                  </button>
                );
              })}
              {filteredCities.length === 0 && (
                <p className="text-[13px] text-[#6E6E73]">
                  Nenhuma cidade encontrada nesta região.
                </p>
              )}
            </div>
          </div>
        )}

        {loading || !data ? (
          <div className="ios-card rounded-[32px] p-8 h-80 animate-pulse bg-white/80" />
        ) : (
          <div className="space-y-5">
            <div className="grid lg:grid-cols-12 gap-5">
              {/* Card principal atual */}
              <div className="lg:col-span-5 ios-card rounded-[28px] p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#1B7A43] mb-1">
                        {data.groupName}
                      </span>
                      <h3 className="text-2xl font-bold text-[#1D1D1F]">{data.locationName}</h3>
                      <p className="text-[13px] text-[#6E6E73]">{data.subtitle}</p>
                    </div>
                    <span className="w-11 h-11 rounded-2xl bg-[#EAF5EE] text-[#1B7A43] flex items-center justify-center shrink-0">
                      <CloudSun className="w-6 h-6" />
                    </span>
                  </div>

                  <div className="mt-6 flex items-baseline gap-4">
                    <span className="text-5xl font-bold tracking-tight text-[#1D1D1F]">
                      {data.current.temperature.toFixed(1)}°C
                    </span>
                    <div className="text-[14px] text-[#515154]">
                      <p className="font-semibold text-[#1D1D1F]">
                        {data.current.conditionLabel}
                      </p>
                      <p>
                        Sensação {data.current.apparentTemperature.toFixed(1)}°C · Mín{' '}
                        {data.today.tempMin.toFixed(0)}° / Máx {data.today.tempMax.toFixed(0)}°
                      </p>
                    </div>
                  </div>
                </div>

                {/* Janela de Pulverização */}
                <div className={`mt-6 rounded-2xl border p-4 ${sprayStyle.bg}`}>
                  <div className="flex items-center gap-2 font-semibold text-[14px]">
                    <SprayIcon className="w-4 h-4 shrink-0" />
                    <span>Pulverização: {data.sprayWindow.label}</span>
                  </div>
                  <p className="mt-1 text-[13px] opacity-90">{data.sprayWindow.reason}</p>
                </div>
              </div>

              {/* Widgets Agronômicos */}
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="ios-card rounded-[24px] p-5">
                  <div className="flex items-center gap-2 text-[#6E6E73] text-[13px] font-medium">
                    <Droplets className="w-4 h-4 text-[#0284C7]" />
                    <span>Umidade Relativa</span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-[#1D1D1F]">
                    {data.current.humidity}%
                  </p>
                  <p className="mt-1 text-[12px] text-[#6E6E73]">
                    Ideal entre 50% e 75% para aplicação
                  </p>
                </div>

                <div className="ios-card rounded-[24px] p-5">
                  <div className="flex items-center gap-2 text-[#6E6E73] text-[13px] font-medium">
                    <Wind className="w-4 h-4 text-[#1B7A43]" />
                    <span>Vento e Rajadas</span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-[#1D1D1F]">
                    {data.current.windSpeed.toFixed(1)}{' '}
                    <span className="text-[15px] font-medium text-[#6E6E73]">km/h</span>
                  </p>
                  <p className="mt-1 text-[12px] text-[#6E6E73]">
                    Rajadas de até {data.current.windGusts.toFixed(1)} km/h
                  </p>
                </div>

                <div className="ios-card rounded-[24px] p-5">
                  <div className="flex items-center gap-2 text-[#6E6E73] text-[13px] font-medium">
                    <CloudRain className="w-4 h-4 text-[#2563EB]" />
                    <span>Chuva Hoje</span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-[#1D1D1F]">
                    {data.today.precipitationSum.toFixed(1)}{' '}
                    <span className="text-[15px] font-medium text-[#6E6E73]">mm</span>
                  </p>
                  <p className="mt-1 text-[12px] text-[#6E6E73]">
                    Probabilidade máx.: {data.today.precipitationProbMax}%
                  </p>
                </div>

                <div className="ios-card rounded-[24px] p-5">
                  <div className="flex items-center gap-2 text-[#6E6E73] text-[13px] font-medium">
                    <Sprout className="w-4 h-4 text-[#1B7A43]" />
                    <span>Evapotranspiração (ET₀)</span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-[#1D1D1F]">
                    {data.today.et0.toFixed(2)}{' '}
                    <span className="text-[15px] font-medium text-[#6E6E73]">mm/dia</span>
                  </p>
                  <p className="mt-1 text-[12px] text-[#6E6E73]">
                    Base FAO para manejo da irrigação
                  </p>
                </div>

                <div className="ios-card rounded-[24px] p-5">
                  <div className="flex items-center gap-2 text-[#6E6E73] text-[13px] font-medium">
                    <Sun className="w-4 h-4 text-[#D97706]" />
                    <span>Índice UV Máximo</span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-[#1D1D1F]">
                    {data.today.uvIndexMax.toFixed(1)}
                  </p>
                  <p className="mt-1 text-[12px] text-[#6E6E73]">
                    Radiação solar prevista para hoje
                  </p>
                </div>

                <div className="ios-card rounded-[24px] p-5 flex flex-col justify-between bg-[#F9FAFB]">
                  <div className="flex items-center gap-2 text-[#6E6E73] text-[13px] font-medium">
                    <Clock className="w-4 h-4 text-[#1B7A43]" />
                    <span>Última Atualização</span>
                  </div>
                  <p className="mt-2 text-[14px] font-semibold text-[#1D1D1F]">
                    {formatDateTimeBR(data.fetchedAt)}
                  </p>
                  <p className="mt-1 text-[12px] text-[#6E6E73]">
                    Fonte: {data.source}
                    {data.stale ? ' (cache)' : ''}
                  </p>
                </div>
              </div>
            </div>

            {/* Previsão de 7 dias */}
            <div className="ios-card rounded-[28px] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h4 className="text-[16px] font-bold text-[#1D1D1F]">
                  Previsão Agrícola para os Próximos 7 Dias — {data.locationName}
                </h4>
                <span className="text-[12px] text-[#6E6E73]">
                  Temp. Mín/Máx, chuva, vento e ET₀ diária
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {data.daily.map((day, idx) => (
                  <div
                    key={day.date}
                    className={`rounded-2xl p-3.5 border ${
                      idx === 0
                        ? 'bg-[#EAF5EE]/65 border-[#1B7A43]/20'
                        : 'bg-[#F5F5F7] border-black/[0.04]'
                    }`}
                  >
                    <p className="text-[12px] font-semibold capitalize text-[#1D1D1F]">
                      {idx === 0 ? 'Hoje' : formatShortWeekday(day.date)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6E6E73] truncate">
                      {day.conditionLabel}
                    </p>
                    <p className="mt-2.5 text-[16px] font-bold text-[#1D1D1F]">
                      {day.tempMax.toFixed(0)}°{' '}
                      <span className="text-[13px] font-normal text-[#6E6E73]">
                        / {day.tempMin.toFixed(0)}°
                      </span>
                    </p>
                    <div className="mt-2 pt-2 border-t border-black/[0.06] space-y-1 text-[11px] text-[#515154]">
                      <div className="flex justify-between">
                        <span>Chuva</span>
                        <span className="font-semibold">
                          {day.precipitationSum.toFixed(1)}mm ({day.precipitationProbMax}%)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>ET₀</span>
                        <span className="font-semibold">{day.et0.toFixed(1)} mm</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
