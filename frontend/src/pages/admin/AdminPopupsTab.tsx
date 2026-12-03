import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Upload,
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import type { PopupAnnouncement } from '../../types';

interface AdminPopupsTabProps {
  onUpdated: () => void;
}

export const AdminPopupsTab: React.FC<AdminPopupsTabProps> = ({ onUpdated }) => {
  const [popups, setPopups] = useState<PopupAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PopupAnnouncement | null>(null);
  const [previewPopup, setPreviewPopup] = useState<PopupAnnouncement | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [badgeText, setBadgeText] = useState('Comunicado Agricom');
  const [ctaLabel, setCtaLabel] = useState('Falar no WhatsApp');
  const [ctaType, setCtaType] = useState<'whatsapp' | 'link' | 'section'>('whatsapp');
  const [ctaTarget, setCtaTarget] = useState('');
  const [priority, setPriority] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadPopups = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ popups: PopupAnnouncement[] }>('/api/admin/popups');
      setPopups(res.popups);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPopups();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setBadgeText('Campanha Agricom');
    setCtaLabel('Falar no WhatsApp');
    setCtaType('whatsapp');
    setCtaTarget('');
    setPriority(popups.length + 1);
    setIsActive(true);
    setImageFile(null);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const openEdit = (p: PopupAnnouncement) => {
    setEditing(p);
    setTitle(p.title);
    setDescription(p.description);
    setBadgeText(p.badge_text);
    setCtaLabel(p.cta_label);
    setCtaType(p.cta_type);
    setCtaTarget(p.cta_target);
    setPriority(p.priority);
    setIsActive(Boolean(p.is_active));
    setImageFile(null);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('badge_text', badgeText);
    formData.append('cta_label', ctaLabel);
    formData.append('cta_type', ctaType);
    formData.append('cta_target', ctaTarget);
    formData.append('priority', String(priority));
    formData.append('is_active', isActive ? 'true' : 'false');
    if (removeImage) formData.append('remove_image', 'true');
    if (imageFile) formData.append('image', imageFile);

    try {
      if (editing) {
        await apiFetch(`/api/admin/popups/${editing.id}`, { method: 'PUT', body: formData });
        setFeedback({ type: 'success', text: 'Anúncio popup atualizado com sucesso.' });
      } else {
        await apiFetch('/api/admin/popups', { method: 'POST', body: formData });
        setFeedback({ type: 'success', text: 'Novo anúncio popup criado.' });
      }
      setModalOpen(false);
      await loadPopups();
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar anúncio.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (p: PopupAnnouncement) => {
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/popups/${p.id}/toggle`, { method: 'PATCH' });
      await loadPopups();
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao alterar status do anúncio.',
      });
    }
  };

  const handleDelete = async (p: PopupAnnouncement) => {
    if (!window.confirm(`Excluir o anúncio "${p.title}"?`)) return;
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/popups/${p.id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', text: `Anúncio "${p.title}" removido.` });
      await loadPopups();
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao excluir anúncio.',
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#1D1D1F]">Anúncios em Popup</h3>
          <p className="text-[13px] text-[#6E6E73]">
            Anúncios ativos são exibidos 1x por sessão ao visitante da página inicial.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[14px] font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Anúncio</span>
        </button>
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

      {loading ? (
        <div className="h-40 ios-card rounded-[24px] animate-pulse" />
      ) : popups.length === 0 ? (
        <div className="ios-card rounded-[28px] p-10 text-center text-[14px] text-[#6E6E73]">
          Nenhum anúncio cadastrado. Clique em "Criar Anúncio" para começar.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {popups.map((p) => (
            <article key={p.id} className="ios-card rounded-[24px] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-4">
                {p.image_url && (
                  <img
                    src={p.image_url}
                    alt={p.title}
                    className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-black/[0.06]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[11px] font-semibold">
                      {p.badge_text}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggle(p)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        p.is_active
                          ? 'bg-[#1B7A43] text-white'
                          : 'bg-black/[0.08] text-[#515154]'
                      }`}
                    >
                      {p.is_active ? 'Ativo' : 'Inativo'}
                    </button>
                  </div>
                  <h4 className="mt-2 font-bold text-[#1D1D1F]">{p.title}</h4>
                  <p className="mt-1 text-[13px] text-[#515154] line-clamp-2">
                    {p.description}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-black/[0.05] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-[#6E6E73]">
                  CTA: <strong>{p.cta_label}</strong> ({p.cta_type})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewPopup(p)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-[12px] font-semibold"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-[12px] font-semibold"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="p-1.5 rounded-xl bg-[#FEF2F2] text-[#DC2626]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-white p-6 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-[#1D1D1F]">
                {editing ? 'Editar Anúncio Popup' : 'Novo Anúncio Popup'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F5F5F7] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Selo / Badge</label>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Prioridade</label>
                  <input
                    type="number"
                    min={1}
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">Título *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">Descrição *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Texto do botão</label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Ação do botão</label>
                  <select
                    value={ctaType}
                    onChange={(e) =>
                      setCtaType(e.target.value as 'whatsapp' | 'link' | 'section')
                    }
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                  >
                    <option value="whatsapp">Abrir WhatsApp</option>
                    <option value="section">Ir para seção do site</option>
                    <option value="link">Abrir URL externa</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">
                  {ctaType === 'whatsapp'
                    ? 'Mensagem pré-preenchida no WhatsApp'
                    : ctaType === 'section'
                      ? 'ID da seção (ex.: cotacoes, contato)'
                      : 'URL de destino (https://...)'}
                </label>
                <input
                  type="text"
                  value={ctaTarget}
                  onChange={(e) => setCtaTarget(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1.5">
                  Imagem promocional (opcional · PNG, JPG ou WEBP)
                </label>
                <label className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-dashed border-black/15 cursor-pointer text-[13px]">
                  <Upload className="w-4 h-4 text-[#1B7A43]" />
                  <span>{imageFile ? imageFile.name : 'Selecionar imagem...'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      setImageFile(e.target.files?.[0] || null);
                      setRemoveImage(false);
                    }}
                  />
                </label>
                {editing?.image_url && !imageFile && !removeImage && (
                  <button
                    type="button"
                    onClick={() => setRemoveImage(true)}
                    className="mt-1.5 text-[12px] text-[#DC2626] font-semibold"
                  >
                    Remover imagem atual
                  </button>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-[14px] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#1B7A43]"
                />
                <span>Anúncio ativo para exibição no site</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-2xl bg-[#F5F5F7] text-[14px] font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-2xl bg-[#1B7A43] text-white text-[14px] font-semibold"
                >
                  {saving ? 'Salvando...' : 'Salvar Anúncio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewPopup && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md rounded-[28px] bg-white border border-black/[0.08] shadow-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setPreviewPopup(null)}
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 border border-black/[0.08] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            {previewPopup.image_url && (
              <img
                src={previewPopup.image_url}
                alt={previewPopup.title}
                className="w-full h-48 object-cover"
              />
            )}
            <div className="p-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{previewPopup.badge_text}</span>
              </div>
              <h4 className="text-[20px] font-bold text-[#1D1D1F]">{previewPopup.title}</h4>
              <p className="mt-2 text-[14px] text-[#515154]">{previewPopup.description}</p>
              <div className="mt-5">
                <span className="inline-flex justify-center w-full py-3 rounded-2xl bg-[#1B7A43] text-white text-[14px] font-semibold">
                  {previewPopup.cta_label}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
