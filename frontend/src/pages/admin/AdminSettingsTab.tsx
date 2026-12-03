import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertCircle, MessageCircle, Instagram, KeyRound } from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import { buildWhatsAppUrl } from '../../lib/format';

export const AdminSettingsTab: React.FC = () => {
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappDefaultMessage, setWhatsappDefaultMessage] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [commercialEmail, setCommercialEmail] = useState('');
  const [storeHoursIrece, setStoreHoursIrece] = useState('');
  const [storeHoursPetrolina, setStoreHoursPetrolina] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Troca de senha do painel admin
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    apiFetch<{ settings: Record<string, string> }>('/api/admin/settings')
      .then((res) => {
        const s = res.settings;
        setWhatsappNumber(s.whatsapp_number || '');
        setWhatsappDefaultMessage(s.whatsapp_default_message || '');
        setInstagramUrl(s.instagram_url || '');
        setInstagramHandle(s.instagram_handle || '');
        setCommercialEmail(s.commercial_email || '');
        setStoreHoursIrece(s.store_hours_irece || '');
        setStoreHoursPetrolina(s.store_hours_petrolina || '');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          whatsapp_number: whatsappNumber,
          whatsapp_default_message: whatsappDefaultMessage,
          instagram_url: instagramUrl,
          instagram_handle: instagramHandle,
          commercial_email: commercialEmail,
          store_hours_irece: storeHoursIrece,
          store_hours_petrolina: storeHoursPetrolina,
        }),
      });
      setFeedback({
        type: 'success',
        text: 'Personalização comercial atualizada! O botão flutuante do WhatsApp e o Instagram já refletem os novos dados.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar configurações.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: 'error',
        text: 'A nova senha deve ter no mínimo 8 caracteres.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'A confirmação da nova senha não confere.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>(
        '/api/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        }
      );
      setPasswordFeedback({ type: 'success', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao alterar a senha.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <div className="ios-card rounded-[28px] p-8 h-72 animate-pulse" />;
  }

  const previewUrl = buildWhatsAppUrl(whatsappNumber, whatsappDefaultMessage);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="ios-card rounded-[28px] p-6 sm:p-8 space-y-6">
      <div>
        <h3 className="text-lg font-bold text-[#1D1D1F]">Personalização Comercial</h3>
        <p className="text-[13px] text-[#6E6E73]">
          Defina o WhatsApp comercial ativo, a mensagem padrão do botão flutuante, o link do
          Instagram e os horários das unidades.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 p-4 rounded-2xl border text-[14px] ${
            feedback.type === 'success'
              ? 'bg-[#EAF5EE] border-[#1B7A43]/20 text-[#146034]'
              : 'bg-[#FEF2F2] border-[#DC2626]/20 text-[#991B1B]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <label className="block text-[13px] font-semibold mb-1.5">
            Número Comercial do WhatsApp *
          </label>
          <input
            type="text"
            required
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="74 9 9905-4798"
            className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
          />
          <p className="mt-1.5 text-[12px] text-[#6E6E73]">
            DDI 55 aplicado automaticamente. Preview:{' '}
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1B7A43] font-semibold hover:underline break-all"
            >
              {previewUrl}
            </a>
          </p>
        </div>

        <div>
          <label className="block text-[13px] font-semibold mb-1.5">E-mail Comercial *</label>
          <input
            type="email"
            required
            value={commercialEmail}
            onChange={(e) => setCommercialEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[13px] font-semibold mb-1.5">
          Mensagem padrão do botão flutuante do WhatsApp *
        </label>
        <textarea
          rows={3}
          required
          value={whatsappDefaultMessage}
          onChange={(e) => setWhatsappDefaultMessage(e.target.value)}
          className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <label className="flex items-center gap-1.5 text-[13px] font-semibold mb-1.5">
            <Instagram className="w-4 h-4 text-[#DD2A7B]" />
            Link do Instagram *
          </label>
          <input
            type="url"
            required
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
            placeholder="https://www.instagram.com/suaempresa/"
            className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
          />
        </div>

        <div>
          <label className="block text-[13px] font-semibold mb-1.5">
            @ do Instagram exibido no site *
          </label>
          <input
            type="text"
            required
            value={instagramHandle}
            onChange={(e) => setInstagramHandle(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <label className="block text-[13px] font-semibold mb-1.5">
            Horário Matriz (Irecê - BA)
          </label>
          <input
            type="text"
            required
            value={storeHoursIrece}
            onChange={(e) => setStoreHoursIrece(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
          />
        </div>

        <div>
          <label className="block text-[13px] font-semibold mb-1.5">
            Horário Filial (Petrolina - PE)
          </label>
          <input
            type="text"
            required
            value={storeHoursPetrolina}
            onChange={(e) => setStoreHoursPetrolina(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
          />
        </div>
      </div>

      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 text-[13px] text-[#6E6E73]">
          <MessageCircle className="w-4 h-4 text-[#1B7A43]" />
          <span>Alterações refletem imediatamente em todas as páginas públicas.</span>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] disabled:opacity-60 text-white text-[14px] font-semibold"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Salvando...' : 'Salvar Personalização'}</span>
        </button>
      </div>
    </form>

      <form
        onSubmit={handleChangePassword}
        className="ios-card rounded-[28px] p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#EAF5EE] text-[#1B7A43] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-[#1D1D1F]">Segurança da Conta</h3>
            <p className="text-[13px] text-[#6E6E73]">
              Altere a senha de acesso ao Painel Administrativo diretamente pelo sistema.
            </p>
          </div>
        </div>

        {passwordFeedback && (
          <div
            className={`flex items-start gap-2.5 p-4 rounded-2xl border text-[14px] ${
              passwordFeedback.type === 'success'
                ? 'bg-[#EAF5EE] border-[#1B7A43]/20 text-[#146034]'
                : 'bg-[#FEF2F2] border-[#DC2626]/20 text-[#991B1B]'
            }`}
          >
            {passwordFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <span>{passwordFeedback.text}</span>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[13px] font-semibold mb-1.5">Senha Atual *</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-semibold mb-1.5">Nova Senha *</label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-semibold mb-1.5">
              Confirmar Nova Senha *
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#1D1D1F] hover:bg-black disabled:opacity-60 text-white text-[14px] font-semibold"
          >
            <KeyRound className="w-4 h-4" />
            <span>{savingPassword ? 'Alterando...' : 'Atualizar Senha'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
