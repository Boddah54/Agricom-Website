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
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    for (const item of NAV_ITEMS) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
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
