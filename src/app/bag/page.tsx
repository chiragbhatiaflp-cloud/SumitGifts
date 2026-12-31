'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Truck, Trash2 } from 'lucide-react';
import { supabase, formatINR, resolveAssetPath } from '@/lib/supabase';
import { useCart } from '@/context/CartContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function BagPage() {
  const { items, count, subtotal, updateQty, removeItem, clearCart } = useCart();
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [isShopOpen, setIsShopOpen] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    supabase
      .from('shop_settings')
      .select('delivery_charge, is_shop_open')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        if (data) {
          setDeliveryCharge(Number(data.delivery_charge || 0));
          setIsShopOpen(data.is_shop_open !== false);
        }
      });

    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, phone')
        .eq('id', data.user.id)
        .single();
      if (prof?.full_name) setName(prof.full_name);
      if (prof?.phone) setPhone(prof.phone);
    });
  }, []);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (items.length === 0) return;

    const { data: uData } = await supabase.auth.getUser();
    if (!uData.user) {
      window.location.href = '/login?next=/bag';
      return;
    }

    if (name.trim().length < 2) {
      setStatusMsg({ type: 'error', text: 'Please enter your full name.' });
      return;
    }
    if (phone.trim().length < 8) {
      setStatusMsg({ type: 'error', text: 'Please enter a valid phone number.' });
      return;
    }
    if (address.trim().length < 5) {
      setStatusMsg({ type: 'error', text: 'Please enter a complete delivery address.' });
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase.rpc('create_cod_order', {
      p_customer_name: name.trim(),
      p_phone: phone.trim(),
      p_address: address.trim(),
      p_items: items.map((i) => ({
        product_id: i.id,
        quantity: i.qty,
        custom_note: i.customNote || '',
        design_url: i.designUrl || '',
      })),
      p_notes: notes.trim(),
    });
    setSubmitting(false);

    if (error) {
      setStatusMsg({ type: 'error', text: error.message });
      return;
    }

    clearCart();
    setStatusMsg({
      type: 'success',
      text: `Order ${data?.order_number || ''} placed (COD · ${formatINR(data?.total)}). View it in My Orders.`,
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <Badge className="mb-2">Shopping Bag</Badge>
            <h1 className="font-display text-4xl font-normal">Your Bag &amp; Checkout</h1>
          </div>
          <span className="font-mono-num text-xs text-[#7b7266]">
            {count} {count === 1 ? 'item' : 'items'}
          </span>
        </div>

        {statusMsg && (
          <div
            className={`mb-6 rounded-[12px] border px-4 py-3 text-sm font-medium ${
              statusMsg.type === 'error'
                ? 'border-[#c23b3b]/30 bg-[#fbe9e9] text-[#7a1f1f]'
                : 'border-[#16794c]/30 bg-[#e4f2eb] text-[#124d32]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_1fr]">
          <div className="flex flex-col gap-3">
            {items.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="font-display text-2xl">Your bag is empty</p>
                <p className="mt-2 text-sm text-[#5e554a]">Add items from any department to check out.</p>
                <Button asChild className="mt-4">
                  <Link href="/">Browse Storefront</Link>
                </Button>
              </Card>
            ) : (
              items.map((item) => (
                <Card
                  key={item.key}
                  className="grid grid-cols-[72px_1fr] items-center gap-4 p-4 sm:grid-cols-[84px_1fr_auto]"
                >
                  <Link href={`/product/${encodeURIComponent(item.id)}`}>
                    <img
                      src={resolveAssetPath(item.thumb)}
                      alt={item.name}
                      className="h-20 w-20 rounded-[10px] border border-[rgba(31,27,22,0.1)] object-cover"
                    />
                  </Link>
                  <div>
                    <Link
                      href={`/product/${encodeURIComponent(item.id)}`}
                      className="font-display text-xl hover:text-[#b4532a]"
                    >
                      {item.name}
                    </Link>
                    <div className="font-mono-num mt-1 text-sm font-medium">
                      {formatINR(item.price)} × {item.qty} = {formatINR(item.price * item.qty)}
                    </div>
                    {item.customNote && (
                      <p className="mt-1 text-xs text-[#6e2d13]">Note: {item.customNote}</p>
                    )}
                    {item.designUrl && (
                      <a
                        href={item.designUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-xs font-medium text-[#b4532a] underline"
                      >
                        Design Attached
                      </a>
                    )}
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-2 sm:col-span-1">
                    <div className="inline-flex items-center overflow-hidden rounded-[8px] border border-[rgba(31,27,22,0.16)]">
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, -1)}
                        className="h-8 w-8 bg-[#efe9df] text-sm font-semibold"
                      >
                        -
                      </button>
                      <span className="font-mono-num w-9 text-center text-xs font-medium">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, 1)}
                        className="h-8 w-8 bg-[#efe9df] text-sm font-semibold"
                      >
                        +
                      </button>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => removeItem(item.key)}
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>

          <Card className="h-fit p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-normal">Cash on Delivery Checkout</h2>
            <div className="mt-4 flex items-center justify-between rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] px-4 py-3">
              <span className="text-sm font-medium text-[#5e554a]">Estimated Total</span>
              <span className="font-mono-num text-2xl font-semibold">
                {formatINR(subtotal + deliveryCharge)}
              </span>
            </div>
            <p className="mt-2 text-xs text-[#7b7266]">
              {isShopOpen
                ? deliveryCharge > 0
                  ? `Includes ${formatINR(deliveryCharge)} delivery charge. Prices and stock verified on server.`
                  : 'Prices and stock are verified on the server at checkout.'
                : 'Shop is currently closed for online orders.'}
            </p>

            <form onSubmit={handleCheckout} className="mt-5 flex flex-col gap-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">Full Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">Phone Number</label>
                <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Delivery Address
                </label>
                <textarea
                  rows={3}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] px-3 py-2 text-sm focus-visible:border-[#b4532a] focus-visible:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Order Notes (Optional)
                </label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Free gift wrapping, call before delivery"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                variant="success"
                disabled={items.length === 0 || !isShopOpen || submitting}
                className="mt-1 w-full"
              >
                <Truck className="h-4 w-4" />
                <span>{submitting ? 'Placing Order...' : 'Place COD Order'}</span>
              </Button>
            </form>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
