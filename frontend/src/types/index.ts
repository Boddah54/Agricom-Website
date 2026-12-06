export interface StoreInfo {
  id: number | string;
  badge: string;
  name: string;
  address: string;
  cityState: string;
  coverage: string;
  hours: string;
  mapsQuery: string;
  whatsappNumber?: string;
  imageUrl?: string;
  displayOrder?: number;
}

export interface AdminStore {
  id: number;
  badge: string;
  name: string;
  address: string;
  city_state: string;
  coverage: string;
  hours: string;
  maps_query: string;
  whatsapp_number: string;
  image_url: string;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface SiteConfig {
  companyName: string;
  whatsappNumber: string;
  whatsappFormatted: string;
  whatsappDefaultMessage: string;
  whatsappLink: string;
  instagramUrl: string;
  instagramHandle: string;
  commercialEmail: string;
  storeHoursIrece: string;
  storeHoursPetrolina: string;
  stores: StoreInfo[];
}

export interface Supplier {
  id: number;
  name: string;
  category: string;
  description: string;
  website_url: string;
  logo_url: string;
  accent_color: string;
  display_order: number;
}

export type QuoteRegion = string;
export type QuoteParserType =
  | 'ceasajuazeiro'
  | 'prohort_ceasa'
  | 'irece_noticias'
  | 'agrolink_localidade'
  | 'generic_html'
  | 'manual';
export type QuoteTrend = 'up' | 'down' | 'stable';

export interface QuoteRegionConfig {
  slug: string;
  name: string;
  short_name: string;
  state: string;
  source_label: string;
  source_url: string;
  fallback_url: string;
  parser_type: QuoteParserType;
  fallback_parser_type: QuoteParserType;
  auto_sync_enabled: number;
  is_active: number;
  display_order: number;
  last_sync_at: string | null;
  last_sync_status: string | null;
  last_sync_message: string | null;
  updated_at: string;
}

export interface MarketQuote {
  id: number;
  region: QuoteRegion;
  crop_slug: string;
  crop_name: string;
  unit: string;
  min_price: number;
  avg_price: number;
  max_price: number;
  variation_pct: number;
  trend: QuoteTrend;
  source: string;
  notes: string;
  updated_at: string;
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
  group: 'irece' | 'vale_sf';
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
  sprayWindow: {
    status: 'favoravel' | 'atencao' | 'desfavoravel';
    label: string;
    reason: string;
  };
  daily: WeatherForecastDay[];
}

export interface WeatherResponse {
  cities?: RegionWeatherData[];
  groups?: Array<{
    id: 'irece' | 'vale_sf';
    name: string;
    cities: RegionWeatherData[];
  }>;
  byCity?: Record<string, RegionWeatherData>;
  regions: {
    irece: RegionWeatherData;
    vale_sf: RegionWeatherData;
  };
  totalCities?: number;
  lastUpdated: string;
  fromLiveFetch: boolean;
  error?: string;
}

export interface QuotesResponse {
  regions: QuoteRegionConfig[];
  byRegion: Record<string, MarketQuote[]>;
  irece: MarketQuote[];
  vale_sf: MarketQuote[];
  all: MarketQuote[];
  lastUpdated: string | null;
  lastSync?: {
    status: string;
    source: string;
    message: string;
    updated_count: number;
    created_at: string;
  } | null;
}

export interface PopupAnnouncement {
  id: number;
  title: string;
  description: string;
  badge_text: string;
  image_url: string;
  cta_label: string;
  cta_type: 'whatsapp' | 'link' | 'section';
  cta_target: string;
  is_active?: number;
  priority: number;
  updated_at?: string;
}

export interface ContactRequest {
  id: number;
  name: string;
  phone: string;
  email: string;
  unit: 'irece' | 'petrolina' | 'geral';
  subject: string;
  message: string;
  status: 'novo' | 'em_contato' | 'concluido';
  created_at: string;
  updated_at: string;
  whatsapp_link: string;
}

export interface SyncLog {
  id: number;
  module: 'weather' | 'quotes';
  status: 'success' | 'partial' | 'fallback' | 'error';
  source: string;
  message: string;
  updated_count: number;
  created_at: string;
}
