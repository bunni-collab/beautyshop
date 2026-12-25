import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Feather,
  Flower2,
  HeadphonesIcon,
  Home,
  LayoutGrid,
  Menu,
  MessageCircle,
  PackageSearch,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { CartItem, CustomerAccount, FlashSale, Order, Product, PublicStoreBootstrap } from './types.ts';
import { ProductCard } from './components/ProductCard.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { AccountModal } from './components/AccountModal.tsx';
import type { PortalTab } from './components/CustomerPortal.tsx';
import { SEED_FAQ } from './data/faq.ts';
import {
  fetchWithTimeout,
  formatPKR,
  getEffectivePrice,
  parseApiJson,
  SAFE_FALLBACK_IMAGE,
} from './utils/format.ts';
import { buildSupportWhatsAppUrl } from './utils/whatsapp.ts';

const CheckoutView = lazy(() =>
  import('./components/CheckoutView.tsx').then((m) => ({ default: m.CheckoutView }))
);
const TrackOrderModal = lazy(() =>
  import('./components/TrackOrderView.tsx').then((m) => ({ default: m.TrackOrderModal }))
);
const TrackOrderPage = lazy(() =>
  import('./components/TrackOrderView.tsx').then((m) => ({ default: m.TrackOrderPage }))
);
const CustomerAuthPage = lazy(() =>
  import('./components/CustomerPortal.tsx').then((m) => ({ default: m.CustomerAuthPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('./components/CustomerPortal.tsx').then((m) => ({ default: m.CustomerDashboardPage }))
);
const CustomerSupportPage = lazy(() =>
  import('./components/CustomerSupportPage.tsx').then((m) => ({ default: m.CustomerSupportPage }))
);
const AdminApp = lazy(() =>
  import('./components/AdminApp.tsx').then((m) => ({ default: m.AdminApp }))
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-[#6C4D52]">
      Loading...
    </div>
  );
}

function FlashSaleBanner({
  flashSale,
  onShopOffers,
}: {
  flashSale: FlashSale;
  onShopOffers: () => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const endsAtMs = useMemo(() => new Date(flashSale.endsAt).getTime(), [flashSale.endsAt]);

  useEffect(() => {
    if (!flashSale.active || endsAtMs <= Date.now()) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [flashSale.active, endsAtMs]);

  const remainingMs = Math.max(0, endsAtMs - nowMs);
  if (!flashSale.active || remainingMs <= 0) return null;

  const fd = Math.floor(remainingMs / 86400000);
  const fh = Math.floor((remainingMs % 86400000) / 3600000);
  const fm = Math.floor((remainingMs % 3600000) / 60000);
  const fs = Math.floor((remainingMs % 60000) / 1000);

  return (
    <section className="bg-[#3A0C12] text-[#F7EFE6] border-y border-[#D4AF37]/25">
      <div className="mx-auto max-w-6xl px-5 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-center md:text-left">
          <p className="text-[11px] tracking-[0.18em] text-[#D4AF37] uppercase">Limited Seasonal Offer</p>
          <h3 className="mt-1 font-serif text-2xl md:text-3xl">{flashSale.title}</h3>
          <p className="mt-1 text-sm text-[#F7EFE6]/80 max-w-lg">{flashSale.subtitle}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-3 font-mono tabular-nums text-center">
            {[
              ['Days', fd],
              ['Hrs', fh],
              ['Min', fm],
              ['Sec', fs],
            ].map(([lbl, num]) => (
              <div key={String(lbl)} className="border border-[#D4AF37]/40 px-3 py-2 min-w-[56px]">
                <span className="block text-lg font-medium">{String(num).padStart(2, '0')}</span>
                <span className="text-[10px] tracking-[0.1em] uppercase text-[#F7EFE6]/65">{lbl}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={onShopOffers}
            className="bg-[#EFE5DA] px-5 py-3 text-xs font-semibold tracking-[0.12em] text-[#2A0E12] uppercase hover:bg-white cursor-pointer whitespace-nowrap"
          >
            Shop Offers
          </button>
        </div>
      </div>
    </section>
  );
}

const CART_KEY = 'oriflame_guest_bag_v1';
const WISHLIST_KEY = 'oriflame_wishlist_v1';

type ViewMode =
  | 'home'
  | 'shop'
  | 'checkout'
  | 'wishlist'
  | 'auth'
  | 'dashboard'
  | 'track'
  | 'support';
type PolicyModalKey = 'about' | 'privacy' | 'returns' | 'terms' | 'contact' | null;

function resolveRouteFromPath(pathname: string): {
  isAdmin: boolean;
  view: ViewMode;
  authMode: 'login' | 'register' | 'forgot';
  portalTab: PortalTab;
} {
  const clean = pathname.toLowerCase();
  if (clean.startsWith('/admin')) {
    return { isAdmin: true, view: 'home', authMode: 'login', portalTab: 'overview' };
  }
  if (clean === '/login.html' || clean === '/login') {
    return { isAdmin: false, view: 'auth', authMode: 'login', portalTab: 'overview' };
  }
  if (clean === '/register.html' || clean === '/register') {
    return { isAdmin: false, view: 'auth', authMode: 'register', portalTab: 'overview' };
  }
  if (clean === '/forgot-password.html' || clean === '/forgot-password') {
    return { isAdmin: false, view: 'auth', authMode: 'forgot', portalTab: 'overview' };
  }
  if (clean === '/customer-dashboard.html' || clean === '/customer-dashboard') {
    return { isAdmin: false, view: 'dashboard', authMode: 'login', portalTab: 'overview' };
  }
  if (clean === '/my-profile.html' || clean === '/my-profile') {
    return { isAdmin: false, view: 'dashboard', authMode: 'login', portalTab: 'profile' };
  }
  if (clean === '/my-orders.html' || clean === '/my-orders' || clean === '/order-details.html' || clean === '/order-details') {
    return { isAdmin: false, view: 'dashboard', authMode: 'login', portalTab: 'orders' };
  }
  if (clean === '/my-addresses.html' || clean === '/my-addresses') {
    return { isAdmin: false, view: 'dashboard', authMode: 'login', portalTab: 'addresses' };
  }
  if (clean === '/support-tickets.html' || clean === '/support-tickets') {
    return { isAdmin: false, view: 'dashboard', authMode: 'login', portalTab: 'tickets' };
  }
  if (clean === '/track-order.html' || clean === '/track-order' || clean === '/order-success.html') {
    return { isAdmin: false, view: 'track', authMode: 'login', portalTab: 'overview' };
  }
  if (clean === '/customer-support.html' || clean === '/customer-support') {
    return { isAdmin: false, view: 'support', authMode: 'login', portalTab: 'overview' };
  }
  if (clean === '/wishlist.html' || clean === '/wishlist') {
    return { isAdmin: false, view: 'wishlist', authMode: 'login', portalTab: 'wishlist' };
  }
  return { isAdmin: false, view: 'home', authMode: 'login', portalTab: 'overview' };
}

function readStorageArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialRoute = useMemo(() => resolveRouteFromPath(window.location.pathname), []);
  const [isAdminRoute, setIsAdminRoute] = useState(initialRoute.isAdmin);
  const [store, setStore] = useState<PublicStoreBootstrap | null>(null);
  const [loadError, setLoadError] = useState('');
  const [view, setView] = useState<ViewMode>(initialRoute.view);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>(initialRoute.authMode);
  const [portalTab, setPortalTab] = useState<PortalTab>(initialRoute.portalTab);
  const [currentCustomer, setCurrentCustomer] = useState<CustomerAccount | null>(null);
  const [trackPrefill, setTrackPrefill] = useState<{ trackingId: string; token: string }>(() => {
    const sp = new URLSearchParams(window.location.search);
    return {
      trackingId: sp.get('trackingId') || sp.get('id') || '',
      token: sp.get('token') || '',
    };
  });
  const [supportSubject, setSupportSubject] = useState('');

  // Guest cart & wishlist preferences
  const [cart, setCart] = useState<CartItem[]>(() => readStorageArray<CartItem>(CART_KEY));
  const [wishlist, setWishlist] = useState<string[]>(() => readStorageArray<string>(WISHLIST_KEY));

  // UI overlays
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [policyModal, setPolicyModal] = useState<PolicyModalKey>(null);
  const [toast, setToast] = useState('');

  // Hero slider
  const [slideIdx, setSlideIdx] = useState(0);

  // Shop filters & live search
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeSubcategory, setActiveSubcategory] = useState<string>('all');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'latest' | 'discount'>('featured');
  const [visibleCount, setVisibleCount] = useState(12);

  // Newsletter, FAQ & Contact
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [contactMsg, setContactMsg] = useState('');

  const toastTimerRef = useRef<number | null>(null);
  const customerHydratedRef = useRef(false);
  const storeLoadedRef = useRef(false);
  const skipCartPersistRef = useRef(true);
  const skipWishPersistRef = useRef(true);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchBootstrap = useCallback(async () => {
    setLoadError('');
    try {
      const res = await fetchWithTimeout('/api/store/bootstrap', {}, 10000);
      const data = await parseApiJson<PublicStoreBootstrap & { error?: string }>(res);
      if (!res.ok) throw new Error(data.error || 'Could not load store catalog.');
      if (!Array.isArray(data.products) || !Array.isArray(data.categories)) {
        throw new Error('Store data format is invalid.');
      }
      storeLoadedRef.current = true;
      setStore(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to store server.');
    }
  }, []);

  const hydrateCustomer = useCallback(async () => {
    if (customerHydratedRef.current) return;
    customerHydratedRef.current = true;
    try {
      const res = await fetchWithTimeout('/api/auth/me', { credentials: 'include' }, 8000);
      if (!res.ok) {
        if (res.status === 401) setCurrentCustomer(null);
        return;
      }
      const data = await parseApiJson<{ customer?: CustomerAccount }>(res);
      if (data?.customer) {
        setCurrentCustomer(data.customer);
        if (Array.isArray(data.customer.wishlist) && data.customer.wishlist.length > 0) {
          setWishlist((prev) => Array.from(new Set([...prev, ...data.customer!.wishlist])));
        }
      }
    } catch {
      // Optional login — ignore network timeouts silently so guest browsing never blocks
    }
  }, []);

  const navigatePath = useCallback((path: string) => {
    const url = new URL(path, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    const next = resolveRouteFromPath(url.pathname);
    setIsAdminRoute(next.isAdmin);
    setView(next.view);
    setAuthMode(next.authMode);
    setPortalTab(next.portalTab);
    if (url.pathname.toLowerCase().includes('track-order')) {
      setTrackPrefill({
        trackingId: url.searchParams.get('trackingId') || url.searchParams.get('id') || '',
        token: url.searchParams.get('token') || '',
      });
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCustomerLogout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'ORIFLAME-Store' },
      });
    } catch {
      // ignore network error on logout
    }
    setCurrentCustomer(null);
    showToast('Signed out successfully');
    if (view === 'dashboard') {
      navigatePath('/');
    }
  }, [navigatePath, showToast, view]);

  useEffect(() => {
    if (!window.location.pathname.startsWith('/admin')) {
      fetchBootstrap();
      hydrateCustomer();
    }
    const onPop = () => {
      const next = resolveRouteFromPath(window.location.pathname);
      const sp = new URLSearchParams(window.location.search);
      setIsAdminRoute(next.isAdmin);
      setView(next.view);
      setAuthMode(next.authMode);
      setPortalTab(next.portalTab);
      setTrackPrefill({
        trackingId: sp.get('trackingId') || sp.get('id') || '',
        token: sp.get('token') || '',
      });
      if (!next.isAdmin && !storeLoadedRef.current) {
        fetchBootstrap();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [fetchBootstrap, hydrateCustomer]);

  useEffect(() => {
    if (skipCartPersistRef.current) {
      skipCartPersistRef.current = false;
      return;
    }
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    if (skipWishPersistRef.current) {
      skipWishPersistRef.current = false;
      return;
    }
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlist]);

  // Auto-rotate hero slider smoothly
  const bannerCount = store?.banners.length || 0;
  useEffect(() => {
    if (bannerCount <= 1 || view !== 'home' || isAdminRoute) return;
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % bannerCount);
    }, 6500);
    return () => clearInterval(t);
  }, [bannerCount, view, isAdminRoute]);

  const bagCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  const addToBag = useCallback(
    (product: Product, qty = 1, selectedShade?: string, selectedSize?: string) => {
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.');
        return;
      }
      const shade = selectedShade || product.shades?.[0]?.name || undefined;
      const size = selectedSize || product.sizes?.[0] || undefined;
      const key = `${product.id}__${shade || ''}__${size || ''}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(product.stock, i.quantity + qty) } : i
          );
        }
        return [...prev, { key, productId: product.id, quantity: Math.min(product.stock, qty), selectedShade: shade, selectedSize: size }];
      });
      showToast(`${product.name} added to bag`);
      setCartOpen(true);
    },
    [showToast]
  );

  const handleBuyNow = useCallback(
    (product: Product, qty = 1, selectedShade?: string, selectedSize?: string) => {
      addToBag(product, qty, selectedShade, selectedSize);
      setCartOpen(false);
      setView('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [addToBag]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
        if (currentCustomer) {
          fetch('/api/auth/profile', {
            method: 'PUT',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
            body: JSON.stringify({ wishlist: next }),
          }).catch(() => {});
        }
        return next;
      });
    },
    [currentCustomer, showToast]
  );

  const handleOrderComplete = useCallback(
    (_order: Order) => {
      setCart([]);
      fetchBootstrap();
    },
    [fetchBootstrap]
  );

  const openCategory = useCallback((slugOrId: string) => {
    setActiveCategory(slugOrId);
    setActiveSubcategory('all');
    setVisibleCount(12);
    setView('shop');
    setMobileMenuOpen(false);
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  const filteredProducts = useMemo(() => {
    const list = store?.products || [];
    const q = searchQuery.trim().toLowerCase();

    const matches = list.filter((p) => {
      if (view === 'wishlist' && !wishlist.includes(p.id)) return false;
      if (activeCategory === 'offers') {
        if (!(p.discountedPrice > 0 && p.discountedPrice < p.originalPrice)) return false;
      } else if (activeCategory === 'best-sellers') {
        if (!p.bestSeller) return false;
      } else if (activeCategory === 'new-arrivals') {
        if (!p.newArrival) return false;
      } else if (activeCategory !== 'all') {
        const cat = store?.categories.find((c) => c.id === activeCategory || c.slug === activeCategory);
        if (cat && p.categoryId !== cat.id) return false;
      }
      if (activeSubcategory !== 'all' && p.subcategory !== activeSubcategory) return false;
      if (onlyInStock && p.stock <= 0) return false;
      if (onlyDiscounted && !(p.discountedPrice > 0 && p.discountedPrice < p.originalPrice)) return false;
      if (getEffectivePrice(p) > maxPrice) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.subcategory} ${p.shortDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...matches];
    if (sortBy === 'price_asc') sorted.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    else if (sortBy === 'price_desc') sorted.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    else if (sortBy === 'latest') sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sortBy === 'discount') {
      sorted.sort((a, b) => {
        const da = a.originalPrice > 0 ? (a.originalPrice - a.discountedPrice) / a.originalPrice : 0;
        const db = b.originalPrice > 0 ? (b.originalPrice - b.discountedPrice) / b.originalPrice : 0;
        return db - da;
      });
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.bestSeller) - Number(a.bestSeller));
    }
    return sorted;
  }, [store, view, wishlist, activeCategory, activeSubcategory, onlyInStock, onlyDiscounted, maxPrice, searchQuery, sortBy]);

  const liveSearchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !store) return [];
    return store.products
      .filter((p) => `${p.name} ${p.sku} ${p.subcategory}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [searchQuery, store]);

  const handleGoHome = useCallback(() => navigatePath('/'), [navigatePath]);
  const handleCustomerUpdated = useCallback((customer: CustomerAccount) => {
    setCurrentCustomer(customer);
  }, []);
  const handleAuthModeChange = useCallback(
    (next: 'login' | 'register' | 'forgot') => {
      navigatePath(next === 'register' ? '/register.html' : next === 'forgot' ? '/forgot-password.html' : '/login.html');
    },
    [navigatePath]
  );
  const handleAuthenticated = useCallback(
    (customer: CustomerAccount) => {
      setCurrentCustomer(customer);
      showToast(`Welcome back, ${customer.name.split(' ')[0]}`);
      navigatePath('/customer-dashboard.html');
    },
    [navigatePath, showToast]
  );
  const handleOpenSupport = useCallback(
    (subject?: string) => {
      setSupportSubject(subject || '');
      navigatePath('/customer-support.html');
    },
    [navigatePath]
  );
  const handleTrackOrderNav = useCallback(
    (trackingId: string, _token?: string) => {
      navigatePath(
        trackingId
          ? `/track-order.html?trackingId=${encodeURIComponent(trackingId)}`
          : '/track-order.html'
      );
    },
    [navigatePath]
  );
  const handleAddSingleToBag = useCallback((prod: Product) => addToBag(prod, 1), [addToBag]);
  const handleReorder = useCallback(
    (order: Order) => {
      const list = store?.products || [];
      for (const item of order.items) {
        const prod = list.find((p) => p.id === item.productId);
        if (prod && prod.stock > 0) {
          addToBag(prod, item.quantity, item.selectedShade, item.selectedSize);
        }
      }
      setCartOpen(true);
    },
    [addToBag, store?.products]
  );
  const signatureTrio = useMemo(() => (store?.products || []).slice(0, 3), [store?.products]);
  const ritualQuartet = useMemo(
    () => (store?.products || []).filter((p) => p.featured).slice(0, 4),
    [store?.products]
  );

  // Separate Admin Console route (lazy loaded — zero storefront overhead)
  if (isAdminRoute) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#4A1525] text-[#FFF5F7] font-serif tracking-[0.2em] uppercase">ORIFLAME Admin</div>}>
        <AdminApp
          onExitToStore={() => {
            window.history.pushState({}, '', '/');
            setIsAdminRoute(false);
            fetchBootstrap();
          }}
        />
      </Suspense>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7EFE6] px-6 text-center">
        <p className="font-serif text-3xl text-[#3A0C12]">ORIFLAME</p>
        <p className="mt-3 text-sm text-[#6C4D52]">{loadError}</p>
        <button type="button" onClick={fetchBootstrap} className="mt-5 bg-[#4A0F16] px-6 py-2.5 text-xs uppercase text-[#F7EFE6] cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#3A0C12] text-[#F7EFE6]">
        <p className="font-serif text-3xl tracking-[0.22em] uppercase">ORIFLAME</p>
        <p className="mt-2 text-xs tracking-[0.16em] text-[#D4AF37] uppercase">Beauty by Sweden</p>
      </div>
    );
  }

  const activeBanner = store.banners[slideIdx] || store.banners[0];
  const selectedCatObj = store.categories.find((c) => c.id === activeCategory || c.slug === activeCategory);
  const activeSubList = selectedCatObj
    ? store.subcategories.filter((s) => s.categoryId === selectedCatObj.id)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7EFE6] text-[#2A0E12] pb-16 md:pb-0">
      {/* Slim Announcement Bar */}
      <div className="no-print bg-[#24060A] text-[#F7EFE6]/90 px-4 py-1.5 text-center text-[11px] tracking-[0.06em]">
        {store.websiteSettings.announcementText}
      </div>

      {/* Single-Row Sticky Top Bar (3-zone contract) */}
      <header className="no-print sticky top-0 z-40 bg-[#3A0C12] text-[#F7EFE6] border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif text-xl md:text-2xl tracking-[0.2em] uppercase text-[#F7EFE6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {store.websiteSettings.brandName}
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs tracking-[0.14em] uppercase text-[#F7EFE6]/85">
            <button type="button" onClick={() => openCategory('all')} className="hover:text-[#F7EFE6] underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer">
              Shop
            </button>
            <button type="button" onClick={() => openCategory('skincare')} className="hover:text-[#F7EFE6] underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer">
              Skincare
            </button>
            <button type="button" onClick={() => openCategory('makeup')} className="hover:text-[#F7EFE6] underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer">
              Makeup
            </button>
            <button type="button" onClick={() => openCategory('fragrances')} className="hover:text-[#F7EFE6] underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer">
              Fragrances
            </button>
            <button type="button" onClick={() => openCategory('offers')} className="hover:text-[#F7EFE6] underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer">
              Offers
            </button>
          </nav>

          {/* Zone 3: Search & Bag utility */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              aria-label="Search products"
              className="flex items-center gap-1.5 text-xs tracking-[0.12em] uppercase text-[#F7EFE6]/90 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/track-order.html')}
              aria-label="Track my order"
              className="hidden md:inline-flex items-center gap-1.5 text-xs tracking-[0.12em] uppercase text-[#F7EFE6]/90 hover:text-[#D4AF37] cursor-pointer whitespace-nowrap"
            >
              <PackageSearch className="h-4 w-4" />
              <span className="hidden lg:inline">Track My Order</span>
            </button>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label="Customer account"
              className="inline-flex items-center gap-1.5 text-xs tracking-[0.1em] text-[#F7EFE6]/90 hover:text-[#D4AF37] cursor-pointer whitespace-nowrap"
            >
              <User className="h-4 w-4" />
              {currentCustomer && (
                <span className="hidden xl:inline max-w-[90px] truncate">{currentCustomer.name.split(' ')[0]}</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping bag"
              className="flex items-center gap-1.5 text-xs tracking-[0.12em] uppercase text-[#F7EFE6] hover:text-[#D4AF37] cursor-pointer whitespace-nowrap tabular-nums"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Bag ({bagCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((m) => !m)}
              aria-label="Toggle navigation menu"
              className="lg:hidden text-[#F7EFE6] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Live Search Dropdown Bar */}
        {searchOpen && (
          <div className="border-t border-white/10 bg-[#24060A] px-5 py-4">
            <div className="mx-auto max-w-3xl relative">
              <div className="flex items-center gap-2 border-b border-[#D4AF37]/50 pb-2">
                <Search className="h-4 w-4 text-[#D4AF37]" />
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSearchOpen(false);
                      setView('shop');
                      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  placeholder="Search product name, SKU code (e.g. ORI-1001), or category..."
                  className="flex-1 bg-transparent text-sm text-[#F7EFE6] placeholder:text-[#F7EFE6]/50 focus:outline-none"
                />
                <button type="button" onClick={() => setSearchOpen(false)} className="text-[#F7EFE6]/70 hover:text-white cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {liveSearchSuggestions.length > 0 && (
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {liveSearchSuggestions.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setActiveProduct(p);
                        }}
                        className="w-full flex items-center gap-3 bg-[#3A0C12] p-2 text-left hover:bg-[#4A0F16] cursor-pointer"
                      >
                        <img src={p.image || SAFE_FALLBACK_IMAGE} alt={p.name} loading="lazy" decoding="async" className="h-11 w-11 object-cover bg-[#EFE5DA] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-serif text-xs text-[#F7EFE6] truncate">{p.name}</p>
                          <p className="text-[11px] text-[#D4AF37] tabular-nums">{formatPKR(getEffectivePrice(p))}</p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#24060A] px-5 py-4 space-y-2 text-xs uppercase tracking-[0.12em]">
            <button type="button" onClick={() => { setView('home'); setMobileMenuOpen(false); }} className="block w-full py-2 text-left">Home</button>
            {store.categories.slice(0, 8).map((c) => (
              <button key={c.id} type="button" onClick={() => openCategory(c.slug)} className="block w-full py-2 text-left text-[#F7EFE6]/85">
                {c.name}
              </button>
            ))}
            <button type="button" onClick={() => navigatePath('/track-order.html')} className="block w-full py-2 text-left text-[#D4AF37]">Track My Order</button>
            <button type="button" onClick={() => navigatePath('/customer-support.html')} className="block w-full py-2 text-left text-[#F7EFE6]/85">Customer Support</button>
            <button type="button" onClick={() => { setMobileMenuOpen(false); setAccountOpen(true); }} className="block w-full py-2 text-left">
              {currentCustomer ? `My Account (${currentCustomer.name.split(' ')[0]})` : 'Sign In / Create Account'}
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'checkout' ? (
          <Suspense fallback={<RouteLoadingFallback />}>
            <CheckoutView
              items={cart}
              products={store.products}
              paymentSettings={store.paymentSettings}
              deliverySettings={store.deliverySettings}
              websiteSettings={store.websiteSettings}
              currentCustomer={currentCustomer}
              onBack={handleGoHome}
              onOrderComplete={handleOrderComplete}
              onTrackOrder={handleTrackOrderNav}
            />
          </Suspense>
        ) : view === 'auth' ? (
          <Suspense fallback={<RouteLoadingFallback />}>
            <CustomerAuthPage
              mode={authMode}
              onChangeMode={handleAuthModeChange}
              onAuthenticated={handleAuthenticated}
              onContinueGuest={handleGoHome}
              onOpenSupport={() => handleOpenSupport('Account or Sign-In Help')}
            />
          </Suspense>
        ) : view === 'dashboard' ? (
          <Suspense fallback={<RouteLoadingFallback />}>
            {currentCustomer ? (
              <CustomerDashboardPage
                initialTab={portalTab}
                products={store.products}
                wishlistIds={wishlist}
                onToggleWishlist={toggleWishlist}
                onAddToBag={handleAddSingleToBag}
                onReorder={handleReorder}
                onTrackOrder={handleTrackOrderNav}
                onOpenSupport={handleOpenSupport}
                onCustomerUpdated={handleCustomerUpdated}
                onLoggedOut={handleCustomerLogout}
                onBack={handleGoHome}
              />
            ) : (
              <CustomerAuthPage
                mode="login"
                onChangeMode={handleAuthModeChange}
                onAuthenticated={handleAuthenticated}
                onContinueGuest={handleGoHome}
                onOpenSupport={handleOpenSupport}
              />
            )}
          </Suspense>
        ) : view === 'track' ? (
          <Suspense fallback={<RouteLoadingFallback />}>
            <TrackOrderPage
              initialTrackingId={trackPrefill.trackingId}
              initialToken={trackPrefill.token}
              onBack={handleGoHome}
              onOpenSupport={(subject) => handleOpenSupport(subject || 'Order Tracking Help')}
            />
          </Suspense>
        ) : view === 'support' ? (
          <Suspense fallback={<RouteLoadingFallback />}>
            <CustomerSupportPage
              currentCustomer={currentCustomer}
              initialSubject={supportSubject}
              onBack={handleGoHome}
              onOpenPortalTickets={currentCustomer ? () => navigatePath('/support-tickets.html') : undefined}
            />
          </Suspense>
        ) : (
          <>
            {/* HOME EDITORIAL VIEW */}
            {view === 'home' && activeBanner && (
              <>
                {/* 1. Dramatic Full-Bleed Crimson Hero Slider */}
                <section className="relative w-full overflow-hidden bg-[#3A0C12] min-h-[500px] md:min-h-[580px] flex items-center">
                  <img
                    src={activeBanner.image}
                    alt={activeBanner.headline}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-l from-[#24060A]/90 via-[#3A0C12]/60 to-[#24060A]/20" />

                  <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-12 py-16 flex justify-end">
                    <div className="max-w-lg text-center md:text-right animate-fade-up">
                      <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] mb-3">
                        {activeBanner.kicker}
                      </p>
                      <h1 className="font-serif text-4xl sm:text-5xl md:text-[3.5rem] leading-[1.08] font-normal tracking-wide text-[#F7EFE6] uppercase">
                        {activeBanner.headline}
                      </h1>
                      <p className="mt-4 font-serif italic text-lg md:text-xl text-[#F7EFE6]/90">
                        {activeBanner.subline}
                      </p>
                      <div className="mt-7 flex flex-wrap justify-center md:justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => openCategory(activeBanner.ctaTarget.includes('skincare') ? 'skincare' : activeBanner.ctaTarget.includes('makeup') ? 'makeup' : activeBanner.ctaTarget.includes('gift') ? 'gift-sets' : 'all')}
                          className="bg-[#EFE5DA] px-8 py-3 text-xs font-semibold tracking-[0.16em] text-[#2A0E12] uppercase hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {activeBanner.ctaLabel}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Slider controls */}
                  {store.banners.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((i) => (i - 1 + store.banners.length) % store.banners.length)}
                        aria-label="Previous slide"
                        className="absolute left-3 md:left-5 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center bg-[#24060A]/50 text-[#F7EFE6] hover:bg-[#24060A] cursor-pointer"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((i) => (i + 1) % store.banners.length)}
                        aria-label="Next slide"
                        className="absolute right-3 md:right-5 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center bg-[#24060A]/50 text-[#F7EFE6] hover:bg-[#24060A] cursor-pointer"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex gap-2">
                        {store.banners.map((b, i) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSlideIdx(i)}
                            aria-label={`Show slide ${i + 1}`}
                            className={`h-1.5 transition-all cursor-pointer ${
                              i === slideIdx ? 'w-8 bg-[#D4AF37]' : 'w-3 bg-[#F7EFE6]/45'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </section>

                {/* 2. The Signature Collection (3-column architectural alabaster showcase) */}
                <section className="mx-auto max-w-7xl px-5 md:px-8 py-14 md:py-16">
                  <div className="flex items-center gap-5 mb-10">
                    <span className="h-px flex-1 bg-[#4A0F16]/25" />
                    <h2 className="font-serif text-2xl md:text-3xl tracking-[0.14em] text-[#3A0C12] uppercase text-center">
                      The Signature Collection
                    </h2>
                    <span className="h-px flex-1 bg-[#4A0F16]/25" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                    {signatureTrio.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setActiveProduct(p)}
                        className="group text-center cursor-pointer"
                      >
                        <div className="aspect-[4/3] overflow-hidden bg-[#EFE5DA] border border-[#E2D3C4]/70">
                          <img
                            src={p.image}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <p className="mt-4 font-serif text-base tracking-[0.14em] text-[#2A0E12] uppercase group-hover:text-[#661720] transition-colors">
                          {p.name}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>

                {/* 3. Editorial Mid-Banner: After Dark, In Bloom */}
                <section className="relative w-full overflow-hidden bg-[#24060A] min-h-[290px] md:min-h-[340px] flex items-center">
                  <img
                    src="/src/assets/images/banner_after_dark_1798095320484.jpg"
                    alt="After Dark In Bloom Skincare Campaign"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-[#24060A]/45" />
                  <div className="relative z-10 mx-auto max-w-4xl px-6 py-12 text-center">
                    <h2 className="font-serif text-3xl md:text-5xl tracking-[0.06em] text-[#F7EFE6] uppercase">
                      After Dark, In Bloom
                    </h2>
                    <button
                      type="button"
                      onClick={() => openCategory('skincare')}
                      className="mt-6 bg-[#EFE5DA] px-8 py-2.5 text-xs font-semibold tracking-[0.16em] text-[#2A0E12] uppercase hover:bg-white transition-colors cursor-pointer"
                    >
                      Explore Skincare
                    </button>
                  </div>
                </section>

                {/* 4. Hairline 3-Column Brand Promise Strip */}
                <section className="border-b border-[#4A0F16]/15 bg-[#FFFBF7]">
                  <div className="mx-auto max-w-6xl px-5 py-6 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#4A0F16]/15 text-center">
                    <div className="flex items-center justify-center gap-3 py-2 md:py-0">
                      <Feather className="h-5 w-5 text-[#B76E79]" strokeWidth={1.4} />
                      <span className="text-xs tracking-[0.16em] text-[#3A0C12] uppercase">Weightless Formulas</span>
                    </div>
                    <div className="flex items-center justify-center gap-3 py-2 md:py-0">
                      <Flower2 className="h-5 w-5 text-[#B76E79]" strokeWidth={1.4} />
                      <span className="text-xs tracking-[0.16em] text-[#3A0C12] uppercase">Nationwide Cash on Delivery</span>
                    </div>
                    <div className="flex items-center justify-center gap-3 py-2 md:py-0">
                      <Sparkles className="h-5 w-5 text-[#B76E79]" strokeWidth={1.4} />
                      <span className="text-xs tracking-[0.16em] text-[#3A0C12] uppercase">Luminous Daily Finish</span>
                    </div>
                  </div>
                </section>

                {/* 5. Build Your Ritual (4-column uniform product showcase) */}
                <section className="mx-auto max-w-7xl px-5 md:px-8 py-14 md:py-16">
                  <div className="flex items-center gap-5 mb-10">
                    <span className="h-px flex-1 bg-[#4A0F16]/25" />
                    <h2 className="font-serif text-2xl md:text-3xl tracking-[0.14em] text-[#3A0C12] uppercase text-center">
                      Build Your Ritual
                    </h2>
                    <span className="h-px flex-1 bg-[#4A0F16]/25" />
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                    {ritualQuartet.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        categoryLabel={store.categories.find((c) => c.id === p.categoryId)?.name}
                        wishlisted={wishlist.includes(p.id)}
                        onToggleWishlist={toggleWishlist}
                        onQuickView={setActiveProduct}
                        onAddToBag={(prod) => addToBag(prod, 1)}
                      />
                    ))}
                  </div>
                </section>

                {/* Editable Flash Sale Strip (isolated timer prevents global re-renders) */}
                <FlashSaleBanner
                  flashSale={store.flashSale}
                  onShopOffers={() => openCategory('offers')}
                />
              </>
            )}

            {/* INTERACTIVE CATALOG / SHOP / WISHLIST SECTION */}
            <section id="catalog-section" className="mx-auto max-w-7xl px-5 md:px-8 py-14">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2D3C4] pb-5 mb-6">
                <div>
                  <p className="text-[11px] tracking-[0.16em] text-[#B76E79] uppercase">
                    {view === 'wishlist' ? 'Saved Selections' : 'Full Collection'}
                  </p>
                  <h2 className="mt-1 font-serif text-3xl text-[#2A0E12]">
                    {view === 'wishlist'
                      ? 'Your Wishlist'
                      : activeCategory === 'offers'
                      ? 'Special Offers'
                      : activeCategory === 'best-sellers'
                      ? 'Best Sellers'
                      : activeCategory === 'new-arrivals'
                      ? 'New Arrivals'
                      : selectedCatObj?.name || 'All Beauty Essentials'}
                  </h2>
                </div>
                <p className="text-xs text-[#6C4D52] tabular-nums">{filteredProducts.length} products</p>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
                {[
                  { id: 'all', label: 'All' },
                  ...store.categories.map((c) => ({ id: c.slug, label: c.name })),
                ].map((cat) => {
                  const isActive = activeCategory === cat.id && view !== 'wishlist';
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setView('shop');
                        setActiveCategory(cat.id);
                        setActiveSubcategory('all');
                        setVisibleCount(12);
                      }}
                      className={`px-3.5 py-1.5 text-xs tracking-[0.06em] whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#4A0F16] bg-[#4A0F16] text-[#F7EFE6]'
                          : 'border-[#E2D3C4] bg-[#FFFBF7] text-[#2A0E12] hover:border-[#B76E79]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Subcategory + Filters + Sort */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFBF7] border border-[#E2D3C4] p-3.5 mb-7 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  {activeSubList.length > 0 && (
                    <select
                      value={activeSubcategory}
                      onChange={(e) => setActiveSubcategory(e.target.value)}
                      className="border border-[#E2D3C4] bg-white px-2.5 py-1.5"
                    >
                      <option value="all">All Subcategories</option>
                      {activeSubList.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  )}
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={onlyInStock} onChange={(e) => setOnlyInStock(e.target.checked)} />
                    In Stock
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={onlyDiscounted} onChange={(e) => setOnlyDiscounted(e.target.checked)} />
                    On Sale
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <span className="text-[#6C4D52]">Max: {formatPKR(maxPrice)}</span>
                    <input
                      type="range"
                      min={1000}
                      max={15000}
                      step={500}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="accent-[#4A0F16] w-24"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#6C4D52]">Sort:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="border border-[#E2D3C4] bg-white px-2.5 py-1.5"
                  >
                    <option value="featured">Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="latest">Latest Arrivals</option>
                    <option value="discount">Biggest Discount</option>
                  </select>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-[#FFFBF7] border border-[#E2D3C4] py-16 px-6 text-center">
                  <p className="font-serif text-2xl text-[#2A0E12]">No matching products found</p>
                  <p className="mt-2 text-sm text-[#6C4D52]">Try clearing your search or adjusting the category filter.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                      setActiveSubcategory('all');
                      setOnlyDiscounted(false);
                      setOnlyInStock(false);
                      setMaxPrice(15000);
                      setView('shop');
                    }}
                    className="mt-5 bg-[#4A0F16] px-6 py-2.5 text-xs uppercase tracking-[0.12em] text-[#F7EFE6] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                    {filteredProducts.slice(0, visibleCount).map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        categoryLabel={store.categories.find((c) => c.id === p.categoryId)?.name}
                        wishlisted={wishlist.includes(p.id)}
                        onToggleWishlist={toggleWishlist}
                        onQuickView={setActiveProduct}
                        onAddToBag={(prod) => addToBag(prod, 1)}
                      />
                    ))}
                  </div>
                  {visibleCount < filteredProducts.length && (
                    <div className="mt-10 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((c) => c + 12)}
                        className="border border-[#4A0F16] px-8 py-3 text-xs font-medium uppercase tracking-[0.14em] text-[#3A0C12] hover:bg-[#4A0F16] hover:text-[#F7EFE6] transition-colors cursor-pointer"
                      >
                        Load More ({filteredProducts.length - visibleCount} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* FAQ & Newsletter */}
            <section className="border-t border-[#E2D3C4] bg-[#FFFBF7] py-14">
              <div className="mx-auto max-w-6xl px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-7">
                  <h2 className="font-serif text-2xl md:text-3xl text-[#2A0E12] mb-5">Frequently Asked Questions</h2>
                  <div className="divide-y divide-[#E2D3C4] border-y border-[#E2D3C4]">
                    {SEED_FAQ.map((item, idx) => (
                      <div key={idx}>
                        <button
                          type="button"
                          onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                          className="flex w-full items-center justify-between py-4 text-left text-sm font-medium text-[#2A0E12] cursor-pointer"
                        >
                          <span>{item.q}</span>
                          <ChevronDown className={`h-4 w-4 text-[#B76E79] transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                        </button>
                        {openFaq === idx && (
                          <p className="pb-4 text-sm leading-relaxed text-[#6C4D52]">{item.a}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#F7EFE6] border border-[#E2D3C4] p-7 flex flex-col justify-center">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#B76E79]">The Journal</p>
                  <h3 className="mt-1 font-serif text-2xl text-[#2A0E12]">Private Releases & Offers</h3>
                  <p className="mt-2 text-sm text-[#6C4D52]">
                    Receive seasonal edit notes, restock alerts, and Pakistan-exclusive gift pairings.
                  </p>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        const res = await fetch('/api/newsletter', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ email: newsletterEmail }),
                        });
                        const data = await parseApiJson<{ message?: string; error?: string }>(res);
                        setNewsletterMsg(data.message || data.error || 'Subscribed.');
                        if (res.ok) setNewsletterEmail('');
                      } catch (err) {
                        setNewsletterMsg(err instanceof Error ? err.message : 'Could not subscribe right now.');
                      }
                    }}
                    className="mt-5 flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      required
                      type="email"
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="flex-1 border border-[#E2D3C4] bg-white px-3.5 py-2.5 text-sm"
                    />
                    <button
                      type="submit"
                      className="bg-[#4A0F16] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#F7EFE6] hover:bg-[#24060A] cursor-pointer whitespace-nowrap"
                    >
                      Join
                    </button>
                  </form>
                  {newsletterMsg && <p className="mt-2.5 text-xs text-[#014D40]">{newsletterMsg}</p>}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Deep Crimson Luxury Footer */}
      <footer className="no-print bg-[#3A0C12] text-[#F7EFE6] border-t border-white/10">
        <div className="mx-auto max-w-7xl px-5 md:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <p className="font-serif text-xl tracking-[0.2em] uppercase">{store.websiteSettings.brandName}</p>
            <p className="mt-1 text-[11px] text-[#F7EFE6]/65">{store.websiteSettings.sellerNotice}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-[11px] tracking-[0.14em] uppercase text-[#F7EFE6]/85">
            <button type="button" onClick={() => setPolicyModal('about')} className="hover:text-white cursor-pointer">About</button>
            <button type="button" onClick={() => setPolicyModal('contact')} className="hover:text-white cursor-pointer">Contact</button>
            <button type="button" onClick={() => navigatePath('/track-order.html')} className="hover:text-white cursor-pointer">Track My Order</button>
            <button type="button" onClick={() => navigatePath('/customer-support.html')} className="hover:text-white cursor-pointer">Support</button>
            <button type="button" onClick={() => setPolicyModal('returns')} className="hover:text-white cursor-pointer">Returns</button>
            <button type="button" onClick={() => setPolicyModal('privacy')} className="hover:text-white cursor-pointer">Privacy</button>
            <button type="button" onClick={() => setPolicyModal('terms')} className="hover:text-white cursor-pointer">Terms</button>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/admin');
                setIsAdminRoute(true);
                window.scrollTo({ top: 0 });
              }}
              className="hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              Admin Login
            </a>
          </div>
          <button
            type="button"
            onClick={() => navigatePath('/customer-support.html')}
            className="inline-flex items-center gap-1.5 text-xs tracking-[0.1em] text-[#D4AF37] hover:underline whitespace-nowrap cursor-pointer"
          >
            <HeadphonesIcon className="h-3.5 w-3.5" />
            Customer Support
          </button>
        </div>
        <div className="border-t border-white/10 py-3 px-5 text-center text-[11px] text-[#F7EFE6]/50">
          © {new Date().getFullYear()} {store.websiteSettings.brandName} · Independent Seller Pakistan · Currency: PKR (Rs.)
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="no-print fixed bottom-0 inset-x-0 z-30 md:hidden grid grid-cols-5 bg-[#3A0C12] text-[#F7EFE6]/85 border-t border-white/10 py-2 text-[10px]">
        <button type="button" onClick={() => navigatePath('/')} className="flex flex-col items-center gap-0.5 cursor-pointer">
          <Home className="h-4 w-4" />
          <span>Home</span>
        </button>
        <button type="button" onClick={() => openCategory('all')} className="flex flex-col items-center gap-0.5 cursor-pointer">
          <LayoutGrid className="h-4 w-4" />
          <span>Shop</span>
        </button>
        <button type="button" onClick={() => navigatePath('/track-order.html')} className="flex flex-col items-center gap-0.5 cursor-pointer text-[#D4AF37]">
          <PackageSearch className="h-4 w-4" />
          <span>Track</span>
        </button>
        <button type="button" onClick={() => setAccountOpen(true)} className="flex flex-col items-center gap-0.5 cursor-pointer">
          <User className="h-4 w-4" />
          <span>Account</span>
        </button>
        <button type="button" onClick={() => setCartOpen(true)} className="flex flex-col items-center gap-0.5 cursor-pointer">
          <ShoppingBag className="h-4 w-4" />
          <span>Bag ({bagCount})</span>
        </button>
      </nav>

      {/* Floating WhatsApp Support Button (Every public page) */}
      <a
        href={buildSupportWhatsAppUrl(store.websiteSettings.whatsappNumber)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp for ORIFLAME support"
        title="Chat with us on WhatsApp"
        className="no-print fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#16A34A] px-4 py-3 text-white shadow-xl hover:bg-[#15803D] hover:scale-105 transition-all"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline text-xs font-semibold tracking-[0.04em]">WhatsApp</span>
      </a>

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="no-print fixed top-20 right-5 z-50 bg-[#24060A] text-[#F7EFE6] border border-[#D4AF37]/40 px-4 py-2.5 text-xs shadow-xl">
          {toast}
        </div>
      )}

      {/* Overlays & Modals */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        products={store.products}
        deliverySettings={store.deliverySettings}
        onUpdateQty={(key, delta) => {
          setCart((prev) =>
            prev
              .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
              .filter((i) => i.quantity > 0)
          );
        }}
        onRemoveItem={(key) => setCart((prev) => prev.filter((i) => i.key !== key))}
        onClearCart={() => setCart([])}
        onCheckout={() => {
          setCartOpen(false);
          setView('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <ProductDetailModal
        product={activeProduct}
        categoryName={activeProduct ? store.categories.find((c) => c.id === activeProduct.categoryId)?.name : undefined}
        reviews={store.reviews}
        relatedProducts={
          activeProduct
            ? store.products.filter((p) => p.categoryId === activeProduct.categoryId && p.id !== activeProduct.id)
            : []
        }
        deliverySettings={store.deliverySettings}
        websiteSettings={store.websiteSettings}
        wishlisted={activeProduct ? wishlist.includes(activeProduct.id) : false}
        onClose={() => setActiveProduct(null)}
        onToggleWishlist={toggleWishlist}
        onAddToBag={addToBag}
        onBuyNow={handleBuyNow}
        onSelectRelated={setActiveProduct}
        onReviewSubmitted={showToast}
        onOpenSupport={(subject) => {
          setActiveProduct(null);
          setSupportSubject(subject);
          navigatePath('/customer-support.html');
        }}
      />

      {trackOpen && (
        <Suspense fallback={null}>
          <TrackOrderModal
            open={trackOpen}
            onClose={() => setTrackOpen(false)}
            onOpenFullPage={(trackingId) => {
              setTrackOpen(false);
              navigatePath(trackingId ? `/track-order.html?trackingId=${encodeURIComponent(trackingId)}` : '/track-order.html');
            }}
          />
        </Suspense>
      )}
      <AccountModal
        open={accountOpen}
        customer={currentCustomer}
        onClose={() => setAccountOpen(false)}
        onNavigate={navigatePath}
        onContinueGuest={() => {
          showToast('Continuing as guest — no account required');
          if (view === 'auth' || view === 'dashboard') navigatePath('/');
        }}
        onLogout={handleCustomerLogout}
      />

      {/* About / Contact / Policies Modal */}
      {policyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24060A]/65 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto bg-[#FFFBF7] border border-[#E2D3C4] p-7 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-[#E2D3C4] pb-3">
              <h2 className="font-serif text-2xl capitalize text-[#2A0E12]">
                {policyModal === 'about'
                  ? 'About Us'
                  : policyModal === 'returns'
                  ? 'Return Policy'
                  : policyModal === 'privacy'
                  ? 'Privacy Policy'
                  : policyModal === 'terms'
                  ? 'Terms & Conditions'
                  : 'Contact Us'}
              </h2>
              <button type="button" onClick={() => setPolicyModal(null)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>

            {policyModal === 'contact' ? (
              <div className="space-y-4 text-sm">
                <p className="text-[#6C4D52]">
                  {store.websiteSettings.businessAddress} · {store.websiteSettings.phoneNumber} · {store.websiteSettings.businessEmail}
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const res = await fetch('/api/support/tickets', {
                        method: 'POST',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
                        body: JSON.stringify({
                          name: contactForm.name,
                          email: contactForm.email,
                          phone: contactForm.phone,
                          subject: 'Store Contact Form Enquiry',
                          message: contactForm.message,
                        }),
                      });
                      const data = await parseApiJson<{ ticket?: { ticketNumber?: string }; error?: string }>(res);
                      if (res.ok && data.ticket?.ticketNumber) {
                        setContactMsg(`Ticket ${data.ticket.ticketNumber} created. Our team will reply soon.`);
                        setContactForm({ name: '', email: '', phone: '', message: '' });
                      } else {
                        setContactMsg(data.error || 'Could not send message.');
                      }
                    } catch (err) {
                      setContactMsg(err instanceof Error ? err.message : 'Could not send message right now.');
                    }
                  }}
                  className="space-y-3"
                >
                  <input required value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} placeholder="Your Name" className="w-full border border-[#E2D3C4] bg-white px-3 py-2" />
                  <input value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} placeholder="Mobile Number (03XX-XXXXXXX)" className="w-full border border-[#E2D3C4] bg-white px-3 py-2" />
                  <input type="email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} placeholder="Email (optional)" className="w-full border border-[#E2D3C4] bg-white px-3 py-2" />
                  <textarea required rows={3} value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} placeholder="How can we help you?" className="w-full border border-[#E2D3C4] bg-white px-3 py-2" />
                  {contactMsg && <p className="text-xs text-[#014D40]">{contactMsg}</p>}
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="submit" className="bg-[#4A0F16] px-5 py-2.5 text-xs uppercase text-white cursor-pointer">Send Message</button>
                    <button
                      type="button"
                      onClick={() => {
                        setPolicyModal(null);
                        navigatePath('/customer-support.html');
                      }}
                      className="text-xs text-[#9E4A5C] underline cursor-pointer"
                    >
                      Open Support Portal & Track Ticket
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-[#4C3236]">
                {policyModal === 'about'
                  ? store.websiteSettings.aboutContent
                  : policyModal === 'returns'
                  ? store.websiteSettings.returnPolicy
                  : policyModal === 'privacy'
                  ? store.websiteSettings.privacyPolicy
                  : store.websiteSettings.termsContent}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
