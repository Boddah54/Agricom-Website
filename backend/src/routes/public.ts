import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { execute, query, queryOne } from '../db/database.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { getPublicSiteConfig } from '../services/settingsService.js';
import { getWeatherForAllRegions } from '../services/weatherService.js';
import { listMarketQuotes, syncMarketQuotesFromSources } from '../services/quotesService.js';
import { sanitizePhoneDigits } from '../utils/whatsapp.js';

const router = Router();

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message: 'Limite de envios atingido. Tente novamente em alguns minutos.',
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome completo.').max(120),
  phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'Informe um telefone/WhatsApp válido com DDD.'),
  email: z
    .string()
    .trim()
    .email('E-mail inválido.')
    .max(150)
    .optional()
    .or(z.literal('')),
  unit: z.enum(['irece', 'petrolina', 'geral']).default('geral'),
  subject: z.string().trim().max(120).optional().or(z.literal('')),
  message: z.string().trim().min(5, 'Escreva uma breve mensagem para nossa equipe.').max(2000),
});

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'agricom-backend', timestamp: new Date().toISOString() });
});

router.get('/site-config', async (_req, res, next) => {
  try {
    res.json(await getPublicSiteConfig());
  } catch (err) {
    next(err);
  }
});

router.get('/suppliers', async (_req, res, next) => {
  try {
    const suppliers = await query(
      `SELECT id, name, category, description, website_url, logo_url, accent_color, display_order
       FROM suppliers
       ORDER BY display_order ASC, id ASC`
    );
    res.json({ suppliers });
  } catch (err) {
    next(err);
  }
});

router.get('/weather', async (_req, res, next) => {
  try {
    const weather = await getWeatherForAllRegions(false);
    res.json(weather);
  } catch (err) {
    next(err);
  }
});

router.get('/quotes', async (_req, res, next) => {
  try {
    const quotes = await listMarketQuotes(true);
    const lastSyncRow = await queryOne(
      "SELECT status, source, message, updated_count, created_at FROM sync_logs WHERE module = 'quotes' ORDER BY id DESC LIMIT 1"
    );
    res.json({
      ...quotes,
      lastSync: lastSyncRow,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/popups/active', async (_req, res, next) => {
  try {
    const popups = await query(
      `SELECT id, title, description, badge_text, image_url, cta_label, cta_type, cta_target, priority, updated_at
       FROM popup_announcements
       WHERE is_active = 1
       ORDER BY priority ASC, id DESC`
    );
    res.json({ popups });
  } catch (err) {
    next(err);
  }
});

router.post('/contact', contactLimiter, async (req, res, next) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Verifique os campos do formulário.',
      });
      return;
    }

    const data = parsed.data;
    const now = new Date().toISOString();
    const cleanPhone = sanitizePhoneDigits(data.phone).replace(/^55/, '');

    const inserted = await queryOne<{ id: number }>(
      `INSERT INTO contact_requests (name, phone, email, unit, subject, message, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'novo', $7, $8)
       RETURNING id`,
      [
        data.name,
        cleanPhone || data.phone,
        data.email || '',
        data.unit,
        data.subject || 'Contato pelo site',
        data.message,
        now,
        now,
      ]
    );

    res.status(201).json({
      ok: true,
      id: Number(inserted?.id ?? 0),
      message: 'Solicitação enviada com sucesso! Nossa equipe entrará em contato em breve.',
    });
  } catch (err) {
    next(err);
  }
});

// Endpoint chamado pelo Vercel Cron Job para sincronizar cotações e limpar sessões/logs
router.all('/cron/sync-quotes', async (req, res, next) => {
  try {
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    const cronSecret = (process.env.CRON_SECRET || '').trim();

    if (cronSecret || isProd) {
      if (!cronSecret) {
        res.status(503).json({ error: 'CRON_SECRET não configurado no servidor.' });
        return;
      }

      const authHeader = String(req.headers.authorization || '');
      const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const headerToken = String(req.headers['x-cron-secret'] || '').trim();
      const provided = bearerToken || headerToken;

      if (!provided || !timingSafeMatch(provided, cronSecret)) {
        res.status(401).json({ error: 'Não autorizado.' });
        return;
      }
    }

    const quotesSync = await syncMarketQuotesFromSources();
    const weather = await getWeatherForAllRegions(false);

    await execute('DELETE FROM admin_sessions WHERE expires_at <= $1', [new Date().toISOString()]);
    await execute(
      `DELETE FROM sync_logs
       WHERE id NOT IN (SELECT id FROM sync_logs ORDER BY id DESC LIMIT 200)`
    );

    res.json({
      ok: true,
      quotesSync,
      weatherCities: weather.totalCities,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
