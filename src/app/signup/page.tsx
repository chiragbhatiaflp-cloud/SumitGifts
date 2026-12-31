'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase, isValidGmail } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [msg, setMsg] = useState<{ type: 'error' | 'info' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const cleanEmail = email.trim().toLowerCase();

    if (!isValidGmail(cleanEmail)) {
      setMsg({ type: 'error', text: 'Please use a valid Gmail address (@gmail.com).' });
      return;
    }
    if (password.length < 6) {
      setMsg({ type: 'error', text: 'Password must be at least 6 characters long.' });
      return;
    }
    if (password !== confirm) {
      setMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
    setBusy(false);

    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setMsg({ type: 'error', text: 'An account with this Gmail already exists. Please log in.' });
      return;
    }

    setEmail(cleanEmail);
    setStep(2);
    setCooldown(60);
    setMsg({ type: 'info', text: `We sent a 6-digit OTP to ${cleanEmail}.` });
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const token = otp.replace(/\D/g, '');
    if (token.length !== 6) {
      setMsg({ type: 'error', text: 'Please enter the exact 6-digit OTP.' });
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
    setBusy(false);

    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }

    setMsg({ type: 'success', text: 'Email verified. Redirecting...' });
    setTimeout(() => router.push('/'), 800);
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setMsg(null);
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }
    setCooldown(60);
    setMsg({ type: 'info', text: `A new 6-digit OTP was sent to ${email}.` });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <div className="border-b border-[rgba(31,27,22,0.1)] pb-4">
            <Badge variant="success" className="mb-2">Gmail + 6-Digit OTP</Badge>
            <h1 className="font-display text-3xl font-normal">Create Account</h1>
            <p className="mt-1 text-sm text-[#5e554a]">
              Sign up with your Gmail address and verify with a 6-digit email OTP.
            </p>
          </div>

          {msg && (
            <div
              className={`mt-4 rounded-[10px] border px-3.5 py-2.5 text-sm font-medium ${
                msg.type === 'error'
                  ? 'border-[#c23b3b]/30 bg-[#fbe9e9] text-[#7a1f1f]'
                  : msg.type === 'success'
                  ? 'border-[#16794c]/30 bg-[#e4f2eb] text-[#124d32]'
                  : 'border-[#b4532a]/30 bg-[#f6e7df] text-[#6e2d13]'
              }`}
            >
              {msg.text}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleSignup} className="mt-5 flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Gmail Address
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Password (min 6 characters)
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Confirm Password
                </label>
                <Input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="lg" disabled={busy} className="w-full">
                {busy ? 'Sending OTP...' : 'Create Account & Send OTP'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  6-Digit OTP Code
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="000000"
                  className="font-mono-num text-center text-2xl tracking-[0.4em]"
                  required
                />
              </div>
              <Button type="submit" size="lg" variant="success" disabled={busy} className="w-full">
                {busy ? 'Verifying...' : 'Verify 6-Digit OTP'}
              </Button>
              <div className="flex items-center justify-between text-xs font-medium">
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={handleResend}
                  className="text-[#b4532a] underline disabled:text-[#7b7266] disabled:no-underline"
                >
                  {cooldown > 0 ? `Resend OTP (${cooldown}s)` : 'Resend 6-Digit OTP'}
                </button>
                <button type="button" onClick={() => setStep(1)} className="text-[#5e554a] underline">
                  Change Gmail
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 flex justify-between border-t border-[rgba(31,27,22,0.1)] pt-4 text-sm font-medium">
            <Link href="/login" className="text-[#b4532a] underline">
              Already have an account? Login
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
