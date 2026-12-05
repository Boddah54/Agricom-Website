import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { execute, queryOne } from '../db/database.js';

export const SESSION_COOKIE_NAME = 'agricom_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

const WEAK_SECRETS = new Set([
  'troque-este-segredo-aleatorio-em-producao-com-64-caracteres',
  'agricom-dev-session-secret-change-in-production-9f4e2a7c1d8b',
  'agricom-fallback-dev-secret',
]);

export function assertProductionSecrets(): void {
  if (process.env.NODE_ENV !== 'production') return;
  const secret = (process.env.SESSION_SECRET || '').trim();
  if (secret.length < 32 || WEAK_SECRETS.has(secret)) {
    throw new Error(
      'Em produção (NODE_ENV=production), defina SESSION_SECRET nas variáveis de ambiente com uma chave aleatória forte de pelo menos 32 caracteres.'
    );
  }
}

export function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const allowed = new Set(
    (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );

  const host = req.get('host');
  if (host) {
    allowed.add(`https://${host}`);
    allowed.add(`http://${host}`);
  }

  if (!allowed.has(origin)) {
    res.status(403).json({ error: 'Origem da requisição não autorizada.' });
    return;
  }

  next();
}

export interface AuthenticatedAdmin {
  id: number;
  username: string;
}

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin;
    }
  }
}

export function hashSessionToken(token: string): string {
  const secret = process.env.SESSION_SECRET || 'agricom-fallback-dev-secret';
  return crypto.createHmac('sha256', secret).update(token).digest('hex');
}

export async function createAdminSession(
  userId: number,
  req: Request
): Promise<{ token: string; expiresAt: string }> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);

  // Remove sessões expiradas
  await execute('DELETE FROM admin_sessions WHERE expires_at <= $1', [now.toISOString()]);

  await execute(
    `INSERT INTO admin_sessions (user_id, token_hash, expires_at, created_at, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      userId,
      tokenHash,
      expiresAt,
      now.toISOString(),
      req.ip || req.socket.remoteAddress || '',
      String(req.headers['user-agent'] || '').slice(0, 250),
    ]
  );

  return { token, expiresAt };
}

export async function revokeAdminSession(token: string): Promise<void> {
  if (!token) return;
  const tokenHash = hashSessionToken(token);
  await execute('DELETE FROM admin_sessions WHERE token_hash = $1', [tokenHash]);
}

export function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProd,
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token || typeof token !== 'string') {
      res.status(401).json({ error: 'Sessão administrativa não autenticada.' });
      return;
    }

    const tokenHash = hashSessionToken(token);
    const row = await queryOne<{
      session_id: number;
      expires_at: string;
      user_id: number;
      username: string;
    }>(
      `SELECT s.id AS session_id, s.expires_at, u.id AS user_id, u.username
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
       WHERE s.token_hash = $1`,
      [tokenHash]
    );

    if (!row) {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }

    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await execute('DELETE FROM admin_sessions WHERE id = $1', [row.session_id]);
      res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      res.status(401).json({ error: 'Sessão expirada. Faça login novamente.' });
      return;
    }

    req.adminUser = {
      id: row.user_id,
      username: row.username,
    };
    next();
  } catch (err) {
    next(err);
  }
}
