import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { AdminLogin } from './admin/AdminLogin';
import { AdminDashboard } from './admin/AdminDashboard';

export const AdminPage: React.FC = () => {
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<{ id: number; username: string } | null>(null);

  useEffect(() => {
    apiFetch<{ authenticated: boolean; user: { id: number; username: string } }>('/api/auth/me')
      .then((res) => {
        if (res.authenticated) {
          setUser(res.user);
        }
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="ios-card rounded-3xl px-8 py-6 text-[14px] font-medium text-[#515154]">
          Verificando sessão segura...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onSuccess={setUser} />;
  }

  return <AdminDashboard user={user} onLogout={() => setUser(null)} />;
};
