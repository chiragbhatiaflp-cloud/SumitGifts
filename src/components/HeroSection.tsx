'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  title?: string;
  subtitle?: string;
  bannerImageUrl?: string;
}

export function HeroSection({
  title = 'Gifts, Play Gear & Same-Day Custom Prints',
  subtitle = 'From wooden toys and everyday essentials to Kashmir willow cricket bats, badminton sets, and same-day custom printing on tees, mugs, and photos.',
  bannerImageUrl = '/assets/art/hero-fallback.svg',
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      const layers = gsap.utils.toArray<HTMLElement>('.hero-bg-layer');
      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px)', () => {
        layers.forEach((layer, idx) => {
          const depth = parseFloat(layer.dataset.depth || '0.4');
          gsap.fromTo(
            layer,
            { y: 0, x: 0, rotation: 0 },
            {
              y: Math.round(-110 * depth),
              x: idx % 2 === 0 ? Math.round(24 * depth) : Math.round(-20 * depth),
              rotation: idx % 2 === 0 ? 6 : -6,
              opacity: 0.06,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top top',
                end: 'bottom top',
                scrub: 1.1,
              },
            }
          );
        });
      });

      mm.add('(max-width: 767px)', () => {
        layers.forEach((layer) => {
          const depth = parseFloat(layer.dataset.depth || '0.4');
          gsap.fromTo(
            layer,
            { y: 0 },
            {
              y: Math.round(-40 * depth),
              opacity: 0.05,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top top',
                end: 'bottom top',
                scrub: 1.0,
              },
            }
          );
        });
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden border-b border-[rgba(31,27,22,0.12)] py-12 sm:py-16 lg:py-24"
    >
      {/* Layered Background Motion Graphics (behind content) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <svg
          className="hero-bg-layer absolute -right-12 -top-8 w-[min(56vw,600px)] text-[#1f1b16] opacity-[0.09] will-change-transform"
          data-depth="0.25"
          viewBox="0 0 600 600"
          fill="none"
        >
          <path d="M-40 420 C 120 260, 320 340, 560 120" stroke="currentColor" strokeWidth="2" strokeDasharray="6 8" />
          <circle cx="430" cy="180" r="140" fill="currentColor" fillOpacity="0.06" />
        </svg>
        <svg
          className="hero-bg-layer absolute bottom-6 left-4 w-28 text-[#b4532a] opacity-[0.15] will-change-transform sm:w-44"
          data-depth="0.5"
          viewBox="0 0 220 220"
          fill="none"
        >
          <rect x="28" y="76" width="164" height="116" rx="14" stroke="currentColor" strokeWidth="2" />
          <rect x="18" y="54" width="184" height="28" rx="8" stroke="currentColor" strokeWidth="2" />
          <line x1="110" y1="54" x2="110" y2="192" stroke="currentColor" strokeWidth="2" />
          <path d="M110 54 C 86 24, 56 36, 76 54 M110 54 C 134 24, 164 36, 144 54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <svg
          className="hero-bg-layer absolute left-[44%] top-8 hidden w-32 text-[#1f1b16] opacity-[0.11] will-change-transform md:block"
          data-depth="0.75"
          viewBox="0 0 180 180"
          fill="none"
        >
          <rect x="34" y="48" width="88" height="96" rx="12" stroke="currentColor" strokeWidth="2" />
          <path d="M122 68 H138 C150 68 156 76 156 90 C156 104 150 112 138 112 H122" stroke="currentColor" strokeWidth="2" />
          <path d="M62 28 Q 68 16, 62 6 M88 28 Q 94 16, 88 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <svg
          className="hero-bg-layer absolute bottom-6 right-4 w-24 text-[#b4532a] opacity-[0.15] will-change-transform sm:w-32"
          data-depth="0.95"
          viewBox="0 0 160 160"
          fill="none"
        >
          <path d="M32 48 L88 24 L132 68 L76 124 L32 80 Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="80" cy="54" r="6" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.95fr] lg:gap-14">
        <div className="flex flex-col items-start gap-5">
          <Badge className="hero-stagger">
            <span>Nagri, Palampur · Open daily 10 AM – 9 PM</span>
          </Badge>

          <h1 className="hero-stagger font-display text-[clamp(2.5rem,4.5vw,4.15rem)] font-normal leading-[1.04] tracking-[-0.025em] text-[#1f1b16]">
            {title}
          </h1>

          <p className="hero-stagger max-w-[36rem] text-base leading-relaxed text-[#5e554a] sm:text-lg">
            {subtitle}
          </p>

          <div className="hero-stagger flex flex-wrap gap-3 pt-1">
            <Button asChild size="lg">
              <a href="#departments">
                <span>Explore Departments</span>
                <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
              </a>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/category/custom-printing">
                <Palette className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />
                <span>Custom Print Studio</span>
              </Link>
            </Button>
          </div>

          <div className="hero-stagger flex flex-wrap gap-2 pt-1 text-xs text-[#5e554a]">
            <span className="rounded-[6px] border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-2.5 py-1">
              30-Min Photo Prints
            </span>
            <span className="rounded-[6px] border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-2.5 py-1">
              Free Gift Wrapping
            </span>
            <span className="rounded-[6px] border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-2.5 py-1">
              Zero Minimum Order
            </span>
          </div>
        </div>

        <Card className="hero-stagger rounded-[18px] p-4 shadow-[0_12px_32px_rgba(31,27,22,0.08)]">
          <div className="flex items-center justify-between border-b border-[rgba(31,27,22,0.1)] pb-3 font-mono-num text-xs text-[#7b7266]">
            <span>Print Studio · Featured</span>
            <Badge variant="success">Same day</Badge>
          </div>

          <div className="mt-3 aspect-[4/3] w-full overflow-hidden rounded-[12px] border border-[rgba(31,27,22,0.1)] bg-[#efe9df]">
            <img
              src={bannerImageUrl || '/assets/art/hero-fallback.svg'}
              alt="Custom printed white cotton t-shirt, ceramic mug, framed photo print, cricket bat, and gift box"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#1f1b16]">Tees, Mugs &amp; Photo Frames</p>
              <p className="text-xs text-[#5e554a]">Upload a photo or pick a graphic in-store.</p>
            </div>
            <Button asChild size="icon" variant="ink" aria-label="Open Custom Printing">
              <Link href="/category/custom-printing">
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </section>
  );
}
