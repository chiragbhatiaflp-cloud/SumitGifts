'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Package,
  Layers,
  Receipt,
  Users,
  Palette,
  Settings,
  LogOut,
  Menu,
  RefreshCw,
  Plus,
  Store,
  ShieldCheck,
} from 'lucide-react';
import { supabase, ADMIN_EMAIL, formatINR, resolveAssetPath } from '@/lib/supabase';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

type TabId = 'dashboard' | 'products' | 'sections' | 'orders' | 'customers' | 'content' | 'settings';

export default function AdminPortalPage() {
  const [authState, setAuthState] = useState<'checking' | 'login' | 'denied' | 'ready'>('checking');
  const [userEmail, setUserEmail] = useState('');
  const [loginEmail, setLoginEmail] = useState(ADMIN_EMAIL);
  const [loginPass, setLoginPass] = useState('');
  const [gateErr, setGateErr] = useState('');
  const [resetMode, setResetMode] = useState<0 | 1 | 2>(0);
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');

  const [tab, setTab] = useState<TabId>('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [products, setProducts] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  // Filters
  const [prodFilter, setProdFilter] = useState('ALL');
  const [prodSearch, setProdSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<any>(null);
  const [pName, setPName] = useState('');
  const [pSection, setPSection] = useState('toys');
  const [pPrice, setPPrice] = useState('0');
  const [pDisc, setPDisc] = useState('0');
  const [pStock, setPStock] = useState('10');
  const [pUnit, setPUnit] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pSpecs, setPSpecs] = useState('');
  const [pVisible, setPVisible] = useState(true);
  const [pFeatured, setPFeatured] = useState(false);
  const [pPhotos, setPPhotos] = useState<string[]>([]);
  const [pFiles, setPFiles] = useState<FileList | null>(null);
  const [pSaving, setPSaving] = useState(false);

  // Sections
  const [newSecName, setNewSecName] = useState('');

  // Customer history modal
  const [custModal, setCustModal] = useState<{ email: string; orders: any[] } | null>(null);

  // Website content & settings form state
  const [wc, setWc] = useState<any>({});
  const [cpNew, setCpNew] = useState('');
  const [cpConfirm, setCpConfirm] = useState('');

  const flash = (type: 'error' | 'success', text: string) => {
    setAlert({ type, text });
    setTimeout(() => setAlert(null), 4500);
  };

  const checkSession = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setAuthState('login');
      return;
    }
    const { data: prof } = await supabase
      .from('profiles')
      .select('email, role')
      .eq('id', data.user.id)
      .single();

    if (!prof || prof.role !== 'admin' || prof.email?.toLowerCase() !== ADMIN_EMAIL) {
      setUserEmail(data.user.email || '');
      setAuthState('denied');
      return;
    }

    setUserEmail(prof.email);
    setAuthState('ready');
    loadAll();
  };

  const loadAll = async () => {
    setLoading(true);
    const [pRes, sRes, oRes, cRes, setRes, rRes] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('sections').select('*').order('sort_order', { ascending: true }),
      supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('shop_settings').select('*').eq('id', 1).single(),
      supabase.from('product_reviews').select('*').order('created_at', { ascending: false }),
    ]);
    setProducts(pRes.data || []);
    setSections(sRes.data || []);
    setOrders(oRes.data || []);
    setCustomers(cRes.data || []);
    setReviews(rRes.data || []);
    if (setRes.data) {
      setSettings(setRes.data);
      setWc(setRes.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    checkSession();
  }, []);

  // 15-minute inactivity auto-logout
  useEffect(() => {
    if (authState !== 'ready') return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await supabase.auth.signOut();
        setAuthState('login');
      }, 15 * 60 * 1000);
    };
    const evts = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    evts.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      evts.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [authState]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateErr('');
    if (loginEmail.trim().toLowerCase() !== ADMIN_EMAIL) {
      setGateErr(`Only ${ADMIN_EMAIL} can access /admin.`);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim().toLowerCase(),
      password: loginPass,
    });
    if (error) {
      setGateErr(error.message);
      return;
    }
    checkSession();
  };

  const uploadFiles = async (bucket: string, files: FileList) => {
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
      const path = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, f, { upsert: true });
      if (error) throw error;
      urls.push(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
    }
    return urls;
  };

  const openProdModal = (prod: any | null) => {
    setEditingProd(prod);
    setPName(prod?.name || '');
    setPSection(prod?.section_id || sections[0]?.id || 'toys');
    setPPrice(String(prod?.price ?? '0'));
    setPDisc(String(prod?.discount_percent ?? '0'));
    setPStock(String(prod?.stock ?? '10'));
    setPUnit(prod?.unit_label || '');
    setPDesc(prod?.description || '');
    setPSpecs(
      Array.isArray(prod?.specs)
        ? prod.specs.map((sp: any) => `${sp.label}: ${sp.value}`).join('\n')
        : ''
    );
    setPVisible(prod ? Boolean(prod.is_visible) : true);
    setPFeatured(prod ? Boolean(prod.featured) : false);
    setPPhotos(Array.isArray(prod?.photos) ? prod.photos : []);
    setPFiles(null);
    setProdModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setPSaving(true);
    try {
      let photos = [...pPhotos];
      if (pFiles && pFiles.length > 0) {
        const up = await uploadFiles('product-images', pFiles);
        photos = [...up, ...photos];
      }
      const secObj = sections.find((s) => s.id === pSection);
      const specs = pSpecs
        .split(/\r?\n/)
        .map((line) => {
          const i = line.indexOf(':');
          return i === -1 ? null : { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
        })
        .filter((x) => x && x.label && x.value);

      const slug =
        pName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString().slice(-4);

      const payload = {
        id: editingProd?.id || slug,
        name: pName.trim(),
        category: secObj?.name || pSection,
        section_id: pSection,
        sub_badge: (secObj?.name || pSection).toUpperCase(),
        price: Number(pPrice || 0),
        discount_percent: Number(pDisc || 0),
        stock: Number(pStock || 0),
        unit_label: pUnit.trim(),
        description: pDesc.trim(),
        specs,
        is_visible: pVisible,
        featured: pFeatured,
        photos,
        updated_at: new Date().toISOString(),
      };

      const res = editingProd
        ? await supabase.from('products').update(payload).eq('id', editingProd.id)
        : await supabase.from('products').insert(payload);

      if (res.error) throw res.error;
      setProdModalOpen(false);
      flash('success', 'Product saved.');
      loadAll();
    } catch (err: any) {
      flash('error', err.message || 'Could not save product.');
    } finally {
      setPSaving(false);
    }
  };

  if (authState !== 'ready') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f4ee] px-4 py-12">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <div className="border-b border-[rgba(31,27,22,0.1)] pb-4">
            <Badge className="mb-2">Shop Owner · Admin Portal</Badge>
            <h1 className="font-display text-3xl font-normal">Admin Portal</h1>
            <p className="mt-1 text-sm text-[#5e554a]">
              {authState === 'checking'
                ? 'Checking administrator session...'
                : authState === 'denied'
                ? `Signed in as ${userEmail}`
                : 'Sign in with your administrator credentials.'}
            </p>
          </div>

          {gateErr && (
            <div className="mt-4 rounded-[10px] border border-[#c23b3b]/30 bg-[#fbe9e9] px-3.5 py-2.5 text-sm text-[#7a1f1f]">
              {gateErr}
            </div>
          )}

          {authState === 'denied' && (
            <div className="mt-4 flex flex-col gap-3">
              <div className="rounded-[10px] border border-[#c23b3b]/30 bg-[#fbe9e9] px-3.5 py-2.5 text-sm font-medium text-[#7a1f1f]">
                Access denied. Only {ADMIN_EMAIL} can open /admin.
              </div>
              <div className="flex gap-2">
                <Button asChild variant="secondary" className="flex-1">
                  <Link href="/">Return to Shop</Link>
                </Button>
                <Button
                  variant="ink"
                  className="flex-1"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setAuthState('login');
                  }}
                >
                  Logout
                </Button>
              </div>
            </div>
          )}

          {authState === 'login' && resetMode === 0 && (
            <form onSubmit={handleAdminLogin} className="mt-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 rounded-[10px] border border-[rgba(180,83,42,0.22)] bg-[#f6e7df] px-3 py-2 text-xs font-medium text-[#6e2d13]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Restricted to {ADMIN_EMAIL}</span>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">Admin Email</label>
                <Input value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">Password</label>
                <Input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="lg" className="w-full">
                Sign In to Admin Portal
              </Button>
              <div className="flex justify-between text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setResetMode(1)}
                  className="text-[#b4532a] underline"
                >
                  Forgot password?
                </button>
                <Link href="/" className="text-[#5e554a] underline">
                  Back to Storefront
                </Link>
              </div>
            </form>
          )}

          {authState === 'login' && resetMode > 0 && (
            <div className="mt-5 flex flex-col gap-4">
              {resetMode === 1 ? (
                <Button
                  onClick={async () => {
                    const { error } = await supabase.auth.resetPasswordForEmail(ADMIN_EMAIL);
                    if (error) setGateErr(error.message);
                    else setResetMode(2);
                  }}
                >
                  Send 6-Digit OTP to {ADMIN_EMAIL}
                </Button>
              ) : (
                <form
                  className="flex flex-col gap-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const { error: e1 } = await supabase.auth.verifyOtp({
                      email: ADMIN_EMAIL,
                      token: resetOtp.replace(/\D/g, ''),
                      type: 'recovery',
                    });
                    if (e1) {
                      setGateErr(e1.message);
                      return;
                    }
                    const { error: e2 } = await supabase.auth.updateUser({ password: resetNewPass });
                    if (e2) {
                      setGateErr(e2.message);
                      return;
                    }
                    await supabase.auth.signOut();
                    setResetMode(0);
                    setGateErr('');
                  }}
                >
                  <Input
                    placeholder="6-digit OTP"
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value)}
                    required
                  />
                  <Input
                    type="password"
                    placeholder="New password"
                    value={resetNewPass}
                    onChange={(e) => setResetNewPass(e.target.value)}
                    required
                  />
                  <Button type="submit" variant="success">
                    Verify OTP &amp; Save Password
                  </Button>
                </form>
              )}
              <button
                type="button"
                onClick={() => setResetMode(0)}
                className="text-left text-xs font-medium text-[#5e554a] underline"
              >
                Back to Admin Login
              </button>
            </div>
          )}
        </Card>
      </div>
    );
  }

  const navItems: { id: TabId; label: string; icon: any }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'sections', label: 'Sections', icon: Layers },
    { id: 'orders', label: 'Orders', icon: Receipt },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'content', label: 'Website Content', icon: Palette },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const pendingOrders = orders.filter((o) => ['Pending', 'Confirmed', 'Packed'].includes(o.status));
  const totalSales = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + Number(o.total || 0), 0);
  const lowStock = products.filter((p) => Number(p.stock) <= 5);

  const filteredProducts = products.filter((p) => {
    if (prodFilter === 'FEATURED' && !p.featured) return false;
    if (prodFilter === 'HIDDEN' && p.is_visible) return false;
    if (prodFilter === 'LOW' && Number(p.stock) > 5) return false;
    if (prodFilter.startsWith('SEC:') && p.section_id !== prodFilter.slice(4)) return false;
    if (prodSearch && !String(p.name || '').toLowerCase().includes(prodSearch.toLowerCase())) {
      return false;
    }
    return true;
  });

  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'ALL' && o.status !== orderFilter) return false;
    const q = orderSearch.toLowerCase();
    if (!q) return true;
    return (
      String(o.order_number || '').toLowerCase().includes(q) ||
      String(o.customer_name || '').toLowerCase().includes(q) ||
      String(o.customer_phone || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#f7f4ee] lg:grid-cols-[256px_1fr]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between border-r border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] p-4 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <Link
            href="/"
            className="mb-4 flex items-center gap-2.5 border-b border-[rgba(31,27,22,0.1)] pb-4"
          >
            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-[#b4532a] font-display text-xl text-[#fdfbf7]">
              S
            </span>
            <div>
              <div className="font-semibold leading-none">Sumit Gifts</div>
              <div className="font-mono-num mt-1 text-[11px] text-[#7b7266]">Admin Portal</div>
            </div>
          </Link>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileMenu(false);
                  }}
                  className={`flex h-9 items-center gap-2.5 rounded-[8px] px-3 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#f6e7df] text-[#6e2d13]'
                      : 'text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-[rgba(31,27,22,0.1)] pt-3">
          <div className="font-mono-num truncate text-[11px] text-[#7b7266]">{userEmail}</div>
          <Button asChild variant="secondary" size="sm">
            <Link href="/">
              <Store className="h-3.5 w-3.5" />
              <span>Live Website</span>
            </Link>
          </Button>
          <Button
            variant="ink"
            size="sm"
            onClick={async () => {
              await supabase.auth.signOut();
              setAuthState('login');
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="fixed inset-0 z-40 bg-[#1f1b16]/40 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[rgba(31,27,22,0.12)] bg-[#fdfbf7]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenu(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <h1 className="font-display text-2xl font-normal capitalize">{tab}</h1>
          </div>
          <Button variant="secondary" size="sm" onClick={loadAll} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6">
          {alert && (
            <div
              className={`rounded-[10px] border px-4 py-3 text-sm font-medium ${
                alert.type === 'error'
                  ? 'border-[#c23b3b]/30 bg-[#fbe9e9] text-[#7a1f1f]'
                  : 'border-[#16794c]/30 bg-[#e4f2eb] text-[#124d32]'
              }`}
            >
              {alert.text}
            </div>
          )}

          {/* 1. DASHBOARD */}
          {tab === 'dashboard' && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card className="p-5">
                  <div className="text-xs text-[#5e554a]">Total Orders</div>
                  <div className="font-mono-num mt-1 text-3xl font-semibold">{orders.length}</div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#5e554a]">Pending Orders</div>
                  <div className="font-mono-num mt-1 text-3xl font-semibold">
                    {pendingOrders.length}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#5e554a]">Total Sales</div>
                  <div className="font-mono-num mt-1 text-3xl font-semibold">
                    {formatINR(totalSales)}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-xs text-[#5e554a]">Low Stock (≤ 5)</div>
                  <div className="font-mono-num mt-1 text-3xl font-semibold">{lowStock.length}</div>
                </Card>
              </div>

              <Card className="p-5">
                <h2 className="mb-3 font-display text-xl">Low Stock Alerts</h2>
                {lowStock.length === 0 ? (
                  <p className="text-sm text-[#5e554a]">All products have healthy stock levels.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {lowStock.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-[8px] border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] px-3 py-2 text-sm"
                      >
                        <span>{p.name}</span>
                        <Badge variant="danger">Stock: {p.stock}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="mb-3 font-display text-xl">Recent Orders</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[rgba(31,27,22,0.12)] font-mono-num text-xs text-[#7b7266]">
                        <th className="py-2 pr-3">Order</th>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Total</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 6).map((o) => (
                        <tr key={o.id} className="border-b border-[rgba(31,27,22,0.06)]">
                          <td className="font-mono-num py-2.5 pr-3 font-medium">{o.order_number}</td>
                          <td className="py-2.5 pr-3">{o.customer_name}</td>
                          <td className="font-mono-num py-2.5 pr-3">{formatINR(o.total)}</td>
                          <td className="py-2.5 pr-3"><Badge>{o.status}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}

          {/* 2. PRODUCTS + REVIEW MODERATION */}
          {tab === 'products' && (
            <>
              <Card className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl">Products Catalog</h2>
                  <Button onClick={() => openProdModal(null)}>
                    <Plus className="h-4 w-4" />
                    <span>Add Product</span>
                  </Button>
                </div>

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {['ALL', 'FEATURED', 'HIDDEN', 'LOW', ...sections.map((s) => `SEC:${s.id}`)].map(
                      (fid) => (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setProdFilter(fid)}
                          className={`rounded-[8px] border px-3 py-1 text-xs font-medium ${
                            prodFilter === fid
                              ? 'border-[#b4532a] bg-[#f6e7df] text-[#6e2d13]'
                              : 'border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] text-[#5e554a]'
                          }`}
                        >
                          {fid.startsWith('SEC:')
                            ? sections.find((s) => s.id === fid.slice(4))?.name || fid
                            : fid}
                        </button>
                      )
                    )}
                  </div>
                  <Input
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search products"
                    className="max-w-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((p) => (
                    <Card key={p.id} className="flex flex-col gap-3 p-4">
                      <img
                        src={resolveAssetPath(Array.isArray(p.photos) ? p.photos[0] : null)}
                        alt={p.name}
                        className="h-36 w-full rounded-[8px] object-cover bg-[#efe9df]"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <Badge>{p.category}</Badge>
                        {p.featured && <Badge variant="success">Featured</Badge>}
                        <Badge variant={p.is_visible ? 'neutral' : 'danger'}>
                          {p.is_visible ? 'Visible' : 'Hidden'}
                        </Badge>
                      </div>
                      <div className="font-display text-xl">{p.name}</div>
                      <div className="font-mono-num flex justify-between text-xs text-[#5e554a]">
                        <span>{formatINR(p.price)}</span>
                        <span>Stock: {p.stock}</span>
                      </div>
                      <div className="mt-auto flex gap-2">
                        <Button size="sm" variant="secondary" className="flex-1" onClick={() => openProdModal(p)}>
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await supabase
                              .from('products')
                              .update({ is_visible: !p.is_visible })
                              .eq('id', p.id);
                            loadAll();
                          }}
                        >
                          {p.is_visible ? 'Hide' : 'Show'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ink"
                          onClick={async () => {
                            if (!confirm(`Delete ${p.name}?`)) return;
                            const { error } = await supabase.from('products').delete().eq('id', p.id);
                            if (error) flash('error', error.message);
                            else loadAll();
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="mb-3 font-display text-xl">Customer Reviews Moderation</h2>
                {reviews.length === 0 ? (
                  <p className="text-sm text-[#5e554a]">No reviews yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {reviews.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] p-3 text-sm"
                      >
                        <div>
                          <span className="font-semibold">{r.reviewer_name}</span> · {r.rating} ★
                          <p className="text-xs text-[#5e554a]">{r.comment}</p>
                        </div>
                        <Button
                          size="sm"
                          variant={r.is_hidden ? 'success' : 'ink'}
                          onClick={async () => {
                            await supabase
                              .from('product_reviews')
                              .update({ is_hidden: !r.is_hidden })
                              .eq('id', r.id);
                            loadAll();
                          }}
                        >
                          {r.is_hidden ? 'Unhide' : 'Hide Review'}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}

          {/* 3. SECTIONS */}
          {tab === 'sections' && (
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl">Storefront Sections</h2>
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const n = newSecName.trim();
                    if (!n) return;
                    const id = n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                    await supabase
                      .from('sections')
                      .insert({ id, name: n, slug: id, sort_order: sections.length + 1, is_visible: true });
                    setNewSecName('');
                    loadAll();
                  }}
                >
                  <Input
                    value={newSecName}
                    onChange={(e) => setNewSecName(e.target.value)}
                    placeholder="New section name"
                  />
                  <Button type="submit">Add</Button>
                </form>
              </div>
              <div className="flex flex-col gap-2">
                {sections.map((s, idx) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] p-3"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">#{idx + 1}</Badge>
                      <span className="font-medium">{s.name}</span>
                      <Badge variant={s.is_visible ? 'success' : 'danger'}>
                        {s.is_visible ? 'Visible' : 'Hidden'}
                      </Badge>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const next = prompt('Rename section:', s.name);
                          if (!next?.trim()) return;
                          await supabase.from('sections').update({ name: next.trim() }).eq('id', s.id);
                          loadAll();
                        }}
                      >
                        Rename
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await supabase
                            .from('sections')
                            .update({ is_visible: !s.is_visible })
                            .eq('id', s.id);
                          loadAll();
                        }}
                      >
                        {s.is_visible ? 'Hide' : 'Show'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 4. ORDERS */}
          {tab === 'orders' && (
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl">Orders &amp; Print Designs</h2>
                <Input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order, name, phone"
                  className="max-w-xs"
                />
              </div>
              <div className="mb-4 flex flex-wrap gap-1.5">
                {['ALL', 'Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      className={`rounded-[8px] border px-3 py-1 text-xs font-medium ${
                        orderFilter === st
                          ? 'border-[#b4532a] bg-[#f6e7df] text-[#6e2d13]'
                          : 'border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] text-[#5e554a]'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>
              <div className="flex flex-col gap-3">
                {filteredOrders.map((o) => (
                  <Card key={o.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(31,27,22,0.08)] pb-3">
                      <div>
                        <div className="font-mono-num text-sm font-semibold">{o.order_number}</div>
                        <div className="text-sm font-medium">
                          {o.customer_name} · {o.customer_phone}
                        </div>
                        <div className="text-xs text-[#5e554a]">{o.shipping_address}</div>
                      </div>
                      <select
                        value={o.status}
                        onChange={async (e) => {
                          await supabase
                            .from('orders')
                            .update({ status: e.target.value })
                            .eq('id', o.id);
                          loadAll();
                        }}
                        className="h-9 rounded-[8px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] px-2.5 text-xs font-medium"
                      >
                        {['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map(
                          (s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <div className="mt-2.5 flex flex-col gap-1.5">
                      {(o.order_items || []).map((it: any) => (
                        <div key={it.id} className="flex justify-between text-sm">
                          <div>
                            {it.product_name} × {it.quantity}
                            {it.design_url && (
                              <a
                                href={it.design_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ml-2 text-xs text-[#b4532a] underline"
                              >
                                View Print Design
                              </a>
                            )}
                          </div>
                          <span className="font-mono-num">{formatINR(it.line_total)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="font-mono-num mt-3 text-right text-sm font-semibold">
                      Total: {formatINR(o.total)}
                    </div>
                  </Card>
                ))}
              </div>
            </Card>
          )}

          {/* 5. CUSTOMERS */}
          {tab === 'customers' && (
            <Card className="p-5">
              <h2 className="mb-4 font-display text-2xl">Customers &amp; Order History</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(31,27,22,0.12)] font-mono-num text-xs text-[#7b7266]">
                      <th className="py-2 pr-3">Customer</th>
                      <th className="py-2 pr-3">Phone</th>
                      <th className="py-2 pr-3">Orders</th>
                      <th className="py-2 pr-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => {
                      const cOrders = orders.filter((o) => o.user_id === c.id);
                      return (
                        <tr key={c.id} className="border-b border-[rgba(31,27,22,0.06)]">
                          <td className="py-2.5 pr-3">
                            <div className="font-medium">{c.full_name || 'Customer'}</div>
                            <div className="text-xs text-[#7b7266]">{c.email}</div>
                          </td>
                          <td className="py-2.5 pr-3">{c.phone || '—'}</td>
                          <td className="font-mono-num py-2.5 pr-3">{cOrders.length}</td>
                          <td className="py-2.5 pr-3">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setCustModal({ email: c.email, orders: cOrders })}
                            >
                              History
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* 6. WEBSITE CONTENT */}
          {tab === 'content' && (
            <Card className="p-5">
              <h2 className="mb-4 font-display text-2xl">Website Content</h2>
              <form
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const { error } = await supabase
                    .from('shop_settings')
                    .update({
                      shop_name: wc.shop_name,
                      tagline: wc.tagline,
                      banner_title: wc.banner_title,
                      banner_subtitle: wc.banner_subtitle,
                      announcement_text: wc.announcement_text,
                      offers_text: wc.offers_text,
                      phone: wc.phone,
                      address: wc.address,
                      open_hours: wc.open_hours,
                      footer_text: wc.footer_text,
                    })
                    .eq('id', 1);
                  if (error) flash('error', error.message);
                  else flash('success', 'Website content updated.');
                }}
              >
                <div>
                  <label className="mb-1 block text-xs text-[#5e554a]">Shop Name</label>
                  <Input value={wc.shop_name || ''} onChange={(e) => setWc({ ...wc, shop_name: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#5e554a]">Phone</label>
                  <Input value={wc.phone || ''} onChange={(e) => setWc({ ...wc, phone: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#5e554a]">Banner Title</label>
                  <Input value={wc.banner_title || ''} onChange={(e) => setWc({ ...wc, banner_title: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#5e554a]">Offers Marquee (separate with ·)</label>
                  <Input value={wc.offers_text || ''} onChange={(e) => setWc({ ...wc, offers_text: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#5e554a]">Footer Text</label>
                  <Input value={wc.footer_text || ''} onChange={(e) => setWc({ ...wc, footer_text: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit">Save Website Content</Button>
                </div>
              </form>
            </Card>
          )}

          {/* 7. SETTINGS */}
          {tab === 'settings' && (
            <div className="flex flex-col gap-6">
              <Card className="p-5">
                <h2 className="mb-4 font-display text-2xl">Store Operations</h2>
                <form
                  className="flex flex-col gap-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const { error } = await supabase
                      .from('shop_settings')
                      .update({
                        is_shop_open: wc.is_shop_open !== false,
                        delivery_charge: Number(wc.delivery_charge || 0),
                      })
                      .eq('id', 1);
                    if (error) flash('error', error.message);
                    else flash('success', 'Settings saved.');
                  }}
                >
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={wc.is_shop_open !== false}
                      onChange={(e) => setWc({ ...wc, is_shop_open: e.target.checked })}
                      className="h-4 w-4"
                    />
                    <span>Shop open for online orders</span>
                  </label>
                  <div className="max-w-xs">
                    <label className="mb-1 block text-xs text-[#5e554a]">Delivery Charge (₹)</label>
                    <Input
                      type="number"
                      value={wc.delivery_charge ?? 0}
                      onChange={(e) => setWc({ ...wc, delivery_charge: e.target.value })}
                    />
                  </div>
                  <Button type="submit" className="w-fit">Save Settings</Button>
                </form>
              </Card>

              <Card className="p-5">
                <h2 className="mb-4 font-display text-2xl">Change Admin Password</h2>
                <form
                  className="grid max-w-md grid-cols-1 gap-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (cpNew.length < 6 || cpNew !== cpConfirm) {
                      flash('error', 'Passwords must match and be at least 6 characters.');
                      return;
                    }
                    const { error } = await supabase.auth.updateUser({ password: cpNew });
                    if (error) flash('error', error.message);
                    else {
                      setCpNew('');
                      setCpConfirm('');
                      flash('success', 'Password updated.');
                    }
                  }}
                >
                  <Input type="password" placeholder="New password" value={cpNew} onChange={(e) => setCpNew(e.target.value)} />
                  <Input type="password" placeholder="Confirm password" value={cpConfirm} onChange={(e) => setCpConfirm(e.target.value)} />
                  <Button type="submit" variant="success" className="w-fit">Update Password</Button>
                </form>
              </Card>
            </div>
          )}
        </main>
      </div>

      {/* Product Modal */}
      <Dialog open={prodModalOpen} onOpenChange={setProdModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogTitle>{editingProd ? 'Edit Product' : 'Add Product'}</DialogTitle>
          <form onSubmit={saveProduct} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#5e554a]">Name</label>
              <Input value={pName} onChange={(e) => setPName(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#5e554a]">Section</label>
              <select
                value={pSection}
                onChange={(e) => setPSection(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] px-3 text-sm"
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#5e554a]">Price (₹)</label>
              <Input type="number" value={pPrice} onChange={(e) => setPPrice(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#5e554a]">Discount (%)</label>
              <Input type="number" value={pDisc} onChange={(e) => setPDisc(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#5e554a]">Stock</label>
              <Input type="number" value={pStock} onChange={(e) => setPStock(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#5e554a]">Unit Label</label>
              <Input value={pUnit} onChange={(e) => setPUnit(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-[#5e554a]">Description</label>
              <textarea
                rows={2}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="w-full rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] p-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-[#5e554a]">Specifications (Label: Value per line)</label>
              <textarea
                rows={2}
                value={pSpecs}
                onChange={(e) => setPSpecs(e.target.value)}
                className="w-full rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] p-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-[#5e554a]">Photos (Upload Multiple)</label>
              <Input type="file" accept="image/*" multiple onChange={(e) => setPFiles(e.target.files)} />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={pVisible} onChange={(e) => setPVisible(e.target.checked)} />
              <span>Visible on Storefront</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} />
              <span>Featured</span>
            </label>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={pSaving} className="w-full">
                {pSaving ? 'Saving...' : 'Save Product'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Customer History Modal */}
      <Dialog open={Boolean(custModal)} onOpenChange={(o) => !o && setCustModal(null)}>
        <DialogContent>
          <DialogTitle>{custModal?.email} — Orders</DialogTitle>
          <div className="mt-3 flex flex-col gap-2">
            {custModal?.orders.length === 0 ? (
              <p className="text-sm text-[#5e554a]">No orders yet.</p>
            ) : (
              custModal?.orders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-[8px] border border-[rgba(31,27,22,0.1)] bg-[#f7f4ee] px-3 py-2 text-sm"
                >
                  <span>
                    <strong>{o.order_number}</strong> · {o.status}
                  </span>
                  <span className="font-mono-num">{formatINR(o.total)}</span>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
