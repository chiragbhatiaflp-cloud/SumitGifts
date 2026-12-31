'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';
import { HeroSection } from '@/components/HeroSection';
import { OffersMarquee } from '@/components/OffersMarquee';
import { CategoryCards, type SectionRecord } from '@/components/CategoryCards';
import { ShopGallerySection } from '@/components/ShopGallerySection';
import { Footer } from '@/components/Footer';

const DEFAULT_SECTIONS: SectionRecord[] = [
  { id: 'toys', name: 'Toys', slug: 'toys', sort_order: 1, is_visible: true },
  { id: 'essentials', name: 'Essentials', slug: 'essentials', sort_order: 2, is_visible: true },
  { id: 'sports', name: 'Sports', slug: 'sports', sort_order: 3, is_visible: true },
  {
    id: 'custom-printing',
    name: 'Custom Printing',
    slug: 'custom-printing',
    sort_order: 4,
    is_visible: true,
  },
];

export default function HomePage() {
  const [sections, setSections] = useState<SectionRecord[]>(DEFAULT_SECTIONS);
  const [settings, setSettings] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from('sections').select('*').order('sort_order', { ascending: true }),
      supabase.from('shop_settings').select('*').eq('id', 1).single(),
    ]).then(([secRes, setRes]) => {
      if (secRes.data && secRes.data.length > 0) setSections(secRes.data);
      if (setRes.data) setSettings(setRes.data);
    });
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        shopName={settings?.shop_name}
        tagline={settings?.tagline}
        logoUrl={settings?.logo_url}
        announcement={settings?.announcement_text}
        openHours={settings?.open_hours}
      />
      <main className="flex-1">
        <HeroSection
          title={settings?.banner_title}
          subtitle={settings?.banner_subtitle}
          bannerImageUrl={settings?.banner_image_url || '/assets/art/hero-fallback.svg'}
        />
        <OffersMarquee offersText={settings?.offers_text} />
        <CategoryCards
          sections={sections}
          heading={settings?.headings_json?.departments || 'Four Departments'}
        />
        <ShopGallerySection
          phone={settings?.phone}
          address={settings?.address}
          openHours={settings?.open_hours}
        />
      </main>
      <Footer shopName={settings?.shop_name} footerText={settings?.footer_text} />
    </div>
  );
}
