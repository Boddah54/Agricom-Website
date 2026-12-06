import { Router } from 'express';
import { z } from 'zod';
import { execute, query, queryOne, withTransaction } from '../db/database.js';
import { requireAdmin, verifySameOrigin } from '../middleware/auth.js';
import {
  removeUploadedFile,
  uploadFileToStorage,
  uploadPopupImage,
  uploadStoreImage,
  uploadSupplierLogo,
} from '../middleware/upload.js';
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

const storePayloadSchema = z.object({
  badge: z.string().trim().min(2, 'Informe o tipo da unidade (ex.: Matriz, Filial).').max(40).default('Filial'),
  name: z.string().trim().min(2, 'Nome da unidade é obrigatório.').max(120),
  address: z.string().trim().min(3, 'Endereço é obrigatório.').max(200),
  city_state: z.string().trim().min(2, 'Cidade/UF é obrigatório.').max(80),
  coverage: z.string().trim().max(300).optional().default(''),
  hours: z.string().trim().max(160).optional().default(''),
  maps_query: z.string().trim().max(250).optional().default(''),
  whatsapp_number: z.string().trim().max(40).optional().default(''),
  display_order: z.coerce.number().int().min(0).max(9999).optional().default(0),
  remove_image: z.enum(['true', 'false']).optional(),
});

const settingsSchema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'Informe um WhatsApp válido com DDD.'),
  whatsapp_default_message: z.string().trim().min(3).max(400),
  instagram_url: z.string().trim().url('Informe uma URL válida para o Instagram.').max(250),
  instagram_handle: z.string().trim().min(2).max(80),
  commercial_email: z.string().trim().email('E-mail comercial inválido.').max(150),
  store_hours_irece: z.string().trim().min(3).max(140).optional(),
  store_hours_petrolina: z.string().trim().min(3).max(140).optional(),
});

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      suppliersRow,
      quotesRow,
      regionsRow,
      activePopupsRow,
      newContactsRow,
      totalContactsRow,
      storesRow,
      quotes,
      weatherLastUpdated,
      syncLogs,
    ] = await Promise.all([
      queryOne<{ c: string | number }>('SELECT COUNT(*) AS c FROM suppliers'),
      queryOne<{ c: string | number }>('SELECT COUNT(*) AS c FROM market_quotes'),
      queryOne<{ c: string | number }>('SELECT COUNT(*) AS c FROM quote_regions WHERE is_active = 1'),
      queryOne<{ c: string | number }>(
        'SELECT COUNT(*) AS c FROM popup_announcements WHERE is_active = 1'
      ),
      queryOne<{ c: string | number }>(
        "SELECT COUNT(*) AS c FROM contact_requests WHERE status = 'novo'"
      ),
      queryOne<{ c: string | number }>('SELECT COUNT(*) AS c FROM contact_requests'),
      queryOne<{ c: string | number }>('SELECT COUNT(*) AS c FROM stores'),
      listMarketQuotes(),
      getWeatherLastUpdated(),
      query('SELECT * FROM sync_logs ORDER BY id DESC LIMIT 12'),
    ]);

    res.json({
      counts: {
        suppliers: Number(suppliersRow?.c ?? 0),
        quotes: Number(quotesRow?.c ?? 0),
        regions: Number(regionsRow?.c ?? 0),
        activePopups: Number(activePopupsRow?.c ?? 0),
        newContacts: Number(newContactsRow?.c ?? 0),
        totalContacts: Number(totalContactsRow?.c ?? 0),
        stores: Number(storesRow?.c ?? 0),
      },
      timestamps: {
        quotesLastUpdated: quotes.lastUpdated,
        weatherLastUpdated,
      },
      syncLogs,
    });
  } catch (err) {
    next(err);
  }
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

router.get('/quotes', async (_req, res, next) => {
  try {
    res.json(await listMarketQuotes(false));
  } catch (err) {
    next(err);
  }
});

router.get('/quote-regions', async (_req, res, next) => {
  try {
    res.json({ regions: await listQuoteRegions(false) });
  } catch (err) {
    next(err);
  }
});

router.put('/quote-regions/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').trim();
    const existing = await queryOne<{ slug: string; display_order: number }>(
      'SELECT slug, display_order FROM quote_regions WHERE slug = $1',
      [slug]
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
    await execute(
      `UPDATE quote_regions
       SET name = $1, short_name = $2, source_label = $3, source_url = $4, fallback_url = $5,
           parser_type = $6, fallback_parser_type = $7, auto_sync_enabled = $8, is_active = $9,
           display_order = $10, updated_at = $11
       WHERE slug = $12`,
      [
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
        slug,
      ]
    );

    const region = await queryOne('SELECT * FROM quote_regions WHERE slug = $1', [slug]);
    res.json({ region, ...(await listMarketQuotes(false)) });
  } catch (err) {
    next(err);
  }
});

router.post('/quotes/sync', async (req, res, next) => {
  try {
    const regionSlug =
      typeof req.body?.region === 'string' && req.body.region.trim()
        ? req.body.region.trim()
        : undefined;
    const syncResult = await syncMarketQuotesFromSources(regionSlug);
    const quotes = await listMarketQuotes(false);
    res.json({
      syncResult,
      ...quotes,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/quotes/batch', async (req, res, next) => {
  try {
    const parsed = batchQuotesSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Dados de cotações inválidos.' });
      return;
    }

    const now = new Date().toISOString();

    await withTransaction(async (client) => {
      for (const q of parsed.data.quotes) {
        await client.query(
          `UPDATE market_quotes
           SET unit = $1, min_price = $2, avg_price = $3, max_price = $4,
               variation_pct = $5, trend = $6, notes = $7, source = $8, updated_at = $9
           WHERE id = $10`,
          [
            q.unit,
            q.min_price,
            q.avg_price,
            q.max_price,
            q.variation_pct,
            q.trend,
            q.notes || '',
            'Painel Administrativo Agricom',
            now,
            q.id,
          ]
        );
      }
      if (parsed.data.region) {
        await client.query(
          `UPDATE quote_regions
           SET last_sync_at = $1, last_sync_status = 'success',
               last_sync_message = 'Valores ajustados manualmente no Painel Admin.', updated_at = $2
           WHERE slug = $3`,
          [now, now, parsed.data.region]
        );
      }
    });

    await execute(
      'INSERT INTO sync_logs (module, status, source, message, updated_count, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [
        'quotes',
        'success',
        'Painel Administrativo Agricom',
        `${parsed.data.quotes.length} cotações atualizadas manualmente pela equipe Agricom.`,
        parsed.data.quotes.length,
        now,
      ]
    );

    res.json(await listMarketQuotes(false));
  } catch (err) {
    next(err);
  }
});

router.put('/quotes/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = quoteItemUpdateSchema.safeParse({ ...req.body, id });
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const now = new Date().toISOString();
    const q = parsed.data;
    const updated = await queryOne(
      `UPDATE market_quotes
       SET unit = $1, min_price = $2, avg_price = $3, max_price = $4,
           variation_pct = $5, trend = $6, notes = $7, source = $8, updated_at = $9
       WHERE id = $10
       RETURNING *`,
      [
        q.unit,
        q.min_price,
        q.avg_price,
        q.max_price,
        q.variation_pct,
        q.trend,
        q.notes || '',
        'Painel Administrativo Agricom',
        now,
        id,
      ]
    );

    if (!updated) {
      res.status(404).json({ error: 'Cotação não encontrada.' });
      return;
    }

    res.json({ quote: updated });
  } catch (err) {
    next(err);
  }
});

// Fornecedores
router.get('/suppliers', async (_req, res, next) => {
  try {
    const suppliers = await query('SELECT * FROM suppliers ORDER BY display_order ASC, id ASC');
    res.json({ suppliers });
  } catch (err) {
    next(err);
  }
});

router.post('/suppliers', uploadSupplierLogo.single('logo'), async (req, res, next) => {
  let uploadedLogoUrl = '';
  try {
    const parsed = supplierPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dados do fornecedor inválidos.',
      });
      return;
    }

    const data = parsed.data;
    const now = new Date().toISOString();
    if (req.file) {
      uploadedLogoUrl = await uploadFileToStorage(req.file, 'suppliers');
    }

    const maxOrderRow = await queryOne<{ m: string | number }>(
      'SELECT COALESCE(MAX(display_order), 0) AS m FROM suppliers'
    );
    const order = data.display_order > 0 ? data.display_order : Number(maxOrderRow?.m ?? 0) + 1;

    const supplier = await queryOne(
      `INSERT INTO suppliers (name, category, description, website_url, logo_url, accent_color, display_order, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        data.name,
        data.category,
        data.description,
        data.website_url,
        uploadedLogoUrl,
        data.accent_color,
        order,
        now,
        now,
      ]
    );

    res.status(201).json({ supplier });
  } catch (err) {
    if (uploadedLogoUrl) {
      await removeUploadedFile(uploadedLogoUrl);
    }
    next(err);
  }
});

router.put('/suppliers/:id', uploadSupplierLogo.single('logo'), async (req, res, next) => {
  let newUploadedUrl = '';
  try {
    const id = Number(req.params.id);
    const existing = await queryOne<{ id: number; logo_url: string; display_order: number }>(
      'SELECT * FROM suppliers WHERE id = $1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Fornecedor não encontrado.' });
      return;
    }

    const parsed = supplierPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const data = parsed.data;
    let logoUrl = existing.logo_url;

    if (req.file) {
      newUploadedUrl = await uploadFileToStorage(req.file, 'suppliers');
      logoUrl = newUploadedUrl;
    } else if (data.remove_logo === 'true') {
      logoUrl = '';
    }

    const now = new Date().toISOString();
    const supplier = await queryOne(
      `UPDATE suppliers
       SET name = $1, category = $2, description = $3, website_url = $4, logo_url = $5,
           accent_color = $6, display_order = $7, updated_at = $8
       WHERE id = $9
       RETURNING *`,
      [
        data.name,
        data.category,
        data.description,
        data.website_url,
        logoUrl,
        data.accent_color,
        data.display_order || existing.display_order,
        now,
        id,
      ]
    );

    if ((newUploadedUrl || data.remove_logo === 'true') && existing.logo_url) {
      await removeUploadedFile(existing.logo_url);
    }

    res.json({ supplier });
  } catch (err) {
    if (newUploadedUrl) {
      await removeUploadedFile(newUploadedUrl);
    }
    next(err);
  }
});

router.delete('/suppliers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne<{ id: number; logo_url: string }>(
      'SELECT id, logo_url FROM suppliers WHERE id = $1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Fornecedor não encontrado.' });
      return;
    }

    await removeUploadedFile(existing.logo_url);
    await execute('DELETE FROM suppliers WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Lojas / Unidades (Matriz e Filiais)
router.get('/stores', async (_req, res, next) => {
  try {
    const stores = await query('SELECT * FROM stores ORDER BY display_order ASC, id ASC');
    res.json({ stores });
  } catch (err) {
    next(err);
  }
});

router.post('/stores', uploadStoreImage.single('image'), async (req, res, next) => {
  let uploadedImageUrl = '';
  try {
    const parsed = storePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dados da unidade inválidos.',
      });
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    if (req.file) {
      uploadedImageUrl = await uploadFileToStorage(req.file, 'stores');
    }

    const maxOrderRow = await queryOne<{ m: string | number }>(
      'SELECT COALESCE(MAX(display_order), 0) AS m FROM stores'
    );
    const order = d.display_order > 0 ? d.display_order : Number(maxOrderRow?.m ?? 0) + 1;

    const store = await queryOne(
      `INSERT INTO stores (
        badge, name, address, city_state, coverage, hours, maps_query, whatsapp_number, image_url, display_order, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        d.badge,
        d.name,
        d.address,
        d.city_state,
        d.coverage,
        d.hours,
        d.maps_query,
        d.whatsapp_number,
        uploadedImageUrl,
        order,
        now,
        now,
      ]
    );

    res.status(201).json({ store });
  } catch (err) {
    if (uploadedImageUrl) {
      await removeUploadedFile(uploadedImageUrl);
    }
    next(err);
  }
});

router.put('/stores/:id', uploadStoreImage.single('image'), async (req, res, next) => {
  let newUploadedUrl = '';
  try {
    const id = Number(req.params.id);
    const existing = await queryOne<{ id: number; image_url: string; display_order: number }>(
      'SELECT * FROM stores WHERE id = $1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Unidade não encontrada.' });
      return;
    }

    const parsed = storePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const d = parsed.data;
    let imageUrl = existing.image_url;
    if (req.file) {
      newUploadedUrl = await uploadFileToStorage(req.file, 'stores');
      imageUrl = newUploadedUrl;
    } else if (d.remove_image === 'true') {
      imageUrl = '';
    }

    const now = new Date().toISOString();
    const store = await queryOne(
      `UPDATE stores
       SET badge = $1, name = $2, address = $3, city_state = $4, coverage = $5, hours = $6,
           maps_query = $7, whatsapp_number = $8, image_url = $9, display_order = $10, updated_at = $11
       WHERE id = $12
       RETURNING *`,
      [
        d.badge,
        d.name,
        d.address,
        d.city_state,
        d.coverage,
        d.hours,
        d.maps_query,
        d.whatsapp_number,
        imageUrl,
        d.display_order || existing.display_order,
        now,
        id,
      ]
    );

    if ((newUploadedUrl || d.remove_image === 'true') && existing.image_url) {
      await removeUploadedFile(existing.image_url);
    }

    res.json({ store });
  } catch (err) {
    if (newUploadedUrl) {
      await removeUploadedFile(newUploadedUrl);
    }
    next(err);
  }
});

router.delete('/stores/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne<{ id: number; image_url: string }>(
      'SELECT id, image_url FROM stores WHERE id = $1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Unidade não encontrada.' });
      return;
    }
    await removeUploadedFile(existing.image_url);
    await execute('DELETE FROM stores WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Solicitações de Contato
router.get('/contacts', async (_req, res, next) => {
  try {
    const rows = await query<{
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
    }>('SELECT * FROM contact_requests ORDER BY id DESC');

    const contacts = rows.map((c) => ({
      ...c,
      whatsapp_link: buildWhatsAppLink(
        c.phone,
        `Olá ${c.name}! Recebemos sua mensagem sobre "${c.subject || 'atendimento Agricom'}" no site da Agricom Produtos Agrícolas.`
      ),
    }));

    res.json({ contacts });
  } catch (err) {
    next(err);
  }
});

router.patch('/contacts/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({ status: z.enum(['novo', 'em_contato', 'concluido']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Status inválido.' });
      return;
    }

    const now = new Date().toISOString();
    const contact = await queryOne(
      'UPDATE contact_requests SET status = $1, updated_at = $2 WHERE id = $3 RETURNING *',
      [parsed.data.status, now, id]
    );
    if (!contact) {
      res.status(404).json({ error: 'Solicitação não encontrada.' });
      return;
    }

    res.json({ contact });
  } catch (err) {
    next(err);
  }
});

router.delete('/contacts/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const info = await execute('DELETE FROM contact_requests WHERE id = $1', [id]);
    if (info.rowCount === 0) {
      res.status(404).json({ error: 'Solicitação não encontrada.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Anúncios Popup
router.get('/popups', async (_req, res, next) => {
  try {
    const popups = await query(
      'SELECT * FROM popup_announcements ORDER BY priority ASC, id DESC'
    );
    res.json({ popups });
  } catch (err) {
    next(err);
  }
});

router.post('/popups', uploadPopupImage.single('image'), async (req, res, next) => {
  let uploadedImageUrl = '';
  try {
    const parsed = popupPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dados do anúncio inválidos.',
      });
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    if (req.file) {
      uploadedImageUrl = await uploadFileToStorage(req.file, 'popups');
    }

    const popup = await queryOne(
      `INSERT INTO popup_announcements (
        title, description, badge_text, image_url, cta_label, cta_type, cta_target, is_active, priority, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        d.title,
        d.description,
        d.badge_text,
        uploadedImageUrl,
        d.cta_label,
        d.cta_type,
        d.cta_target,
        d.is_active ? 1 : 0,
        d.priority,
        now,
        now,
      ]
    );

    res.status(201).json({ popup });
  } catch (err) {
    if (uploadedImageUrl) {
      await removeUploadedFile(uploadedImageUrl);
    }
    next(err);
  }
});

router.put('/popups/:id', uploadPopupImage.single('image'), async (req, res, next) => {
  let newUploadedUrl = '';
  try {
    const id = Number(req.params.id);
    const existing = await queryOne<{ id: number; image_url: string }>(
      'SELECT * FROM popup_announcements WHERE id = $1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Anúncio não encontrado.' });
      return;
    }

    const parsed = popupPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const d = parsed.data;
    let imageUrl = existing.image_url;
    if (req.file) {
      newUploadedUrl = await uploadFileToStorage(req.file, 'popups');
      imageUrl = newUploadedUrl;
    } else if (d.remove_image === 'true') {
      imageUrl = '';
    }

    const now = new Date().toISOString();
    const popup = await queryOne(
      `UPDATE popup_announcements
       SET title = $1, description = $2, badge_text = $3, image_url = $4, cta_label = $5,
           cta_type = $6, cta_target = $7, is_active = $8, priority = $9, updated_at = $10
       WHERE id = $11
       RETURNING *`,
      [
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
        id,
      ]
    );

    if ((newUploadedUrl || d.remove_image === 'true') && existing.image_url) {
      await removeUploadedFile(existing.image_url);
    }

    res.json({ popup });
  } catch (err) {
    if (newUploadedUrl) {
      await removeUploadedFile(newUploadedUrl);
    }
    next(err);
  }
});

router.patch('/popups/:id/toggle', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne<{ id: number; is_active: number }>(
      'SELECT id, is_active FROM popup_announcements WHERE id = $1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Anúncio não encontrado.' });
      return;
    }

    const nextActive = existing.is_active ? 0 : 1;
    const popup = await queryOne(
      'UPDATE popup_announcements SET is_active = $1, updated_at = $2 WHERE id = $3 RETURNING *',
      [nextActive, new Date().toISOString(), id]
    );
    res.json({ popup });
  } catch (err) {
    next(err);
  }
});

router.delete('/popups/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne<{ id: number; image_url: string }>(
      'SELECT id, image_url FROM popup_announcements WHERE id = $1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Anúncio não encontrado.' });
      return;
    }
    await removeUploadedFile(existing.image_url);
    await execute('DELETE FROM popup_announcements WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Configurações Comerciais
router.get('/settings', async (_req, res, next) => {
  try {
    const [settings, preview] = await Promise.all([getSettingsMap(), getPublicSiteConfig()]);
    res.json({ settings, preview });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Configurações inválidas.' });
      return;
    }

    const now = new Date().toISOString();
    await withTransaction(async (client) => {
      for (const [key, value] of Object.entries(parsed.data)) {
        if (value === undefined) continue;
        await client.query(
          `INSERT INTO settings (key, value, updated_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
          [key, String(value), now]
        );
      }
    });

    const [settings, preview] = await Promise.all([getSettingsMap(), getPublicSiteConfig()]);
    res.json({ settings, preview });
  } catch (err) {
    next(err);
  }
});

export default router;
