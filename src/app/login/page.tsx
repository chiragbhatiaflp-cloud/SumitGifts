'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);

    if (err) {
      setError(err.message);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    router.push(params.get('next') || '/');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <div className="border-b border-[rgba(31,27,22,0.1)] pb-4">
            <Badge className="mb-2">Customer Login</Badge>
            <h1 className="font-display text-3xl font-normal">Login</h1>
            <p className="mt-1 text-sm text-[#5e554a]">
              Sign in with your email and password to shop and view your orders.
            </p>
          </div>

          {error && (
            <div className="mt-4 rounded-[10px] border border-[#c23b3b]/30 bg-[#fbe9e9] px-3.5 py-2.5 text-sm font-medium text-[#7a1f1f]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5e554a]">Email Address</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5e554a]">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </div>
            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {loading ? 'Signing in...' : 'Login as User'}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-[rgba(31,27,22,0.1)] pt-4 text-sm font-medium">
            <Link href="/forgot-password" className="text-[#b4532a] underline">
              Forgot password?
            </Link>
            <Link href="/signup" className="text-[#b4532a] underline">
              New here? Create account
            </Link>
          </div>
          <div className="mt-3 text-center text-xs">
            <Link href="/admin" className="text-[#5e554a] underline hover:text-[#1f1b16]">
              Shop Owner? Open Admin Portal
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
