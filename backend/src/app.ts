import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import multer from 'multer';
import { BACKEND_ROOT, initDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { assertProductionSecrets } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

let readyPromise: Promise<void> | null = null;

export function ensureAppReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      assertProductionSecrets();
      await initDatabase();
      await seedDatabase();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

function getAllowedCorsOrigins(): Set<string> {
  const raw = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  const origins = new Set(
    raw
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean)
  );

  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_BRANCH_URL) {
    origins.add(`https://${process.env.VERCEL_BRANCH_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  return origins;
}

const app = express();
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
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const allowed = getAllowedCorsOrigins();
      if (allowed.has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

// Garante inicialização única das tabelas/seed antes de qualquer rota /api (essencial em cold start Serverless)
app.use('/api', async (_req, _res, next) => {
  try {
    await ensureAppReady();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// Em servidor local/dedicado (fora da Vercel), o Express entrega o frontend compilado
if (!process.env.VERCEL && fs.existsSync(path.join(FRONTEND_DIST_DIR, 'index.html'))) {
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
    if (req.path.startsWith('/api')) {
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

export default app;
