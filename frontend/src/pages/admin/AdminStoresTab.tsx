import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Building2,
  MapPin,
  Clock,
  ImageOff,
} from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import type { AdminStore } from '../../types';

interface AdminStoresTabProps {
  onUpdated: () => void;
}

const inputClass = 'w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]';

export const AdminStoresTab: React.FC<AdminStoresTabProps> = ({ onUpdated }) => {
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [editing, setEditing] = useState<AdminStore | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [badge, setBadge] = useState('Filial');
  const [name, setName] = useState('');
  const [cityState, setCityState] = useState('');
  const [address, setAddress] = useState('');
  const [hours, setHours] = useState('Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00');
  const [coverage, setCoverage] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [mapsQuery, setMapsQuery] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadStores = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ stores: AdminStore[] }>('/api/admin/stores');
      setStores(res.stores);
    } catch {
      setFeedback({ type: 'error', text: 'Erro ao carregar lista de unidades.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStores();
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview('');
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const openCreate = () => {
    setEditing(null);
    setBadge(stores.length === 0 ? 'Matriz' : 'Filial');
    setName('');
    setCityState('');
    setAddress('');
    setHours('Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00');
    setCoverage('');
    setWhatsappNumber('');
    setMapsQuery('');
    setDisplayOrder(stores.length + 1);
    setImageFile(null);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const openEdit = (store: AdminStore) => {
    setEditing(store);
    setBadge(store.badge);
    setName(store.name);
    setCityState(store.city_state);
    setAddress(store.address);
    setHours(store.hours);
    setCoverage(store.coverage);
    setWhatsappNumber(store.whatsapp_number);
    setMapsQuery(store.maps_query);
    setDisplayOrder(store.display_order);
    setImageFile(null);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const formData = new FormData();
    formData.append('badge', badge);
    formData.append('name', name);
    formData.append('city_state', cityState);
    formData.append('address', address);
    formData.append('hours', hours);
    formData.append('coverage', coverage);
    formData.append('whatsapp_number', whatsappNumber);
    formData.append('maps_query', mapsQuery);
    formData.append('display_order', String(displayOrder));
    if (removeImage) {
      formData.append('remove_image', 'true');
    }
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      if (editing) {
        await apiFetch(`/api/admin/stores/${editing.id}`, { method: 'PUT', body: formData });
        setFeedback({ type: 'success', text: `Unidade "${name}" atualizada.` });
      } else {
        await apiFetch('/api/admin/stores', { method: 'POST', body: formData });
        setFeedback({ type: 'success', text: `Unidade "${name}" adicionada.` });
      }
      setModalOpen(false);
      await loadStores();
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar unidade.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (store: AdminStore) => {
    if (!window.confirm(`Remover a unidade "${store.name}"?`)) return;
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/stores/${store.id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', text: `Unidade "${store.name}" removida.` });
      await loadStores();
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao remover unidade.',
      });
    }
  };

  const currentImage = imagePreview || (!removeImage && editing?.image_url) || '';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-[14px] text-[#6E6E73]">
          <strong className="text-[#1D1D1F]">{stores.length}</strong> unidade(s) cadastrada(s) —
          matriz e filiais exibidas no site.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[14px] font-semibold shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Adicionar Unidade</span>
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="ios-card rounded-[24px] h-64 animate-pulse" />
          ))}
        </div>
      ) : stores.length === 0 ? (
        <div className="ios-card rounded-[24px] p-10 text-center text-[14px] text-[#6E6E73]">
          Nenhuma unidade cadastrada. Clique em "Adicionar Unidade" para começar.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stores.map((s) => (
            <div
              key={s.id}
              className="ios-card rounded-[24px] overflow-hidden flex flex-col justify-between"
            >
              <div>
                {s.image_url ? (
                  <img
                    src={s.image_url}
                    alt={s.name}
                    className="w-full h-44 object-cover bg-[#F5F5F7]"
                  />
                ) : (
                  <div className="w-full h-44 bg-[#F5F5F7] flex flex-col items-center justify-center gap-2 text-[#86868B] text-[12px]">
                    <ImageOff className="w-6 h-6" />
                    Sem imagem do local
                  </div>
                )}

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        s.badge.toLowerCase().includes('matriz')
                          ? 'bg-[#EAF5EE] text-[#1B7A43]'
                          : 'bg-[#EEF4FF] text-[#1D4ED8]'
                      }`}
                    >
                      <Building2 className="w-3 h-3" />
                      {s.badge}
                    </span>
                    <span className="text-[11px] text-[#86868B]">Ordem {s.display_order}</span>
                  </div>
                  <h4 className="font-bold text-[#1D1D1F]">{s.name}</h4>
                  <div className="flex items-start gap-2 text-[12px] text-[#515154]">
                    <MapPin className="w-3.5 h-3.5 text-[#1B7A43] mt-0.5 shrink-0" />
                    <span>
                      {s.address} — {s.city_state}
                    </span>
                  </div>
                  {s.hours && (
                    <div className="flex items-start gap-2 text-[12px] text-[#515154]">
                      <Clock className="w-3.5 h-3.5 text-[#1B7A43] mt-0.5 shrink-0" />
                      <span>{s.hours}</span>
                    </div>
                  )}
                  {s.whatsapp_number && (
                    <p className="text-[12px] text-[#6E6E73]">WhatsApp: {s.whatsapp_number}</p>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5">
                <div className="pt-3 border-t border-black/[0.05] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F5F7] hover:bg-black/[0.07] text-[12px] font-semibold text-[#1D1D1F]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[12px] font-semibold text-[#DC2626]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remover
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-white p-6 sm:p-7 shadow-2xl border border-black/[0.08] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-[#1D1D1F]">
                {editing ? 'Editar Unidade' : 'Nova Unidade'}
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
              <div>
                <label className="block text-[13px] font-semibold mb-1">Tipo da unidade *</label>
                <div className="flex gap-2 mb-2">
                  {['Matriz', 'Filial'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBadge(preset)}
                      className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold border ${
                        badge === preset
                          ? 'bg-[#1B7A43] text-white border-[#1B7A43]'
                          : 'bg-white text-[#515154] border-black/[0.1]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="Ex.: Matriz, Filial, Ponto de Apoio"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">Nome da unidade *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Agricom Irecê"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[13px] font-semibold mb-1">Endereço *</label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Av. Santos Lopes, 883, Centro"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Cidade - UF *</label>
                  <input
                    type="text"
                    required
                    value={cityState}
                    onChange={(e) => setCityState(e.target.value)}
                    placeholder="Irecê - BA"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">
                  Horário de funcionamento
                </label>
                <input
                  type="text"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">Área de cobertura</label>
                <textarea
                  rows={2}
                  value={coverage}
                  onChange={(e) => setCoverage(e.target.value)}
                  placeholder="Cidades e regiões atendidas"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold mb-1">
                    WhatsApp da unidade
                  </label>
                  <input
                    type="text"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="Opcional (usa o geral)"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Ordem de exibição</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">
                  Busca no Google Maps (opcional)
                </label>
                <input
                  type="text"
                  value={mapsQuery}
                  onChange={(e) => setMapsQuery(e.target.value)}
                  placeholder="Se vazio, usa endereço + cidade"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1.5">
                  Imagem do local (PNG, JPG ou WEBP · máx 3 MB)
                </label>

                {currentImage && (
                  <img
                    src={currentImage}
                    alt="Pré-visualização do local"
                    className="w-full h-40 object-cover rounded-2xl mb-2 border border-black/[0.06]"
                  />
                )}

                <label className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-dashed border-black/15 cursor-pointer hover:bg-black/[0.04] text-[13px]">
                  <Upload className="w-4 h-4 text-[#1B7A43]" />
                  <span>{imageFile ? imageFile.name : 'Selecionar foto do local...'}</span>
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

                {(imageFile || (editing?.image_url && !removeImage)) && (
                  <div className="mt-2 flex justify-end text-[12px]">
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setRemoveImage(true);
                      }}
                      className="text-[#DC2626] font-semibold hover:underline"
                    >
                      Remover foto
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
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
                  className="px-5 py-2.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] disabled:opacity-60 text-white text-[14px] font-semibold"
                >
                  {saving ? 'Salvando...' : 'Salvar Unidade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
