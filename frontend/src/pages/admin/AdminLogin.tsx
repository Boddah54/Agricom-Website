import React, { useState } from 'react';
import { Lock, AlertCircle, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch, ApiError } from '../../lib/api';
import { AgricomLogo } from '../../components/AgricomLogo';

interface AdminLoginProps {
  onSuccess: (user: { id: number; username: string }) => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await apiFetch<{
        authenticated: boolean;
        user: { id: number; username: string };
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      onSuccess(res.user);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429 && err.retryAfterSeconds) {
          setError(
            `${err.message} (tente novamente em ${Math.ceil(err.retryAfterSeconds / 60)} min)`
          );
        } else {
          setError(err.message);
        }
      } else {
        setError('Erro de conexão com o servidor de autenticação.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md ios-card rounded-[32px] p-7 sm:p-9">
        <div className="flex items-center justify-between mb-6">
          <AgricomLogo size="lg" />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Área Restrita
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">
          Painel Administrativo
        </h1>
        <p className="mt-1.5 text-[14px] text-[#6E6E73]">
          Autenticação verificada no servidor com sessão segura HttpOnly.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/20 text-[#991B1B] text-[13px]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
              Usuário
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Digite seu usuário"
              className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
              Senha
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] disabled:opacity-60 text-white text-[15px] font-semibold shadow-sm shadow-[#1B7A43]/20 transition-all"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Verificando...' : 'Entrar no Painel'}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-black/[0.06] text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6E6E73] hover:text-[#1D1D1F]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar ao site institucional
          </Link>
        </div>
      </div>
    </div>
  );
};
