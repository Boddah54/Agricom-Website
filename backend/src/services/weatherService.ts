import { execute, query, queryOne } from '../db/database.js';

export type WeatherGroupId = 'irece' | 'vale_sf';

interface CityConfig {
  region: string; // slug da cidade
  group: WeatherGroupId;
  groupName: string;
  locationName: string;
  state: string;
  subtitle: string;
  latitude: number;
  longitude: number;
}

const GROUP_NAMES: Record<WeatherGroupId, string> = {
  irece: 'Região de Irecê - BA',
  vale_sf: 'Vale do São Francisco - PE/BA',
};

const CITIES: CityConfig[] = [
  // Região de Irecê - BA (14 cidades)
  {
    region: 'irece',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Irecê',
    state: 'BA',
    subtitle: 'Polo Central · Matriz Agricom',
    latitude: -11.3042,
    longitude: -41.8558,
  },
  {
    region: 'lapao',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Lapão',
    state: 'BA',
    subtitle: 'Polo de Cenoura, Cebola e Beterraba',
    latitude: -11.3828,
    longitude: -41.8322,
  },
  {
    region: 'joao_dourado',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'João Dourado',
    state: 'BA',
    subtitle: 'Capital da Cebola · Hortaliças',
    latitude: -11.3489,
    longitude: -41.6631,
  },
  {
    region: 'america_dourada',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'América Dourada',
    state: 'BA',
    subtitle: 'Horticultura Irrigada e Grãos',
    latitude: -11.4547,
    longitude: -41.4369,
  },
  {
    region: 'canarana',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Canarana',
    state: 'BA',
    subtitle: 'Hortaliças e Agricultura Regional',
    latitude: -11.6858,
    longitude: -41.7689,
  },
  {
    region: 'sao_gabriel',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'São Gabriel',
    state: 'BA',
    subtitle: 'Agricultura Familiar e Irrigada',
    latitude: -11.2292,
    longitude: -41.9114,
  },
  {
    region: 'presidente_dutra',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Presidente Dutra',
    state: 'BA',
    subtitle: 'Olericultura e Sequeiro',
    latitude: -11.2953,
    longitude: -41.9869,
  },
  {
    region: 'cafarnaum',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Cafarnaum',
    state: 'BA',
    subtitle: 'Hortaliças de Altitude',
    latitude: -11.6939,
    longitude: -41.4694,
  },
  {
    region: 'central',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Central',
    state: 'BA',
    subtitle: 'Território de Irecê',
    latitude: -11.1358,
    longitude: -42.1128,
  },
  {
    region: 'uibai',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Uibaí',
    state: 'BA',
    subtitle: 'Olericultura Regional',
    latitude: -11.3358,
    longitude: -42.1333,
  },
  {
    region: 'ibipeba',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Ibipeba',
    state: 'BA',
    subtitle: 'Polo Produtivo de Irecê',
    latitude: -11.6406,
    longitude: -42.0119,
  },
  {
    region: 'barra_do_mendes',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Barra do Mendes',
    state: 'BA',
    subtitle: 'Chapada / Território de Irecê',
    latitude: -11.8128,
    longitude: -42.0619,
  },
  {
    region: 'jussara',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Jussara',
    state: 'BA',
    subtitle: 'Território de Irecê',
    latitude: -11.0289,
    longitude: -41.9647,
  },
  {
    region: 'morro_do_chapeu',
    group: 'irece',
    groupName: GROUP_NAMES.irece,
    locationName: 'Morro do Chapéu',
    state: 'BA',
    subtitle: 'Altitude · Tomate e Hortaliças',
    latitude: -11.5469,
    longitude: -41.1561,
  },

  // Vale do São Francisco - PE/BA (12 cidades)
  {
    region: 'petrolina',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Petrolina',
    state: 'PE',
    subtitle: 'Filial Agricom · Projeto Nilo Coelho',
    latitude: -9.3891,
    longitude: -40.5027,
  },
  {
    region: 'juazeiro',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Juazeiro',
    state: 'BA',
    subtitle: 'Mercado do Produtor (AMA) · Maniçoba',
    latitude: -9.4117,
    longitude: -40.4986,
  },
  {
    region: 'casa_nova',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Casa Nova',
    state: 'BA',
    subtitle: 'Fruticultura Irrigada e Cebola',
    latitude: -9.1608,
    longitude: -40.9708,
  },
  {
    region: 'curaca',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Curaçá',
    state: 'BA',
    subtitle: 'Projeto Pedra Branca · Irrigação',
    latitude: -8.9903,
    longitude: -39.9086,
  },
  {
    region: 'sobradinho',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Sobradinho',
    state: 'BA',
    subtitle: 'Entorno do Lago · Irrigação',
    latitude: -9.4508,
    longitude: -40.8228,
  },
  {
    region: 'sento_se',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Sento Sé',
    state: 'BA',
    subtitle: 'Polo de Cebola e Hortaliças',
    latitude: -9.7458,
    longitude: -41.8847,
  },
  {
    region: 'lagoa_grande',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Lagoa Grande',
    state: 'PE',
    subtitle: 'Capital da Uva e Vinho · Frutas',
    latitude: -8.9969,
    longitude: -40.2722,
  },
  {
    region: 'santa_maria_boa_vista',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Santa Maria da Boa Vista',
    state: 'PE',
    subtitle: 'Projeto Fulgêncio · Cebola e Frutas',
    latitude: -8.8075,
    longitude: -39.8253,
  },
  {
    region: 'oroco',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Orocó',
    state: 'PE',
    subtitle: 'Projeto Brígida · Cebola e Banana',
    latitude: -8.6194,
    longitude: -39.6022,
  },
  {
    region: 'cabrobo',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Cabrobó',
    state: 'PE',
    subtitle: 'Polo Tradicional de Cebola',
    latitude: -8.5139,
    longitude: -39.3103,
  },
  {
    region: 'belem_sao_francisco',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Belém do São Francisco',
    state: 'PE',
    subtitle: 'Cebola e Fruticultura Irrigada',
    latitude: -8.7539,
    longitude: -38.9658,
  },
  {
    region: 'afranio',
    group: 'vale_sf',
    groupName: GROUP_NAMES.vale_sf,
    locationName: 'Afrânio',
    state: 'PE',
    subtitle: 'Sertão do São Francisco',
    latitude: -8.515,
    longitude: -41.0053,
  },
];

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutos

export interface SprayWindowAssessment {
  status: 'favoravel' | 'atencao' | 'desfavoravel';
  label: string;
  reason: string;
}

export interface WeatherForecastDay {
  date: string;
  weatherCode: number;
  conditionLabel: string;
  tempMax: number;
  tempMin: number;
  precipitationSum: number;
  precipitationProbMax: number;
  windSpeedMax: number;
  uvIndexMax: number;
  et0: number;
}

export interface RegionWeatherData {
  region: string;
  group: WeatherGroupId;
  groupName: string;
  locationName: string;
  state: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  source: string;
  stale: boolean;
  current: {
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    precipitation: number;
    weatherCode: number;
    conditionLabel: string;
    windSpeed: number;
    windGusts: number;
    windDirection: number;
  };
  today: {
    tempMax: number;
    tempMin: number;
    precipitationSum: number;
    precipitationProbMax: number;
    uvIndexMax: number;
    et0: number;
  };
  sprayWindow: SprayWindowAssessment;
  daily: WeatherForecastDay[];
}

interface OpenMeteoRawItem {
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_gusts_10m: number;
    wind_direction_10m: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    uv_index_max: number[];
    et0_fao_evapotranspiration: number[];
  };
}

function describeWmoCode(code: number): string {
  if (code === 0) return 'Céu limpo';
  if (code === 1) return 'Predominantemente limpo';
  if (code === 2) return 'Parcialmente nublado';
  if (code === 3) return 'Nublado';
  if (code === 45 || code === 48) return 'Neblina matinal';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Garoa leve';
  if ([61, 63, 65, 66, 67].includes(code)) return 'Chuva';
  if ([80, 81, 82].includes(code)) return 'Pancadas de chuva';
  if ([95, 96, 99].includes(code)) return 'Trovoadas';
  return 'Tempo variável';
}

function assessSprayWindow(params: {
  windSpeed: number;
  humidity: number;
  temperature: number;
  precipitation: number;
}): SprayWindowAssessment {
  const { windSpeed, humidity, temperature, precipitation } = params;

  if (precipitation > 0.2) {
    return {
      status: 'desfavoravel',
      label: 'Desfavorável (Chuva)',
      reason: 'Precipitação ativa reduz fixação e favorece lavagem da calda.',
    };
  }
  if (windSpeed > 15) {
    return {
      status: 'desfavoravel',
      label: 'Desfavorável (Vento forte)',
      reason: `Vento de ${windSpeed.toFixed(1)} km/h eleva risco de deriva.`,
    };
  }
  if (humidity < 40 || temperature > 32) {
    return {
      status: 'atencao',
      label: 'Atenção (Evaporação)',
      reason: 'Umidade baixa ou calor elevado exigem bicos adequados e adjuvantes.',
    };
  }
  if (windSpeed > 10 || humidity < 50) {
    return {
      status: 'atencao',
      label: 'Atenção moderada',
      reason: 'Prefira início da manhã ou final da tarde para melhor deposição.',
    };
  }
  return {
    status: 'favoravel',
    label: 'Janela Favorável',
    reason: 'Condições equilibradas de vento, umidade e temperatura para aplicação.',
  };
}

function mapRawToCityWeather(config: CityConfig, raw: OpenMeteoRawItem, fetchedAt: string): RegionWeatherData {
  const daily: WeatherForecastDay[] = raw.daily.time.map((date, idx) => ({
    date,
    weatherCode: raw.daily.weather_code[idx] ?? 0,
    conditionLabel: describeWmoCode(raw.daily.weather_code[idx] ?? 0),
    tempMax: Number((raw.daily.temperature_2m_max[idx] ?? 0).toFixed(1)),
    tempMin: Number((raw.daily.temperature_2m_min[idx] ?? 0).toFixed(1)),
    precipitationSum: Number((raw.daily.precipitation_sum[idx] ?? 0).toFixed(1)),
    precipitationProbMax: Math.round(raw.daily.precipitation_probability_max[idx] ?? 0),
    windSpeedMax: Number((raw.daily.wind_speed_10m_max[idx] ?? 0).toFixed(1)),
    uvIndexMax: Number((raw.daily.uv_index_max[idx] ?? 0).toFixed(1)),
    et0: Number((raw.daily.et0_fao_evapotranspiration[idx] ?? 0).toFixed(2)),
  }));

  const today = daily[0] || {
    tempMax: raw.current.temperature_2m,
    tempMin: raw.current.temperature_2m,
    precipitationSum: raw.current.precipitation,
    precipitationProbMax: 0,
    uvIndexMax: 0,
    et0: 0,
  };

  return {
    region: config.region,
    group: config.group,
    groupName: config.groupName,
    locationName: `${config.locationName} - ${config.state}`,
    state: config.state,
    subtitle: config.subtitle,
    latitude: config.latitude,
    longitude: config.longitude,
    fetchedAt,
    source: 'Open-Meteo API',
    stale: false,
    current: {
      temperature: Number(raw.current.temperature_2m.toFixed(1)),
      apparentTemperature: Number(raw.current.apparent_temperature.toFixed(1)),
      humidity: Math.round(raw.current.relative_humidity_2m),
      precipitation: Number(raw.current.precipitation.toFixed(1)),
      weatherCode: raw.current.weather_code,
      conditionLabel: describeWmoCode(raw.current.weather_code),
      windSpeed: Number(raw.current.wind_speed_10m.toFixed(1)),
      windGusts: Number(raw.current.wind_gusts_10m.toFixed(1)),
      windDirection: Math.round(raw.current.wind_direction_10m),
    },
    today: {
      tempMax: today.tempMax,
      tempMin: today.tempMin,
      precipitationSum: today.precipitationSum,
      precipitationProbMax: today.precipitationProbMax,
      uvIndexMax: today.uvIndexMax,
      et0: today.et0,
    },
    sprayWindow: assessSprayWindow({
      windSpeed: raw.current.wind_speed_10m,
      humidity: raw.current.relative_humidity_2m,
      temperature: raw.current.temperature_2m,
      precipitation: raw.current.precipitation,
    }),
    daily,
  };
}

async function persistWeatherBatch(items: RegionWeatherData[]): Promise<void> {
  await Promise.all(
    items.map((payload) =>
      execute(
        `INSERT INTO weather_cache (region, location_name, latitude, longitude, payload_json, source, fetched_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (region) DO UPDATE SET
           location_name = EXCLUDED.location_name,
           latitude = EXCLUDED.latitude,
           longitude = EXCLUDED.longitude,
           payload_json = EXCLUDED.payload_json,
           source = EXCLUDED.source,
           fetched_at = EXCLUDED.fetched_at`,
        [
          payload.region,
          payload.locationName,
          payload.latitude,
          payload.longitude,
          JSON.stringify(payload),
          'Open-Meteo API',
          payload.fetchedAt,
        ]
      )
    )
  );
}

async function fetchOpenMeteoBatch(cities: CityConfig[]): Promise<RegionWeatherData[]> {
  if (cities.length === 0) return [];
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', cities.map((c) => c.latitude).join(','));
  url.searchParams.set('longitude', cities.map((c) => c.longitude).join(','));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max,et0_fao_evapotranspiration'
  );
  url.searchParams.set('timezone', 'America/Bahia');
  url.searchParams.set('forecast_days', '7');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 11_000);
  try {
    const response = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Open-Meteo respondeu com HTTP ${response.status}`);
    }
    const json = (await response.json()) as OpenMeteoRawItem | OpenMeteoRawItem[];
    const items = Array.isArray(json) ? json : [json];
    const fetchedAt = new Date().toISOString();

    return cities.map((city, idx) => {
      const raw = items[idx];
      if (!raw || !raw.current || !raw.daily) {
        throw new Error(`Resposta incompleta para ${city.locationName}`);
      }
      return mapRawToCityWeather(city, raw, fetchedAt);
    });
  } finally {
    clearTimeout(timeout);
  }
}

function buildFallbackWeather(config: CityConfig): RegionWeatherData {
  const now = new Date();
  const baseTemp = config.group === 'irece' ? 27.5 : 31.2;
  const daily: WeatherForecastDay[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() + i * 86_400_000);
    return {
      date: d.toISOString().slice(0, 10),
      weatherCode: 1,
      conditionLabel: 'Predominantemente limpo',
      tempMax: Number((baseTemp + 4.5).toFixed(1)),
      tempMin: Number((baseTemp - 8.5).toFixed(1)),
      precipitationSum: 0,
      precipitationProbMax: 10,
      windSpeedMax: 14.0,
      uvIndexMax: 9.2,
      et0: config.group === 'irece' ? 4.8 : 5.6,
    };
  });

  return {
    region: config.region,
    group: config.group,
    groupName: config.groupName,
    locationName: `${config.locationName} - ${config.state}`,
    state: config.state,
    subtitle: config.subtitle,
    latitude: config.latitude,
    longitude: config.longitude,
    fetchedAt: now.toISOString(),
    source: 'Cache local (aguardando conexão Open-Meteo)',
    stale: true,
    current: {
      temperature: baseTemp,
      apparentTemperature: baseTemp + 1,
      humidity: 54,
      precipitation: 0,
      weatherCode: 1,
      conditionLabel: 'Predominantemente limpo',
      windSpeed: 10.5,
      windGusts: 16.0,
      windDirection: 110,
    },
    today: {
      tempMax: daily[0].tempMax,
      tempMin: daily[0].tempMin,
      precipitationSum: 0,
      precipitationProbMax: 10,
      uvIndexMax: 9.2,
      et0: daily[0].et0,
    },
    sprayWindow: assessSprayWindow({
      windSpeed: 10.5,
      humidity: 54,
      temperature: baseTemp,
      precipitation: 0,
    }),
    daily,
  };
}

export async function getWeatherForAllRegions(forceRefresh = false): Promise<{
  cities: RegionWeatherData[];
  groups: Array<{
    id: WeatherGroupId;
    name: string;
    cities: RegionWeatherData[];
  }>;
  byCity: Record<string, RegionWeatherData>;
  regions: {
    irece: RegionWeatherData;
    vale_sf: RegionWeatherData;
  };
  totalCities: number;
  lastUpdated: string;
  fromLiveFetch: boolean;
  error?: string;
}> {
  const byCity: Record<string, RegionWeatherData> = {};
  const staleOrMissing: CityConfig[] = [];

  const cachedRows = await query<{
    region: string;
    payload_json: string;
    fetched_at: string;
  }>('SELECT region, payload_json, fetched_at FROM weather_cache');
  const cachedByRegion = new Map(cachedRows.map((r) => [r.region, r]));

  for (const city of CITIES) {
    const cachedRow = cachedByRegion.get(city.region);

    const parsedCached = cachedRow
      ? (JSON.parse(cachedRow.payload_json) as RegionWeatherData)
      : null;

    // Garante que caches antigos (de antes da separação por cidades) sejam atualizados com group/state
    const hasNewFields = Boolean(parsedCached && parsedCached.group && parsedCached.state);
    const isFresh =
      cachedRow &&
      hasNewFields &&
      Date.now() - new Date(cachedRow.fetched_at).getTime() < CACHE_TTL_MS;

    if (!forceRefresh && isFresh && parsedCached) {
      byCity[city.region] = parsedCached;
    } else {
      staleOrMissing.push(city);
    }
  }

  let fromLiveFetch = false;
  let lastError: string | undefined;

  if (staleOrMissing.length > 0) {
    // Busca em lotes por grupo (máx 14 por lote)
    const batches: CityConfig[][] = [
      staleOrMissing.filter((c) => c.group === 'irece'),
      staleOrMissing.filter((c) => c.group === 'vale_sf'),
    ].filter((b) => b.length > 0);

    for (const batch of batches) {
      try {
        const fetched = await fetchOpenMeteoBatch(batch);
        await persistWeatherBatch(fetched);
        for (const item of fetched) {
          byCity[item.region] = item;
        }
        fromLiveFetch = true;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Falha ao consultar Open-Meteo';
        for (const city of batch) {
          const cachedRow = cachedByRegion.get(city.region);
          if (cachedRow) {
            const parsed = JSON.parse(cachedRow.payload_json) as RegionWeatherData;
            parsed.group = city.group;
            parsed.groupName = city.groupName;
            parsed.state = city.state;
            parsed.locationName = `${city.locationName} - ${city.state}`;
            parsed.stale = true;
            byCity[city.region] = parsed;
          } else {
            byCity[city.region] = buildFallbackWeather(city);
          }
        }
      }
    }
  }

  const orderedCities = CITIES.map((c) => byCity[c.region]);
  const ireceCities = orderedCities.filter((c) => c.group === 'irece');
  const valeCities = orderedCities.filter((c) => c.group === 'vale_sf');

  const timestamps = orderedCities.map((c) => c.fetchedAt).sort();
  const lastUpdated = timestamps[timestamps.length - 1] || new Date().toISOString();

  if (forceRefresh) {
    await execute(
      'INSERT INTO sync_logs (module, status, source, message, updated_count, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [
        'weather',
        lastError ? 'fallback' : 'success',
        'Open-Meteo API',
        lastError
          ? `Falha parcial ao atualizar Open-Meteo: ${lastError}`
          : `Climatologia atualizada via Open-Meteo para todas as ${orderedCities.length} cidades (14 de Irecê + 12 do Vale do São Francisco).`,
        lastError ? 0 : orderedCities.length,
        new Date().toISOString(),
      ]
    );
  }

  return {
    cities: orderedCities,
    groups: [
      { id: 'irece', name: GROUP_NAMES.irece, cities: ireceCities },
      { id: 'vale_sf', name: GROUP_NAMES.vale_sf, cities: valeCities },
    ],
    byCity,
    regions: {
      irece: byCity.irece,
      vale_sf: byCity.petrolina || byCity.juazeiro || valeCities[0],
    },
    totalCities: orderedCities.length,
    lastUpdated,
    fromLiveFetch,
    error: lastError,
  };
}

export async function getWeatherLastUpdated(): Promise<string | null> {
  const row = await queryOne<{ latest: string | null }>(
    'SELECT MAX(fetched_at) AS latest FROM weather_cache'
  );
  return row?.latest || null;
}
