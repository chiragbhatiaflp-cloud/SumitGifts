'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase, formatINR } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        router.push('/login?next=/orders');
        return;
      }
      setEmail(data.user.email || '');
      const { data: rows, error: err } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', data.user.id)
        .order('created_at', { ascending: false });

      if (err) setError(err.message);
      setOrders(rows || []);
      setLoading(false);
    });
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge className="mb-2">Customer Account</Badge>
            <h1 className="font-display text-4xl font-normal">My Orders</h1>
          </div>
          {email && <span className="font-mono-num text-xs text-[#7b7266]">{email}</span>}
        </div>

        {error && (
          <div className="mb-6 rounded-[10px] border border-[#c23b3b]/30 bg-[#fbe9e9] px-4 py-3 text-sm font-medium text-[#7a1f1f]">
            {error}
          </div>
        )}

        {loading ? (
          <Card className="p-8 text-sm text-[#5e554a]">Loading your orders...</Card>
        ) : orders.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="font-display text-2xl">No orders yet</p>
            <p className="mt-2 text-sm text-[#5e554a]">
              Add toys, sports gear, or essentials to your bag and place a Cash on Delivery order.
            </p>
            <Button asChild className="mt-4">
              <Link href="/">Browse Storefront</Link>
            </Button>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map((o) => (
              <Card key={o.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(31,27,22,0.1)] pb-3">
                  <div>
                    <div className="font-mono-num text-xs font-medium text-[#7b7266]">
                      Order #{o.order_number}
                    </div>
                    <div className="text-xs text-[#5e554a]">
                      {new Date(o.created_at).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant={o.status === 'Delivered' ? 'success' : o.status === 'Cancelled' ? 'danger' : 'default'}>
                      {o.status}
                    </Badge>
                    <Badge variant="neutral">COD · {o.payment_status}</Badge>
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-2">
                  {(o.order_items || []).map((it: any) => (
                    <div
                      key={it.id}
                      className="flex items-center justify-between gap-3 rounded-[8px] border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] px-3 py-2 text-sm"
                    >
                      <div>
                        <span className="font-medium">{it.product_name}</span> × {it.quantity}
                        {it.custom_note && (
                          <div className="text-xs text-[#6e2d13]">Note: {it.custom_note}</div>
                        )}
                      </div>
                      <span className="font-mono-num font-medium">{formatINR(it.line_total)}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(31,27,22,0.08)] pt-3 text-xs text-[#5e554a]">
                  <span>
                    Deliver to: {o.customer_name} ({o.customer_phone}) · {o.shipping_address}
                  </span>
                  <span className="font-mono-num text-base font-semibold text-[#1f1b16]">
                    Total: {formatINR(o.total)}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
