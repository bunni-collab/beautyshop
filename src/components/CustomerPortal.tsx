import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  HeadphonesIcon,
  Heart,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Package,
  PackageSearch,
  Plus,
  Printer,
  RotateCcw,
  Send,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';
import type { CustomerAccount, CustomerAddress, Order, Product, SupportTicket } from '../types.ts';
import { checkPasswordStrength, fetchWithTimeout, formatPKR, getEffectivePrice, PAKISTAN_PROVINCES, parseApiJson, SAFE_FALLBACK_IMAGE } from '../utils/format.ts';
import { OrderTimeline } from './TrackOrderView.tsx';

export type PortalTab =
  | 'overview'
  | 'profile'
  | 'orders'
  | 'wishlist'
  | 'addresses'
  | 'password'
  | 'tickets';

interface CustomerStats {
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalSpending: number;
}

export function CustomerAuthPage({
  mode,
  onChangeMode,
  onAuthenticated,
  onContinueGuest,
  onOpenSupport,
}: {
  mode: 'login' | 'register' | 'forgot';
  onChangeMode: (next: 'login' | 'register' | 'forgot') => void;
  onAuthenticated: (customer: CustomerAccount) => void;
  onContinueGuest: () => void;
  onOpenSupport: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const strength = checkPasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const res = await fetchWithTimeout('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const json = await parseApiJson<{ message?: string; error?: string }>(res);
        if (!res.ok) throw new Error(json.error || 'Request failed.');
        setInfoMsg(json.message || 'Recovery request received.');
        return;
      }

      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { identifier, password, rememberMe }
          : { name, email, phone, city, password };
      const res = await fetchWithTimeout(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
        body: JSON.stringify(body),
      });
      const json = await parseApiJson<{ customer: CustomerAccount; error?: string }>(res);
      if (!res.ok) throw new Error(json.error || 'Authentication failed.');
      onAuthenticated(json.customer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-5 py-12 md:py-16">
      <div className="rounded-2xl border border-[#F0CFD8] bg-white p-7 md:p-9 shadow-sm">
        <div className="text-center mb-6">
          <p className="font-serif text-2xl tracking-[0.18em] text-[#4A1525] uppercase">ORIFLAME</p>
          <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[#B76E79]">
            {mode === 'login' ? 'Customer Sign In' : mode === 'register' ? 'Create Account' : 'Password Recovery'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          {mode === 'register' && (
            <>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name *" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]" />
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number (0300-1234567) *" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address *" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]" />
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (Optional)" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]" />
            </>
          )}

          {mode === 'login' && (
            <input required value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Email Address or Mobile Number" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]" />
          )}

          {mode === 'forgot' && (
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Registered Email Address" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]" />
          )}

          {mode !== 'forgot' && (
            <>
              <div className="relative">
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min. 8 characters)"
                  className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 pr-10 focus:outline-none focus:border-[#B76E79]"
                />
                <button type="button" onClick={() => setShowPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer" aria-label="Toggle password visibility">
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === 'register' && password && (
                <div className="flex items-center gap-2 text-[11px]">
                  <div className="flex-1 h-1.5 rounded-full bg-[#FAE8EE] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        strength.score <= 1 ? 'bg-[#B4234E]' : strength.score <= 3 ? 'bg-[#D8A49B]' : 'bg-[#014D40]'
                      }`}
                      style={{ width: `${Math.min(100, strength.score * 20)}%` }}
                    />
                  </div>
                  <span className="text-[#8C5B69] font-medium">{strength.label}</span>
                </div>
              )}
              {mode === 'register' && (
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
                />
              )}
            </>
          )}

          {mode === 'login' && (
            <div className="flex items-center justify-between text-xs text-[#8C5B69]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                Remember me
              </label>
              <button type="button" onClick={() => onChangeMode('forgot')} className="text-[#9E4A5C] hover:underline cursor-pointer">
                Forgot Password?
              </button>
            </div>
          )}

          {error && <p className="text-xs text-[#B4234E]">{error}</p>}
          {infoMsg && (
            <div className="rounded-lg border border-[#CDE6DC] bg-[#F4FBF8] p-3 text-xs text-[#014D40] space-y-2">
              <p>{infoMsg}</p>
              <button type="button" onClick={onOpenSupport} className="underline font-medium cursor-pointer">
                Contact Customer Support →
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#4A1525] py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer disabled:opacity-60"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Request Recovery'}
          </button>
        </form>

        <div className="mt-5 space-y-2.5 text-center text-xs text-[#8C5B69]">
          {mode === 'login' && (
            <p>
              New to ORIFLAME?{' '}
              <button type="button" onClick={() => onChangeMode('register')} className="text-[#9E4A5C] font-medium hover:underline cursor-pointer">
                Create Account
              </button>
            </p>
          )}
          {mode === 'register' && (
            <p>
              Already have an account?{' '}
              <button type="button" onClick={() => onChangeMode('login')} className="text-[#9E4A5C] font-medium hover:underline cursor-pointer">
                Sign In
              </button>
            </p>
          )}
          {mode === 'forgot' && (
            <p>
              Remember your password?{' '}
              <button type="button" onClick={() => onChangeMode('login')} className="text-[#9E4A5C] font-medium hover:underline cursor-pointer">
                Back to Sign In
              </button>
            </p>
          )}
          <div className="border-t border-[#F0CFD8] pt-3">
            <button type="button" onClick={onContinueGuest} className="text-[#4A1525] hover:underline cursor-pointer">
              Continue Shopping as Guest →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CustomerDashboardPage({
  initialTab = 'overview',
  products,
  wishlistIds,
  onToggleWishlist,
  onAddToBag,
  onReorder,
  onTrackOrder,
  onOpenSupport,
  onCustomerUpdated,
  onLoggedOut,
  onBack,
}: {
  initialTab?: PortalTab;
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onAddToBag: (product: Product) => void;
  onReorder: (order: Order) => void;
  onTrackOrder: (trackingId: string, token: string) => void;
  onOpenSupport: (subject?: string) => void;
  onCustomerUpdated: (customer: CustomerAccount) => void;
  onLoggedOut: () => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<PortalTab>(initialTab);
  const [customer, setCustomer] = useState<CustomerAccount | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderPage, setOrderPage] = useState(1);
  const ORDERS_PER_PAGE = 6;
  const [msg, setMsg] = useState('');

  // Profile form
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pCity, setPCity] = useState('');

  // Address form
  const [newAddr, setNewAddr] = useState<Partial<CustomerAddress>>({ label: 'Home', province: 'Punjab', city: '', address: '', landmark: '', postalCode: '' });

  // Password form
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Ticket reply
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Refs prevent unstable inline callback props from triggering an infinite fetch loop
  const onCustomerUpdatedRef = useRef(onCustomerUpdated);
  const onLoggedOutRef = useRef(onLoggedOut);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const flashTimerRef = useRef<number | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    onCustomerUpdatedRef.current = onCustomerUpdated;
  }, [onCustomerUpdated]);

  useEffect(() => {
    onLoggedOutRef.current = onLoggedOut;
  }, [onLoggedOut]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeAbortRef.current?.abort();
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const flash = useCallback((text: string) => {
    setMsg(text);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) setMsg('');
    }, 3000);
  }, []);

  const loadAccount = useCallback(async (force = false) => {
    if (inFlightRef.current && !force) return;
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;
    inFlightRef.current = true;
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetchWithTimeout(
        '/api/auth/me',
        { credentials: 'include', signal: controller.signal },
        10000
      );
      if (!mountedRef.current) return;
      if (res.status === 401) {
        onLoggedOutRef.current();
        return;
      }
      if (!res.ok) {
        const errJson = await parseApiJson<{ error?: string }>(res).catch(() => ({} as { error?: string }));
        throw new Error(errJson.error || 'Could not load your account right now.');
      }
      const data = await parseApiJson<{ customer: CustomerAccount; orders?: Order[]; tickets?: SupportTicket[]; stats?: CustomerStats | null }>(res);
      if (!mountedRef.current) return;
      setCustomer(data.customer);
      setOrders(data.orders || []);
      setTickets(data.tickets || []);
      setStats(data.stats || null);
      setPName(data.customer.name || '');
      setPPhone(data.customer.phone || '');
      setPCity(data.customer.city || '');
      onCustomerUpdatedRef.current(data.customer);
    } catch (err) {
      if (!mountedRef.current) return;
      if (err instanceof Error && err.name === 'AbortError') return;
      setLoadError(err instanceof Error ? err.message : 'Unable to load dashboard. Please try again.');
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
        body: JSON.stringify({ name: pName, phone: pPhone, city: pCity }),
      });
      const json = await parseApiJson<{ customer: CustomerAccount; error?: string }>(res);
      if (!res.ok) {
        flash(json.error || 'Could not update profile.');
        return;
      }
      setCustomer(json.customer);
      onCustomerUpdated(json.customer);
      flash('Profile updated successfully.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not update profile.');
    }
  }

  async function saveAddresses(next: CustomerAddress[]) {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
        body: JSON.stringify({ addresses: next }),
      });
      const json = await parseApiJson<{ customer: CustomerAccount; error?: string }>(res);
      if (res.ok) {
        setCustomer(json.customer);
        onCustomerUpdated(json.customer);
        flash('Saved addresses updated.');
      } else {
        flash(json.error || 'Could not update addresses.');
      }
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not update addresses.');
    }
  }

  async function handleCancelOrder(orderId: string) {
    try {
      const res = await fetch(`/api/auth/orders/${orderId}/cancel`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'ORIFLAME-Store' },
      });
      const json = await parseApiJson<{ order: Order; error?: string }>(res);
      if (!res.ok) {
        flash(json.error || 'Could not cancel order.');
        return;
      }
      flash('Pending order cancelled.');
      setSelectedOrder(json.order);
      await loadAccount();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not cancel order.');
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPass !== confirmPass) {
      flash('New passwords do not match.');
      return;
    }
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      const json = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        flash(json.error || 'Could not update password.');
        return;
      }
      setCurrPass('');
      setNewPass('');
      setConfirmPass('');
      flash('Password changed successfully.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not update password.');
    }
  }

  async function handleReplyTicket(ticketId: string) {
    if (!replyText.trim()) return;
    const res = await fetch(`/api/auth/tickets/${ticketId}/reply`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
      body: JSON.stringify({ message: replyText.trim() }),
    });
    if (res.ok) {
      setReplyText('');
      await loadAccount();
      flash('Reply sent to Customer Support.');
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'ORIFLAME-Store' } });
    onLoggedOut();
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-5 py-16 text-center text-sm text-[#8C5B69]">
        Loading your personal dashboard...
      </section>
    );
  }

  if (loadError || !customer) {
    return (
      <section className="mx-auto max-w-md px-5 py-16 text-center space-y-4">
        <p className="font-serif text-2xl text-[#4A1525]">Dashboard Unavailable</p>
        <p className="text-sm text-[#8C5B69]">{loadError || 'Unable to load your account information.'}</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => loadAccount(true)}
            className="rounded-lg bg-[#4A1525] px-5 py-2.5 text-xs uppercase tracking-[0.1em] text-white cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-[#F0CFD8] px-5 py-2.5 text-xs uppercase tracking-[0.1em] text-[#4A1525] cursor-pointer"
          >
            Back to Store
          </button>
        </div>
      </section>
    );
  }

  const wishProducts = products.filter((p) => wishlistIds.includes(p.id) || customer.wishlist?.includes(p.id));

  const nav: { id: PortalTab; label: string; icon: typeof User }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'My Orders', icon: Package },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'wishlist', label: 'My Wishlist', icon: Heart },
    { id: 'tickets', label: 'Support Tickets', icon: HeadphonesIcon },
    { id: 'password', label: 'Change Password', icon: Lock },
  ];

  return (
    <section className="mx-auto max-w-6xl px-5 py-8 md:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[#8C5B69] hover:text-[#4A1525] cursor-pointer">
            <ArrowLeft className="h-3.5 w-3.5" />
            Continue Shopping
          </button>
          <h1 className="mt-2 font-serif text-3xl text-[#4A1525]">Welcome, {customer.name}</h1>
          <p className="text-xs text-[#8C5B69]">{customer.email} {customer.phone ? `· ${customer.phone}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onTrackOrder('', '')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#014D40]/30 bg-[#F4FBF8] px-4 py-2 text-xs font-medium text-[#014D40] hover:bg-[#E2F5ED] cursor-pointer">
            <PackageSearch className="h-3.5 w-3.5" />
            Track My Order
          </button>
          <button type="button" onClick={() => onOpenSupport()} className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0CFD8] bg-white px-4 py-2 text-xs text-[#4A1525] hover:bg-[#FFF5F7] cursor-pointer">
            <HeadphonesIcon className="h-3.5 w-3.5 text-[#B76E79]" />
            Customer Support
          </button>
          <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A1525] px-4 py-2 text-xs text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer">
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#CDE6DC] bg-[#F4FBF8] px-4 py-2.5 text-xs font-medium text-[#014D40]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 rounded-2xl border border-[#F0CFD8] bg-white p-3 space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSelectedOrder(null);
                }}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active ? 'bg-[#4A1525] text-[#FFF5F7]' : 'text-[#4A1525] hover:bg-[#FFF5F7]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {tab === 'overview' && stats && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[
                  ['Total Orders', stats.totalOrders],
                  ['Pending', stats.pendingOrders],
                  ['Processing', stats.processingOrders],
                  ['Shipped', stats.shippedOrders],
                  ['Delivered', stats.deliveredOrders],
                  ['Cancelled', stats.cancelledOrders],
                  ['Total Spending', formatPKR(stats.totalSpending)],
                  ['Wishlist Items', wishProducts.length],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-xl border border-[#F0CFD8] bg-white p-4">
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#8C5B69]">{label}</p>
                    <p className="mt-1.5 font-serif text-xl tabular-nums text-[#4A1525]">{val}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#F0CFD8] bg-white p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-xl text-[#4A1525]">Recent Orders</h2>
                  <button type="button" onClick={() => setTab('orders')} className="text-xs text-[#9E4A5C] hover:underline cursor-pointer">
                    View All →
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#8C5B69]">No orders yet. Explore our collection and enjoy fast nationwide delivery.</p>
                ) : (
                  <div className="divide-y divide-[#F6E4E9]">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <div>
                          <p className="font-mono font-semibold text-[#4A1525]">{o.trackingId || o.orderNumber}</p>
                          <p className="text-xs text-[#8C5B69]">{new Date(o.createdAt).toLocaleDateString()} · {o.items.length} item(s)</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-xs text-[#9E4A5C]">{o.orderStatus}</span>
                          <span className="font-medium tabular-nums">{formatPKR(o.totalAmount)}</span>
                          <button type="button" onClick={() => onTrackOrder(o.trackingId || o.orderNumber, o.trackingToken)} className="text-xs text-[#014D40] hover:underline cursor-pointer">
                            Track
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              {selectedOrder ? (
                <div className="rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0CFD8] pb-3">
                    <div>
                      <h2 className="font-serif text-xl text-[#4A1525]">Order {selectedOrder.trackingId || selectedOrder.orderNumber}</h2>
                      <p className="text-xs text-[#8C5B69]">Placed {new Date(selectedOrder.createdAt).toLocaleString()}</p>
                    </div>
                    <button type="button" onClick={() => setSelectedOrder(null)} className="text-xs text-[#8C5B69] hover:text-[#4A1525] cursor-pointer">
                      ← All Orders
                    </button>
                  </div>
                  <OrderTimeline order={{
                    ...selectedOrder,
                    trackingId: selectedOrder.trackingId || selectedOrder.orderNumber,
                    statusHistory: selectedOrder.statusHistory || [],
                  }} />
                  <div className="flex flex-wrap gap-2 border-t border-[#F0CFD8] pt-4">
                    <button type="button" onClick={() => onReorder(selectedOrder)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A1525] px-4 py-2 text-xs text-white cursor-pointer">
                      <RotateCcw className="h-3.5 w-3.5" /> Reorder Items
                    </button>
                    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0CFD8] px-4 py-2 text-xs text-[#4A1525] cursor-pointer">
                      <Printer className="h-3.5 w-3.5" /> Download Invoice
                    </button>
                    {selectedOrder.orderStatus === 'Pending' && (
                      <button type="button" onClick={() => handleCancelOrder(selectedOrder.id)} className="rounded-lg border border-[#B4234E] px-4 py-2 text-xs text-[#B4234E] cursor-pointer">
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4">
                  <h2 className="font-serif text-xl text-[#4A1525]">My Orders ({orders.length})</h2>
                  {orders.length === 0 ? (
                    <p className="text-sm text-[#8C5B69]">You haven&apos;t placed any orders yet.</p>
                  ) : (() => {
                    const totalPages = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));
                    const safePage = Math.min(orderPage, totalPages);
                    const pageOrders = orders.slice((safePage - 1) * ORDERS_PER_PAGE, safePage * ORDERS_PER_PAGE);
                    return (
                      <>
                        <div className="space-y-3">
                          {pageOrders.map((o) => (
                            <div key={o.id} className="rounded-xl border border-[#F0CFD8] bg-[#FFF5F7]/50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                              <div>
                                <p className="font-mono font-semibold text-[#4A1525]">{o.trackingId || o.orderNumber}</p>
                                <p className="text-xs text-[#8C5B69]">{new Date(o.createdAt).toLocaleDateString()} · {o.paymentMethod} ({o.paymentStatus})</p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-xs text-[#9E4A5C]">{o.orderStatus}</span>
                                <span className="font-semibold tabular-nums">{formatPKR(o.totalAmount)}</span>
                                <button type="button" onClick={() => setSelectedOrder(o)} className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-1 text-xs cursor-pointer">Details</button>
                                <button type="button" onClick={() => onTrackOrder(o.trackingId || o.orderNumber, o.trackingToken)} className="inline-flex items-center gap-1 rounded-lg bg-[#014D40] px-3 py-1 text-xs text-white cursor-pointer">
                                  <PackageSearch className="h-3 w-3" /> Track
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        {totalPages > 1 && (
                          <div className="flex items-center justify-between pt-2 border-t border-[#F6E4E9] text-xs text-[#8C5B69]">
                            <span>Page {safePage} of {totalPages}</span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={safePage <= 1}
                                onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                                className="rounded-lg border border-[#F0CFD8] px-3 py-1 text-[#4A1525] disabled:opacity-40 cursor-pointer"
                              >
                                Previous
                              </button>
                              <button
                                type="button"
                                disabled={safePage >= totalPages}
                                onClick={() => setOrderPage((p) => Math.min(totalPages, p + 1))}
                                className="rounded-lg border border-[#F0CFD8] px-3 py-1 text-[#4A1525] disabled:opacity-40 cursor-pointer"
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={saveProfile} className="rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4 max-w-lg text-sm">
              <h2 className="font-serif text-xl text-[#4A1525]">My Profile</h2>
              <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Full Name" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5" />
              <input disabled value={customer.email} className="w-full rounded-lg border border-[#F0CFD8] bg-[#FFF5F7] px-3.5 py-2.5 text-[#8C5B69]" />
              <input value={pPhone} onChange={(e) => setPPhone(e.target.value)} placeholder="Mobile Number" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5" />
              <input value={pCity} onChange={(e) => setPCity(e.target.value)} placeholder="City" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5" />
              <button type="submit" className="rounded-lg bg-[#4A1525] px-6 py-2.5 text-xs uppercase tracking-[0.1em] text-white cursor-pointer">
                Save Profile
              </button>
            </form>
          )}

          {tab === 'addresses' && (
            <div className="rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-5 text-sm">
              <h2 className="font-serif text-xl text-[#4A1525]">Saved Delivery Addresses</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(customer.addresses || []).map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#F0CFD8] bg-[#FFF5F7]/60 p-4 space-y-1">
                    <div className="flex justify-between">
                      <span className="font-medium text-[#4A1525]">{a.label} {a.isDefault ? '· Default' : ''}</span>
                      <button type="button" onClick={() => saveAddresses(customer.addresses.filter((x) => x.id !== a.id))} className="text-[#B4234E] cursor-pointer" aria-label="Remove address">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6B3C49]">{a.address}</p>
                    <p className="text-xs text-[#8C5B69]">{a.city}, {a.province}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newAddr.city || !newAddr.address) return;
                  const entry: CustomerAddress = {
                    id: `addr-${Date.now()}`,
                    label: newAddr.label || 'Home',
                    province: newAddr.province || 'Punjab',
                    city: newAddr.city,
                    address: newAddr.address,
                    landmark: newAddr.landmark,
                    postalCode: newAddr.postalCode,
                    isDefault: (customer.addresses || []).length === 0,
                  };
                  saveAddresses([...(customer.addresses || []), entry]);
                  setNewAddr({ label: 'Home', province: 'Punjab', city: '', address: '', landmark: '', postalCode: '' });
                }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#F0CFD8] pt-4"
              >
                <input value={newAddr.label || ''} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} placeholder="Label (Home / Office)" className="rounded-lg border border-[#F0CFD8] px-3 py-2" />
                <select value={newAddr.province || 'Punjab'} onChange={(e) => setNewAddr({ ...newAddr, province: e.target.value })} className="rounded-lg border border-[#F0CFD8] px-3 py-2">
                  {PAKISTAN_PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <input required value={newAddr.city || ''} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} placeholder="City *" className="rounded-lg border border-[#F0CFD8] px-3 py-2" />
                <input required value={newAddr.address || ''} onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })} placeholder="Street Address *" className="rounded-lg border border-[#F0CFD8] px-3 py-2" />
                <button type="submit" className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#9E4A5C] py-2.5 text-xs uppercase text-white cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> Add Delivery Address
                </button>
              </form>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4">
              <h2 className="font-serif text-xl text-[#4A1525]">My Wishlist ({wishProducts.length})</h2>
              {wishProducts.length === 0 ? (
                <p className="text-sm text-[#8C5B69]">No saved products yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {wishProducts.map((p) => (
                    <div key={p.id} className="rounded-xl border border-[#F0CFD8] p-3 flex flex-col gap-2">
                      <img src={p.image || SAFE_FALLBACK_IMAGE} alt={p.name} loading="lazy" decoding="async" className="aspect-square w-full rounded-lg object-cover bg-[#FFF5F7]" />
                      <p className="text-sm font-medium text-[#4A1525] truncate">{p.name}</p>
                      <p className="text-xs font-semibold text-[#9E4A5C]">{formatPKR(getEffectivePrice(p))}</p>
                      <div className="flex gap-2 mt-auto">
                        <button type="button" onClick={() => onAddToBag(p)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#4A1525] py-1.5 text-[11px] text-white cursor-pointer">
                          <ShoppingBag className="h-3 w-3" /> Add
                        </button>
                        <button type="button" onClick={() => onToggleWishlist(p.id)} className="rounded-lg border border-[#F0CFD8] px-2.5 text-[#B4234E] cursor-pointer">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'tickets' && (
            <div className="rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl text-[#4A1525]">My Support Tickets ({tickets.length})</h2>
                <button type="button" onClick={() => onOpenSupport()} className="rounded-lg bg-[#4A1525] px-4 py-2 text-xs text-white cursor-pointer">
                  New Ticket
                </button>
              </div>
              {tickets.length === 0 ? (
                <p className="text-sm text-[#8C5B69]">No support requests yet.</p>
              ) : (
                <div className="space-y-3">
                  {tickets.map((t) => (
                    <div key={t.id} className="rounded-xl border border-[#F0CFD8] p-4 space-y-2 text-sm">
                      <div className="flex flex-wrap justify-between gap-2">
                        <button type="button" onClick={() => setActiveTicketId(activeTicketId === t.id ? null : t.id)} className="text-left font-medium text-[#4A1525] cursor-pointer">
                          <span className="font-mono text-xs text-[#9E4A5C] mr-2">{t.ticketNumber}</span>
                          {t.subject}
                        </button>
                        <span className="rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-xs text-[#9E4A5C]">{t.status}</span>
                      </div>
                      {activeTicketId === t.id && (
                        <div className="space-y-2 pt-2 border-t border-[#F6E4E9] text-xs">
                          {t.messages.map((m) => (
                            <div key={m.id} className={`rounded-lg p-2.5 ${m.senderRole === 'admin' ? 'bg-[#F4FBF8] border border-[#CDE6DC]' : 'bg-[#FFF5F7]'}`}>
                              <p className="font-semibold text-[#4A1525]">{m.senderName}</p>
                              <p className="mt-0.5 text-[#6B3C49]">{m.body}</p>
                            </div>
                          ))}
                          <div className="flex gap-2">
                            <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply..." className="flex-1 rounded-lg border border-[#F0CFD8] px-3 py-1.5" />
                            <button type="button" onClick={() => handleReplyTicket(t.id)} className="rounded-lg bg-[#4A1525] px-3 text-white cursor-pointer">
                              <Send className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'password' && (
            <form onSubmit={handleChangePassword} className="rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4 max-w-md text-sm">
              <h2 className="font-serif text-xl text-[#4A1525]">Change Password</h2>
              <div className="relative">
                <input required type={showPass ? 'text' : 'password'} value={currPass} onChange={(e) => setCurrPass(e.target.value)} placeholder="Current password" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 pr-10" />
                <button type="button" onClick={() => setShowPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer">
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <input required type={showPass ? 'text' : 'password'} value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="New password (min. 8 characters)" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5" />
              <input required type={showPass ? 'text' : 'password'} value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} placeholder="Confirm new password" className="w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5" />
              <button type="submit" className="rounded-lg bg-[#4A1525] px-6 py-2.5 text-xs uppercase text-white cursor-pointer">
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
