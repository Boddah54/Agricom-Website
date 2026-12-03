import { Router } from 'express';
import { z } from 'zod';
import { db, toPlainRow, toPlainRows } from '../db/database.js';
import { requireAdmin, verifySameOrigin } from '../middleware/auth.js';
import { removeUploadedFile, uploadPopupImage, uploadSupplierLogo } from '../middleware/upload.js';
import {
  listMarketQuotes,
  listQuoteRegions,
  syncMarketQuotesFromSources,
} from '../services/quotesService.js';
import { getPublicSiteConfig, getSettingsMap } from '../services/settingsService.js';
import { getWeatherForAllRegions, getWeatherLastUpdated } from '../services/weatherService.js';
import { buildWhatsAppLink } from '../utils/whatsapp.js';

const router = Router();

// Todas as rotas abaixo exigem mesma origem e sessão administrativa válida verificada no backend
router.use(verifySameOrigin);
router.use(requireAdmin);

function isSafeHttpUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const quoteItemUpdateSchema = z.object({
  id: z.number().int().positive(),
  unit: z.string().trim().min(1).max(40),
  min_price: z.number().nonnegative().max(100000),
  avg_price: z.number().nonnegative().max(100000),
  max_price: z.number().nonnegative().max(100000),
  variation_pct: z.number().min(-100).max(500),
  trend: z.enum(['up', 'down', 'stable']),
  notes: z.string().trim().max(240).optional().default(''),
});

const batchQuotesSchema = z.object({
  region: z.string().trim().min(1).max(40).optional(),
  quotes: z.array(quoteItemUpdateSchema).min(1).max(100),
});

const quoteRegionUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  short_name: z.string().trim().min(2).max(40),
  source_label: z.string().trim().min(2).max(140),
  source_url: z.string().trim().max(350).optional().default(''),
  fallback_url: z.string().trim().max(350).optional().default(''),
  parser_type: z.enum([
    'ceasajuazeiro',
    'prohort_ceasa',
    'irece_noticias',
    'agrolink_localidade',
    'generic_html',
    'manual',
  ]),
  fallback_parser_type: z.enum([
    'ceasajuazeiro',
    'prohort_ceasa',
    'irece_noticias',
    'agrolink_localidade',
    'generic_html',
    'manual',
  ]),
  auto_sync_enabled: z.boolean(),
  is_active: z.boolean(),
  display_order: z.number().int().min(0).max(999).optional(),
});

const supplierPayloadSchema = z.object({
  name: z.string().trim().min(2, 'Nome do fornecedor é obrigatório.').max(120),
  category: z.string().trim().min(2, 'Categoria é obrigatória.').max(80),
  description: z.string().trim().max(400).optional().default(''),
  website_url: z
    .string()
    .trim()
    .max(250)
    .optional()
    .default('')
    .refine(isSafeHttpUrl, 'URL do site oficial deve começar com http:// ou https://.'),
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida.')
    .optional()
    .default('#1B7A43'),
  display_order: z.coerce.number().int().min(0).max(9999).optional().default(0),
  remove_logo: z.enum(['true', 'false']).optional(),
});

const popupPayloadSchema = z
  .object({
    title: z.string().trim().min(3, 'Título do anúncio é obrigatório.').max(140),
    description: z.string().trim().min(5, 'Descrição é obrigatória.').max(600),
    badge_text: z.string().trim().max(60).optional().default('Comunicado Agricom'),
    cta_label: z.string().trim().min(2).max(60).optional().default('Saiba mais'),
    cta_type: z.enum(['whatsapp', 'link', 'section']).default('whatsapp'),
    cta_target: z.string().trim().max(300).optional().default(''),
    is_active: z
      .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
      .transform((v) => v === true || v === 'true' || v === '1')
      .default(true),
    priority: z.coerce.number().int().min(1).max(999).optional().default(1),
    remove_image: z.enum(['true', 'false']).optional(),
  })
  .refine(
    (d) => d.cta_type !== 'link' || (d.cta_target.length > 0 && isSafeHttpUrl(d.cta_target)),
    { message: 'Quando a ação for link externo, informe uma URL http:// ou https:// válida.' }
  );

const settingsSchema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'Informe um WhatsApp válido com DDD.'),
  whatsapp_default_message: z.string().trim().min(3).max(400),
  instagram_url: z.string().trim().url('Informe uma URL válida para o Instagram.').max(250),
  instagram_handle: z.string().trim().min(2).max(80),
  commercial_email: z.string().trim().email('E-mail comercial inválido.').max(150),
  store_hours_irece: z.string().trim().min(3).max(140),
  store_hours_petrolina: z.string().trim().min(3).max(140),
});

router.get('/overview', (_req, res) => {
  const suppliersCount = Number(db.prepare('SELECT COUNT(*) AS c FROM suppliers').get()?.c ?? 0);
  const quotesCount = Number(db.prepare('SELECT COUNT(*) AS c FROM market_quotes').get()?.c ?? 0);
  const regionsCount = Number(
    db.prepare('SELECT COUNT(*) AS c FROM quote_regions WHERE is_active = 1').get()?.c ?? 0
  );
  const activePopupsCount = Number(
    db.prepare('SELECT COUNT(*) AS c FROM popup_announcements WHERE is_active = 1').get()?.c ?? 0
  );
  const newContactsCount = Number(
    db.prepare("SELECT COUNT(*) AS c FROM contact_requests WHERE status = 'novo'").get()?.c ?? 0
  );
  const totalContactsCount = Number(
    db.prepare('SELECT COUNT(*) AS c FROM contact_requests').get()?.c ?? 0
  );

  const quotes = listMarketQuotes();
  const weatherLastUpdated = getWeatherLastUpdated();
  const syncLogs = toPlainRows(
    db.prepare('SELECT * FROM sync_logs ORDER BY id DESC LIMIT 12').all()
  );

  res.json({
    counts: {
      suppliers: suppliersCount,
      quotes: quotesCount,
      regions: regionsCount,
      activePopups: activePopupsCount,
      newContacts: newContactsCount,
      totalContacts: totalContactsCount,
    },
    timestamps: {
      quotesLastUpdated: quotes.lastUpdated,
      weatherLastUpdated,
    },
    syncLogs,
  });
});

// Climatologia e Cotações
router.post('/weather/refresh', async (_req, res, next) => {
  try {
    const result = await getWeatherForAllRegions(true);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/quotes', (_req, res) => {
  res.json(listMarketQuotes(false));
});

router.get('/quote-regions', (_req, res) => {
  res.json({ regions: listQuoteRegions(false) });
});

router.put('/quote-regions/:slug', (req, res) => {
  const slug = String(req.params.slug || '').trim();
  const existing = toPlainRow<{ slug: string; display_order: number }>(
    db.prepare('SELECT slug, display_order FROM quote_regions WHERE slug = ?').get(slug)
  );
  if (!existing) {
    res.status(404).json({ error: 'Região não encontrada.' });
    return;
  }

  const parsed = quoteRegionUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Configuração de região inválida.',
    });
    return;
  }

  const d = parsed.data;
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE quote_regions
     SET name = ?, short_name = ?, source_label = ?, source_url = ?, fallback_url = ?,
         parser_type = ?, fallback_parser_type = ?, auto_sync_enabled = ?, is_active = ?,
         display_order = ?, updated_at = ?
     WHERE slug = ?`
  ).run(
    d.name,
    d.short_name,
    d.source_label,
    d.source_url,
    d.fallback_url,
    d.parser_type,
    d.fallback_parser_type,
    d.auto_sync_enabled ? 1 : 0,
    d.is_active ? 1 : 0,
    d.display_order ?? existing.display_order,
    now,
    slug
  );

  const region = toPlainRow(db.prepare('SELECT * FROM quote_regions WHERE slug = ?').get(slug));
  res.json({ region, ...listMarketQuotes(false) });
});

router.post('/quotes/sync', async (req, res, next) => {
  try {
    const regionSlug =
      typeof req.body?.region === 'string' && req.body.region.trim()
        ? req.body.region.trim()
        : undefined;
    const syncResult = await syncMarketQuotesFromSources(regionSlug);
    const quotes = listMarketQuotes(false);
    res.json({
      syncResult,
      ...quotes,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/quotes/batch', (req, res) => {
  const parsed = batchQuotesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados de cotações inválidos.' });
    return;
  }

  const now = new Date().toISOString();
  const updateStmt = db.prepare(`
    UPDATE market_quotes
    SET unit = ?, min_price = ?, avg_price = ?, max_price = ?, variation_pct = ?, trend = ?, notes = ?, source = ?, updated_at = ?
    WHERE id = ?
  `);

  db.exec('BEGIN');
  try {
    for (const q of parsed.data.quotes) {
      updateStmt.run(
        q.unit,
        q.min_price,
        q.avg_price,
        q.max_price,
        q.variation_pct,
        q.trend,
        q.notes || '',
        'Painel Administrativo Agricom',
        now,
        q.id
      );
    }
    if (parsed.data.region) {
      db.prepare(
        `UPDATE quote_regions
         SET last_sync_at = ?, last_sync_status = 'success',
             last_sync_message = 'Valores ajustados manualmente no Painel Admin.', updated_at = ?
         WHERE slug = ?`
      ).run(now, now, parsed.data.region);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  db.prepare(
    'INSERT INTO sync_logs (module, status, source, message, updated_count, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    'quotes',
    'success',
    'Painel Administrativo Agricom',
    `${parsed.data.quotes.length} cotações atualizadas manualmente pela equipe Agricom.`,
    parsed.data.quotes.length,
    now
  );

  res.json(listMarketQuotes(false));
});

router.put('/quotes/:id', (req, res) => {
  const id = Number(req.params.id);
  const parsed = quoteItemUpdateSchema.safeParse({ ...req.body, id });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const now = new Date().toISOString();
  const q = parsed.data;
  const info = db
    .prepare(
      `UPDATE market_quotes
       SET unit = ?, min_price = ?, avg_price = ?, max_price = ?, variation_pct = ?, trend = ?, notes = ?, source = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(
      q.unit,
      q.min_price,
      q.avg_price,
      q.max_price,
      q.variation_pct,
      q.trend,
      q.notes || '',
      'Painel Administrativo Agricom',
      now,
      id
    );

  if (Number(info.changes) === 0) {
    res.status(404).json({ error: 'Cotação não encontrada.' });
    return;
  }

  const updated = toPlainRow(db.prepare('SELECT * FROM market_quotes WHERE id = ?').get(id));
  res.json({ quote: updated });
});

// Fornecedores
router.get('/suppliers', (_req, res) => {
  const suppliers = toPlainRows(
    db.prepare('SELECT * FROM suppliers ORDER BY display_order ASC, id ASC').all()
  );
  res.json({ suppliers });
});

router.post('/suppliers', uploadSupplierLogo.single('logo'), (req, res) => {
  const parsed = supplierPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) removeUploadedFile(`/uploads/suppliers/${req.file.filename}`);
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados do fornecedor inválidos.' });
    return;
  }

  const data = parsed.data;
  const now = new Date().toISOString();
  const logoUrl = req.file ? `/uploads/suppliers/${req.file.filename}` : '';
  const maxOrderRow = db.prepare('SELECT COALESCE(MAX(display_order), 0) AS m FROM suppliers').get();
  const order = data.display_order > 0 ? data.display_order : Number(maxOrderRow?.m ?? 0) + 1;

  const result = db
    .prepare(
      `INSERT INTO suppliers (name, category, description, website_url, logo_url, accent_color, display_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.name,
      data.category,
      data.description,
      data.website_url,
      logoUrl,
      data.accent_color,
      order,
      now,
      now
    );

  const supplier = toPlainRow(
    db.prepare('SELECT * FROM suppliers WHERE id = ?').get(Number(result.lastInsertRowid))
  );
  res.status(201).json({ supplier });
});

router.put('/suppliers/:id', uploadSupplierLogo.single('logo'), (req, res) => {
  const id = Number(req.params.id);
  const existing = toPlainRow<{ id: number; logo_url: string; display_order: number }>(
    db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id)
  );
  if (!existing) {
    if (req.file) removeUploadedFile(`/uploads/suppliers/${req.file.filename}`);
    res.status(404).json({ error: 'Fornecedor não encontrado.' });
    return;
  }

  const parsed = supplierPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) removeUploadedFile(`/uploads/suppliers/${req.file.filename}`);
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const data = parsed.data;
  let logoUrl = existing.logo_url;

  if (req.file) {
    removeUploadedFile(existing.logo_url);
    logoUrl = `/uploads/suppliers/${req.file.filename}`;
  } else if (data.remove_logo === 'true') {
    removeUploadedFile(existing.logo_url);
    logoUrl = '';
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE suppliers
     SET name = ?, category = ?, description = ?, website_url = ?, logo_url = ?, accent_color = ?, display_order = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    data.name,
    data.category,
    data.description,
    data.website_url,
    logoUrl,
    data.accent_color,
    data.display_order || existing.display_order,
    now,
    id
  );

  const supplier = toPlainRow(db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id));
  res.json({ supplier });
});

router.delete('/suppliers/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = toPlainRow<{ id: number; logo_url: string }>(
    db.prepare('SELECT id, logo_url FROM suppliers WHERE id = ?').get(id)
  );
  if (!existing) {
    res.status(404).json({ error: 'Fornecedor não encontrado.' });
    return;
  }

  removeUploadedFile(existing.logo_url);
  db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Solicitações de Contato
router.get('/contacts', (_req, res) => {
  const rows = toPlainRows<{
    id: number;
    name: string;
    phone: string;
    email: string;
    unit: string;
    subject: string;
    message: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>(db.prepare('SELECT * FROM contact_requests ORDER BY id DESC').all());

  const contacts = rows.map((c) => ({
    ...c,
    whatsapp_link: buildWhatsAppLink(
      c.phone,
      `Olá ${c.name}! Recebemos sua mensagem sobre "${c.subject || 'atendimento Agricom'}" no site da Agricom Produtos Agrícolas.`
    ),
  }));

  res.json({ contacts });
});

router.patch('/contacts/:id', (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({ status: z.enum(['novo', 'em_contato', 'concluido']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Status inválido.' });
    return;
  }

  const now = new Date().toISOString();
  const info = db
    .prepare('UPDATE contact_requests SET status = ?, updated_at = ? WHERE id = ?')
    .run(parsed.data.status, now, id);
  if (Number(info.changes) === 0) {
    res.status(404).json({ error: 'Solicitação não encontrada.' });
    return;
  }

  const contact = toPlainRow(db.prepare('SELECT * FROM contact_requests WHERE id = ?').get(id));
  res.json({ contact });
});

router.delete('/contacts/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM contact_requests WHERE id = ?').run(id);
  if (Number(info.changes) === 0) {
    res.status(404).json({ error: 'Solicitação não encontrada.' });
    return;
  }
  res.json({ ok: true });
});

// Anúncios Popup
router.get('/popups', (_req, res) => {
  const popups = toPlainRows(
    db.prepare('SELECT * FROM popup_announcements ORDER BY priority ASC, id DESC').all()
  );
  res.json({ popups });
});

router.post('/popups', uploadPopupImage.single('image'), (req, res) => {
  const parsed = popupPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) removeUploadedFile(`/uploads/popups/${req.file.filename}`);
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados do anúncio inválidos.' });
    return;
  }

  const d = parsed.data;
  const now = new Date().toISOString();
  const imageUrl = req.file ? `/uploads/popups/${req.file.filename}` : '';

  const result = db
    .prepare(
      `INSERT INTO popup_announcements (
        title, description, badge_text, image_url, cta_label, cta_type, cta_target, is_active, priority, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.title,
      d.description,
      d.badge_text,
      imageUrl,
      d.cta_label,
      d.cta_type,
      d.cta_target,
      d.is_active ? 1 : 0,
      d.priority,
      now,
      now
    );

  const popup = toPlainRow(
    db.prepare('SELECT * FROM popup_announcements WHERE id = ?').get(Number(result.lastInsertRowid))
  );
  res.status(201).json({ popup });
});

router.put('/popups/:id', uploadPopupImage.single('image'), (req, res) => {
  const id = Number(req.params.id);
  const existing = toPlainRow<{ id: number; image_url: string }>(
    db.prepare('SELECT * FROM popup_announcements WHERE id = ?').get(id)
  );
  if (!existing) {
    if (req.file) removeUploadedFile(`/uploads/popups/${req.file.filename}`);
    res.status(404).json({ error: 'Anúncio não encontrado.' });
    return;
  }

  const parsed = popupPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) removeUploadedFile(`/uploads/popups/${req.file.filename}`);
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const d = parsed.data;
  let imageUrl = existing.image_url;
  if (req.file) {
    removeUploadedFile(existing.image_url);
    imageUrl = `/uploads/popups/${req.file.filename}`;
  } else if (d.remove_image === 'true') {
    removeUploadedFile(existing.image_url);
    imageUrl = '';
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE popup_announcements
     SET title = ?, description = ?, badge_text = ?, image_url = ?, cta_label = ?, cta_type = ?, cta_target = ?, is_active = ?, priority = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    d.title,
    d.description,
    d.badge_text,
    imageUrl,
    d.cta_label,
    d.cta_type,
    d.cta_target,
    d.is_active ? 1 : 0,
    d.priority,
    now,
    id
  );

  const popup = toPlainRow(db.prepare('SELECT * FROM popup_announcements WHERE id = ?').get(id));
  res.json({ popup });
});

router.patch('/popups/:id/toggle', (req, res) => {
  const id = Number(req.params.id);
  const existing = toPlainRow<{ id: number; is_active: number }>(
    db.prepare('SELECT id, is_active FROM popup_announcements WHERE id = ?').get(id)
  );
  if (!existing) {
    res.status(404).json({ error: 'Anúncio não encontrado.' });
    return;
  }

  const nextActive = existing.is_active ? 0 : 1;
  db.prepare('UPDATE popup_announcements SET is_active = ?, updated_at = ? WHERE id = ?').run(
    nextActive,
    new Date().toISOString(),
    id
  );
  const popup = toPlainRow(db.prepare('SELECT * FROM popup_announcements WHERE id = ?').get(id));
  res.json({ popup });
});

router.delete('/popups/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = toPlainRow<{ id: number; image_url: string }>(
    db.prepare('SELECT id, image_url FROM popup_announcements WHERE id = ?').get(id)
  );
  if (!existing) {
    res.status(404).json({ error: 'Anúncio não encontrado.' });
    return;
  }
  removeUploadedFile(existing.image_url);
  db.prepare('DELETE FROM popup_announcements WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Configurações Comerciais
router.get('/settings', (_req, res) => {
  res.json({
    settings: getSettingsMap(),
    preview: getPublicSiteConfig(),
  });
});

router.put('/settings', (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Configurações inválidas.' });
    return;
  }

  const now = new Date().toISOString();
  const upsert = db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);

  db.exec('BEGIN');
  try {
    for (const [key, value] of Object.entries(parsed.data)) {
      upsert.run(key, String(value), now);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({
    settings: getSettingsMap(),
    preview: getPublicSiteConfig(),
  });
});

export default router;
