import React, { useState } from 'react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Instagram,
  Mail,
  MapPin,
} from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import { formatPhoneInput } from '../../lib/format';
import type { SiteConfig } from '../../types';

interface ContactSectionProps {
  siteConfig: SiteConfig | null;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ siteConfig }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [unit, setUnit] = useState<'irece' | 'petrolina' | 'geral'>('irece');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          email,
          unit,
          subject,
          message,
        }),
      });
      setSuccessMsg(res.message);
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Não foi possível enviar sua solicitação. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contato" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Coluna de Informações & Canais */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold uppercase tracking-wider">
                Contato
              </span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
                Converse com a equipe Agricom.
              </h2>
              <p className="mt-3 text-[16px] text-[#515154]">
                Solicite cotações de sementes, fertilizantes, biológicos ou projetos de
                irrigação. Nosso time responde rápido pelo WhatsApp ou telefone.
              </p>
            </div>

            <div className="ios-card rounded-[28px] p-6 space-y-4">
              {siteConfig?.whatsappLink && (
                <a
                  href={siteConfig.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full p-4 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-5 h-5" />
                    <div>
                      <p className="text-[12px] opacity-85">WhatsApp Comercial</p>
                      <p className="text-[16px] font-bold">
                        {siteConfig.whatsappFormatted || siteConfig.whatsappNumber}
                      </p>
                    </div>
                  </div>
                  <span className="text-[13px] font-semibold bg-white/15 px-3 py-1 rounded-full">
                    Abrir chat
                  </span>
                </a>
              )}

              <a
                href={siteConfig?.instagramUrl || 'https://www.instagram.com/'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between w-full p-4 rounded-2xl bg-[#F5F5F7] hover:bg-black/[0.05] text-[#1D1D1F] transition-colors border border-black/[0.05]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center">
                    <Instagram className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[12px] text-[#6E6E73]">Instagram Oficial</p>
                    <p className="text-[15px] font-semibold">
                      {siteConfig?.instagramHandle || '@agricomprodutosagricolas'}
                    </p>
                  </div>
                </div>
                <span className="text-[13px] font-semibold text-[#1B7A43]">Seguir</span>
              </a>

              {siteConfig?.commercialEmail && (
                <div className="flex items-center gap-3 px-2 pt-1 text-[14px] text-[#515154]">
                  <Mail className="w-4 h-4 text-[#1B7A43]" />
                  <span>{siteConfig.commercialEmail}</span>
                </div>
              )}

              <div className="pt-3 border-t border-black/[0.06] space-y-2 text-[13px] text-[#515154]">
                {siteConfig && siteConfig.stores.length > 0 ? (
                  siteConfig.stores.map((store) => (
                    <div key={store.id} className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#1B7A43] shrink-0 mt-0.5" />
                      <span>
                        <strong>{store.badge}:</strong> {store.address}, {store.cityState}
                      </span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#1B7A43] shrink-0 mt-0.5" />
                      <span>
                        <strong>Matriz:</strong> Av. Santos Lopes, 883, Centro, Irecê - BA
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#1B7A43] shrink-0 mt-0.5" />
                      <span>
                        <strong>Filial:</strong> Av. da Integração, 10C, Palhinhas, Petrolina - PE
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Formulário */}
          <div className="lg:col-span-7">
            <form onSubmit={handleSubmit} className="ios-card rounded-[32px] p-6 sm:p-8 space-y-5">
              <div>
                <h3 className="text-xl font-bold text-[#1D1D1F]">
                  Enviar solicitação de atendimento
                </h3>
                <p className="text-[14px] text-[#6E6E73]">
                  Preencha seus dados abaixo e informe seu WhatsApp para retorno ágil.
                </p>
              </div>

              {successMsg && (
                <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#EAF5EE] border border-[#1B7A43]/20 text-[#146034] text-[14px]">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/20 text-[#991B1B] text-[14px]">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
                    Nome completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome ou propriedade"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
                    WhatsApp / Telefone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                    placeholder="(74) 9 9999-9999"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
                    Unidade de atendimento
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as 'irece' | 'petrolina' | 'geral')}
                    className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
                  >
                    <option value="irece">Matriz — Irecê (BA)</option>
                    <option value="petrolina">Filial — Petrolina / Vale (PE)</option>
                    <option value="geral">Atendimento Geral</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
                    E-mail (opcional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@fazenda.com.br"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
                  Assunto
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex.: Cotação de sementes de cebola / irrigação"
                  className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1D1D1F] mb-1.5">
                  Mensagem *
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Descreva sua cultura, área ou produtos de interesse..."
                  className="w-full px-4 py-3 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B7A43]/25 focus:border-[#1B7A43]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#1B7A43] hover:bg-[#146034] disabled:opacity-60 text-white text-[15px] font-semibold shadow-sm shadow-[#1B7A43]/25 transition-all"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Enviando...' : 'Enviar Mensagem'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
