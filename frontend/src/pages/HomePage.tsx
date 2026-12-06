import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type {
  PopupAnnouncement,
  QuotesResponse,
  SiteConfig,
  Supplier,
  WeatherResponse,
} from '../types';
import { Navbar, NAV_ITEMS } from '../components/Navbar';
import { FloatingWhatsApp } from '../components/FloatingWhatsApp';
import { PromoPopupModal } from '../components/PromoPopupModal';
import { HeroSection } from '../components/sections/HeroSection';
import { AboutSection } from '../components/sections/AboutSection';
import { StoresSection } from '../components/sections/StoresSection';
import { SuppliersSection } from '../components/sections/SuppliersSection';
import { WeatherSection } from '../components/sections/WeatherSection';
import { QuotesSection } from '../components/sections/QuotesSection';
import { ContactSection } from '../components/sections/ContactSection';
import { Footer } from '../components/sections/Footer';

export const HomePage: React.FC = () => {
  const [activeSection, setActiveSection] = useState('inicio');
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [quotes, setQuotes] = useState<QuotesResponse | null>(null);
  const [popups, setPopups] = useState<PopupAnnouncement[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [loadingQuotes, setLoadingQuotes] = useState(true);

  const loadPublicData = React.useCallback((initial = false) => {
    apiFetch<SiteConfig>('/api/site-config')
      .then(setSiteConfig)
      .catch(() => {});

    apiFetch<{ suppliers: Supplier[] }>('/api/suppliers')
      .then((res) => setSuppliers(res.suppliers))
      .catch(() => {})
      .finally(() => {
        if (initial) setLoadingSuppliers(false);
      });

    apiFetch<WeatherResponse>('/api/weather')
      .then(setWeather)
      .catch(() => {})
      .finally(() => {
        if (initial) setLoadingWeather(false);
      });

    apiFetch<QuotesResponse>('/api/quotes')
      .then(setQuotes)
      .catch(() => {})
      .finally(() => {
        if (initial) setLoadingQuotes(false);
      });

    if (initial) {
      apiFetch<{ popups: PopupAnnouncement[] }>('/api/popups/active')
        .then((res) => setPopups(res.popups))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    loadPublicData(true);

    let lastRefresh = Date.now();
    const handleRevalidate = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastRefresh < 15_000) return;
      lastRefresh = Date.now();
      loadPublicData(false);
    };

    window.addEventListener('focus', handleRevalidate);
    document.addEventListener('visibilitychange', handleRevalidate);
    const timer = window.setInterval(() => {
      lastRefresh = Date.now();
      loadPublicData(false);
    }, 5 * 60 * 1000);

    return () => {
      window.removeEventListener('focus', handleRevalidate);
      document.removeEventListener('visibilitychange', handleRevalidate);
      window.clearInterval(timer);
    };
  }, [loadPublicData]);

  useEffect(() => {
    let rafId = 0;

    const updateActiveSection = () => {
      rafId = 0;
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;

      if (docHeight - scrollBottom <= 24) {
        const lastItem = NAV_ITEMS[NAV_ITEMS.length - 1];
        if (lastItem) {
          setActiveSection(lastItem.id);
          return;
        }
      }

      // Linha de referência logo abaixo da navbar fixa (64px)
      const referenceTop = Math.min(160, Math.round(window.innerHeight * 0.28));
      let currentId = NAV_ITEMS[0]?.id || 'inicio';

      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= referenceTop) {
          currentId = item.id;
        }
      }

      setActiveSection(currentId);
    };

    const handleScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
      <Navbar activeSection={activeSection} siteConfig={siteConfig} />

      <main>
        <HeroSection
          siteConfig={siteConfig}
          weather={weather}
          quotes={quotes}
          suppliersCount={suppliers.length}
        />
        <AboutSection />
        <StoresSection siteConfig={siteConfig} />
        <SuppliersSection suppliers={suppliers} loading={loadingSuppliers} />
        <WeatherSection weather={weather} loading={loadingWeather} />
        <QuotesSection quotes={quotes} loading={loadingQuotes} />
        <ContactSection siteConfig={siteConfig} />
      </main>

      <Footer siteConfig={siteConfig} />
      <FloatingWhatsApp siteConfig={siteConfig} />
      <PromoPopupModal popups={popups} siteConfig={siteConfig} />
    </div>
  );
};
