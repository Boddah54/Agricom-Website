import { db, toPlainRows } from '../db/database.js';
import { buildWhatsAppLink, formatBrazilianPhone } from '../utils/whatsapp.js';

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
  stores: Array<{
    id: 'irece' | 'petrolina';
    badge: string;
    name: string;
    address: string;
    cityState: string;
    coverage: string;
    hours: string;
    mapsQuery: string;
  }>;
}

export function getSettingsMap(): Record<string, string> {
  const rows = toPlainRows<{ key: string; value: string }>(
    db.prepare('SELECT key, value FROM settings').all()
  );
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export function getPublicSiteConfig(): SiteConfig {
  const s = getSettingsMap();
  const whatsappNumber = s.whatsapp_number || '74 9 9905-4798';
  const whatsappDefaultMessage =
    s.whatsapp_default_message ||
    'Olá! Acessei o site da Agricom Produtos Agrícolas e gostaria de falar com a equipe comercial.';
  const hoursIrece =
    s.store_hours_irece || 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00';
  const hoursPetrolina =
    s.store_hours_petrolina || 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00';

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
    stores: [
      {
        id: 'irece',
        badge: 'Matriz',
        name: 'Agricom Irecê',
        address: 'Av. Santos Lopes, 883, Centro',
        cityState: 'Irecê - BA',
        coverage: 'Território de Irecê, Lapão, João Dourado, América Dourada e região',
        hours: hoursIrece,
        mapsQuery: 'Av. Santos Lopes, 883, Centro, Irecê - BA',
      },
      {
        id: 'petrolina',
        badge: 'Filial',
        name: 'Agricom Petrolina / Vale do São Francisco',
        address: 'Av. da Integração, 10C, Palhinhas',
        cityState: 'Petrolina - PE',
        coverage: 'Petrolina, Juazeiro, Projeto Senador Nilo Coelho, Maniçoba e Curaçá',
        hours: hoursPetrolina,
        mapsQuery: 'Av. da Integração, 10C, Palhinhas, Petrolina - PE',
      },
    ],
  };
}
