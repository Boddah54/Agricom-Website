import { Router } from 'express';
import { z } from 'zod';
import { db, toPlainRow, toPlainRows } from '../db/database.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { getPublicSiteConfig } from '../services/settingsService.js';
import { getWeatherForAllRegions } from '../services/weatherService.js';
import { listMarketQuotes } from '../services/quotesService.js';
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

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'agricom-backend', timestamp: new Date().toISOString() });
});

router.get('/site-config', (_req, res) => {
  res.json(getPublicSiteConfig());
});

router.get('/suppliers', (_req, res) => {
  const suppliers = toPlainRows(
    db
      .prepare(
        `SELECT id, name, category, description, website_url, logo_url, accent_color, display_order
         FROM suppliers
         ORDER BY display_order ASC, id ASC`
      )
      .all()
  );
  res.json({ suppliers });
});

router.get('/weather', async (_req, res, next) => {
  try {
    const weather = await getWeatherForAllRegions(false);
    res.json(weather);
  } catch (err) {
    next(err);
  }
});

router.get('/quotes', (_req, res) => {
  const quotes = listMarketQuotes(true);
  const lastSyncRow = toPlainRow(
    db
      .prepare("SELECT status, source, message, updated_count, created_at FROM sync_logs WHERE module = 'quotes' ORDER BY id DESC LIMIT 1")
      .get()
  );
  res.json({
    ...quotes,
    lastSync: lastSyncRow,
  });
});

router.get('/popups/active', (_req, res) => {
  const popups = toPlainRows(
    db
      .prepare(
        `SELECT id, title, description, badge_text, image_url, cta_label, cta_type, cta_target, priority, updated_at
         FROM popup_announcements
         WHERE is_active = 1
         ORDER BY priority ASC, id DESC`
      )
      .all()
  );
  res.json({ popups });
});

router.post('/contact', contactLimiter, (req, res) => {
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

  const result = db
    .prepare(
      `INSERT INTO contact_requests (name, phone, email, unit, subject, message, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'novo', ?, ?)`
    )
    .run(
      data.name,
      cleanPhone || data.phone,
      data.email || '',
      data.unit,
      data.subject || 'Contato pelo site',
      data.message,
      now,
      now
    );

  res.status(201).json({
    ok: true,
    id: Number(result.lastInsertRowid),
    message: 'Solicitação enviada com sucesso! Nossa equipe entrará em contato em breve.',
  });
});

export default router;
