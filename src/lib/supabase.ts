import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://qbknuezkfvobytexrccj.supabase.co';

export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_ghPDbq0l_-U1Hn5XPvdeZw_3tL2Hpxy';

export const ADMIN_EMAIL = 'chiragbhatiaflp@gmail.com';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function formatINR(value: number | string | null | undefined): string {
  return '₹' + Number(value || 0).toLocaleString('en-IN');
}

export function effectivePrice(price: number, discountPercent = 0): number {
  const p = Number(price || 0);
  const d = Number(discountPercent || 0);
  if (d > 0 && d < 100) {
    return Math.round((p * (100 - d)) / 100);
  }
  return p;
}

export function isValidGmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(String(email || '').trim());
}

export function resolveAssetPath(url?: string | null): string {
  if (!url) return '/assets/art/toys-box.jpg';
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('/')) return url;
  return '/' + url.replace(/^\.\//, '');
}
