'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, ShoppingBag, User, LogOut, Shield, Receipt, X } from 'lucide-react';
import { supabase, ADMIN_EMAIL } from '@/lib/supabase';
import { useCart } from '@/context/CartContext';
import { Button } from '@/components/ui/button';

interface NavbarProps {
  shopName?: string;
  tagline?: string;
  logoUrl?: string;
  announcement?: string;
  openHours?: string;
}

export function Navbar({
  shopName = 'Sumit Gifts',
  tagline = 'Gifts · Gear · Print',
  logoUrl,
  announcement = 'Same-day custom printing on tees, mugs & photos',
  openHours = 'Open daily 10 AM – 9 PM',
}: NavbarProps) {
  const { count } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!mounted || !data.user) return;
      setUserEmail(data.user.email || null);
      const { data: prof } = await supabase
        .from('profiles')
        .select('role, email')
        .eq('id', data.user.id)
        .single();
      if (mounted && prof && prof.role === 'admin' && prof.email?.toLowerCase() === ADMIN_EMAIL) {
        setIsAdmin(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUserEmail(null);
    setIsAdmin(false);
    setMenuOpen(false);
    window.location.href = '/';
  };

  const navLinks = [
    { href: '/category/toys', label: 'Toys' },
    { href: '/category/essentials', label: 'Essentials' },
    { href: '/category/sports', label: 'Sports & Gaming' },
    { href: '/category/custom-printing', label: 'Custom Print' },
    { href: '/#about', label: 'About Us' },
  ];

  return (
    <>
      <div className="w-full border-b border-[rgba(31,27,22,0.12)] bg-[#1f1b16] text-[#fdfbf7]/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 font-mono-num text-xs sm:px-6">
          <span>{announcement}</span>
          <span>{openHours}</span>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 w-full border-b border-[rgba(31,27,22,0.12)] bg-[#fdfbf7]/95 backdrop-blur-md transition-shadow duration-200 ${
          scrolled ? 'shadow-[0_2px_12px_rgba(31,27,22,0.06)]' : ''
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-[10px] border border-[rgba(31,27,22,0.14)] bg-[#b4532a] font-display text-xl text-[#fdfbf7]">
              {logoUrl ? (
                <img src={logoUrl} alt={shopName} className="h-full w-full object-cover" />
              ) : (
                'S'
              )}
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[17px] font-semibold tracking-tight text-[#1f1b16]">
                {shopName}
              </span>
              <span className="mt-0.5 font-mono-num text-[11px] text-[#7b7266]">{tagline}</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary departments">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[8px] px-3 py-1.5 text-sm font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#efe9df] hover:text-[#1f1b16]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {userEmail ? (
              <div className="relative hidden sm:block">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                >
                  <User className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />
                  <span>{userEmail.split('@')[0]}</span>
                </Button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 top-full mt-2 w-52 rounded-[12px] border border-[rgba(31,27,22,0.14)] bg-[#fdfbf7] p-1.5 shadow-[0_10px_28px_rgba(31,27,22,0.12)]"
                    >
                      <div className="border-b border-[rgba(31,27,22,0.08)] px-2.5 py-1.5 font-mono-num text-[11px] text-[#7b7266] break-all">
                        {userEmail}
                      </div>
                      <Link
                        href="/orders"
                        className="mt-1 flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-sm font-medium hover:bg-[#efe9df]"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Receipt className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />
                        <span>My Orders</span>
                      </Link>
                      {isAdmin && (
                        <Link
                          href="/admin"
                          className="flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-sm font-medium text-[#6e2d13] hover:bg-[#f6e7df]"
                          onClick={() => setMenuOpen(false)}
                        >
                          <Shield className="h-4 w-4" strokeWidth={1.5} />
                          <span>Admin Portal</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-sm font-medium text-[#c23b3b] hover:bg-[#fbe9e9]"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={1.5} />
                        <span>Logout</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="rounded-[8px] px-3 py-1.5 text-sm font-medium text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16]"
                >
                  Login
                </Link>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/signup">Sign Up</Link>
                </Button>
              </div>
            )}

            <Button asChild variant="secondary" size="icon" className="relative" aria-label="Open bag">
              <Link href="/bag">
                <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
                <span className="font-mono-num absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#fdfbf7] bg-[#b4532a] px-1 text-[11px] font-medium text-[#fdfbf7]">
                  {count}
                </span>
              </Link>
            </Button>

            <Button
              variant="secondary"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-[rgba(31,27,22,0.1)] bg-[#fdfbf7] px-4 py-3 lg:hidden"
              aria-label="Mobile navigation"
            >
              <div className="flex flex-col gap-1.5">
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] px-3.5 py-2.5 text-sm font-medium text-[#1f1b16]"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="mt-2 flex gap-2 border-t border-[rgba(31,27,22,0.1)] pt-2.5">
                  {userEmail ? (
                    <>
                      <Button asChild variant="secondary" size="sm" className="flex-1">
                        <Link href="/orders" onClick={() => setMobileOpen(false)}>
                          My Orders
                        </Link>
                      </Button>
                      {isAdmin && (
                        <Button asChild size="sm" className="flex-1">
                          <Link href="/admin" onClick={() => setMobileOpen(false)}>
                            Admin
                          </Link>
                        </Button>
                      )}
                      <Button variant="ink" size="sm" onClick={handleLogout}>
                        Logout
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button asChild variant="secondary" size="sm" className="flex-1">
                        <Link href="/login" onClick={() => setMobileOpen(false)}>
                          Login
                        </Link>
                      </Button>
                      <Button asChild size="sm" className="flex-1">
                        <Link href="/signup" onClick={() => setMobileOpen(false)}>
                          Sign Up
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
