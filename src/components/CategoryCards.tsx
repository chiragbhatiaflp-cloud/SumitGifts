'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight, Backpack, Trophy, Printer, Package } from 'lucide-react';
import { Card } from '@/components/ui/card';

export interface SectionRecord {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_visible: boolean;
}

const DEFAULT_META: Record<string, { aisle: string; desc: string; img: string; cta: string }> = {
  toys: {
    aisle: 'Aisle · Play',
    desc: 'Board games, wooden puzzles, RC racers, and collectible action figures.',
    img: '/assets/art/toys-box.jpg',
    cta: 'Shop Toys',
  },
  essentials: {
    aisle: 'Aisle · Daily',
    desc: 'Insulated bottles, desk stationery, leather keychains, and gift wrap.',
    img: '/assets/art/essentials.svg',
    cta: 'Shop Essentials',
  },
  sports: {
    aisle: 'Aisle · Match',
    desc: 'Cricket bats, badminton rackets, shuttlecocks, carrom, and tabletop sets.',
    img: '/assets/art/sports.svg',
    cta: 'Shop Sports Gear',
  },
  'custom-printing': {
    aisle: 'Studio · Custom',
    desc: 'High-res prints on cotton t-shirts, ceramic mugs, and glossy photo frames.',
    img: '/assets/art/print-studio.svg',
    cta: 'Open Print Studio',
  },
};

function SectionIcon({ slug }: { slug: string }) {
  if (slug === 'toys') return <Package className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />;
  if (slug === 'essentials') return <Backpack className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />;
  if (slug === 'sports') return <Trophy className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />;
  if (slug === 'custom-printing') return <Printer className="h-4 w-4 text-[#b4532a]" strokeWidth={1.5} />;
  return <Package className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />;
}

export function CategoryCards({
  sections,
  heading = 'Four Departments',
}: {
  sections: SectionRecord[];
  heading?: string;
}) {
  const visible = sections.filter((s) => s.is_visible !== false);

  return (
    <section id="departments" className="border-b border-[rgba(31,27,22,0.12)] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="font-mono-num text-xs font-medium text-[#b4532a]">Shop by aisle</span>
            <h2 className="mt-1 font-display text-3xl font-normal tracking-tight text-[#1f1b16] sm:text-4xl">
              {heading}
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#5e554a]">
            Open any department below to browse live stock, view specifications, or customize a print.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((sec, idx) => {
            const meta = DEFAULT_META[sec.slug] || {
              aisle: 'Aisle · New',
              desc: `Explore ${sec.name} products at Sumit Gifts.`,
              img: '/assets/art/toys-box.jpg',
              cta: `Shop ${sec.name}`,
            };
            const isFeatured = sec.slug === 'custom-printing';

            return (
              <motion.div
                key={sec.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.38, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link href={`/category/${sec.slug}`} className="group block h-full">
                  <Card
                    className={`flex h-full flex-col justify-between gap-4 p-5 transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:border-[rgba(31,27,22,0.24)] group-hover:shadow-[0_10px_24px_rgba(31,27,22,0.08)] ${
                      isFeatured ? 'border-[rgba(180,83,42,0.26)] bg-[#f6e7df]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono-num text-xs text-[#7b7266]">{meta.aisle}</span>
                        <h3 className="mt-0.5 font-display text-2xl font-normal text-[#1f1b16]">
                          {sec.name}
                        </h3>
                      </div>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#efe9df]">
                        <SectionIcon slug={sec.slug} />
                      </span>
                    </div>

                    <div className="aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#efe9df]">
                      <img
                        src={meta.img}
                        alt={sec.name}
                        className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      />
                    </div>

                    <p className="text-sm leading-relaxed text-[#5e554a]">{meta.desc}</p>

                    <div className="flex items-center justify-between border-t border-[rgba(31,27,22,0.1)] pt-3 text-sm font-medium text-[#b4532a]">
                      <span>{meta.cta}</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
