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

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [msg, setMsg] = useState<{ type: 'error' | 'info' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const clean = email.trim().toLowerCase();
    if (!clean.includes('@')) {
      setMsg({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(clean);
    setBusy(false);
    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }
    setEmail(clean);
    setStep(2);
    setMsg({ type: 'info', text: `6-digit reset OTP sent to ${clean}.` });
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const token = otp.replace(/\D/g, '');
    if (token.length !== 6) {
      setMsg({ type: 'error', text: 'Enter the 6-digit OTP code.' });
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'recovery' });
    setBusy(false);
    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }
    setStep(3);
    setMsg({ type: 'success', text: 'OTP verified. Set your new password below.' });
  };

  const savePass = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (newPass.length < 6) {
      setMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (newPass !== confirmPass) {
      setMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPass });
    setBusy(false);
    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }
    await supabase.auth.signOut();
    setMsg({ type: 'success', text: 'Password updated. Redirecting to login...' });
    setTimeout(() => router.push('/login'), 900);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <div className="border-b border-[rgba(31,27,22,0.1)] pb-4">
            <Badge className="mb-2">Password Recovery</Badge>
            <h1 className="font-display text-3xl font-normal">Forgot Password</h1>
            <p className="mt-1 text-sm text-[#5e554a]">
              Reset your password using a 6-digit email OTP.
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

          {step === 1 && (
            <form onSubmit={sendOtp} className="mt-5 flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Registered Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  required
                />
              </div>
              <Button type="submit" size="lg" disabled={busy} className="w-full">
                {busy ? 'Sending...' : 'Send 6-Digit Reset OTP'}
              </Button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={verifyOtp} className="mt-5 flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  6-Digit Reset OTP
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
              <Button type="submit" size="lg" disabled={busy} className="w-full">
                {busy ? 'Verifying...' : 'Verify OTP'}
              </Button>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={savePass} className="mt-5 flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">New Password</label>
                <Input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Confirm New Password
                </label>
                <Input
                  type="password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="lg" variant="success" disabled={busy} className="w-full">
                {busy ? 'Saving...' : 'Save New Password'}
              </Button>
            </form>
          )}

          <div className="mt-5 border-t border-[rgba(31,27,22,0.1)] pt-4 text-sm font-medium">
            <Link href="/login" className="text-[#b4532a] underline">
              Back to Login
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
