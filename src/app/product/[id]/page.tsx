'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ShoppingBag, Zap, ZoomIn, Star } from 'lucide-react';
import { supabase, formatINR, effectivePrice, resolveAssetPath } from '@/lib/supabase';
import { useCart } from '@/context/CartContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const pid = decodeURIComponent(String(params?.id || ''));

  const [product, setProduct] = useState<any | null>(null);
  const [sectionName, setSectionName] = useState('Shop');
  const [sectionSlug, setSectionSlug] = useState('toys');
  const [related, setRelated] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [user, setUser] = useState<any | null>(null);
  const [canReview, setCanReview] = useState(false);
  const [myReview, setMyReview] = useState<any | null>(null);

  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);
  const [zoomSrc, setZoomSrc] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [customNotes, setCustomNotes] = useState('');
  const [designUrl, setDesignUrl] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [addedMsg, setAddedMsg] = useState('');

  // Review form state
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revMsg, setRevMsg] = useState('');
  const [revSaving, setRevSaving] = useState(false);
  const touchStartX = useRef(0);

  const loadData = async () => {
    setLoading(true);
    const [{ data: p }, { data: secs }, { data: revs }, { data: uData }] = await Promise.all([
      supabase.from('products').select('*').eq('id', pid).eq('is_visible', true).single(),
      supabase.from('sections').select('*'),
      supabase.from('product_reviews').select('*').eq('product_id', pid).order('created_at', { ascending: false }),
      supabase.auth.getUser(),
    ]);

    if (!p) {
      setProduct(null);
      setLoading(false);
      return;
    }

    setProduct(p);
    const sSlug =
      p.section_id ||
      String(p.category || 'toys')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
    setSectionSlug(sSlug);
    const sObj = (secs || []).find((s: any) => s.id === sSlug || s.slug === sSlug);
    setSectionName(sObj ? sObj.name : p.category || 'Shop');

    const revList = revs || [];
    setReviews(revList);

    const currentUser = uData?.user || null;
    setUser(currentUser);

    if (currentUser) {
      const existing = revList.find((r: any) => r.user_id === currentUser.id) || null;
      setMyReview(existing);
      if (existing) {
        setRevRating(existing.rating);
        setRevComment(existing.comment);
      }

      const { data: deliv } = await supabase
        .from('orders')
        .select('id, order_items!inner(product_id)')
        .eq('user_id', currentUser.id)
        .eq('status', 'Delivered')
        .eq('order_items.product_id', pid)
        .limit(1);
      setCanReview(Boolean(deliv && deliv.length > 0));
    }

    const { data: rel } = await supabase
      .from('products')
      .select('*')
      .eq('is_visible', true)
      .eq('section_id', sSlug)
      .neq('id', pid)
      .limit(4);
    setRelated(rel || []);
    setLoading(false);
  };

  useEffect(() => {
    if (pid) loadData();
  }, [pid]);

  const photos: string[] =
    product && Array.isArray(product.photos) && product.photos.length > 0
      ? product.photos.map((u: string) => resolveAssetPath(u))
      : ['/assets/art/toys-box.jpg'];

  const handleDesignUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      setUploadStatus('Please log in first to upload your custom print design.');
      return;
    }
    setUploadStatus('Uploading design...');
    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('print-designs').upload(path, file, { upsert: true });
    if (error) {
      setUploadStatus(`Upload failed: ${error.message}`);
      return;
    }
    const { data } = supabase.storage.from('print-designs').getPublicUrl(path);
    setDesignUrl(data.publicUrl);
    setUploadStatus('Design uploaded.');
  };

  const handleAdd = (buyNow = false) => {
    if (!product || Number(product.stock) <= 0) return;
    const eff = effectivePrice(product.price, product.discount_percent);
    addItem({
      id: product.id,
      name: product.name,
      price: eff,
      thumb: photos[0],
      qty,
      customNote: customNotes.trim(),
      designUrl,
    });
    if (buyNow) {
      router.push('/bag');
    } else {
      setAddedMsg('Added to bag');
      setTimeout(() => setAddedMsg(''), 1800);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product) return;
    setRevSaving(true);
    setRevMsg('');

    const { data: prof } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single();

    const payload = {
      product_id: product.id,
      user_id: user.id,
      reviewer_name: prof?.full_name || user.email?.split('@')[0] || 'Customer',
      rating: revRating,
      comment: revComment.trim(),
    };

    const res = myReview
      ? await supabase.from('product_reviews').update(payload).eq('id', myReview.id)
      : await supabase.from('product_reviews').insert(payload);

    setRevSaving(false);
    if (res.error) {
      setRevMsg(res.error.message);
    } else {
      setRevMsg('Review saved.');
      loadData();
    }
  };

  const visibleReviews = reviews.filter((r) => !r.is_hidden);
  const avgRating =
    visibleReviews.length > 0
      ? (visibleReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / visibleReviews.length).toFixed(1)
      : null;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono-num text-xs text-[#7b7266]">
            <Link href="/" className="hover:text-[#1f1b16]">Home</Link>
            <span>/</span>
            <Link href={`/category/${sectionSlug}`} className="hover:text-[#1f1b16]">{sectionName}</Link>
            <span>/</span>
            <span className="text-[#1f1b16]">{product?.name || 'Product'}</span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => (window.history.length > 1 ? router.back() : router.push(`/category/${sectionSlug}`))}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
        </div>

        {loading ? (
          <Card className="p-10 text-center text-sm text-[#5e554a]">Loading product details...</Card>
        ) : !product ? (
          <Card className="p-10 text-center">
            <p className="font-display text-2xl">Product not found</p>
            <Button asChild className="mt-4">
              <Link href="/">Return to Shop</Link>
            </Button>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_1fr]">
              {/* Gallery */}
              <div className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
                <div
                  className="relative aspect-square w-full cursor-zoom-in overflow-hidden rounded-[16px] border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7]"
                  onClick={() => setZoomSrc(photos[activePhoto])}
                  onTouchStart={(e) => {
                    touchStartX.current = e.changedTouches[0].screenX;
                  }}
                  onTouchEnd={(e) => {
                    const dx = e.changedTouches[0].screenX - touchStartX.current;
                    if (Math.abs(dx) > 40 && photos.length > 1) {
                      setActivePhoto((i) =>
                        dx < 0 ? (i + 1) % photos.length : (i - 1 + photos.length) % photos.length
                      );
                    }
                  }}
                >
                  <img
                    src={photos[activePhoto]}
                    alt={product.name}
                    className="h-full w-full object-contain p-3 transition-transform duration-200 hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-[6px] border border-[rgba(31,27,22,0.14)] bg-[#fdfbf7]/90 px-2.5 py-1 font-mono-num text-[11px] text-[#5e554a]">
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>Tap to zoom</span>
                  </span>
                </div>

                {photos.length > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {photos.map((url, idx) => (
                      <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={() => setActivePhoto(idx)}
                        className={`h-18 w-18 shrink-0 overflow-hidden rounded-[10px] border bg-[#fdfbf7] transition-opacity ${
                          idx === activePhoto
                            ? 'border-[#b4532a] opacity-100 ring-2 ring-[#f6e7df]'
                            : 'border-[rgba(31,27,22,0.12)] opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={url} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Info */}
              <Card className="flex flex-col gap-5 p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/category/${sectionSlug}`}>
                    <Badge>{sectionName}</Badge>
                  </Link>
                  <Badge variant={Number(product.stock) > 0 ? 'success' : 'danger'}>
                    {Number(product.stock) > 0 ? `In stock (${product.stock})` : 'Out of stock'}
                  </Badge>
                  {Number(product.discount_percent) > 0 && (
                    <Badge variant="danger">-{product.discount_percent}% off</Badge>
                  )}
                </div>

                <h1 className="font-display text-3xl font-normal text-[#1f1b16] sm:text-4xl">
                  {product.name}
                </h1>

                <div className="flex items-center gap-2 text-sm">
                  {avgRating ? (
                    <Badge>
                      <Star className="h-3.5 w-3.5 fill-current" />
                      <span>{avgRating}</span>
                      <span>({visibleReviews.length})</span>
                    </Badge>
                  ) : (
                    <Badge variant="neutral">No reviews yet</Badge>
                  )}
                </div>

                <div className="flex items-baseline gap-3 rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] px-4 py-3">
                  <span className="font-mono-num text-3xl font-semibold text-[#1f1b16]">
                    {formatINR(effectivePrice(product.price, product.discount_percent))}
                  </span>
                  {Number(product.discount_percent) > 0 && (
                    <s className="font-mono-num text-base text-[#7b7266]">
                      {formatINR(product.price)}
                    </s>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-[#5e554a] sm:text-base">
                  {product.description}
                </p>

                {(sectionSlug === 'custom-printing' ||
                  String(product.category || '').toLowerCase().includes('print')) && (
                  <div className="flex flex-col gap-3 rounded-[12px] border border-[rgba(180,83,42,0.22)] bg-[#f6e7df]/60 p-4">
                    <span className="font-mono-num text-xs font-medium text-[#6e2d13]">
                      Custom print personalization
                    </span>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                        Upload your design / photo (optional)
                      </label>
                      <Input type="file" accept="image/*" onChange={handleDesignUpload} />
                      {uploadStatus && (
                        <p className="mt-1 text-xs font-medium text-[#6e2d13]">{uploadStatus}</p>
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                        Printing instructions
                      </label>
                      <textarea
                        rows={2}
                        value={customNotes}
                        onChange={(e) => setCustomNotes(e.target.value)}
                        placeholder="Size, text, or placement instructions"
                        className="w-full rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] px-3 py-2 text-sm focus-visible:border-[#b4532a] focus-visible:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-xs font-medium text-[#5e554a]">Quantity</span>
                  <div className="inline-flex items-center overflow-hidden rounded-[10px] border border-[rgba(31,27,22,0.18)] bg-[#fdfbf7]">
                    <button
                      type="button"
                      disabled={Number(product.stock) <= 0 || qty <= 1}
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="h-10 w-10 bg-[#efe9df] font-semibold disabled:opacity-40"
                    >
                      -
                    </button>
                    <span className="font-mono-num w-11 text-center text-sm font-medium">{qty}</span>
                    <button
                      type="button"
                      disabled={Number(product.stock) <= 0 || qty >= Number(product.stock)}
                      onClick={() => setQty((q) => Math.min(Number(product.stock), q + 1))}
                      className="h-10 w-10 bg-[#efe9df] font-semibold disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Button
                    size="lg"
                    disabled={Number(product.stock) <= 0}
                    onClick={() => handleAdd(false)}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>{addedMsg || 'Add to Bag'}</span>
                  </Button>
                  <Button
                    size="lg"
                    variant="success"
                    disabled={Number(product.stock) <= 0}
                    onClick={() => handleAdd(true)}
                  >
                    <Zap className="h-4 w-4" />
                    <span>Buy Now</span>
                  </Button>
                </div>

                {Array.isArray(product.specs) && product.specs.length > 0 && (
                  <div className="pt-2">
                    <h2 className="mb-2.5 font-display text-xl font-normal">Specifications</h2>
                    <div className="overflow-hidden rounded-[10px] border border-[rgba(31,27,22,0.12)]">
                      <table className="w-full text-left text-sm">
                        <tbody>
                          {product.specs.map((sp: any, i: number) => (
                            <tr key={i} className="border-b border-[rgba(31,27,22,0.08)] last:border-none">
                              <th className="w-2/5 bg-[#efe9df] px-3.5 py-2.5 font-mono-num text-xs font-medium text-[#5e554a]">
                                {sp.label}
                              </th>
                              <td className="px-3.5 py-2.5 text-[#1f1b16]">{sp.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {/* Verified Reviews */}
            <Card className="mt-10 p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(31,27,22,0.1)] pb-4">
                <h2 className="font-display text-2xl font-normal">Customer Reviews</h2>
                <span className="font-mono-num text-xs text-[#7b7266]">
                  {canReview
                    ? 'Verified buyer'
                    : user
                    ? 'Only delivered buyers can write a review'
                    : 'Log in after delivery to write a review'}
                </span>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-[200px_1fr]">
                <div>
                  <div className="font-display text-4xl">{avgRating || '0.0'} ★</div>
                  <p className="mt-1 text-xs text-[#5e554a]">
                    {visibleReviews.length} verified{' '}
                    {visibleReviews.length === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const c = visibleReviews.filter((r) => Number(r.rating) === star).length;
                    const pct = visibleReviews.length > 0 ? Math.round((c / visibleReviews.length) * 100) : 0;
                    return (
                      <div key={star} className="grid grid-cols-[40px_1fr_28px] items-center gap-2 font-mono-num text-xs">
                        <span>{star} ★</span>
                        <div className="h-2.5 overflow-hidden rounded-full border border-[rgba(31,27,22,0.14)] bg-[#efe9df]">
                          <div className="h-full bg-[#b4532a]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-right text-[#7b7266]">{c}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {canReview && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="mb-6 flex flex-col gap-3 rounded-[12px] border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] p-4"
                >
                  <h3 className="font-display text-xl font-normal">
                    {myReview ? 'Edit Your Review' : 'Write a Review'}
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="h-10 rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] px-3 text-sm"
                    >
                      <option value={5}>5 ★ — Excellent</option>
                      <option value={4}>4 ★ — Very Good</option>
                      <option value={3}>3 ★ — Good</option>
                      <option value={2}>2 ★ — Fair</option>
                      <option value={1}>1 ★ — Poor</option>
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share how the product looks and works"
                    className="w-full rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] px-3 py-2 text-sm"
                  />
                  {revMsg && <p className="text-xs font-medium text-[#b4532a]">{revMsg}</p>}
                  <Button type="submit" size="sm" disabled={revSaving} className="w-fit">
                    {revSaving ? 'Saving...' : myReview ? 'Update Review' : 'Submit Review'}
                  </Button>
                </form>
              )}

              {visibleReviews.length === 0 ? (
                <p className="text-sm font-medium text-[#5e554a]">No reviews yet</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {visibleReviews.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-[12px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{r.reviewer_name}</span>
                          <Badge>{r.rating} ★</Badge>
                        </div>
                        <span className="font-mono-num text-xs text-[#7b7266]">
                          {new Date(r.created_at).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#5e554a]">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Related Products */}
            {related.length > 0 && (
              <section className="mt-10">
                <h2 className="mb-5 font-display text-2xl font-normal">More from {sectionName}</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {related.map((rp) => (
                    <Link key={rp.id} href={`/product/${encodeURIComponent(rp.id)}`}>
                      <Card className="flex h-full flex-col gap-3 p-4 transition-shadow hover:shadow-[0_8px_20px_rgba(31,27,22,0.07)]">
                        <div className="aspect-[4/3] overflow-hidden rounded-[8px] border border-[rgba(31,27,22,0.1)] bg-[#efe9df]">
                          <img
                            src={resolveAssetPath(Array.isArray(rp.photos) ? rp.photos[0] : null)}
                            alt={rp.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="font-display text-lg">{rp.name}</div>
                        <div className="font-mono-num text-sm font-medium">
                          {formatINR(effectivePrice(rp.price, rp.discount_percent))}
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Dialog open={Boolean(zoomSrc)} onOpenChange={(o) => !o && setZoomSrc(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{product?.name || 'Photo'}</DialogTitle>
          {zoomSrc && (
            <img
              src={zoomSrc}
              alt={product?.name || 'Product'}
              className="mt-3 max-h-[72vh] w-full rounded-[12px] object-contain bg-[#efe9df]"
            />
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
