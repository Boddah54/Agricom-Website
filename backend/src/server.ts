import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import multer from 'multer';
import { BACKEND_ROOT, db, initDatabase, UPLOADS_DIR } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { assertProductionSecrets } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import { getWeatherForAllRegions } from './services/weatherService.js';
import { syncMarketQuotesFromSources } from './services/quotesService.js';

assertProductionSecrets();
initDatabase();
seedDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3001);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const FRONTEND_DIST_DIR = path.resolve(BACKEND_ROOT, '../frontend/dist');

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(compression());

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

app.use(
  cors({
    origin: FRONTEND_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  },
  express.static(UPLOADS_DIR, {
    maxAge: '7d',
  })
);

app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// Em produção, serve o frontend compilado (frontend/dist) no mesmo servidor/domínio
if (fs.existsSync(path.join(FRONTEND_DIST_DIR, 'index.html'))) {
  app.use(
    '/assets',
    express.static(path.join(FRONTEND_DIST_DIR, 'assets'), {
      maxAge: '1y',
      immutable: true,
    })
  );

  app.use(
    express.static(FRONTEND_DIST_DIR, {
      maxAge: '1h',
      index: false,
    })
  );

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(FRONTEND_DIST_DIR, 'index.html'));
  });
}

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'O arquivo enviado excede o limite de 3 MB.' });
        return;
      }
      res.status(400).json({ error: 'Erro ao processar arquivo enviado.' });
      return;
    }

    if (err instanceof Error && err.message.includes('Formato de imagem')) {
      res.status(400).json({ error: err.message });
      return;
    }

    console.error('[Backend Error]', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
);

const server = app.listen(PORT, () => {
  console.log(`Agricom API em execução na porta ${PORT}`);

  getWeatherForAllRegions(false).catch(() => {});

  const hasAutoQuoteSync = Number(
    db
      .prepare('SELECT COUNT(*) AS c FROM quote_regions WHERE last_sync_at IS NOT NULL')
      .get()?.c ?? 0
  );
  if (hasAutoQuoteSync === 0) {
    syncMarketQuotesFromSources().catch(() => {});
  }

  // Re-sincronização periódica a cada 6 horas
  setInterval(() => {
    syncMarketQuotesFromSources().catch(() => {});
  }, 6 * 60 * 60 * 1000).unref();

  // Manutenção diária: limpa sessões expiradas e mantém últimos 200 logs de sincronização
  setInterval(() => {
    try {
      db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(
        new Date().toISOString()
      );
      db.prepare(
        `DELETE FROM sync_logs
         WHERE id NOT IN (SELECT id FROM sync_logs ORDER BY id DESC LIMIT 200)`
      ).run();
    } catch {
      // Ignora falha silenciosa na limpeza de rotina
    }
  }, 24 * 60 * 60 * 1000).unref();
});

function gracefulShutdown(signal: string) {
  console.log(`Recebido ${signal}, encerrando servidor com segurança...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // ignore
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
