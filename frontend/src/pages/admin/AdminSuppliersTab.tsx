import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Search,
} from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import type { Supplier } from '../../types';

interface AdminSuppliersTabProps {
  onUpdated: () => void;
}

export const AdminSuppliersTab: React.FC<AdminSuppliersTabProps> = ({ onUpdated }) => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Modal de criação/edição
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Sementes');
  const [description, setDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [accentColor, setAccentColor] = useState('#1B7A43');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ suppliers: Supplier[] }>('/api/admin/suppliers');
      setSuppliers(res.suppliers);
    } catch {
      setFeedback({ type: 'error', text: 'Erro ao carregar lista de fornecedores.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('Sementes');
    setDescription('');
    setWebsiteUrl('');
    setAccentColor('#1B7A43');
    setDisplayOrder(suppliers.length + 1);
    setLogoFile(null);
    setRemoveLogo(false);
    setModalOpen(true);
  };

  const openEdit = (supplier: Supplier) => {
    setEditing(supplier);
    setName(supplier.name);
    setCategory(supplier.category);
    setDescription(supplier.description);
    setWebsiteUrl(supplier.website_url);
    setAccentColor(supplier.accent_color || '#1B7A43');
    setDisplayOrder(supplier.display_order);
    setLogoFile(null);
    setRemoveLogo(false);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const formData = new FormData();
    formData.append('name', name);
    formData.append('category', category);
    formData.append('description', description);
    formData.append('website_url', websiteUrl);
    formData.append('accent_color', accentColor);
    formData.append('display_order', String(displayOrder));
    if (removeLogo) {
      formData.append('remove_logo', 'true');
    }
    if (logoFile) {
      formData.append('logo', logoFile);
    }

    try {
      if (editing) {
        await apiFetch(`/api/admin/suppliers/${editing.id}`, {
          method: 'PUT',
          body: formData,
        });
        setFeedback({ type: 'success', text: `Fornecedor "${name}" atualizado.` });
      } else {
        await apiFetch('/api/admin/suppliers', {
          method: 'POST',
          body: formData,
        });
        setFeedback({ type: 'success', text: `Fornecedor "${name}" adicionado.` });
      }
      setModalOpen(false);
      await loadSuppliers();
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar fornecedor.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (supplier: Supplier) => {
    if (!window.confirm(`Remover o fornecedor "${supplier.name}"?`)) return;
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/suppliers/${supplier.id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', text: `Fornecedor "${supplier.name}" removido.` });
      await loadSuppliers();
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Erro ao remover fornecedor.',
      });
    }
  };

  const filtered = suppliers.filter((s) => {
    const q = search.trim().toLowerCase();
    return (
      !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#86868B] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar fornecedores..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-black/[0.08] text-[14px]"
          />
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[14px] font-semibold shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Adicionar Fornecedor</span>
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
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="ios-card rounded-[24px] p-5 h-36 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="ios-card rounded-[24px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col items-start gap-3">
                {s.logo_url ? (
                  <div className="h-14 flex items-center">
                    <img
                      src={s.logo_url}
                      alt={s.name}
                      className="max-h-14 max-w-[180px] w-auto h-auto object-contain"
                    />
                  </div>
                ) : (
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-[14px] shrink-0"
                    style={{ backgroundColor: s.accent_color || '#1B7A43' }}
                  >
                    {s.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 w-full">
                  <h4 className="font-bold text-[#1D1D1F] truncate">{s.name}</h4>
                  <p className="text-[12px] font-medium text-[#1B7A43]">{s.category}</p>
                  {s.description && (
                    <p className="mt-1.5 text-[12px] text-[#6E6E73] line-clamp-2">
                      {s.description}
                    </p>
                  )}
                </div>
              </div>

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
          ))}
        </div>
      )}

      {/* Modal Adicionar / Editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-white p-6 sm:p-7 shadow-2xl border border-black/[0.08] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-[#1D1D1F]">
                {editing ? 'Editar Fornecedor' : 'Novo Fornecedor'}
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
                <label className="block text-[13px] font-semibold mb-1">Nome da marca *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Categoria *</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Ex.: Sementes"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Ordem de exibição</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1">Descrição</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[13px] font-semibold mb-1">Site oficial</label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold mb-1">Cor do card</label>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] p-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1.5">
                  Logo da marca (PNG, JPG, WEBP ou SVG · máx 3 MB)
                </label>
                <label className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-dashed border-black/15 cursor-pointer hover:bg-black/[0.04] text-[13px]">
                  <Upload className="w-4 h-4 text-[#1B7A43]" />
                  <span>{logoFile ? logoFile.name : 'Selecionar imagem de logo...'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      setLogoFile(e.target.files?.[0] || null);
                      setRemoveLogo(false);
                    }}
                  />
                </label>

                {editing?.logo_url && !logoFile && !removeLogo && (
                  <div className="mt-2 flex items-center justify-between text-[12px] text-[#6E6E73]">
                    <span>Logo atual configurada</span>
                    <button
                      type="button"
                      onClick={() => setRemoveLogo(true)}
                      className="text-[#DC2626] font-semibold hover:underline"
                    >
                      Remover logo atual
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
                  {saving ? 'Salvando...' : 'Salvar Fornecedor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
