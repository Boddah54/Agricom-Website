import { query } from '../db/database.js';
import { buildWhatsAppLink, formatBrazilianPhone } from '../utils/whatsapp.js';

export interface StoreConfigItem {
  id: number;
  badge: string;
  name: string;
  address: string;
  cityState: string;
  coverage: string;
  hours: string;
  mapsQuery: string;
  whatsappNumber: string;
  imageUrl: string;
  displayOrder: number;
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
  stores: StoreConfigItem[];
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await query<{ key: string; value: string }>('SELECT key, value FROM settings');
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export async function getPublicSiteConfig(): Promise<SiteConfig> {
  const s = await getSettingsMap();
  const whatsappNumber = s.whatsapp_number || '74 9 9905-4798';
  const whatsappDefaultMessage =
    s.whatsapp_default_message ||
    'Olá! Acessei o site da Agricom Produtos Agrícolas e gostaria de falar com a equipe comercial.';
  const hoursIrece =
    s.store_hours_irece || 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00';
  const hoursPetrolina =
    s.store_hours_petrolina || 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00';

  const storeRows = await query<{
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
  }>('SELECT * FROM stores ORDER BY display_order ASC, id ASC');

  const stores: StoreConfigItem[] = storeRows.map((r) => ({
    id: Number(r.id),
    badge: r.badge,
    name: r.name,
    address: r.address,
    cityState: r.city_state,
    coverage: r.coverage,
    hours: r.hours || hoursIrece,
    mapsQuery: r.maps_query || `${r.address}, ${r.city_state}`,
    whatsappNumber: r.whatsapp_number,
    imageUrl: r.image_url,
    displayOrder: Number(r.display_order),
  }));

  return {
    companyName: 'Agricom Produtos Agrícolas LTDA',
    whatsappNumber,
    whatsappFormatted: formatBrazilianPhone(whatsappNumber),
    whatsappDefaultMessage,
    whatsappLink: buildWhatsAppLink(whatsappNumber, whatsappDefaultMessage),
    instagramUrl: s.instagram_url || 'https://www.instagram.com/',
    instagramHandle: s.instagram_handle || '@agricomprodutosagricolas',
    commercialEmail: s.commercial_email || 'contato@agricom.com.br',
    storeHoursIrece: hoursIrece,
    storeHoursPetrolina: hoursPetrolina,
    stores,
  };
}
