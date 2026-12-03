import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BACKEND_ROOT = path.resolve(__dirname, '../..');
export const DATA_DIR = path.join(BACKEND_ROOT, 'data');
export const UPLOADS_DIR = path.join(BACKEND_ROOT, 'uploads');
export const SUPPLIER_UPLOADS_DIR = path.join(UPLOADS_DIR, 'suppliers');
export const POPUP_UPLOADS_DIR = path.join(UPLOADS_DIR, 'popups');
export const DB_PATH = path.join(DATA_DIR, 'agricom.sqlite');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(SUPPLIER_UPLOADS_DIR, { recursive: true });
fs.mkdirSync(POPUP_UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
`);

export function toPlainRow<T = Record<string, unknown>>(row: unknown): T | null {
  if (!row || typeof row !== 'object') {
    return null;
  }
  return { ...(row as Record<string, unknown>) } as T;
}

export function toPlainRows<T = Record<string, unknown>>(rows: unknown[]): T[] {
  return rows.map((row) => ({ ...(row as Record<string, unknown>) }) as T);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_admin_sessions_token_hash ON admin_sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      parser_type TEXT NOT NULL DEFAULT 'prohort_ceasa' CHECK(parser_type IN ('ceasajuazeiro', 'prohort_ceasa', 'irece_noticias', 'agrolink_localidade', 'generic_html', 'manual')),
      fallback_parser_type TEXT NOT NULL DEFAULT 'ceasajuazeiro' CHECK(fallback_parser_type IN ('ceasajuazeiro', 'prohort_ceasa', 'irece_noticias', 'agrolink_localidade', 'generic_html', 'manual')),
      auto_sync_enabled INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 0,
      last_sync_at TEXT,
      last_sync_status TEXT,
      last_sync_message TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS market_quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      region TEXT NOT NULL,
      crop_slug TEXT NOT NULL,
      crop_name TEXT NOT NULL,
      unit TEXT NOT NULL,
      min_price REAL NOT NULL,
      avg_price REAL NOT NULL,
      max_price REAL NOT NULL,
      variation_pct REAL NOT NULL DEFAULT 0,
      trend TEXT NOT NULL DEFAULT 'stable' CHECK(trend IN ('up', 'down', 'stable')),
      source TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE(region, crop_slug)
    );

    CREATE TABLE IF NOT EXISTS weather_cache (
      region TEXT PRIMARY KEY,
      location_name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      payload_json TEXT NOT NULL,
      source TEXT NOT NULL,
      fetched_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module TEXT NOT NULL CHECK(module IN ('weather', 'quotes')),
      status TEXT NOT NULL CHECK(status IN ('success', 'partial', 'fallback', 'error')),
      source TEXT NOT NULL,
      message TEXT NOT NULL,
      updated_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  // Migração segura caso o SQLite já tenha sido criado com CHECK antigo de apenas 2 regiões
  const tableMeta = toPlainRow<{ sql: string }>(
    db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'market_quotes'").get()
  );
  if (tableMeta?.sql && tableMeta.sql.includes("CHECK(region IN ('irece', 'vale_sf'))")) {
    db.exec(`
      BEGIN;
      CREATE TABLE market_quotes_migrated (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        region TEXT NOT NULL,
        crop_slug TEXT NOT NULL,
        crop_name TEXT NOT NULL,
        unit TEXT NOT NULL,
        min_price REAL NOT NULL,
        avg_price REAL NOT NULL,
        max_price REAL NOT NULL,
        variation_pct REAL NOT NULL DEFAULT 0,
        trend TEXT NOT NULL DEFAULT 'stable' CHECK(trend IN ('up', 'down', 'stable')),
        source TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL,
        UNIQUE(region, crop_slug)
      );
      INSERT INTO market_quotes_migrated (
        id, region, crop_slug, crop_name, unit, min_price, avg_price, max_price, variation_pct, trend, source, notes, updated_at
      )
      SELECT id, region, crop_slug, crop_name, unit, min_price, avg_price, max_price, variation_pct, trend, source, notes, updated_at
      FROM market_quotes;
      DROP TABLE market_quotes;
      ALTER TABLE market_quotes_migrated RENAME TO market_quotes;
      COMMIT;
    `);
  }

  // Migração segura de quote_regions para incluir parsers 'agrolink_localidade' e 'irece_noticias'
  const regionTableMeta = toPlainRow<{ sql: string }>(
    db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'quote_regions'").get()
  );
  if (
    regionTableMeta?.sql &&
    (!regionTableMeta.sql.includes('agrolink_localidade') ||
      !regionTableMeta.sql.includes('irece_noticias'))
  ) {
    db.exec(`
      BEGIN;
      CREATE TABLE quote_regions_migrated (
        slug TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        short_name TEXT NOT NULL,
        state TEXT NOT NULL,
        source_label TEXT NOT NULL,
        source_url TEXT NOT NULL DEFAULT '',
        fallback_url TEXT NOT NULL DEFAULT '',
        parser_type TEXT NOT NULL DEFAULT 'prohort_ceasa' CHECK(parser_type IN ('ceasajuazeiro', 'prohort_ceasa', 'irece_noticias', 'agrolink_localidade', 'generic_html', 'manual')),
        fallback_parser_type TEXT NOT NULL DEFAULT 'ceasajuazeiro' CHECK(fallback_parser_type IN ('ceasajuazeiro', 'prohort_ceasa', 'irece_noticias', 'agrolink_localidade', 'generic_html', 'manual')),
        auto_sync_enabled INTEGER NOT NULL DEFAULT 1,
        is_active INTEGER NOT NULL DEFAULT 1,
        display_order INTEGER NOT NULL DEFAULT 0,
        last_sync_at TEXT,
        last_sync_status TEXT,
        last_sync_message TEXT,
        updated_at TEXT NOT NULL
      );
      INSERT INTO quote_regions_migrated (
        slug, name, short_name, state, source_label, source_url, fallback_url,
        parser_type, fallback_parser_type, auto_sync_enabled, is_active, display_order,
        last_sync_at, last_sync_status, last_sync_message, updated_at
      )
      SELECT slug, name, short_name, state, source_label, source_url, fallback_url,
        parser_type, fallback_parser_type, auto_sync_enabled, is_active, display_order,
        last_sync_at, last_sync_status, last_sync_message, updated_at
      FROM quote_regions;
      DROP TABLE quote_regions;
      ALTER TABLE quote_regions_migrated RENAME TO quote_regions;
      COMMIT;
    `);
  }

  const ireceRow = toPlainRow<{ source_url: string }>(
    db.prepare("SELECT source_url FROM quote_regions WHERE slug = 'irece'").get()
  );
  if (
    ireceRow &&
    (ireceRow.source_url.includes('ceasaba-salvador') ||
      ireceRow.source_url.includes('agrolink.com.br'))
  ) {
    db.prepare(`
      UPDATE quote_regions
      SET source_label = ?, source_url = ?, fallback_url = ?, parser_type = ?, fallback_parser_type = ?, updated_at = ?
      WHERE slug = 'irece'
    `).run(
      'Irecê Notícias — Mercado de Irecê (BA)',
      'https://www.irecenoticias.com.br/cotacoes/',
      'https://www.agrolink.com.br/cotacoes/ba/irece/',
      'irece_noticias',
      'agrolink_localidade',
      new Date().toISOString()
    );
  }

  // Migração segura de weather_cache para suportar todas as 26 cidades por slug
  const weatherTableMeta = toPlainRow<{ sql: string }>(
    db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'weather_cache'").get()
  );
  if (weatherTableMeta?.sql && weatherTableMeta.sql.includes("CHECK(region IN ('irece', 'vale_sf'))")) {
    db.exec(`
      BEGIN;
      CREATE TABLE weather_cache_migrated (
        region TEXT PRIMARY KEY,
        location_name TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        payload_json TEXT NOT NULL,
        source TEXT NOT NULL,
        fetched_at TEXT NOT NULL
      );
      INSERT INTO weather_cache_migrated (
        region, location_name, latitude, longitude, payload_json, source, fetched_at
      )
      SELECT region, location_name, latitude, longitude, payload_json, source, fetched_at
      FROM weather_cache;
      DROP TABLE weather_cache;
      ALTER TABLE weather_cache_migrated RENAME TO weather_cache;
      COMMIT;
    `);
  }
}
