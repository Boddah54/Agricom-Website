import React, { useEffect, useState } from 'react';
import { X, ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type { PopupAnnouncement, SiteConfig } from '../types';
import { buildWhatsAppUrl } from '../lib/format';

interface PromoPopupModalProps {
  popups: PopupAnnouncement[];
  siteConfig: SiteConfig | null;
}

const SESSION_KEY = 'agricom_popup_seen_v1';

export const PromoPopupModal: React.FC<PromoPopupModalProps> = ({ popups, siteConfig }) => {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!popups.length) return;
    try {
      const alreadySeen = sessionStorage.getItem(SESSION_KEY);
      if (!alreadySeen) {
        const timer = setTimeout(() => {
          setOpen(true);
          sessionStorage.setItem(SESSION_KEY, '1');
        }, 700);
        return () => clearTimeout(timer);
      }
    } catch {
      setOpen(true);
    }
  }, [popups]);

  if (!open || !popups.length) return null;

  const current = popups[index] || popups[0];

  const handleClose = () => setOpen(false);

  const renderCta = () => {
    if (current.cta_type === 'whatsapp') {
      const msg =
        current.cta_target ||
        siteConfig?.whatsappDefaultMessage ||
        'Olá! Gostaria de saber mais sobre o comunicado no site da Agricom.';
      const url = siteConfig?.whatsappNumber
        ? buildWhatsAppUrl(siteConfig.whatsappNumber, msg)
        : siteConfig?.whatsappLink || '#';

      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleClose}
          className="inline-flex items-center justify-center gap-2 w-full px-5 py-3.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[15px] font-semibold transition-colors shadow-sm shadow-[#1B7A43]/25"
        >
          <span>{current.cta_label || 'Falar no WhatsApp'}</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      );
    }

    if (current.cta_type === 'section') {
      const targetId = (current.cta_target || 'contato').replace(/^#/, '');
      return (
        <button
          type="button"
          onClick={() => {
            handleClose();
            document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="inline-flex items-center justify-center gap-2 w-full px-5 py-3.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[15px] font-semibold transition-colors"
        >
          <span>{current.cta_label || 'Ver mais'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      );
    }

    return (
      <a
        href={current.cta_target || '#'}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClose}
        className="inline-flex items-center justify-center gap-2 w-full px-5 py-3.5 rounded-2xl bg-[#1B7A43] hover:bg-[#146034] text-white text-[15px] font-semibold transition-colors"
      >
        <span>{current.cta_label || 'Saiba mais'}</span>
        <ArrowRight className="w-4 h-4" />
      </a>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-title"
    >
      <div className="animate-modal-in relative w-full max-w-md rounded-[28px] bg-white border border-black/[0.08] shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Fechar comunicado"
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-white/90 backdrop-blur border border-black/[0.08] flex items-center justify-center text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {current.image_url && (
          <div className="w-full h-48 bg-[#F5F5F7] overflow-hidden">
            <img
              src={current.image_url}
              alt={current.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-7">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{current.badge_text || 'Comunicado Agricom'}</span>
          </div>

          <h3 id="popup-title" className="text-[21px] font-bold tracking-tight text-[#1D1D1F] leading-snug">
            {current.title}
          </h3>

          <p className="mt-2.5 text-[15px] leading-relaxed text-[#515154]">
            {current.description}
          </p>

          <div className="mt-6 space-y-2.5">
            {renderCta()}
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-2xl text-[14px] font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.03] transition-colors"
            >
              Continuar navegando no site
            </button>
          </div>

          {popups.length > 1 && (
            <div className="mt-4 pt-3 border-t border-black/[0.06] flex items-center justify-between text-[12px] text-[#6E6E73]">
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev - 1 + popups.length) % popups.length)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-black/[0.04]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Anterior
              </button>
              <span>
                {index + 1} de {popups.length}
              </span>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % popups.length)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-black/[0.04]"
              >
                Próximo
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
