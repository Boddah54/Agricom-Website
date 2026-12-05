import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

// Reutiliza dependências já instaladas no backend (pg, @supabase/supabase-js, dotenv)
const backendRequire = createRequire(path.join(WORKSPACE_ROOT, 'backend', 'package.json'));
const dotenv = backendRequire('dotenv');
const { Pool } = backendRequire('pg');
const { createClient } = backendRequire('@supabase/supabase-js');

const ENV_PATH = path.join(WORKSPACE_ROOT, 'backend', '.env');
if (fs.existsSync(ENV_PATH)) {
  dotenv.config({ path: ENV_PATH });
}

const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const BUCKET_NAME = (process.env.SUPABASE_STORAGE_BUCKET || 'agricom-uploads').trim() || 'agricom-uploads';

if (!DATABASE_URL) {
  console.error('Erro: DATABASE_URL não definida em backend/.env ou nas variáveis de ambiente.');
  process.exit(1);
}
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    'Erro: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY devem estar definidas em backend/.env.'
  );
  process.exit(1);
}

const SQLITE_PATH = path.join(WORKSPACE_ROOT, 'backend', 'data', 'agricom.sqlite');
if (!fs.existsSync(SQLITE_PATH)) {
  console.error(`Erro: banco SQLite não encontrado em ${SQLITE_PATH}`);
  process.exit(1);
}

const UPLOADS_ROOT = path.join(WORKSPACE_ROOT, 'backend', 'uploads');

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_admin_sessions_token_hash ON admin_sessions(token_hash);
  CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    website_url TEXT NOT NULL DEFAULT '',
    logo_url TEXT NOT NULL DEFAULT '',
    accent_color TEXT NOT NULL DEFAULT '#1B7A43',
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quote_regions (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    state TEXT NOT NULL,
    source_label TEXT NOT NULL,
    source_url TEXT NOT NULL DEFAULT '',
    fallback_url TEXT NOT NULL DEFAULT '',
    parser_type TEXT NOT NULL DEFAULT 'prohort_ceasa'
      CHECK(parser_type IN ('ceasajuazeiro', 'prohort_ceasa', 'irece_noticias', 'agrolink_localidade', 'generic_html', 'manual')),
    fallback_parser_type TEXT NOT NULL DEFAULT 'ceasajuazeiro'
      CHECK(fallback_parser_type IN ('ceasajuazeiro', 'prohort_ceasa', 'irece_noticias', 'agrolink_localidade', 'generic_html', 'manual')),
    auto_sync_enabled INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    last_sync_at TEXT,
    last_sync_status TEXT,
    last_sync_message TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS market_quotes (
    id SERIAL PRIMARY KEY,
    region TEXT NOT NULL,
    crop_slug TEXT NOT NULL,
    crop_name TEXT NOT NULL,
    unit TEXT NOT NULL,
    min_price DOUBLE PRECISION NOT NULL,
    avg_price DOUBLE PRECISION NOT NULL,
    max_price DOUBLE PRECISION NOT NULL,
    variation_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    trend TEXT NOT NULL DEFAULT 'stable' CHECK(trend IN ('up', 'down', 'stable')),
    source TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    UNIQUE(region, crop_slug)
  );

  CREATE TABLE IF NOT EXISTS weather_cache (
    region TEXT PRIMARY KEY,
    location_name TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    payload_json TEXT NOT NULL,
    source TEXT NOT NULL,
    fetched_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contact_requests (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'geral' CHECK(unit IN ('irece', 'petrolina', 'geral')),
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'novo' CHECK(status IN ('novo', 'em_contato', 'concluido')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS popup_announcements (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    badge_text TEXT NOT NULL DEFAULT 'Comunicado Agricom',
    image_url TEXT NOT NULL DEFAULT '',
    cta_label TEXT NOT NULL DEFAULT 'Falar no WhatsApp',
    cta_type TEXT NOT NULL DEFAULT 'whatsapp' CHECK(cta_type IN ('whatsapp', 'link', 'section')),
    cta_target TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    priority INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sync_logs (
    id SERIAL PRIMARY KEY,
    module TEXT NOT NULL CHECK(module IN ('weather', 'quotes')),
    status TEXT NOT NULL CHECK(status IN ('success', 'partial', 'fallback', 'error')),
    source TEXT NOT NULL,
    message TEXT NOT NULL,
    updated_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
`;

async function ensureStorageBucket(supabase) {
  const { data } = await supabase.storage.getBucket(BUCKET_NAME);
  if (data) return;
  const { error } = await supabase.storage.createBucket(BUCKET_NAME, {
    public: true,
    fileSizeLimit: 3 * 1024 * 1024,
  });
  if (error && !String(error.message || '').toLowerCase().includes('already exists')) {
    throw new Error(`Falha ao criar bucket "${BUCKET_NAME}": ${error.message}`);
  }
}

async function uploadLocalImages(supabase) {
  const urlMap = new Map();
  let uploadedCount = 0;

  for (const folder of ['suppliers', 'popups']) {
    const dirPath = path.join(UPLOADS_ROOT, folder);
    if (!fs.existsSync(dirPath)) continue;

    const files = fs.readdirSync(dirPath).filter((f) => !f.startsWith('.'));
    for (const fileName of files) {
      const fullPath = path.join(dirPath, fileName);
      if (!fs.statSync(fullPath).isFile()) continue;

      const ext = path.extname(fileName).toLowerCase();
      const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
      const storagePath = `${folder}/${fileName}`;
      const buffer = fs.readFileSync(fullPath);

      const { error } = await supabase.storage.from(BUCKET_NAME).upload(storagePath, buffer, {
        contentType,
        cacheControl: '604800',
        upsert: true,
      });

      if (error) {
        throw new Error(`Erro ao enviar ${storagePath}: ${error.message}`);
      }

      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(storagePath);
      urlMap.set(`/uploads/${folder}/${fileName}`, data.publicUrl);
      uploadedCount += 1;
    }
  }

  return { urlMap, uploadedCount };
}

function readSqliteSnapshot() {
  const sqlite = new DatabaseSync(SQLITE_PATH);
  try {
    return {
      adminUsers: sqlite.prepare('SELECT * FROM admin_users ORDER BY id ASC').all(),
      settings: sqlite.prepare('SELECT * FROM settings').all(),
      suppliers: sqlite.prepare('SELECT * FROM suppliers ORDER BY id ASC').all(),
      quoteRegions: sqlite.prepare('SELECT * FROM quote_regions ORDER BY display_order ASC').all(),
      marketQuotes: sqlite.prepare('SELECT * FROM market_quotes ORDER BY id ASC').all(),
      weatherCache: sqlite.prepare('SELECT * FROM weather_cache').all(),
      contactRequests: sqlite.prepare('SELECT * FROM contact_requests ORDER BY id ASC').all(),
      popups: sqlite.prepare('SELECT * FROM popup_announcements ORDER BY id ASC').all(),
      syncLogs: sqlite.prepare('SELECT * FROM sync_logs ORDER BY id DESC LIMIT 200').all().reverse(),
    };
  } finally {
    sqlite.close();
  }
}

async function run() {
  console.log('[migrate:supabase] Lendo snapshot SQLite local...');
  const data = readSqliteSnapshot();

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`[migrate:supabase] Verificando bucket "${BUCKET_NAME}" no Supabase Storage...`);
  await ensureStorageBucket(supabase);

  console.log('[migrate:supabase] Enviando logos e imagens locais para o Supabase Storage...');
  const { urlMap, uploadedCount } = await uploadLocalImages(supabase);
  console.log(`[migrate:supabase] ${uploadedCount} arquivo(s) enviado(s) para o Storage.`);

  const useSsl = process.env.DATABASE_SSL !== 'false';
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  });

  try {
    console.log('[migrate:supabase] Criando tabelas no Supabase PostgreSQL...');
    await pool.query(SCHEMA_SQL);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (const u of data.adminUsers) {
        await client.query(
          `INSERT INTO admin_users (id, username, password_hash, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (username) DO UPDATE SET
             password_hash = EXCLUDED.password_hash,
             updated_at = EXCLUDED.updated_at`,
          [u.id, u.username, u.password_hash, u.created_at, u.updated_at]
        );
      }

      for (const s of data.settings) {
        await client.query(
          `INSERT INTO settings (key, value, updated_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (key) DO UPDATE SET
             value = EXCLUDED.value,
             updated_at = EXCLUDED.updated_at`,
          [s.key, s.value, s.updated_at]
        );
      }

      for (const sup of data.suppliers) {
        const nextLogoUrl = urlMap.get(sup.logo_url) || sup.logo_url || '';
        await client.query(
          `INSERT INTO suppliers (
             id, name, category, description, website_url, logo_url, accent_color, display_order, created_at, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             category = EXCLUDED.category,
             description = EXCLUDED.description,
             website_url = EXCLUDED.website_url,
             logo_url = EXCLUDED.logo_url,
             accent_color = EXCLUDED.accent_color,
             display_order = EXCLUDED.display_order,
             updated_at = EXCLUDED.updated_at`,
          [
            sup.id,
            sup.name,
            sup.category,
            sup.description || '',
            sup.website_url || '',
            nextLogoUrl,
            sup.accent_color || '#1B7A43',
            sup.display_order ?? 0,
            sup.created_at,
            sup.updated_at,
          ]
        );
      }

      for (const r of data.quoteRegions) {
        await client.query(
          `INSERT INTO quote_regions (
             slug, name, short_name, state, source_label, source_url, fallback_url,
             parser_type, fallback_parser_type, auto_sync_enabled, is_active, display_order,
             last_sync_at, last_sync_status, last_sync_message, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
           ON CONFLICT (slug) DO UPDATE SET
             name = EXCLUDED.name,
             short_name = EXCLUDED.short_name,
             state = EXCLUDED.state,
             source_label = EXCLUDED.source_label,
             source_url = EXCLUDED.source_url,
             fallback_url = EXCLUDED.fallback_url,
             parser_type = EXCLUDED.parser_type,
             fallback_parser_type = EXCLUDED.fallback_parser_type,
             auto_sync_enabled = EXCLUDED.auto_sync_enabled,
             is_active = EXCLUDED.is_active,
             display_order = EXCLUDED.display_order,
             last_sync_at = EXCLUDED.last_sync_at,
             last_sync_status = EXCLUDED.last_sync_status,
             last_sync_message = EXCLUDED.last_sync_message,
             updated_at = EXCLUDED.updated_at`,
          [
            r.slug,
            r.name,
            r.short_name,
            r.state,
            r.source_label,
            r.source_url || '',
            r.fallback_url || '',
            r.parser_type,
            r.fallback_parser_type,
            r.auto_sync_enabled ?? 1,
            r.is_active ?? 1,
            r.display_order ?? 0,
            r.last_sync_at || null,
            r.last_sync_status || null,
            r.last_sync_message || null,
            r.updated_at,
          ]
        );
      }

      for (const q of data.marketQuotes) {
        await client.query(
          `INSERT INTO market_quotes (
             region, crop_slug, crop_name, unit, min_price, avg_price, max_price,
             variation_pct, trend, source, notes, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (region, crop_slug) DO UPDATE SET
             crop_name = EXCLUDED.crop_name,
             unit = EXCLUDED.unit,
             min_price = EXCLUDED.min_price,
             avg_price = EXCLUDED.avg_price,
             max_price = EXCLUDED.max_price,
             variation_pct = EXCLUDED.variation_pct,
             trend = EXCLUDED.trend,
             source = EXCLUDED.source,
             notes = EXCLUDED.notes,
             updated_at = EXCLUDED.updated_at`,
          [
            q.region,
            q.crop_slug,
            q.crop_name,
            q.unit,
            q.min_price,
            q.avg_price,
            q.max_price,
            q.variation_pct ?? 0,
            q.trend || 'stable',
            q.source,
            q.notes || '',
            q.updated_at,
          ]
        );
      }

      for (const w of data.weatherCache) {
        await client.query(
          `INSERT INTO weather_cache (region, location_name, latitude, longitude, payload_json, source, fetched_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (region) DO UPDATE SET
             location_name = EXCLUDED.location_name,
             latitude = EXCLUDED.latitude,
             longitude = EXCLUDED.longitude,
             payload_json = EXCLUDED.payload_json,
             source = EXCLUDED.source,
             fetched_at = EXCLUDED.fetched_at`,
          [w.region, w.location_name, w.latitude, w.longitude, w.payload_json, w.source, w.fetched_at]
        );
      }

      for (const c of data.contactRequests) {
        await client.query(
          `INSERT INTO contact_requests (id, name, phone, email, unit, subject, message, status, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             phone = EXCLUDED.phone,
             email = EXCLUDED.email,
             unit = EXCLUDED.unit,
             subject = EXCLUDED.subject,
             message = EXCLUDED.message,
             status = EXCLUDED.status,
             updated_at = EXCLUDED.updated_at`,
          [
            c.id,
            c.name,
            c.phone,
            c.email || '',
            c.unit || 'geral',
            c.subject || '',
            c.message,
            c.status || 'novo',
            c.created_at,
            c.updated_at,
          ]
        );
      }

      for (const p of data.popups) {
        const nextImageUrl = urlMap.get(p.image_url) || p.image_url || '';
        await client.query(
          `INSERT INTO popup_announcements (
             id, title, description, badge_text, image_url, cta_label, cta_type, cta_target,
             is_active, priority, created_at, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             description = EXCLUDED.description,
             badge_text = EXCLUDED.badge_text,
             image_url = EXCLUDED.image_url,
             cta_label = EXCLUDED.cta_label,
             cta_type = EXCLUDED.cta_type,
             cta_target = EXCLUDED.cta_target,
             is_active = EXCLUDED.is_active,
             priority = EXCLUDED.priority,
             updated_at = EXCLUDED.updated_at`,
          [
            p.id,
            p.title,
            p.description,
            p.badge_text || 'Comunicado Agricom',
            nextImageUrl,
            p.cta_label || 'Falar no WhatsApp',
            p.cta_type || 'whatsapp',
            p.cta_target || '',
            p.is_active ?? 1,
            p.priority ?? 1,
            p.created_at,
            p.updated_at,
          ]
        );
      }

      for (const l of data.syncLogs) {
        await client.query(
          `INSERT INTO sync_logs (id, module, status, source, message, updated_count, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [l.id, l.module, l.status, l.source, l.message, l.updated_count ?? 0, l.created_at]
        );
      }

      const serialTables = [
        'admin_users',
        'suppliers',
        'market_quotes',
        'contact_requests',
        'popup_announcements',
        'sync_logs',
      ];
      for (const table of serialTables) {
        await client.query(
          `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), (SELECT COUNT(*) > 0 FROM ${table}))`,
          [table]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          bucket: BUCKET_NAME,
          uploadedImages: uploadedCount,
          migrated: {
            adminUsers: data.adminUsers.length,
            settings: data.settings.length,
            suppliers: data.suppliers.length,
            quoteRegions: data.quoteRegions.length,
            marketQuotes: data.marketQuotes.length,
            weatherCache: data.weatherCache.length,
            contactRequests: data.contactRequests.length,
            popups: data.popups.length,
            syncLogs: data.syncLogs.length,
          },
        },
        null,
        2
      )
    );
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error('[migrate:supabase] Erro na migração:', err);
  process.exit(1);
});
