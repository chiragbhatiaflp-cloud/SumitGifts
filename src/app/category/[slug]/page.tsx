'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { supabase, formatINR, effectivePrice, resolveAssetPath } from '@/lib/supabase';
import { useCart } from '@/context/CartContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const slug = String(params?.slug || 'toys').toLowerCase();

  const [sectionName, setSectionName] = useState(
    slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      supabase.from('sections').select('*').order('sort_order', { ascending: true }),
      supabase.from('products').select('*').eq('is_visible', true).order('created_at', { ascending: true }),
    ]).then(([secRes, prodRes]) => {
      if (!active) return;
      const secs = secRes.data || [];
      const matched = secs.find((s: any) => s.id === slug || s.slug === slug);
      if (matched) setSectionName(matched.name);

      if (matched && matched.is_visible === false) {
        setProducts([]);
        setLoading(false);
        return;
      }

      const all = prodRes.data || [];
      const filtered = all.filter((p: any) => {
        const pSec = String(p.section_id || '').toLowerCase();
        const pCat = String(p.category || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        return pSec === slug || pCat === slug || (matched && pCat === matched.slug);
      });
      setProducts(filtered);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleAdd = (p: any) => {
    const eff = effectivePrice(p.price, p.discount_percent);
    const thumb = resolveAssetPath(Array.isArray(p.photos) ? p.photos[0] : null);
    addItem({ id: p.id, name: p.name, price: eff, thumb, qty: 1 });
    setAddedId(p.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Button
              variant="secondary"
              size="sm"
              className="mb-4"
              onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>
            <div className="flex items-center gap-2">
              <Badge>Category</Badge>
              <span className="font-mono-num text-xs text-[#7b7266]">
                {loading ? 'Loading...' : `${products.length} products`}
              </span>
            </div>
            <h1 className="mt-2 font-display text-4xl font-normal text-[#1f1b16] sm:text-5xl">
              {sectionName}
            </h1>
          </div>
        </div>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#5e554a]">Loading products...</Card>
        ) : products.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="font-display text-2xl text-[#1f1b16]">No products yet</p>
            <p className="mt-2 text-sm text-[#5e554a]">
              Products added to {sectionName} in the Admin Portal will appear here automatically.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p, idx) => {
              const eff = effectivePrice(p.price, p.discount_percent);
              const hasDisc = Number(p.discount_percent) > 0;
              const outOfStock = Number(p.stock) <= 0;
              const img = resolveAssetPath(Array.isArray(p.photos) ? p.photos[0] : null);

              return (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Card className="group flex h-full flex-col justify-between gap-4 p-4 transition-shadow hover:shadow-[0_10px_24px_rgba(31,27,22,0.08)]">
                    <Link
                      href={`/product/${encodeURIComponent(p.id)}`}
                      className="block aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#efe9df]"
                    >
                      <img
                        src={img}
                        alt={p.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="success">{sectionName}</Badge>
                          {p.featured && <Badge>Featured</Badge>}
                          {hasDisc && <Badge variant="danger">-{p.discount_percent}%</Badge>}
                        </div>
                        <div className="font-mono-num text-base font-medium text-[#1f1b16]">
                          {hasDisc && (
                            <s className="mr-1.5 text-xs text-[#7b7266]">{formatINR(p.price)}</s>
                          )}
                          {formatINR(eff)}
                        </div>
                      </div>

                      <Link href={`/product/${encodeURIComponent(p.id)}`}>
                        <h2 className="font-display text-2xl font-normal text-[#1f1b16] hover:text-[#b4532a]">
                          {p.name}
                        </h2>
                      </Link>
                      <p className="line-clamp-2 text-sm text-[#5e554a]">{p.description}</p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[rgba(31,27,22,0.08)] pt-3">
                      <span className="font-mono-num text-xs text-[#7b7266]">
                        {outOfStock ? 'Out of stock' : `${p.stock} in stock`}
                      </span>
                      <Button
                        size="sm"
                        variant={addedId === p.id ? 'success' : 'ink'}
                        disabled={outOfStock}
                        onClick={() => handleAdd(p)}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>{outOfStock ? 'Sold Out' : addedId === p.id ? 'Added' : 'Add to Bag'}</span>
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
