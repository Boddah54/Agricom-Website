import React, { useEffect, useState } from 'react';
import { MessageCircle, Trash2, Mail, MapPin, Inbox, AlertCircle } from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import { formatDateTimeBR } from '../../lib/format';
import type { ContactRequest } from '../../types';

interface AdminContactsTabProps {
  onUpdated: () => void;
}

export const AdminContactsTab: React.FC<AdminContactsTabProps> = ({ onUpdated }) => {
  const [contacts, setContacts] = useState<ContactRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'novo' | 'em_contato' | 'concluido'>(
    'all'
  );

  const loadContacts = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiFetch<{ contacts: ContactRequest[] }>('/api/admin/contacts');
      setContacts(res.contacts);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Erro ao carregar solicitações.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const handleStatusChange = async (
    id: number,
    status: 'novo' | 'em_contato' | 'concluido'
  ) => {
    setErrorMsg('');
    try {
      await apiFetch(`/api/admin/contacts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      onUpdated();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Erro ao atualizar status.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Excluir esta solicitação de contato?')) return;
    setErrorMsg('');
    try {
      await apiFetch(`/api/admin/contacts/${id}`, { method: 'DELETE' });
      setContacts((prev) => prev.filter((c) => c.id !== id));
      onUpdated();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Erro ao excluir solicitação.');
    }
  };

  const filtered = contacts.filter(
    (c) => statusFilter === 'all' || c.status === statusFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#1D1D1F]">Solicitações de Contato</h3>
          <p className="text-[13px] text-[#6E6E73]">
            Responda diretamente pelo WhatsApp do cliente ou atualize o andamento do atendimento.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-black/[0.05]">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'novo', label: 'Novos' },
            { id: 'em_contato', label: 'Em contato' },
            { id: 'concluido', label: 'Concluídos' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setStatusFilter(tab.id as 'all' | 'novo' | 'em_contato' | 'concluido')
              }
              className={`px-3.5 py-1.5 rounded-xl text-[13px] font-semibold ${
                statusFilter === tab.id
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#515154]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border bg-[#FEF2F2] border-[#DC2626]/20 text-[#991B1B] text-[14px]">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="ios-card rounded-[24px] p-6 h-32 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="ios-card rounded-[28px] p-12 text-center">
          <Inbox className="w-10 h-10 text-[#86868B] mx-auto mb-3" />
          <h4 className="text-[16px] font-semibold text-[#1D1D1F]">
            Nenhuma solicitação neste filtro
          </h4>
          <p className="mt-1 text-[13px] text-[#6E6E73]">
            As mensagens enviadas pelo formulário do site aparecerão aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((contact) => (
            <article
              key={contact.id}
              className="ios-card rounded-[24px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[16px] font-bold text-[#1D1D1F]">
                    {contact.name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                      contact.status === 'novo'
                        ? 'bg-[#EAF5EE] text-[#1B7A43]'
                        : contact.status === 'em_contato'
                          ? 'bg-[#FFF7E6] text-[#B45309]'
                          : 'bg-black/[0.06] text-[#515154]'
                    }`}
                  >
                    {contact.status === 'novo'
                      ? 'Novo'
                      : contact.status === 'em_contato'
                        ? 'Em contato'
                        : 'Concluído'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] text-[#6E6E73]">
                    <MapPin className="w-3.5 h-3.5" />
                    {contact.unit === 'irece'
                      ? 'Irecê'
                      : contact.unit === 'petrolina'
                        ? 'Petrolina'
                        : 'Geral'}
                  </span>
                  <span className="text-[12px] text-[#86868B]">
                    · {formatDateTimeBR(contact.created_at)}
                  </span>
                </div>

                {contact.subject && (
                  <p className="text-[13px] font-semibold text-[#1B7A43]">{contact.subject}</p>
                )}

                <p className="text-[14px] text-[#515154] leading-relaxed">{contact.message}</p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-[13px] text-[#6E6E73]">
                  <span>WhatsApp: {contact.phone}</span>
                  {contact.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" />
                      {contact.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={contact.whatsapp_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[13px] font-semibold shadow-xs"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Abrir WhatsApp do Cliente</span>
                </a>

                <select
                  value={contact.status}
                  onChange={(e) =>
                    handleStatusChange(
                      contact.id,
                      e.target.value as 'novo' | 'em_contato' | 'concluido'
                    )
                  }
                  className="px-3 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[13px] font-medium"
                >
                  <option value="novo">Novo</option>
                  <option value="em_contato">Em contato</option>
                  <option value="concluido">Concluído</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleDelete(contact.id)}
                  aria-label="Excluir solicitação"
                  className="p-2.5 rounded-2xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
