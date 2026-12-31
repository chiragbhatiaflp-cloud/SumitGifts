'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const SHOP_PHOTOS = [
  { src: '/assets/shop/01-toys-wall-shelf.jpg', title: 'Toys Wall Shelf', cat: 'Toys' },
  { src: '/assets/shop/02-glass-gift-cabinet.jpg', title: 'Glass Gift Cabinet', cat: 'Gifts' },
  { src: '/assets/shop/03-shop-exterior.jpg', title: 'Sumit Gift Centre Exterior', cat: 'Shop' },
  { src: '/assets/shop/04-printed-mugs-display.jpg', title: 'Printed Mugs Display', cat: 'Custom Print' },
  { src: '/assets/shop/05-buddha-palm-idol.jpg', title: 'Buddha Palm Idol', cat: 'Idols' },
  { src: '/assets/shop/06-wall-art-and-idols.jpg', title: 'Wall Art & Idols', cat: 'Decor' },
  { src: '/assets/shop/07-teddy-rose-heart-box.jpg', title: 'Teddy & Rose Heart Box', cat: 'Gifts' },
  { src: '/assets/shop/08-boxed-rose-teddies.jpg', title: 'Boxed Rose Teddies', cat: 'Gifts' },
  { src: '/assets/shop/09-inside-shop-corner.jpg', title: 'Inside Shop Corner', cat: 'Shop' },
  { src: '/assets/shop/10-family-photo-frames.jpg', title: 'Family Photo Frames', cat: 'Frames' },
  { src: '/assets/shop/11-ganesha-art-snowglobes.jpg', title: 'Ganesha Art & Snowglobes', cat: 'Decor' },
  { src: '/assets/shop/12-couple-mugs-bobbleheads.jpg', title: 'Couple Mugs & Bobbleheads', cat: 'Custom Print' },
  { src: '/assets/shop/13-steel-almirah.jpg', title: 'Real Steel Mini Almirah', cat: 'Featured' },
  { src: '/assets/shop/14-festive-shop-front.jpg', title: 'Festive Shop Front', cat: 'Shop' },
  { src: '/assets/shop/15-offroad-toy-cars.jpg', title: 'Offroad Toy Cars', cat: 'Toys' },
];

interface ShopGallerySectionProps {
  phone?: string;
  address?: string;
  openHours?: string;
}

export function ShopGallerySection({
  phone = '+91 88949 98292',
  address = 'Nagri, Palampur, Himachal Pradesh',
  openHours = 'Open Daily 10 AM – 9 PM',
}: ShopGallerySectionProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const activePhoto = lightboxIdx !== null ? SHOP_PHOTOS[lightboxIdx] : null;

  return (
    <section id="about" className="border-b border-[rgba(31,27,22,0.12)] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Badge className="mb-2">About Us · Physical Shop</Badge>
            <h2 className="font-display text-3xl font-normal tracking-tight text-[#1f1b16] sm:text-4xl">
              Visit Sumit Gift Centre &amp; Meet Mr. Sumit
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#5e554a]">
            Our neighborhood shop in {address} — stocked floor-to-ceiling with gifts, toys, frames, idols, and same-day custom prints.
          </p>
        </div>

        {/* Owner Portrait + Story */}
        <div className="mb-14 grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
          <Card className="flex flex-col justify-between gap-4 p-4">
            <div className="flex items-center justify-between border-b border-[rgba(31,27,22,0.1)] pb-2.5 text-xs font-medium text-[#5e554a]">
              <span>Shop Owner</span>
              <Badge variant="success">Nagri</Badge>
            </div>
            <div className="overflow-hidden rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#efe9df]">
              <img
                src="/assets/shop/owner-sumit.jpg"
                alt="Mr. Sumit, Founder and Owner of Sumit Gift Centre"
                className="h-72 w-full object-cover object-top"
              />
            </div>
            <div className="border-t border-[rgba(31,27,22,0.1)] pt-2.5">
              <h3 className="font-display text-2xl font-normal text-[#1f1b16]">Mr. Sumit</h3>
              <p className="font-mono-num text-xs text-[#7b7266]">
                Founder &amp; Owner · Sumit Gift Centre
              </p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between gap-5 p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              <Badge>Honest Advice</Badge>
              <Badge variant="neutral">Nagri, Palampur</Badge>
            </div>
            <h3 className="font-display text-2xl font-normal text-[#1f1b16] sm:text-3xl">
              A Really Good Guy Behind Every Gift
            </h3>
            <p className="text-sm leading-relaxed text-[#5e554a] sm:text-base">
              Walk into <strong className="font-semibold text-[#1f1b16]">Sumit Gift Centre</strong> and
              you will almost always be greeted with a warm smile by{' '}
              <strong className="font-semibold text-[#1f1b16]">Mr. Sumit</strong> himself. Known around
              Nagri as genuinely kind, polite, and dependable, he takes time to help—whether you are
              picking a birthday toy, a wedding frame, a special idol, a cricket bat, or a same-day
              custom printed mug.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] p-3">
                <MapPin className="h-4 w-4 shrink-0 text-[#b4532a]" strokeWidth={1.5} />
                <div>
                  <div className="font-mono-num text-[11px] text-[#7b7266]">Location</div>
                  <div className="text-xs font-medium text-[#1f1b16]">{address}</div>
                </div>
              </div>
              <a
                href={`tel:${phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-3 rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] p-3 transition-colors hover:bg-[#efe9df]"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#b4532a]" strokeWidth={1.5} />
                <div>
                  <div className="font-mono-num text-[11px] text-[#7b7266]">Call Shop</div>
                  <div className="text-xs font-medium text-[#1f1b16]">{phone}</div>
                </div>
              </a>
              <div className="flex items-center gap-3 rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] p-3">
                <Clock className="h-4 w-4 shrink-0 text-[#b4532a]" strokeWidth={1.5} />
                <div>
                  <div className="font-mono-num text-[11px] text-[#7b7266]">Hours</div>
                  <div className="text-xs font-medium text-[#1f1b16]">{openHours}</div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Image-Reveal Product & Shop Gallery */}
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <span className="font-mono-num text-xs text-[#b4532a]">Real in-store gallery</span>
            <h3 className="mt-1 font-display text-2xl font-normal text-[#1f1b16] sm:text-3xl">
              Inside Sumit Gift Centre
            </h3>
          </div>
          <span className="font-mono-num text-xs text-[#7b7266]">{SHOP_PHOTOS.length} photos</span>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {SHOP_PHOTOS.map((photo, idx) => (
            <motion.button
              key={photo.src}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              initial={{ opacity: 0, clipPath: 'inset(10% 0% 0% 0%)' }}
              whileInView={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.42, delay: (idx % 5) * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="group flex flex-col overflow-hidden rounded-[12px] border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] text-left shadow-xs transition-shadow hover:shadow-[0_8px_20px_rgba(31,27,22,0.08)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#efe9df]">
                <img
                  src={photo.src}
                  alt={photo.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
              </div>
              <div className="p-2.5">
                <div className="font-mono-num text-[11px] text-[#7b7266]">{photo.cat}</div>
                <div className="truncate text-xs font-medium text-[#1f1b16]">{photo.title}</div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      <Dialog open={lightboxIdx !== null} onOpenChange={(open) => !open && setLightboxIdx(null)}>
        <DialogContent className="max-w-3xl">
          {activePhoto && (
            <>
              <DialogTitle>{activePhoto.title}</DialogTitle>
              <div className="mt-3 overflow-hidden rounded-[12px] border border-[rgba(31,27,22,0.12)] bg-[#efe9df]">
                <img
                  src={activePhoto.src}
                  alt={activePhoto.title}
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="font-mono-num text-xs text-[#7b7266]">
                  {activePhoto.cat} · {(lightboxIdx ?? 0) + 1} / {SHOP_PHOTOS.length}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setLightboxIdx((i) =>
                        i === null ? 0 : (i - 1 + SHOP_PHOTOS.length) % SHOP_PHOTOS.length
                      )
                    }
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Prev</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setLightboxIdx((i) => (i === null ? 0 : (i + 1) % SHOP_PHOTOS.length))
                    }
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
