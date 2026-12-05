import { execute, query, queryOne, withTransaction } from '../db/database.js';

export type QuoteParserType =
  | 'ceasajuazeiro'
  | 'prohort_ceasa'
  | 'irece_noticias'
  | 'agrolink_localidade'
  | 'generic_html'
  | 'manual';
export type QuoteTrend = 'up' | 'down' | 'stable';

export const ALL_CROP_SLUGS = [
  'cebola-branca',
  'cebola-roxa',
  'cenoura',
  'beterraba',
  'tomate',
  'pimentao',
  'batata',
  'batata-doce',
  'alho',
  'repolho',
  'pepino',
  'mamao',
  'melao',
  'melancia',
  'manga',
  'uva',
  'maracuja',
  'banana',
  'limao',
  'goiaba',
] as const;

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
  region: string;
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

interface ParsedCropQuote {
  cropSlug: string;
  unit?: string;
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  variationPct?: number;
  trend?: QuoteTrend;
  notes?: string;
}

export interface RegionSyncSummary {
  region: string;
  name: string;
  status: 'success' | 'partial' | 'fallback' | 'skipped';
  updatedCount: number;
  sourceUsed: string;
  message: string;
}

export async function listQuoteRegions(onlyActive = false): Promise<QuoteRegionConfig[]> {
  const sql = onlyActive
    ? 'SELECT * FROM quote_regions WHERE is_active = 1 ORDER BY display_order ASC, slug ASC'
    : 'SELECT * FROM quote_regions ORDER BY display_order ASC, slug ASC';
  return query<QuoteRegionConfig>(sql);
}

export async function listMarketQuotes(onlyActiveRegions = false) {
  const regions = await listQuoteRegions(onlyActiveRegions);
  const activeSet = new Set(regions.map((r) => r.slug));

  const allRaw = await query<MarketQuote>(
    `SELECT q.id, q.region, q.crop_slug, q.crop_name, q.unit, q.min_price, q.avg_price, q.max_price,
            q.variation_pct, q.trend, q.source, q.notes, q.updated_at
     FROM market_quotes q
     LEFT JOIN quote_regions r ON r.slug = q.region
     ORDER BY COALESCE(r.display_order, 99) ASC, q.id ASC`
  );

  const all = onlyActiveRegions ? allRaw.filter((q) => activeSet.has(q.region)) : allRaw;
  const byRegion: Record<string, MarketQuote[]> = {};
  for (const r of regions) {
    byRegion[r.slug] = [];
  }
  for (const q of all) {
    if (!byRegion[q.region]) {
      byRegion[q.region] = [];
    }
    byRegion[q.region].push(q);
  }

  const latestRow = await queryOne<{ latest: string | null }>(
    'SELECT MAX(updated_at) AS latest FROM market_quotes'
  );

  return {
    regions,
    byRegion,
    irece: byRegion.irece || [],
    vale_sf: byRegion.vale_sf || [],
    all,
    lastUpdated: latestRow?.latest || null,
  };
}

function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function parseBRLNumber(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d,.-]/g, '').trim();
  if (!cleaned) return null;
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned;
  const num = Number.parseFloat(normalized);
  return Number.isFinite(num) ? num : null;
}

function extractTableRows(html: string): string[][] {
  const rows: string[][] = [];
  const rowMatches = html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const rowMatch of rowMatches) {
    const cells: string[] = [];
    const cellMatches = rowMatch[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi);
    for (const cellMatch of cellMatches) {
      const text = cellMatch[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&#039;|&apos;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim();
      cells.push(text);
    }
    if (cells.length > 0) {
      rows.push(cells);
    }
  }
  return rows;
}

function formatUnitLabel(rawUnit: string): string {
  const clean = rawUnit.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Saca 20 kg';
  return clean;
}

function formatIreceUnit(tipoRaw: string, pesoRaw: string): string {
  const tipo = normalizeText(tipoRaw);
  const pesoMatch = pesoRaw.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  const kgVal = pesoMatch
    ? Number.parseFloat(pesoMatch[1].replace(',', '.')).toString()
    : '';

  if (tipo === 'SC' && kgVal) return `Saca ${kgVal} kg`;
  if (tipo === 'CX' && kgVal) return `Caixa ${kgVal} kg`;
  if (tipo === 'KG') return 'Kg (1 kg)';
  if (tipo === 'CENTO') return 'Cento';
  if (tipo === 'UND') return 'Unidade';
  if (kgVal) return `${tipoRaw.trim()} ${kgVal} kg`;
  return tipoRaw.trim() || 'Saca 20 kg';
}

/**
 * Parser 1: Irecê Notícias — https://www.irecenoticias.com.br/cotacoes/
 */
function parseIreceNoticiasHtml(html: string): ParsedCropQuote[] {
  interface IreceRow {
    product: string;
    productNorm: string;
    unit: string;
    price: number;
    trend: QuoteTrend;
  }

  const parsedRows: IreceRow[] = [];
  const trMatches = html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);

  for (const trMatch of trMatches) {
    const trHtml = trMatch[1];
    const cells = Array.from(
      trHtml.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)
    ).map((c) =>
      c[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    );

    if (cells.length < 4) continue;
    const product = cells[0];
    const price = parseBRLNumber(cells[3]);
    if (!product || price === null || price <= 0) continue;

    const trend: QuoteTrend = /var-alta|fa-arrow-up/i.test(trHtml)
      ? 'up'
      : /var-baixa|fa-arrow-down/i.test(trHtml)
        ? 'down'
        : 'stable';

    parsedRows.push({
      product,
      productNorm: normalizeText(product),
      unit: formatIreceUnit(cells[1], cells[2]),
      price: Number(price.toFixed(2)),
      trend,
    });
  }

  const results: ParsedCropQuote[] = [];

  const groupCrops: Array<{
    slug: string;
    filter: (r: IreceRow) => boolean;
    pickPrimary: (rows: IreceRow[]) => IreceRow;
  }> = [
    {
      slug: 'cebola-branca',
      filter: (r) => /^CEBOLA CAIXA \d/.test(r.productNorm),
      pickPrimary: (rows) =>
        rows.find((r) => r.productNorm.includes('CAIXA 2')) || rows[rows.length - 1],
    },
    {
      slug: 'cebola-roxa',
      filter: (r) => /^CEBOLA ROXA CAIXA \d/.test(r.productNorm),
      pickPrimary: (rows) =>
        rows.find((r) => r.productNorm.includes('CAIXA 2')) || rows[rows.length - 1],
    },
    {
      slug: 'alho',
      filter: (r) => /^ALHO TIPO \d/.test(r.productNorm),
      pickPrimary: (rows) =>
        rows.find((r) => r.productNorm.includes('TIPO 5')) || rows[0],
    },
    {
      slug: 'batata',
      filter: (r) => /^BATATINHA\b/.test(r.productNorm),
      pickPrimary: (rows) =>
        rows.find((r) => r.productNorm.includes('ESPECIAL')) || rows[0],
    },
    {
      slug: 'batata-doce',
      filter: (r) => /^BATATA DOCE\b/.test(r.productNorm),
      pickPrimary: (rows) =>
        rows.find((r) => r.productNorm.includes('BRANCA')) || rows[0],
    },
    {
      slug: 'banana',
      filter: (r) => /^BANANA PRATA\b/.test(r.productNorm),
      pickPrimary: (rows) =>
        rows.find((r) => r.productNorm.includes('1ª') || r.productNorm.includes('1')) || rows[0],
    },
    {
      slug: 'uva',
      filter: (r) => /^UVA\b/.test(r.productNorm),
      pickPrimary: (rows) =>
        rows.find((r) => r.productNorm.includes('ROXA')) || rows[0],
    },
  ];

  for (const grp of groupCrops) {
    const matched = parsedRows.filter(grp.filter);
    if (matched.length === 0) continue;
    const prices = matched.map((r) => r.price);
    const primary = grp.pickPrimary(matched);
    const summaryNote = matched
      .map((r) => `${r.product}: R$ ${r.price.toFixed(2).replace('.', ',')}`)
      .join(' · ');

    results.push({
      cropSlug: grp.slug,
      unit: primary.unit,
      minPrice: Math.min(...prices),
      avgPrice: primary.price,
      maxPrice: Math.max(...prices),
      variationPct: 0,
      trend: primary.trend,
      notes: summaryNote,
    });
  }

  // Tomate Longa Vida + nota com Tomate Rasteiro
  const tomateLv = parsedRows.find((r) => r.productNorm.includes('TOMATE LONGA VIDA'));
  const tomateRasteiro = parsedRows.find((r) => r.productNorm.includes('TOMATE RASTEIRO'));
  if (tomateLv || tomateRasteiro) {
    const main = tomateLv || tomateRasteiro!;
    results.push({
      cropSlug: 'tomate',
      unit: main.unit,
      minPrice: main.price,
      avgPrice: main.price,
      maxPrice: main.price,
      variationPct: 0,
      trend: main.trend,
      notes: tomateRasteiro && tomateLv
        ? `Longa Vida (${main.unit}) · Tomate Rasteiro: R$ ${tomateRasteiro.price.toFixed(2).replace('.', ',')}`
        : main.product,
    });
  }

  const singleTargets: Array<{ slug: string; match: (n: string) => boolean }> = [
    { slug: 'cenoura', match: (n) => n === 'CENOURA' },
    { slug: 'beterraba', match: (n) => n === 'BETERRABA' },
    { slug: 'pimentao', match: (n) => n === 'PIMENTAO' },
    { slug: 'repolho', match: (n) => n === 'REPOLHO' },
    { slug: 'pepino', match: (n) => n === 'PEPINO' },
    { slug: 'mamao', match: (n) => n === 'MAMAO' },
    { slug: 'melao', match: (n) => n === 'MELAO' },
    { slug: 'melancia', match: (n) => n === 'MELANCIA' },
    { slug: 'manga', match: (n) => n === 'MANGA' },
    { slug: 'maracuja', match: (n) => n === 'MARACUJA' },
    { slug: 'limao', match: (n) => n === 'LIMAO' },
    { slug: 'goiaba', match: (n) => n === 'GOIABA' },
  ];

  for (const t of singleTargets) {
    const hit = parsedRows.find((r) => t.match(r.productNorm));
    if (hit) {
      results.push({
        cropSlug: t.slug,
        unit: hit.unit,
        minPrice: hit.price,
        avgPrice: hit.price,
        maxPrice: hit.price,
        variationPct: 0,
        trend: hit.trend,
        notes: `${hit.product} (${hit.unit}) — Mercado de Irecê`,
      });
    }
  }

  return results;
}

/**
 * Parser 2: Mercado do Produtor de Juazeiro (AMA-BA) — https://ceasajuazeiro.com.br/?tela=cotacoes
 */
function parseCeasaJuazeiroHtml(html: string): ParsedCropQuote[] {
  const rows = extractTableRows(html);

  interface JuazeiroRow {
    rawName: string;
    cleanLabel: string;
    unit: string;
    min: number;
    avg: number;
    max: number;
    trend: QuoteTrend;
  }

  const allRows: JuazeiroRow[] = [];
  for (const cells of rows) {
    if (cells.length < 5) continue;
    const min = parseBRLNumber(cells[2]);
    const max = parseBRLNumber(cells[3]);
    const avg = parseBRLNumber(cells[4]);
    if (min === null || max === null || avg === null) continue;

    const trendRaw = normalizeText(cells[5] || '');
    const trend: QuoteTrend = trendRaw.includes('ALTA')
      ? 'up'
      : trendRaw.includes('BAIXA')
        ? 'down'
        : 'stable';

    allRows.push({
      rawName: normalizeText(cells[0]),
      cleanLabel: cells[0].replace(/\s+(?:Hortaliças|Frutas|Cereais)$/i, '').trim(),
      unit: formatUnitLabel(cells[1]),
      min: Number(Math.min(min, max).toFixed(2)),
      avg: Number(avg.toFixed(2)),
      max: Number(Math.max(min, max).toFixed(2)),
      trend,
    });
  }

  const pickers: Array<{
    slug: string;
    pick: (list: JuazeiroRow[]) => JuazeiroRow | undefined;
  }> = [
    {
      slug: 'cebola-branca',
      pick: (l) =>
        l.find((r) => /CEBOLA\s+(?:PERA|BRANCA|AMARELA|NACIONAL)/.test(r.rawName) && !r.rawName.includes('ROXA')),
    },
    { slug: 'cebola-roxa', pick: (l) => l.find((r) => r.rawName.includes('CEBOLA ROXA')) },
    { slug: 'cenoura', pick: (l) => l.find((r) => /^CENOURA\b/.test(r.rawName)) },
    { slug: 'beterraba', pick: (l) => l.find((r) => /^BETERRABA\b/.test(r.rawName)) },
    {
      slug: 'tomate',
      pick: (l) =>
        l.find((r) => /^TOMATE\s+1/.test(r.rawName)) ||
        l.find((r) => /^TOMATE\b/.test(r.rawName) && !r.rawName.includes('CEREJA')),
    },
    { slug: 'pimentao', pick: (l) => l.find((r) => /^PIMENTAO\b/.test(r.rawName)) },
    {
      slug: 'batata',
      pick: (l) =>
        l.find(
          (r) =>
            /^BATATA\b/.test(r.rawName) &&
            !r.rawName.includes('DOCE') &&
            !r.rawName.includes('BAROA')
        ),
    },
    { slug: 'batata-doce', pick: (l) => l.find((r) => /^BATATA\s+DOCE\b/.test(r.rawName)) },
    { slug: 'alho', pick: (l) => l.find((r) => /^ALHO\b/.test(r.rawName)) },
    {
      slug: 'repolho',
      pick: (l) =>
        l.find((r) => /^REPOLHO\b/.test(r.rawName) && !r.rawName.includes('ROXO')) ||
        l.find((r) => /^REPOLHO\b/.test(r.rawName)),
    },
    { slug: 'pepino', pick: (l) => l.find((r) => /^PEPINO\b/.test(r.rawName)) },
    {
      slug: 'mamao',
      pick: (l) =>
        l.find((r) => /^MAMAO\s+FORMOSA/.test(r.rawName)) ||
        l.find((r) => /^MAMAO\b/.test(r.rawName)),
    },
    {
      slug: 'melao',
      pick: (l) =>
        l.find((r) => /^MELAO\s+AMARELO/.test(r.rawName)) ||
        l.find((r) => /^MELAO\b/.test(r.rawName)),
    },
    { slug: 'melancia', pick: (l) => l.find((r) => /^MELANCIA\b/.test(r.rawName)) },
    {
      slug: 'manga',
      pick: (l) =>
        l.find((r) => /^MANGA\s+(?:PALMER|TOMMY|ESPADA)/.test(r.rawName)) ||
        l.find((r) => /^MANGA\b/.test(r.rawName)),
    },
    {
      slug: 'uva',
      pick: (l) =>
        l.find((r) => /^UVA\s+(?:ITALIA|ISIS|VITORIA|ROXA)/.test(r.rawName)) ||
        l.find((r) => /^UVA\b/.test(r.rawName)),
    },
    { slug: 'maracuja', pick: (l) => l.find((r) => /^MARACUJA\b/.test(r.rawName)) },
    {
      slug: 'banana',
      pick: (l) =>
        l.find((r) => /^BANANA\s+PRATA/.test(r.rawName)) ||
        l.find((r) => /^BANANA\b/.test(r.rawName) && !r.rawName.includes('TERRA')),
    },
    { slug: 'limao', pick: (l) => l.find((r) => /^LIMAO\b/.test(r.rawName)) },
    { slug: 'goiaba', pick: (l) => l.find((r) => /^GOIABA\b/.test(r.rawName)) },
  ];

  const results: ParsedCropQuote[] = [];
  for (const p of pickers) {
    const match = p.pick(allRows);
    if (!match) continue;
    results.push({
      cropSlug: p.slug,
      unit: match.unit,
      minPrice: match.min,
      avgPrice: match.avg,
      maxPrice: match.max,
      trend: match.trend,
      notes: `Coletado de AMA Juazeiro (${match.cleanLabel}).`,
    });
  }
  return results;
}

/**
 * Parser 3: CONAB / PROHORT CEASAs (Salvador, Goiânia, Uberlândia, Juazeiro, Paulo Afonso)
 */
function parseProhortCeasaHtml(html: string): ParsedCropQuote[] {
  const rows = extractTableRows(html);

  interface SummaryInfo {
    kgPrice: number;
    variationPct: number;
    trend: QuoteTrend;
    refDate: string;
  }

  const summaryMap = new Map<string, SummaryInfo>();
  const detailCandidates = new Map<
    string,
    Array<{
      priority: number;
      name: string;
      unit: string;
      min: number;
      avg: number;
      max: number;
    }>
  >();

  const addCandidate = (
    slug: string,
    item: { priority: number; name: string; unit: string; min: number; avg: number; max: number }
  ) => {
    const list = detailCandidates.get(slug) || [];
    list.push(item);
    detailCandidates.set(slug, list);
  };

  for (const cells of rows) {
    // 1. Linha resumo PROHORT: ["Cebola ▼ época", "R$ 6,50 /kg", "▼ 7,1%", "02/12/2026"]
    if (cells.length === 4 && /\/kg/i.test(cells[1])) {
      const nameNorm = normalizeText(cells[0]);
      const kgPrice = parseBRLNumber(cells[1]);
      if (kgPrice === null) continue;

      const varCell = cells[2] || '';
      const pctMatch = varCell.match(/(\d+(?:[.,]\d+)?)\s*%/);
      const pctAbs = pctMatch ? Number.parseFloat(pctMatch[1].replace(',', '.')) : 0;
      const isDown = varCell.includes('▼') || varCell.includes('-');
      const isUp = varCell.includes('▲') && pctAbs > 0;
      const variationPct = isDown ? -pctAbs : pctAbs;
      const trend: QuoteTrend = isDown ? 'down' : isUp ? 'up' : 'stable';
      const refDate = cells[3] || '';
      const info: SummaryInfo = { kgPrice, variationPct, trend, refDate };

      if (nameNorm.startsWith('CEBOLA')) {
        summaryMap.set('cebola-branca', info);
        summaryMap.set('cebola-roxa', info);
      } else if (nameNorm.startsWith('CENOURA')) summaryMap.set('cenoura', info);
      else if (nameNorm.startsWith('BETERRABA')) summaryMap.set('beterraba', info);
      else if (nameNorm.startsWith('TOMATE')) summaryMap.set('tomate', info);
      else if (nameNorm.startsWith('PIMENTAO')) summaryMap.set('pimentao', info);
      else if (nameNorm.startsWith('BATATA DOCE')) summaryMap.set('batata-doce', info);
      else if (nameNorm.startsWith('BATATA') && !nameNorm.includes('BAROA')) summaryMap.set('batata', info);
      else if (nameNorm.startsWith('ALHO')) summaryMap.set('alho', info);
      else if (nameNorm.startsWith('REPOLHO')) summaryMap.set('repolho', info);
      else if (nameNorm.startsWith('PEPINO')) summaryMap.set('pepino', info);
      else if (nameNorm.startsWith('MAMAO FORMOSA') || (nameNorm.startsWith('MAMAO') && !summaryMap.has('mamao')))
        summaryMap.set('mamao', info);
      else if (nameNorm.startsWith('MELAO')) summaryMap.set('melao', info);
      else if (nameNorm.startsWith('MELANCIA')) summaryMap.set('melancia', info);
      else if (nameNorm.startsWith('MANGA')) summaryMap.set('manga', info);
      else if (nameNorm.startsWith('UVA')) summaryMap.set('uva', info);
      else if (nameNorm.startsWith('MARACUJA')) summaryMap.set('maracuja', info);
      else if (nameNorm.startsWith('BANANA PRATA') || (nameNorm.startsWith('BANANA') && !summaryMap.has('banana')))
        summaryMap.set('banana', info);
      else if (nameNorm.startsWith('LIMAO')) summaryMap.set('limao', info);
      else if (nameNorm.startsWith('GOIABA')) summaryMap.set('goiaba', info);
      continue;
    }

    // 2. Linha detalhada do boletim CEASA: [nome, embalagem, min, comum/médio, max, ...]
    if (cells.length >= 5 && /R\$\s*\d/.test(cells[2]) && /R\$\s*\d/.test(cells[3])) {
      const nameNorm = normalizeText(cells[0]);
      const unitNorm = normalizeText(cells[1]);
      const min = parseBRLNumber(cells[2]);
      const avg = parseBRLNumber(cells[3]);
      const max = parseBRLNumber(cells[4]) ?? avg;

      if (min === null || avg === null || max === null) continue;
      if (unitNorm === 'BDJ' || unitNorm.includes('1,7 KG')) continue;

      const unit = formatUnitLabel(cells[1]);

      if (/CEBOLA/.test(nameNorm)) {
        if (nameNorm.includes('ROXA')) {
          addCandidate('cebola-roxa', { priority: 1, name: cells[0], unit, min, avg, max });
        } else {
          addCandidate('cebola-branca', {
            priority: nameNorm.includes('CLASSE 1') || nameNorm.includes('PERA') ? 1 : 2,
            name: cells[0],
            unit,
            min,
            avg,
            max,
          });
        }
      } else if (/^CENOURA/.test(nameNorm)) {
        const prio =
          nameNorm.includes('EXTRA A') || nameNorm.includes('CLASSE 1') || nameNorm.includes('ESPECIAL')
            ? 1
            : 2;
        addCandidate('cenoura', { priority: prio, name: cells[0], unit, min, avg, max });
      } else if (/^BETERRABA/.test(nameNorm)) {
        const prio =
          nameNorm.includes('CLASSE 1') || nameNorm.includes('EXTRA') || nameNorm === 'BETERRABA'
            ? 1
            : 2;
        addCandidate('beterraba', { priority: prio, name: cells[0], unit, min, avg, max });
      } else if (/^TOMATE/.test(nameNorm) && !nameNorm.includes('CEREJA') && !nameNorm.includes('MACA')) {
        const prio =
          nameNorm.includes('LONGA VIDA') && (nameNorm.includes('CLASSE 1') || nameNorm.includes('EXTRA A'))
            ? 1
            : nameNorm.includes('EXTRA') || nameNorm.includes('PRIMEIRA')
              ? 2
              : 3;
        addCandidate('tomate', { priority: prio, name: cells[0], unit, min, avg, max });
      } else if (/^PIMENTAO/.test(nameNorm)) {
        addCandidate('pimentao', {
          priority: nameNorm.includes('VERDE') || nameNorm.includes('CLASSE 1') ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^BATATA\s+DOCE/.test(nameNorm)) {
        addCandidate('batata-doce', { priority: 1, name: cells[0], unit, min, avg, max });
      } else if (/^BATATA/.test(nameNorm) && !nameNorm.includes('BAROA')) {
        addCandidate('batata', {
          priority: nameNorm.includes('ESPECIAL') || nameNorm.includes('CLASSE 1') ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^ALHO/.test(nameNorm)) {
        addCandidate('alho', { priority: 1, name: cells[0], unit, min, avg, max });
      } else if (/^REPOLHO/.test(nameNorm)) {
        addCandidate('repolho', {
          priority: nameNorm.includes('ROXO') ? 2 : 1,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^PEPINO/.test(nameNorm)) {
        addCandidate('pepino', { priority: 1, name: cells[0], unit, min, avg, max });
      } else if (/^MAMAO/.test(nameNorm)) {
        addCandidate('mamao', {
          priority: nameNorm.includes('FORMOSA') ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^MELAO/.test(nameNorm)) {
        addCandidate('melao', {
          priority: nameNorm.includes('AMARELO') ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^MELANCIA/.test(nameNorm)) {
        addCandidate('melancia', { priority: 1, name: cells[0], unit, min, avg, max });
      } else if (/^MANGA\b/.test(nameNorm)) {
        addCandidate('manga', {
          priority: /PALMER|TOMMY|ESPADA/.test(nameNorm) ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^UVA\b/.test(nameNorm)) {
        addCandidate('uva', {
          priority: /ITALIA|VITORIA|ISIS/.test(nameNorm) ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^MARACUJA/.test(nameNorm)) {
        addCandidate('maracuja', { priority: 1, name: cells[0], unit, min, avg, max });
      } else if (/^BANANA\b/.test(nameNorm) && !nameNorm.includes('TERRA')) {
        addCandidate('banana', {
          priority: nameNorm.includes('PRATA') ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^LIMAO/.test(nameNorm)) {
        addCandidate('limao', {
          priority: nameNorm.includes('TAHITI') ? 1 : 2,
          name: cells[0],
          unit,
          min,
          avg,
          max,
        });
      } else if (/^GOIABA/.test(nameNorm)) {
        addCandidate('goiaba', { priority: 1, name: cells[0], unit, min, avg, max });
      }
    }
  }

  const results: ParsedCropQuote[] = [];
  for (const slug of ALL_CROP_SLUGS) {
    const candidates = (detailCandidates.get(slug) || []).sort((a, b) => a.priority - b.priority);
    const best = candidates[0];
    const summary = summaryMap.get(slug);

    if (best) {
      results.push({
        cropSlug: slug,
        unit: best.unit,
        minPrice: Number(Math.min(best.min, best.max).toFixed(2)),
        avgPrice: Number(best.avg.toFixed(2)),
        maxPrice: Number(Math.max(best.min, best.max).toFixed(2)),
        variationPct: summary?.variationPct,
        trend: summary?.trend,
        notes: `${best.name}${summary?.refDate ? ` · Boletim ${summary.refDate}` : ''}`,
      });
    } else if (summary) {
      results.push({
        cropSlug: slug,
        unit: 'Kg',
        minPrice: summary.kgPrice,
        avgPrice: summary.kgPrice,
        maxPrice: summary.kgPrice,
        variationPct: summary.variationPct,
        trend: summary.trend,
        notes: `Média PROHORT /kg${summary.refDate ? ` · Boletim ${summary.refDate}` : ''}`,
      });
    }
  }

  return results;
}

/**
 * Parser 4: Agrolink Localidade (ex.: https://www.agrolink.com.br/cotacoes/ba/irece/)
 */
function parseAgrolinkLocalidadeHtml(html: string): ParsedCropQuote[] {
  const rows = extractTableRows(html);
  const seenKeys = new Set<string>();

  interface AgrolinkRow {
    product: string;
    productNorm: string;
    price: number;
    variationPct: number;
    trend: QuoteTrend;
    refDate: string;
    unitLabel: string;
  }

  const cleanRows: AgrolinkRow[] = [];

  for (const cells of rows) {
    if (cells.length < 6) continue;
    const product = (cells[1] || '').trim();
    const price = parseBRLNumber(cells[3] || '');
    if (!product || price === null || price <= 0) continue;

    const dedupKey = `${product}|${cells[2]}|${cells[3]}|${cells[5]}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const varText = cells[4] || '';
    const pctMatch = varText.match(/(\d+(?:[.,]\d+)?)\s*%/);
    const pctAbs = pctMatch ? Number.parseFloat(pctMatch[1].replace(',', '.')) : 0;
    const isDown = varText.includes('▼') || varText.includes('-');
    const isUp = varText.includes('▲') && pctAbs > 0;
    const variationPct = isDown ? -pctAbs : pctAbs;
    const trend: QuoteTrend = isDown ? 'down' : isUp ? 'up' : 'stable';

    const unitMatch = product.match(/(?:Sc|Cx)\s*\d+\s*Kg|1Kg/i);
    let unitLabel = 'Saca 20 kg';
    if (unitMatch) {
      const rawU = unitMatch[0].replace(/\s+/g, ' ').trim();
      if (/^sc\s*20\s*kg$/i.test(rawU)) unitLabel = 'Saca 20 kg';
      else if (/^cx\s*20\s*kg$/i.test(rawU)) unitLabel = 'Caixa 20 kg';
      else if (/^1kg$/i.test(rawU)) unitLabel = 'Kg (1 kg)';
      else unitLabel = rawU;
    }

    cleanRows.push({
      product,
      productNorm: normalizeText(product),
      price: Number(price.toFixed(2)),
      variationPct,
      trend,
      refDate: (cells[5] || '').trim(),
      unitLabel,
    });
  }

  const results: ParsedCropQuote[] = [];

  const yellowOnions20 = cleanRows.filter(
    (r) =>
      r.productNorm.includes('CEBOLA') &&
      !r.productNorm.includes('ROXA') &&
      !r.productNorm.includes('1KG') &&
      (r.productNorm.includes('20KG') || r.productNorm.includes('NACIONAL'))
  );
  if (yellowOnions20.length > 0) {
    const prices = yellowOnions20.map((r) => r.price);
    const primary =
      yellowOnions20.find((r) => r.productNorm.includes('TIPO 3')) ||
      yellowOnions20.find((r) => r.productNorm.includes('NACIONAL')) ||
      yellowOnions20[0];
    results.push({
      cropSlug: 'cebola-branca',
      unit: primary.unitLabel,
      minPrice: Math.min(...prices),
      avgPrice: primary.price,
      maxPrice: Math.max(...prices),
      variationPct: primary.variationPct,
      trend: primary.trend,
      notes: `${primary.product}${primary.refDate ? ` · Ref. ${primary.refDate}` : ''}`,
    });
  }

  const extraTargets: Array<{ slug: string; match: (n: string) => boolean }> = [
    { slug: 'cebola-roxa', match: (n) => n.includes('CEBOLA ROXA') },
    {
      slug: 'cenoura',
      match: (n) => n.startsWith('CENOURA') && !n.includes('SUJA'),
    },
    { slug: 'beterraba', match: (n) => n.startsWith('BETERRABA') },
    { slug: 'tomate', match: (n) => n.startsWith('TOMATE') },
    { slug: 'pimentao', match: (n) => n.startsWith('PIMENTAO') },
    { slug: 'batata-doce', match: (n) => n.startsWith('BATATA DOCE') },
    {
      slug: 'batata',
      match: (n) => n.startsWith('BATATA') && !n.includes('DOCE'),
    },
    { slug: 'alho', match: (n) => n.startsWith('ALHO') },
    { slug: 'repolho', match: (n) => n.startsWith('REPOLHO') },
    { slug: 'pepino', match: (n) => n.startsWith('PEPINO') },
    { slug: 'mamao', match: (n) => n.startsWith('MAMAO') },
    { slug: 'melao', match: (n) => n.startsWith('MELAO') },
    { slug: 'melancia', match: (n) => n.startsWith('MELANCIA') },
    { slug: 'manga', match: (n) => n.startsWith('MANGA') },
    { slug: 'uva', match: (n) => n.startsWith('UVA') },
    { slug: 'maracuja', match: (n) => n.startsWith('MARACUJA') },
    { slug: 'banana', match: (n) => n.startsWith('BANANA') },
    { slug: 'limao', match: (n) => n.startsWith('LIMAO') },
    { slug: 'goiaba', match: (n) => n.startsWith('GOIABA') },
  ];

  for (const t of extraTargets) {
    const hit = cleanRows.find((r) => t.match(r.productNorm));
    if (hit) {
      results.push({
        cropSlug: t.slug,
        unit: hit.unitLabel,
        minPrice: hit.price,
        avgPrice: hit.price,
        maxPrice: hit.price,
        variationPct: hit.variationPct,
        trend: hit.trend,
        notes: `${hit.product}${hit.refDate ? ` · Ref. ${hit.refDate}` : ''}`,
      });
    }
  }

  return results;
}

/**
 * Parser 5: HTML genérico configurável pelo administrador
 */
function parseGenericHtml(html: string): ParsedCropQuote[] {
  const plainText = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const matchers: Array<{ slug: string; patterns: RegExp[] }> = [
    { slug: 'cebola-branca', patterns: [/cebola\s+(?:branca|p[eê]ra|nacional|amarela)/i] },
    { slug: 'cebola-roxa', patterns: [/cebola\s+roxa/i] },
    { slug: 'cenoura', patterns: [/cenoura/i] },
    { slug: 'beterraba', patterns: [/beterraba/i] },
    { slug: 'tomate', patterns: [/tomate/i] },
    { slug: 'pimentao', patterns: [/piment[aã]o/i] },
    { slug: 'batata-doce', patterns: [/batata[\s-]+doce/i] },
    { slug: 'batata', patterns: [/batata(?:\s+inglesa|\s+especial)?/i] },
    { slug: 'alho', patterns: [/\balho\b/i] },
    { slug: 'repolho', patterns: [/repolho/i] },
    { slug: 'pepino', patterns: [/pepino/i] },
    { slug: 'mamao', patterns: [/mam[aã]o/i] },
    { slug: 'melao', patterns: [/mel[aã]o/i] },
    { slug: 'melancia', patterns: [/melancia/i] },
    { slug: 'manga', patterns: [/\bmanga\b/i] },
    { slug: 'uva', patterns: [/\buva\b/i] },
    { slug: 'maracuja', patterns: [/maracuj[aá]/i] },
    { slug: 'banana', patterns: [/banana/i] },
    { slug: 'limao', patterns: [/lim[aã]o/i] },
    { slug: 'goiaba', patterns: [/goiaba/i] },
  ];

  const results: ParsedCropQuote[] = [];
  for (const m of matchers) {
    let prices: number[] = [];
    for (const regex of m.patterns) {
      const hit = regex.exec(plainText);
      if (hit && hit.index !== undefined) {
        const snippet = plainText.slice(hit.index, hit.index + 200);
        for (const pMatch of snippet.matchAll(/R\$\s*(\d{1,4}(?:[.,]\d{2}))/gi)) {
          const val = parseBRLNumber(pMatch[1]);
          if (val !== null && val > 0.5 && val < 1000) prices.push(val);
        }
        if (prices.length > 0) break;
      }
    }
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const avgPrice = Number(
        (prices.reduce((acc, n) => acc + n, 0) / prices.length).toFixed(2)
      );
      results.push({ cropSlug: m.slug, minPrice, avgPrice, maxPrice });
    }
  }
  return results;
}

function runParser(parserType: QuoteParserType, html: string): ParsedCropQuote[] {
  if (parserType === 'ceasajuazeiro') return parseCeasaJuazeiroHtml(html);
  if (parserType === 'prohort_ceasa') return parseProhortCeasaHtml(html);
  if (parserType === 'irece_noticias') return parseIreceNoticiasHtml(html);
  if (parserType === 'agrolink_localidade') return parseAgrolinkLocalidadeHtml(html);
  if (parserType === 'generic_html') return parseGenericHtml(html);
  return [];
}

async function fetchHtmlWithCache(
  url: string,
  cache: Map<string, string>
): Promise<string> {
  if (cache.has(url)) {
    return cache.get(url)!;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AgricomMarketMonitor/2.0 (+https://agricom.com.br)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const html = await res.text();
    cache.set(url, html);
    return html;
  } finally {
    clearTimeout(timer);
  }
}

export async function syncMarketQuotesFromSources(targetRegionSlug?: string): Promise<{
  status: 'success' | 'partial' | 'fallback';
  sourceChecked: string;
  updatedCount: number;
  fallbackCount: number;
  message: string;
  resultsByRegion: RegionSyncSummary[];
}> {
  const allRegions = await listQuoteRegions(false);
  const regionsToProcess = targetRegionSlug
    ? allRegions.filter((r) => r.slug === targetRegionSlug)
    : allRegions.filter((r) => r.is_active === 1 && r.auto_sync_enabled === 1);

  if (targetRegionSlug && regionsToProcess.length === 0) {
    throw new Error(`Região "${targetRegionSlug}" não encontrada.`);
  }

  const htmlCache = new Map<string, string>();
  const now = new Date().toISOString();
  const resultsByRegion: RegionSyncSummary[] = [];

  let totalUpdated = 0;

  for (const region of regionsToProcess) {
    let errorMsg = '';

    if (region.parser_type === 'manual' || !region.source_url) {
      resultsByRegion.push({
        region: region.slug,
        name: region.name,
        status: 'skipped',
        updatedCount: 0,
        sourceUsed: 'Edição manual (Admin)',
        message: 'Sincronização automática desativada; valores mantidos do painel admin.',
      });
      continue;
    }

    // 1. Fonte primária
    let primaryParsed: ParsedCropQuote[] = [];
    try {
      const html = await fetchHtmlWithCache(region.source_url, htmlCache);
      primaryParsed = runParser(region.parser_type, html);
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Erro ao acessar fonte primária';
    }

    const existingQuotes = await query<MarketQuote>(
      'SELECT * FROM market_quotes WHERE region = $1',
      [region.slug]
    );

    const primarySlugSet = new Set(primaryParsed.map((p) => p.cropSlug));
    const missingFromPrimary = existingQuotes.filter((q) => !primarySlugSet.has(q.crop_slug));

    // 2. Complemento apenas para culturas não presentes na primária
    let fallbackParsed: ParsedCropQuote[] = [];
    if (
      missingFromPrimary.length > 0 &&
      region.fallback_url &&
      region.fallback_parser_type !== 'manual'
    ) {
      try {
        const fbHtml = await fetchHtmlWithCache(region.fallback_url, htmlCache);
        const allFb = runParser(region.fallback_parser_type, fbHtml);
        fallbackParsed = allFb.filter((item) => !primarySlugSet.has(item.cropSlug));
      } catch (err) {
        const fbErr = err instanceof Error ? err.message : 'Erro no fallback';
        errorMsg = errorMsg ? `${errorMsg} | Fallback: ${fbErr}` : fbErr;
      }
    }

    const fallbackSourceLabel =
      region.fallback_parser_type === 'ceasajuazeiro'
        ? 'Mercado do Produtor de Juazeiro (AMA-BA — Comp. Regional)'
        : region.fallback_parser_type === 'agrolink_localidade'
          ? 'Agrolink — Praça de Irecê (BA) (Comp.)'
          : `${region.source_label} (Ref. complementar ao vivo)`;

    const itemsToApply: Array<{ item: ParsedCropQuote; itemSource: string; isFallback: boolean }> = [
      ...primaryParsed.map((item) => ({
        item,
        itemSource: region.source_label,
        isFallback: false,
      })),
      ...fallbackParsed.map((item) => ({
        item,
        itemSource: fallbackSourceLabel,
        isFallback: true,
      })),
    ];

    let primaryUpdated = 0;
    let fallbackUpdated = 0;
    const updatesToPersist: Array<{
      id: number;
      unit: string;
      minPrice: number;
      avgPrice: number;
      maxPrice: number;
      variationPct: number;
      trend: QuoteTrend;
      source: string;
      notes: string;
    }> = [];

    for (const { item, itemSource, isFallback } of itemsToApply) {
      const current = existingQuotes.find((q) => q.crop_slug === item.cropSlug);
      if (!current) continue;

      const unitChanged =
        typeof item.unit === 'string' &&
        item.unit.length > 0 &&
        normalizeText(item.unit) !== normalizeText(current.unit);
      const sourceChanged = normalizeText(itemSource) !== normalizeText(current.source);

      const prevAvg = current.avg_price || item.avgPrice;
      const computedVar =
        item.variationPct !== undefined
          ? item.variationPct
          : unitChanged || sourceChanged
            ? 0
            : prevAvg > 0
              ? Number((((item.avgPrice - prevAvg) / prevAvg) * 100).toFixed(1))
              : 0;
      const computedTrend: QuoteTrend =
        item.trend ||
        (computedVar > 0.2 ? 'up' : computedVar < -0.2 ? 'down' : 'stable');

      updatesToPersist.push({
        id: current.id,
        unit: item.unit || current.unit,
        minPrice: item.minPrice,
        avgPrice: item.avgPrice,
        maxPrice: item.maxPrice,
        variationPct: computedVar,
        trend: computedTrend,
        source: itemSource,
        notes: item.notes || current.notes,
      });

      if (isFallback) fallbackUpdated += 1;
      else primaryUpdated += 1;
    }

    const regionUpdated = primaryUpdated + fallbackUpdated;
    totalUpdated += regionUpdated;

    const regionStatus: 'success' | 'partial' | 'fallback' =
      primaryUpdated >= existingQuotes.length
        ? 'success'
        : primaryUpdated > 0 && regionUpdated >= existingQuotes.length
          ? 'success'
          : regionUpdated > 0
            ? primaryUpdated === 0
              ? 'fallback'
              : 'partial'
            : 'fallback';

    const regionMsg =
      primaryUpdated > 0 && fallbackUpdated > 0
        ? `${primaryUpdated}/${existingQuotes.length} de ${region.source_label} + ${fallbackUpdated} complemento regional ao vivo.`
        : primaryUpdated > 0
          ? `${primaryUpdated}/${existingQuotes.length} culturas atualizadas de ${region.source_label}.`
          : fallbackUpdated > 0
            ? `${fallbackUpdated}/${existingQuotes.length} culturas atualizadas via fonte secundária ao vivo.`
            : `Sem novos dados automáticos (${errorMsg || 'boletim sem tabela'}); mantidos os valores do painel admin.`;

    await withTransaction(async (client) => {
      for (const u of updatesToPersist) {
        await client.query(
          `UPDATE market_quotes
           SET unit = $1, min_price = $2, avg_price = $3, max_price = $4, variation_pct = $5,
               trend = $6, source = $7, notes = $8, updated_at = $9
           WHERE id = $10`,
          [u.unit, u.minPrice, u.avgPrice, u.maxPrice, u.variationPct, u.trend, u.source, u.notes, now, u.id]
        );
      }
      await client.query(
        `UPDATE quote_regions
         SET last_sync_at = $1, last_sync_status = $2, last_sync_message = $3, updated_at = $4
         WHERE slug = $5`,
        [now, regionStatus, regionMsg, now, region.slug]
      );
    });

    resultsByRegion.push({
      region: region.slug,
      name: region.name,
      status: regionStatus,
      updatedCount: regionUpdated,
      sourceUsed:
        primaryUpdated > 0
          ? region.source_label
          : fallbackUpdated > 0
            ? fallbackSourceLabel
            : region.source_label,
      message: regionMsg,
    });
  }

  const totalQuotesRow = targetRegionSlug
    ? await queryOne<{ count: string | number }>(
        'SELECT COUNT(*) AS count FROM market_quotes WHERE region = $1',
        [targetRegionSlug]
      )
    : await queryOne<{ count: string | number }>('SELECT COUNT(*) AS count FROM market_quotes');

  const totalQuotes = Number(totalQuotesRow?.count ?? (targetRegionSlug ? 20 : 120));
  const fallbackCount = Math.max(0, totalQuotes - totalUpdated);
  const overallStatus: 'success' | 'partial' | 'fallback' =
    totalUpdated >= totalQuotes
      ? 'success'
      : totalUpdated > 0
        ? 'partial'
        : 'fallback';

  const summaryMsg = targetRegionSlug
    ? resultsByRegion[0]?.message || 'Sincronização concluída.'
    : `Sincronização das praças: ${totalUpdated} cotações atualizadas ao vivo${
        fallbackCount > 0 ? ` (${fallbackCount} mantidas/fallback)` : ''
      }.`;

  await execute(
    'INSERT INTO sync_logs (module, status, source, message, updated_count, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
    [
      'quotes',
      overallStatus,
      targetRegionSlug ? resultsByRegion[0]?.sourceUsed || targetRegionSlug : 'Irecê Notícias + Multi-CEASA / CONAB PROHORT',
      summaryMsg,
      totalUpdated,
      now,
    ]
  );

  return {
    status: overallStatus,
    sourceChecked: targetRegionSlug || '6 Regiões (Irecê Notícias + AMA Juazeiro + CONAB PROHORT CEASAs)',
    updatedCount: totalUpdated,
    fallbackCount,
    message: summaryMsg,
    resultsByRegion,
  };
}
