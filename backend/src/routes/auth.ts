import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { execute, queryOne } from '../db/database.js';
import {
  SESSION_COOKIE_NAME,
  createAdminSession,
  getCookieOptions,
  hashSessionToken,
  requireAdmin,
  revokeAdminSession,
  verifySameOrigin,
} from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Hash válido pré-calculado usado apenas para equalizar tempo de resposta quando o usuário não existe
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('agricom-dummy-timing-guard', 10);

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  message: 'Muitas tentativas de login. Aguarde alguns minutos antes de tentar novamente.',
});

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Informe o usuário.').max(80),
  password: z.string().min(1, 'Informe a senha.').max(200),
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Credenciais inválidas.',
      });
      return;
    }

    const { username, password } = parsed.data;
    const user = await queryOne<{ id: number; username: string; password_hash: string }>(
      'SELECT id, username, password_hash FROM admin_users WHERE username = $1',
      [username]
    );

    const hashToCompare = user?.password_hash || DUMMY_PASSWORD_HASH;
    const passwordMatches = await bcrypt.compare(password, hashToCompare);

    if (!user || !passwordMatches) {
      res.status(401).json({ error: 'Usuário ou senha inválidos.' });
      return;
    }

    const { token } = await createAdminSession(user.id, req);
    res.cookie(SESSION_COOKIE_NAME, token, getCookieOptions());
    res.json({
      authenticated: true,
      user: {
        id: user.id,
        username: user.username,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', verifySameOrigin, async (req, res, next) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (typeof token === 'string' && token) {
      await revokeAdminSession(token);
    }
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({
    authenticated: true,
    user: req.adminUser,
  });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Informe a senha atual.').max(200),
  newPassword: z
    .string()
    .min(8, 'A nova senha deve ter no mínimo 8 caracteres.')
    .max(200),
});

router.post('/change-password', verifySameOrigin, requireAdmin, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dados inválidos.',
      });
      return;
    }

    const { currentPassword, newPassword } = parsed.data;
    const adminId = req.adminUser!.id;
    const user = await queryOne<{ id: number; password_hash: string }>(
      'SELECT id, password_hash FROM admin_users WHERE id = $1',
      [adminId]
    );

    if (!user) {
      res.status(401).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const matches = await bcrypt.compare(currentPassword, user.password_hash);
    if (!matches) {
      res.status(400).json({ error: 'A senha atual está incorreta.' });
      return;
    }

    const nextHash = await bcrypt.hash(newPassword, 12);
    const now = new Date().toISOString();
    await execute('UPDATE admin_users SET password_hash = $1, updated_at = $2 WHERE id = $3', [
      nextHash,
      now,
      adminId,
    ]);

    // Revoga todas as outras sessões antigas mantendo apenas a sessão atual
    const currentToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (typeof currentToken === 'string' && currentToken) {
      const currentHash = hashSessionToken(currentToken);
      await execute('DELETE FROM admin_sessions WHERE user_id = $1 AND token_hash != $2', [
        adminId,
        currentHash,
      ]);
    }

    res.json({ ok: true, message: 'Senha alterada com sucesso!' });
  } catch (err) {
    next(err);
  }
});

export default router;
