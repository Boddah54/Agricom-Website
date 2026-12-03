import React from 'react';
import { MessageCircle } from 'lucide-react';
import type { SiteConfig } from '../types';

interface FloatingWhatsAppProps {
  siteConfig: SiteConfig | null;
}

export const FloatingWhatsApp: React.FC<FloatingWhatsAppProps> = ({ siteConfig }) => {
  if (!siteConfig?.whatsappLink) return null;

  return (
    <a
      href={siteConfig.whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Atendimento Agricom no WhatsApp"
      className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 rounded-full bg-[#1B7A43] hover:bg-[#146034] text-white pl-4 pr-4 sm:pr-5 py-3.5 shadow-lg shadow-[#1B7A43]/30 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline text-[14px] font-semibold tracking-tight">
        Fale no WhatsApp
      </span>
    </a>
  );
};
