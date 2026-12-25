import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Download,
  Eye,
  EyeOff,
  FolderTree,
  HeadphonesIcon,
  Image,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
  Boxes,
} from 'lucide-react';
import type {
  AdminActivityLog,
  AdminCustomerRecord,
  AdminDashboardStats,
  AdminNotification,
  Banner,
  Category,
  ContactMessage,
  Coupon,
  CustomerLoginLog,
  DeliverySettings,
  FlashSale,
  InventoryTransaction,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentSettings,
  PaymentStatus,
  Product,
  Review,
  Subcategory,
  SupportTicket,
  WebsiteSettings,
} from '../types.ts';
import { ALL_ORDER_STATUSES, fileToDataUrl, formatPKR, parseApiJson, SAFE_FALLBACK_IMAGE } from '../utils/format.ts';
import { DailySalesChart, OrderStatusChart } from './admin/AdminCharts.tsx';
import { AdminOrderModal } from './admin/AdminOrderModal.tsx';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'messages'
  | 'inventory'
  | 'coupons'
  | 'reviews'
  | 'banners'
  | 'payments'
  | 'settings'
  | 'activity'
  | 'password';

interface AdminPayload {
  stats: AdminDashboardStats;
  products: Product[];
  categories: Category[];
  subcategories: Subcategory[];
  orders: Order[];
  customers: AdminCustomerRecord[];
  supportTickets: SupportTicket[];
  reviews: Review[];
  banners: Banner[];
  coupons: Coupon[];
  flashSale: FlashSale;
  paymentSettings: PaymentSettings;
  deliverySettings: DeliverySettings;
  websiteSettings: WebsiteSettings;
  contactMessages: ContactMessage[];
  newsletterSubscribers: NewsletterSubscriber[];
  notifications: AdminNotification[];
  activityLogs: AdminActivityLog[];
  inventoryTransactions: InventoryTransaction[];
  adminProfile: { username: string; email: string; displayName: string };
}

interface CustomerDetailPayload {
  customer: AdminCustomerRecord & {
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    loginHistory: CustomerLoginLog[];
  };
  orders: Order[];
  tickets: SupportTicket[];
}

function resolveAdminTabFromPath(pathname: string): AdminTab {
  const clean = pathname.toLowerCase();
  if (clean.includes('customers') || clean.includes('customer-details')) return 'customers';
  if (clean.includes('order-tracking')) return 'orders';
  if (clean.includes('notifications')) return 'activity';
  if (clean.includes('customer-messages') || clean.includes('support')) return 'messages';
  return 'overview';
}

const ORDER_STATUSES: OrderStatus[] = ALL_ORDER_STATUSES;

export function AdminApp({ onExitToStore }: { onExitToStore: () => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [defaultUsername, setDefaultUsername] = useState('jiaadmin');

  // Auth forms
  const [loginUser, setLoginUser] = useState('jiaadmin');
  const [loginPass, setLoginPass] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);

  // Password change form
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showCurrPass, setShowCurrPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passMsg, setPassMsg] = useState('');

  // Dashboard state
  const [data, setData] = useState<AdminPayload | null>(null);
  const [tab, setTab] = useState<AdminTab>(() => resolveAdminTabFromPath(window.location.pathname));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [liveOrderAlert, setLiveOrderAlert] = useState<Order | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);
  const [prodSearch, setProdSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingDraft, setTrackingDraft] = useState({
    courier: '',
    trackingNumber: '',
    courierTrackingUrl: '',
    estimatedDeliveryDate: '',
    deliveryNotes: '',
    statusNote: '',
  });
  const [proofBlobUrl, setProofBlobUrl] = useState<string | null>(null);

  // Customers management state
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerFilter, setCustomerFilter] = useState<'All' | 'Registered' | 'Guest' | 'Active' | 'Blocked' | 'New'>('All');
  const [customerDetail, setCustomerDetail] = useState<CustomerDetailPayload | null>(null);
  const [customerDetailBusy, setCustomerDetailBusy] = useState(false);

  // Support tickets state
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>('All');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketReplyDraft, setTicketReplyDraft] = useState('');
  const [ticketReplyBusy, setTicketReplyBusy] = useState(false);

  useEffect(() => {
    if (!selectedOrder) return;
    setTrackingDraft({
      courier: selectedOrder.courier || '',
      trackingNumber: selectedOrder.trackingNumber || '',
      courierTrackingUrl: selectedOrder.courierTrackingUrl || '',
      estimatedDeliveryDate: selectedOrder.estimatedDeliveryDate || '',
      deliveryNotes: selectedOrder.deliveryNotes || '',
      statusNote: '',
    });
  }, [selectedOrder?.id, selectedOrder?.updatedAt]);

  // Product modal editor
  const [editingProd, setEditingProd] = useState<Partial<Product> | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);

  // Category / Subcategory / Coupon forms
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [newSubCatId, setNewSubCatId] = useState('cat-skincare');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [newCouponValue, setNewCouponValue] = useState(10);
  const [newCouponMin, setNewCouponMin] = useState(2000);

  // Settings drafts
  const [webDraft, setWebDraft] = useState<WebsiteSettings | null>(null);
  const [payDraft, setPayDraft] = useState<PaymentSettings | null>(null);
  const [delDraft, setDelDraft] = useState<DeliverySettings | null>(null);
  const [flashDraft, setFlashDraft] = useState<FlashSale | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const authHeaders = useCallback(
    (extra: Record<string, string> = {}) => {
      const h: Record<string, string> = {
        'X-Requested-With': 'ORIFLAME-Store',
        ...extra,
      };
      if (token) h.Authorization = `Bearer ${token}`;
      return h;
    },
    [token]
  );

  const loadOverview = useCallback(
    async (bearerOverride?: string) => {
      try {
        const headers: Record<string, string> = { 'X-Requested-With': 'ORIFLAME-Store' };
        const activeTok = bearerOverride || token;
        if (activeTok) headers.Authorization = `Bearer ${activeTok}`;
        const res = await fetch('/api/admin/overview', { credentials: 'include', headers });
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        const payload = await parseApiJson<AdminPayload & { mustChangePassword?: boolean; error?: string }>(res);
        if (res.status === 403 && payload.mustChangePassword) {
          setMustChangePassword(true);
          return;
        }
        if (res.ok) {
          setData(payload);
          setWebDraft(payload.websiteSettings);
          setPayDraft(payload.paymentSettings);
          setDelDraft(payload.deliverySettings);
          setFlashDraft(payload.flashSale);
        } else {
          notify(payload.error || 'Failed to load dashboard data.');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to load dashboard data.');
      }
    },
    [token, notify]
  );

  const loadOverviewRef = useRef(loadOverview);
  useEffect(() => {
    loadOverviewRef.current = loadOverview;
  }, [loadOverview]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status', { credentials: 'include' })
      .then((r) => parseApiJson<{ needsSetup?: boolean; authenticated?: boolean; mustChangePassword?: boolean; defaultUsername?: string }>(r))
      .then((st) => {
        if (!active) return;
        setNeedsSetup(Boolean(st.needsSetup));
        setAuthenticated(Boolean(st.authenticated));
        setMustChangePassword(Boolean(st.mustChangePassword));
        if (st.defaultUsername) {
          setDefaultUsername(st.defaultUsername);
          setLoginUser(st.defaultUsername);
        }
        if (st.authenticated && !st.mustChangePassword) {
          loadOverviewRef.current();
        }
      })
      .catch((err) => {
        if (active) setAuthError(err instanceof Error ? err.message : 'Could not reach admin server.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Real-time new order notifications via authenticated SSE stream (100% free, auto-reconnecting)
  useEffect(() => {
    if (!authenticated || mustChangePassword) return;
    const playChime = () => {
      if (!soundEnabledRef.current) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.46);
      } catch {
        // Ignore audio autoplay blocks until user interacts
      }
    };

    const es = new EventSource('/api/admin/events', { withCredentials: true });
    let hasConnectedOnce = false;

    es.addEventListener('connected', () => {
      if (hasConnectedOnce) {
        // Reconcile state cleanly after reconnect so no orders are missed
        loadOverviewRef.current();
      }
      hasConnectedOnce = true;
    });

    es.addEventListener('order:created', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data) as {
          order: Order;
          notification?: AdminNotification;
        };
        if (!payload.order?.id) return;
        setLiveOrderAlert(payload.order);
        playChime();

        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(`New Order ${payload.order.orderNumber}`, {
            body: `${payload.order.customerName} (${payload.order.city}) — ${formatPKR(payload.order.totalAmount)}`,
          });
        }

        // Idempotent state update + refresh metrics
        setData((prev) => {
          if (!prev) return prev;
          if (prev.orders.some((o) => o.id === payload.order.id)) return prev;
          const nextNotifications =
            payload.notification && !prev.notifications.some((n) => n.id === payload.notification?.id)
              ? [payload.notification, ...prev.notifications]
              : prev.notifications;
          return {
            ...prev,
            orders: [payload.order, ...prev.orders],
            notifications: nextNotifications,
            stats: {
              ...prev.stats,
              totalOrders: prev.stats.totalOrders + 1,
              todayOrders: prev.stats.todayOrders + 1,
              pendingOrders: prev.stats.pendingOrders + 1,
              pendingPayments:
                payload.order.paymentStatus === 'Pending Verification'
                  ? prev.stats.pendingPayments + 1
                  : prev.stats.pendingPayments,
              unreadNotifications: prev.stats.unreadNotifications + 1,
              totalRevenue: prev.stats.totalRevenue + payload.order.totalAmount,
              todayRevenue: prev.stats.todayRevenue + payload.order.totalAmount,
              monthlyRevenue: prev.stats.monthlyRevenue + payload.order.totalAmount,
            },
          };
        });
      } catch {
        // ignore malformed event payload
      }
    });

    es.addEventListener('notification:created', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data) as { notification?: AdminNotification };
        if (!payload.notification?.id) return;
        const notif = payload.notification;
        setData((prev) => {
          if (!prev || prev.notifications.some((n) => n.id === notif.id)) return prev;
          return {
            ...prev,
            notifications: [notif, ...prev.notifications],
            stats: {
              ...prev.stats,
              unreadNotifications: prev.stats.unreadNotifications + 1,
            },
          };
        });
        notify(notif.title);
      } catch {
        // ignore malformed event payload
      }
    });

    return () => {
      es.close();
    };
  }, [authenticated, mustChangePassword, notify]);

  // Load private payment proof securely when inspecting an order
  useEffect(() => {
    if (!selectedOrder?.paymentProofFile) {
      setProofBlobUrl(null);
      return;
    }
    let revoked = false;
    let currentUrl = '';
    fetch(`/api/admin/proofs/${encodeURIComponent(selectedOrder.paymentProofFile)}`, {
      credentials: 'include',
      headers: authHeaders(),
    })
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!blob || revoked) return;
        currentUrl = URL.createObjectURL(blob);
        setProofBlobUrl(currentUrl);
      })
      .catch(() => {});
    return () => {
      revoked = true;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [selectedOrder?.paymentProofFile, authHeaders]);

  async function handleBootstrap(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
        body: JSON.stringify({ username: loginUser, email: setupEmail, password: loginPass }),
      });
      const json = await parseApiJson<{ token: string; error?: string }>(res);
      if (!res.ok) throw new Error(json.error || 'Setup failed.');
      setToken(json.token);
      setNeedsSetup(false);
      setAuthenticated(true);
      setMustChangePassword(false);
      setLoginPass('');
      await loadOverview(json.token);
      notify('Administrator account created.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup error.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
        body: JSON.stringify({ username: loginUser, password: loginPass, rememberMe }),
      });
      const json = await parseApiJson<{ token: string; mustChangePassword?: boolean; error?: string }>(res);
      if (!res.ok) throw new Error(json.error || 'Incorrect credentials.');
      setToken(json.token);
      setAuthenticated(true);
      setMustChangePassword(Boolean(json.mustChangePassword));
      setLoginPass('');
      if (!json.mustChangePassword) {
        await loadOverview(json.token);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'include', headers: authHeaders() });
    setToken(null);
    setAuthenticated(false);
    setData(null);
    setSelectedOrder(null);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg('');
    if (newPass !== confirmPass) {
      setPassMsg('New passwords do not match.');
      return;
    }
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      const json = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        setPassMsg(json.error || 'Could not update password.');
        return;
      }
      setCurrPass('');
      setNewPass('');
      setConfirmPass('');
      setMustChangePassword(false);
      setPassMsg('Password updated successfully.');
      notify('Password updated.');
      await loadOverview();
    } catch (err) {
      setPassMsg(err instanceof Error ? err.message : 'Could not update password.');
    }
  }

  async function handleUploadImageFile(file: File, onUrl: (url: string) => void) {
    setUploadBusy(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch('/api/admin/upload-image', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ dataUrl }),
      });
      const json = await parseApiJson<{ url: string; error?: string }>(res);
      if (!res.ok) throw new Error(json.error || 'Upload failed.');
      onUrl(json.url);
      notify('Image uploaded successfully.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadBusy(false);
    }
  }

  async function handleUploadMultipleProductImages(files: FileList) {
    const list = Array.from(files).slice(0, 8);
    if (list.length === 0) return;
    setUploadBusy(true);
    const uploadedUrls: string[] = [];
    try {
      for (const file of list) {
        const dataUrl = await fileToDataUrl(file);
        const res = await fetch('/api/admin/upload-image', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ dataUrl }),
        });
        const json = await parseApiJson<{ url: string; error?: string }>(res);
        if (!res.ok) throw new Error(json.error || `Failed to upload ${file.name}`);
        uploadedUrls.push(json.url);
      }
      setEditingProd((prev) => {
        if (!prev) return prev;
        const existingGallery = Array.isArray(prev.gallery)
          ? prev.gallery.filter(Boolean)
          : prev.image
            ? [prev.image]
            : [];
        const merged = Array.from(new Set([...existingGallery, ...uploadedUrls]));
        const nextPrimary =
          prev.image && prev.image !== SAFE_FALLBACK_IMAGE ? prev.image : merged[0] || uploadedUrls[0];
        return {
          ...prev,
          image: nextPrimary,
          gallery: Array.from(new Set([nextPrimary, ...merged])),
        };
      });
      notify(`Uploaded ${uploadedUrls.length} product image${uploadedUrls.length > 1 ? 's' : ''}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadBusy(false);
    }
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProd) return;
    const isEdit = Boolean(editingProd.id);
    const url = isEdit ? `/api/admin/products/${editingProd.id}` : '/api/admin/products';
    try {
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(editingProd),
      });
      const json = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Failed to save product.');
        return;
      }
      setEditingProd(null);
      await loadOverview();
      notify(isEdit ? 'Product updated.' : 'Product added to store.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save product.');
    }
  }

  async function deleteProduct(id: string) {
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      const json = await parseApiJson<{ archived?: boolean; error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Failed to remove product.');
        return;
      }
      await loadOverview();
      notify(json.archived ? 'Product archived (linked to orders).' : 'Product deleted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to remove product.');
    }
  }

  async function clearSampleProducts() {
    try {
      const res = await fetch('/api/admin/products/clear-samples', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const json = await parseApiJson<{ removed?: number; error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Failed to clear sample products.');
        return;
      }
      await loadOverview();
      notify(`Removed ${json.removed || 0} sample products.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to clear sample products.');
    }
  }

  async function updateOrder(order: Order, patch: Partial<Order> & { statusNote?: string }) {
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(patch),
      });
      const json = await parseApiJson<{ order: Order; error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Could not update order.');
        return;
      }
      setSelectedOrder(json.order);
      setTrackingDraft((d) => ({ ...d, statusNote: '' }));
      await loadOverview();
      notify(`Order ${order.orderNumber} updated.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update order.');
    }
  }

  async function openCustomerDetail(customerId: string) {
    setCustomerDetailBusy(true);
    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(customerId)}`, {
        credentials: 'include',
        headers: authHeaders(),
      });
      const json = await parseApiJson<CustomerDetailPayload & { error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Could not load customer profile.');
        return;
      }
      setCustomerDetail(json as CustomerDetailPayload);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load customer profile.');
    } finally {
      setCustomerDetailBusy(false);
    }
  }

  async function toggleCustomerStatus(customer: AdminCustomerRecord) {
    if (customer.accountType !== 'Registered') return;
    const nextStatus = customer.status === 'Blocked' ? 'Active' : 'Blocked';
    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(customer.id)}/status`, {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Could not update customer status.');
        return;
      }
      notify(`${customer.name} is now ${nextStatus}.`);
      await loadOverview();
      if (customerDetail?.customer.id === customer.id) {
        await openCustomerDetail(customer.id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update customer status.');
    }
  }

  async function markNotificationRead(id: string) {
    await fetch(`/api/admin/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
    });
    await loadOverview();
  }

  async function replySupportTicket(ticketId: string) {
    if (ticketReplyDraft.trim().length < 2) return;
    setTicketReplyBusy(true);
    try {
      const res = await fetch(`/api/admin/support/${encodeURIComponent(ticketId)}/reply`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ message: ticketReplyDraft.trim() }),
      });
      const json = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Could not send reply.');
        return;
      }
      setTicketReplyDraft('');
      notify('Reply sent to customer ticket.');
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not send reply.');
    } finally {
      setTicketReplyBusy(false);
    }
  }

  async function updateSupportTicketStatus(ticketId: string, status: SupportTicket['status']) {
    try {
      const res = await fetch(`/api/admin/support/${encodeURIComponent(ticketId)}/status`, {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status }),
      });
      const json = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Could not update ticket status.');
        return;
      }
      notify(`Ticket marked as ${status}.`);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update ticket status.');
    }
  }

  async function saveSettings(section: 'websiteSettings' | 'paymentSettings' | 'deliverySettings' | 'flashSale', payload: unknown) {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ [section]: payload }),
      });
      const json = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        notify(json.error || 'Could not save settings.');
        return;
      }
      await loadOverview();
      notify('Settings saved to database.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save settings.');
    }
  }

  async function exportCsv(type: 'products' | 'orders' | 'customers') {
    try {
      const res = await fetch(`/api/admin/export/${type}.csv`, {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!res.ok) {
        const json = await parseApiJson<{ error?: string }>(res).catch(() => ({} as { error?: string }));
        notify(json.error || `Could not export ${type} CSV.`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `oriflame-${type}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify(`Exported oriflame-${type}.csv.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed.');
    }
  }

  // =========================================================
  // LOADING / AUTH / FIRST-RUN SETUP / PASSWORD GATE SCREENS
  // =========================================================
  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#4A1525] text-[#FFF5F7]">
        <p className="font-serif tracking-[0.2em] text-lg uppercase">ORIFLAME Admin</p>
      </div>
    );
  }

  if (!authenticated || needsSetup) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#4A1525] px-4 py-10">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#DFB0A8]/40 p-8 shadow-2xl">
          <div className="text-center mb-7">
            <p className="font-serif text-3xl tracking-[0.2em] text-[#4A1525] uppercase">ORIFLAME</p>
            <p className="mt-1 text-xs tracking-[0.12em] text-[#B76E79] uppercase">
              {needsSetup ? 'First-Run Admin Setup' : 'Store Administration'}
            </p>
          </div>

          {needsSetup ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <p className="text-xs leading-relaxed text-[#8C5B69] bg-[#FFF5F7] p-3 border border-[#F0CFD8]">
                No administrator password is configured in environment variables yet. Claim your store owner account below to lock setup permanently.
              </p>
              <div>
                <label className="block text-xs uppercase tracking-[0.06em] text-[#8C5B69] mb-1">Admin Username</label>
                <input required value={loginUser} onChange={(e) => setLoginUser(e.target.value)} className="w-full border border-[#F0CFD8] bg-white px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.06em] text-[#8C5B69] mb-1">Private Owner Email</label>
                <input required type="email" value={setupEmail} onChange={(e) => setSetupEmail(e.target.value)} placeholder="owner@example.com" className="w-full border border-[#F0CFD8] bg-white px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.06em] text-[#8C5B69] mb-1">Choose Strong Password</label>
                <div className="relative">
                  <input
                    required
                    type={showPass ? 'text' : 'password'}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full border border-[#F0CFD8] bg-white px-3.5 py-2.5 pr-10 text-sm"
                  />
                  <button type="button" onClick={() => setShowPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer" aria-label="Toggle password visibility">
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {authError && <p className="text-xs text-[#B4234E]">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full bg-[#9E4A5C] py-3 text-xs font-medium uppercase tracking-[0.14em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer"
              >
                {authBusy ? 'Creating Admin...' : 'Claim Administrator Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.06em] text-[#8C5B69] mb-1">Username</label>
                <input required value={loginUser} onChange={(e) => setLoginUser(e.target.value)} placeholder={defaultUsername} className="w-full border border-[#F0CFD8] bg-white px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.06em] text-[#8C5B69] mb-1">Password</label>
                <div className="relative">
                  <input
                    required
                    type={showPass ? 'text' : 'password'}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    className="w-full border border-[#F0CFD8] bg-white px-3.5 py-2.5 pr-10 text-sm"
                  />
                  <button type="button" onClick={() => setShowPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer" aria-label="Toggle password visibility">
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-[#8C5B69]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                  Remember me
                </label>
                <button type="button" onClick={() => setShowForgotNote((v) => !v)} className="hover:underline cursor-pointer">
                  Forgot password?
                </button>
              </div>
              {showForgotNote && (
                <p className="text-xs bg-[#FFF5F7] border border-[#F0CFD8] p-3 text-[#6B3C49]">
                  To reset local administrator access, set <span className="font-mono">ADMIN_INITIAL_PASSWORD</span> in your private environment and restart the server, or remove the row from <span className="font-mono">admin_accounts</span> in <span className="font-mono">data/oriflame.sqlite</span> to run first-time setup again.
                </p>
              )}
              {authError && <p className="text-xs text-[#B4234E]">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full bg-[#9E4A5C] py-3 text-xs font-medium uppercase tracking-[0.14em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer"
              >
                {authBusy ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onExitToStore}
            className="mt-6 flex w-full items-center justify-center gap-1.5 text-xs text-[#8C5B69] hover:text-[#4A1525] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (mustChangePassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#4A1525] px-4">
        <form onSubmit={handleChangePassword} className="w-full max-w-md bg-white border border-[#DFB0A8]/60 rounded-xl p-8 space-y-4 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAE8EE] text-[#9E4A5C]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl text-[#4A1525]">Update Initial Password</h1>
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#B76E79]">First-Login Security Step</p>
            </div>
          </div>
          <p className="text-xs text-[#8C5B69]">For your security, please set a new strong password before accessing store records and customer orders.</p>
          <div className="relative">
            <input
              required
              type={showCurrPass ? 'text' : 'password'}
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
              placeholder="Current temporary password"
              className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#B76E79]"
            />
            <button type="button" onClick={() => setShowCurrPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer" aria-label="Toggle current password visibility">
              {showCurrPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="relative">
            <input
              required
              type={showNewPass ? 'text' : 'password'}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New password (min. 8 characters)"
              className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#B76E79]"
            />
            <button type="button" onClick={() => setShowNewPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer" aria-label="Toggle new password visibility">
              {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <input
            required
            type={showNewPass ? 'text' : 'password'}
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="Confirm new password"
            className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B76E79]"
          />
          {passMsg && <p className="text-xs text-[#B4234E]">{passMsg}</p>}
          <button type="submit" className="w-full rounded-lg bg-gradient-to-r from-[#9E4A5C] to-[#B76E79] py-3 text-xs font-medium uppercase tracking-[0.12em] text-white hover:opacity-95 cursor-pointer">
            Save New Password
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-center text-xs text-[#8C5B69] hover:text-[#4A1525] cursor-pointer pt-1"
          >
            Sign Out
          </button>
        </form>
      </div>
    );
  }

  const newTicketsCount = (data?.supportTickets || []).filter((t) => t.status === 'New').length;

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'orders', label: 'Orders & Tracking', icon: ShoppingCart, badge: data?.stats.pendingOrders || undefined },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'messages', label: 'Customer Messages', icon: HeadphonesIcon, badge: newTicketsCount || undefined },
    { id: 'inventory', label: 'Inventory', icon: Boxes, badge: data?.stats.lowStockProducts || undefined },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'banners', label: 'Banners & Flash', icon: Image },
    { id: 'payments', label: 'Payments & Delivery', icon: Settings },
    { id: 'settings', label: 'Website Settings', icon: Settings },
    { id: 'activity', label: 'Notifications', icon: Bell, badge: data?.stats.unreadNotifications || undefined },
    { id: 'password', label: 'Change Password', icon: Lock },
  ];

  const filteredProducts = (data?.products || []).filter(
    (p) =>
      p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(prodSearch.toLowerCase())
  );

  const filteredOrders = (data?.orders || []).filter((o) => {
    const matchesStatus = orderFilter === 'All' || o.orderStatus === orderFilter;
    const q = orderSearch.toLowerCase();
    const matchesQ =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      (o.trackingId || '').toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.mobile.includes(q);
    return matchesStatus && matchesQ;
  });

  const filteredCustomers = (data?.customers || []).filter((c) => {
    const isNew = Date.now() - new Date(c.createdAt).getTime() <= 7 * 24 * 60 * 60 * 1000;
    const matchesFilter =
      customerFilter === 'All' ||
      (customerFilter === 'Registered' && c.accountType === 'Registered') ||
      (customerFilter === 'Guest' && c.accountType === 'Guest') ||
      (customerFilter === 'Active' && c.status === 'Active') ||
      (customerFilter === 'Blocked' && c.status === 'Blocked') ||
      (customerFilter === 'New' && isNew);
    const q = customerSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.city || '').toLowerCase().includes(q);
    return matchesFilter && matchesQ;
  });

  const filteredTickets = (data?.supportTickets || []).filter((t) => {
    const matchesStatus = ticketStatusFilter === 'All' || t.status === ticketStatusFilter;
    const q = ticketSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      t.ticketNumber.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      (t.orderRef || '').toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const selectedTicket =
    (data?.supportTickets || []).find((t) => t.id === selectedTicketId) || null;

  return (
    <div className="min-h-screen flex bg-[#FFF5F7] text-[#4A1525]">
      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-[#4A1525] text-[#FFF5F7] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <div>
            <p className="font-serif text-xl tracking-[0.18em] uppercase">ORIFLAME</p>
            <p className="text-[10px] tracking-[0.12em] text-[#DFB0A8] uppercase mt-0.5">Admin Console</p>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs tracking-[0.06em] transition-colors cursor-pointer ${
                  active ? 'bg-[#FFF5F7] text-[#4A1525] font-medium' : 'text-[#FFF5F7]/80 hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge ? (
                  <span className={`px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${active ? 'bg-[#9E4A5C] text-white' : 'bg-[#DFB0A8] text-[#380D1B]'}`}>
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-1">
          <button
            type="button"
            onClick={onExitToStore}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#FFF5F7]/80 hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            View Live Storefront
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#FCE4EC] hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[#F0CFD8] bg-[#FFFFFF] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden cursor-pointer" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-serif text-xl text-[#4A1525] capitalize">
              {navItems.find((n) => n.id === tab)?.label || 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#8C5B69]">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? 'Mute new order chime' : 'Unmute new order chime'}
              aria-label={soundEnabled ? 'Mute new order chime' : 'Unmute new order chime'}
              className="p-1.5 border border-[#F0CFD8] bg-white hover:bg-[#FFF5F7] cursor-pointer text-[#4A1525]"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
            {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
              <button
                type="button"
                onClick={() => {
                  Notification.requestPermission().then((perm) => {
                    if (perm === 'granted') notify('Browser order alerts enabled.');
                  });
                }}
                className="hidden sm:inline-flex items-center gap-1 border border-[#9E4A5C] px-2.5 py-1 text-[11px] text-[#4A1525] hover:bg-[#FFF5F7] cursor-pointer whitespace-nowrap"
              >
                <Bell className="h-3 w-3" />
                Enable Alerts
              </button>
            )}
            <span className="hidden sm:inline">{data?.adminProfile.username}</span>
            <button type="button" onClick={() => loadOverview()} className="underline hover:text-[#4A1525] cursor-pointer">
              Refresh
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7 overflow-x-hidden">
          {liveOrderAlert && (
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-4 bg-[#4A1525] text-[#FFF5F7] border border-[#DFB0A8] px-5 py-3.5 shadow-md">
              <div className="flex items-start gap-3">
                <Bell className="h-5 w-5 text-[#DFB0A8] mt-0.5 shrink-0" />
                <div className="text-xs sm:text-sm">
                  <p className="font-serif text-base">
                    New Order Received · <span className="font-mono text-[#DFB0A8]">{liveOrderAlert.orderNumber}</span>
                  </p>
                  <p className="text-[#FFF5F7]/85 text-xs">
                    {liveOrderAlert.customerName} ({liveOrderAlert.city}) — {formatPKR(liveOrderAlert.totalAmount)} via {liveOrderAlert.paymentMethod}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(liveOrderAlert);
                      setTab('orders');
                      setLiveOrderAlert(null);
                    }}
                    className="bg-[#FAE8EE] px-3.5 py-1.5 text-xs font-medium text-[#4A1525] uppercase tracking-[0.06em] cursor-pointer"
                  >
                    View & Track Order
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveOrderAlert(null)}
                    aria-label="Dismiss new order alert"
                    className="p-1 text-[#FFF5F7]/70 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

          {toast && (
            <div className="fixed bottom-5 right-5 z-50 bg-[#1D7A5F] text-white px-4 py-2.5 text-xs shadow-lg">
              {toast}
            </div>
          )}

          {!data ? (
            <p className="text-sm text-[#8C5B69]">Loading real database metrics...</p>
          ) : tab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ['Total Revenue', formatPKR(data.stats.totalRevenue)],
                  ['Monthly Revenue', formatPKR(data.stats.monthlyRevenue)],
                  ['Total Orders', data.stats.totalOrders],
                  ['Pending Orders', data.stats.pendingOrders],
                  ['Pending Payments', data.stats.pendingPayments],
                  ['Active Products', data.stats.totalProducts],
                  ['Low / Out of Stock', `${data.stats.lowStockProducts} / ${data.stats.outOfStockProducts}`],
                  ['Customers', data.stats.totalCustomers],
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-[#FFFFFF] border border-[#F0CFD8] p-4">
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]">{label}</p>
                    <p className="mt-2 font-serif text-2xl tabular-nums text-[#4A1525]">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7">
                  <DailySalesChart data={data.stats.dailySales} />
                </div>
                <div className="lg:col-span-5">
                  <OrderStatusChart data={data.stats.statusBreakdown} />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5">
                  <h3 className="font-serif text-lg mb-4">Recent Orders</h3>
                  {data.orders.length === 0 ? (
                    <p className="text-sm text-[#8C5B69]">No orders yet. Customer orders will appear here immediately.</p>
                  ) : (
                    <div className="divide-y divide-[#F0CFD8]">
                      {data.orders.slice(0, 6).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => {
                            setSelectedOrder(o);
                            setTab('orders');
                          }}
                          className="w-full flex items-center justify-between py-2.5 text-left text-sm hover:bg-[#FFF5F7]/60 cursor-pointer"
                        >
                          <div>
                            <span className="font-mono font-medium text-[#4A1525]">{o.orderNumber}</span>
                            <span className="mx-2 text-[#8C5B69]">·</span>
                            <span>{o.customerName}</span>
                            <p className="text-xs text-[#8C5B69]">{o.city} · {o.paymentMethod}</p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-medium">{formatPKR(o.totalAmount)}</p>
                            <p className="text-xs text-[#8C5B69]">{o.orderStatus}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5">
                  <h3 className="font-serif text-lg mb-4">Best Selling Products</h3>
                  {data.stats.bestSellingProducts.length === 0 ? (
                    <p className="text-sm text-[#8C5B69]">Best seller rankings populate automatically from real orders.</p>
                  ) : (
                    <div className="divide-y divide-[#F0CFD8] text-sm">
                      {data.stats.bestSellingProducts.map((p) => (
                        <div key={p.productId} className="flex justify-between py-2.5">
                          <div>
                            <p className="font-medium">{p.name}</p>
                            <p className="text-xs font-mono text-[#8C5B69]">{p.sku} · {p.units} sold</p>
                          </div>
                          <span className="tabular-nums font-medium">{formatPKR(p.revenue)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : tab === 'products' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3 justify-between">
                <input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search product name or SKU..."
                  className="border border-[#F0CFD8] bg-white px-3.5 py-2 text-sm w-full sm:w-72"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={clearSampleProducts}
                    className="border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs text-[#B4234E] hover:bg-[#FCE4EC]/40 cursor-pointer"
                  >
                    Clear Sample Items
                  </button>
                  <button
                    type="button"
                    onClick={() => exportCsv('products')}
                    className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProd({
                        name: '',
                        sku: `ORI-${Math.floor(2000 + Math.random() * 7999)}`,
                        categoryId: data.categories[0]?.id || 'cat-skincare',
                        subcategory: '',
                        originalPrice: 2500,
                        discountedPrice: 2200,
                        stock: 15,
                        shortDescription: '',
                        description: '',
                        ingredients: '',
                        howToUse: '',
                        sizes: ['Standard'],
                        shades: [],
                        image: SAFE_FALLBACK_IMAGE,
                        gallery: [],
                        active: true,
                        featured: false,
                        bestSeller: false,
                        newArrival: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 bg-[#9E4A5C] px-4 py-2 text-xs uppercase tracking-[0.08em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Product
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto bg-[#FFFFFF] border border-[#F0CFD8]">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAE8EE] text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">SKU</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0CFD8]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FFF5F7]/50">
                        <td className="p-3 flex items-center gap-3 min-w-[220px]">
                          <img src={p.image || SAFE_FALLBACK_IMAGE} alt={p.name} loading="lazy" decoding="async" className="h-11 w-11 object-cover bg-[#FAE8EE] shrink-0" />
                          <div>
                            <p className="font-medium text-[#4A1525]">{p.name}</p>
                            <p className="text-[11px] text-[#8C5B69]">{p.isSample ? 'Sample · ' : ''}{p.subcategory}</p>
                          </div>
                        </td>
                        <td className="p-3 font-mono text-xs">{p.sku}</td>
                        <td className="p-3 tabular-nums">
                          <span>{formatPKR(p.discountedPrice || p.originalPrice)}</span>
                          {p.discountedPrice > 0 && p.discountedPrice < p.originalPrice && (
                            <span className="block text-[11px] text-[#8C5B69] line-through">{formatPKR(p.originalPrice)}</span>
                          )}
                        </td>
                        <td className="p-3 tabular-nums">{p.stock}</td>
                        <td className="p-3 text-xs">{p.active ? 'Published' : 'Hidden'}</td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <button type="button" onClick={() => setEditingProd(p)} className="p-1.5 text-[#4A1525] hover:bg-[#FAE8EE] cursor-pointer" aria-label={`Edit ${p.name}`}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => deleteProduct(p.id)} className="p-1.5 text-[#B4234E] hover:bg-[#FCE4EC] cursor-pointer" aria-label={`Delete ${p.name}`}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'categories' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
                <h2 className="font-serif text-xl">Categories ({data.categories.length})</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const res = await fetch('/api/admin/categories', {
                        method: 'POST',
                        credentials: 'include',
                        headers: authHeaders({ 'Content-Type': 'application/json' }),
                        body: JSON.stringify({ name: newCatName, description: newCatDesc }),
                      });
                      const json = await parseApiJson<{ error?: string }>(res);
                      if (!res.ok) {
                        notify(json.error || 'Could not add category.');
                        return;
                      }
                      setNewCatName('');
                      setNewCatDesc('');
                      await loadOverview();
                      notify('Category added.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Could not add category.');
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input required value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name" className="flex-1 border border-[#F0CFD8] bg-white px-3 py-2 text-sm" />
                  <input value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} placeholder="Description" className="flex-1 border border-[#F0CFD8] bg-white px-3 py-2 text-sm" />
                  <button type="submit" className="bg-[#9E4A5C] px-4 py-2 text-xs text-white uppercase cursor-pointer">Add</button>
                </form>
                <ul className="divide-y divide-[#F0CFD8] text-sm">
                  {data.categories.map((c) => (
                    <li key={c.id} className="flex items-center justify-between py-2.5 gap-2">
                      <div>
                        <p className="font-medium">{c.name}</p>
                        <p className="text-xs text-[#8C5B69]">{c.active ? 'Visible' : 'Hidden'} · Order {c.sortOrder}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await fetch(`/api/admin/categories/${c.id}`, {
                                method: 'PUT',
                                credentials: 'include',
                                headers: authHeaders({ 'Content-Type': 'application/json' }),
                                body: JSON.stringify({ active: !c.active }),
                              });
                              if (!res.ok) {
                                const json = await parseApiJson<{ error?: string }>(res);
                                notify(json.error || 'Could not update category.');
                                return;
                              }
                              await loadOverview();
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Could not update category.');
                            }
                          }}
                          className="text-xs border border-[#F0CFD8] px-2.5 py-1 hover:bg-[#FAE8EE] cursor-pointer"
                        >
                          {c.active ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await fetch(`/api/admin/categories/${c.id}`, {
                                method: 'DELETE',
                                credentials: 'include',
                                headers: authHeaders(),
                              });
                              if (!res.ok) {
                                const json = await parseApiJson<{ error?: string }>(res);
                                notify(json.error || 'Could not delete category.');
                                return;
                              }
                              await loadOverview();
                              notify('Category deleted.');
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Could not delete category.');
                            }
                          }}
                          className="text-xs text-[#B4234E] px-2 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
                <h2 className="font-serif text-xl">Subcategories ({data.subcategories.length})</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const res = await fetch('/api/admin/subcategories', {
                        method: 'POST',
                        credentials: 'include',
                        headers: authHeaders({ 'Content-Type': 'application/json' }),
                        body: JSON.stringify({ categoryId: newSubCatId, name: newSubName }),
                      });
                      const json = await parseApiJson<{ error?: string }>(res);
                      if (!res.ok) {
                        notify(json.error || 'Could not add subcategory.');
                        return;
                      }
                      setNewSubName('');
                      await loadOverview();
                      notify('Subcategory added.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Could not add subcategory.');
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <select value={newSubCatId} onChange={(e) => setNewSubCatId(e.target.value)} className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm">
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input required value={newSubName} onChange={(e) => setNewSubName(e.target.value)} placeholder="Subcategory name" className="flex-1 border border-[#F0CFD8] bg-white px-3 py-2 text-sm" />
                  <button type="submit" className="bg-[#9E4A5C] px-4 py-2 text-xs text-white uppercase cursor-pointer">Add</button>
                </form>
                <ul className="max-h-96 overflow-y-auto divide-y divide-[#F0CFD8] text-sm">
                  {data.subcategories.map((s) => (
                    <li key={s.id} className="flex items-center justify-between py-2">
                      <span>
                        {s.name}{' '}
                        <span className="text-xs text-[#8C5B69]">
                          ({data.categories.find((c) => c.id === s.categoryId)?.name})
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await fetch(`/api/admin/subcategories/${s.id}`, {
                              method: 'DELETE',
                              credentials: 'include',
                              headers: authHeaders(),
                            });
                            if (!res.ok) {
                              const json = await parseApiJson<{ error?: string }>(res);
                              notify(json.error || 'Could not remove subcategory.');
                              return;
                            }
                            await loadOverview();
                            notify('Subcategory removed.');
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Could not remove subcategory.');
                          }
                        }}
                        className="text-xs text-[#B4234E] cursor-pointer"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : tab === 'orders' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Order #, name, or phone..."
                    className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm w-60"
                  />
                  <select value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)} className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm">
                    <option value="All">All Statuses</option>
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => exportCsv('orders')}
                  className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Orders CSV
                </button>
              </div>

              <div className="overflow-x-auto bg-[#FFFFFF] border border-[#F0CFD8]">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAE8EE] text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Tracking #</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Items</th>
                      <th className="p-3">Total</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0CFD8]">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-[#8C5B69]">No orders found.</td>
                      </tr>
                    ) : (
                      filteredOrders.map((o) => (
                        <tr
                          key={o.id}
                          onClick={() => setSelectedOrder(o)}
                          className={`cursor-pointer hover:bg-[#FFF5F7] transition-colors ${selectedOrder?.id === o.id ? 'bg-[#FFF5F7]' : ''}`}
                        >
                          <td className="p-3 font-mono text-xs font-semibold text-[#4A1525] whitespace-nowrap">
                            {o.orderNumber}
                            <span className="block text-[10px] font-sans font-normal text-[#8C5B69]">
                              {new Date(o.createdAt).toLocaleDateString('en-PK')}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[11px] text-[#9E4A5C] max-w-[190px] truncate" title={o.trackingId || o.orderNumber}>
                            {o.trackingId || o.orderNumber}
                          </td>
                          <td className="p-3">
                            <p className="font-medium text-[#4A1525]">{o.customerName}</p>
                            <p className="text-xs text-[#8C5B69]">{o.mobile} · {o.city}</p>
                          </td>
                          <td className="p-3 text-xs tabular-nums whitespace-nowrap">
                            {o.items.reduce((s, it) => s + it.quantity, 0)} item(s)
                          </td>
                          <td className="p-3 tabular-nums font-semibold whitespace-nowrap">
                            {formatPKR(o.totalAmount)}
                          </td>
                          <td className="p-3 text-xs whitespace-nowrap">{o.paymentMethod} · {o.paymentStatus}</td>
                          <td className="p-3">
                            <span className="inline-block rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-xs font-medium text-[#9E4A5C] whitespace-nowrap">
                              {o.orderStatus}
                            </span>
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <span className="text-xs font-medium text-[#4A1525] underline">
                              View Details
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'customers' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search name, email, phone, or city..."
                    className="border border-[#F0CFD8] bg-white px-3.5 py-2 text-sm w-64"
                  />
                  {(['All', 'Registered', 'Guest', 'Active', 'Blocked', 'New'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCustomerFilter(f)}
                      className={`px-3 py-1.5 text-xs border cursor-pointer ${
                        customerFilter === f
                          ? 'bg-[#9E4A5C] border-[#9E4A5C] text-white'
                          : 'bg-white border-[#F0CFD8] text-[#4A1525] hover:bg-[#FAE8EE]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => exportCsv('customers')}
                  className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Customers CSV
                </button>
              </div>

              <div className="overflow-x-auto bg-[#FFFFFF] border border-[#F0CFD8]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FAE8EE] text-[11px] uppercase tracking-[0.06em] text-[#8C5B69]">
                    <tr>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Contact</th>
                      <th className="p-3">City / Address</th>
                      <th className="p-3">Logins</th>
                      <th className="p-3">Orders / Spend</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0CFD8]">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-[#8C5B69]">No customers match your filter.</td>
                      </tr>
                    ) : (
                      filteredCustomers.map((c) => (
                        <tr key={c.id} className="hover:bg-[#FFF5F7]/60">
                          <td className="p-3 min-w-[160px]">
                            <p className="font-medium text-[#4A1525] text-sm">{c.name}</p>
                            <p className="text-[10px] text-[#8C5B69] font-mono">{c.id.slice(0, 14)}</p>
                            <p className="text-[10px] text-[#8C5B69]">Joined {new Date(c.createdAt).toLocaleDateString()}</p>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 text-[10px] font-medium ${c.accountType === 'Registered' ? 'bg-[#FAE8EE] text-[#9E4A5C]' : 'bg-[#F5F5F5] text-[#666]'}`}>
                              {c.accountType}
                            </span>
                          </td>
                          <td className="p-3">
                            <p>{c.email || '—'}</p>
                            <p className="font-mono text-[#8C5B69]">{c.phone || '—'}</p>
                          </td>
                          <td className="p-3 max-w-[180px]">
                            <p className="font-medium">{c.city || c.addresses?.[0]?.city || '—'}</p>
                            <p className="truncate text-[10px] text-[#8C5B69]">{c.addresses?.[0]?.address || ''}</p>
                          </td>
                          <td className="p-3 tabular-nums">
                            <p>{c.accountType === 'Registered' ? `${c.loginCount}×` : '—'}</p>
                            {c.lastLoginAt && <p className="text-[10px] text-[#8C5B69]">{new Date(c.lastLoginAt).toLocaleDateString()}</p>}
                          </td>
                          <td className="p-3 tabular-nums">
                            <p className="font-medium">{c.totalOrders} orders</p>
                            <p className="text-[#8C5B69]">{formatPKR(c.totalSpending)}</p>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 text-[10px] font-medium ${c.status === 'Blocked' ? 'bg-[#FCE4EC] text-[#B4234E]' : 'bg-[#E6F4EF] text-[#1D7A5F]'}`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => openCustomerDetail(c.id)}
                              className="border border-[#F0CFD8] px-2.5 py-1 text-[11px] hover:bg-[#FAE8EE] cursor-pointer"
                            >
                              Details
                            </button>
                            {c.accountType === 'Registered' && (
                              <button
                                type="button"
                                onClick={() => toggleCustomerStatus(c)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border cursor-pointer ${
                                  c.status === 'Blocked'
                                    ? 'border-[#1D7A5F] text-[#1D7A5F] hover:bg-[#E6F4EF]'
                                    : 'border-[#B4234E]/40 text-[#B4234E] hover:bg-[#FCE4EC]'
                                }`}
                              >
                                {c.status === 'Blocked' ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
                                {c.status === 'Blocked' ? 'Unblock' : 'Block'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-[#8C5B69]">
                Customer passwords, hashes, and login tokens are never displayed or returned by the admin API.
              </p>
            </div>
          ) : tab === 'messages' ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2 justify-between">
                <div className="flex flex-wrap gap-2">
                  <input
                    value={ticketSearch}
                    onChange={(e) => setTicketSearch(e.target.value)}
                    placeholder="Search ticket #, customer, or subject..."
                    className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm w-64"
                  />
                  <select value={ticketStatusFilter} onChange={(e) => setTicketStatusFilter(e.target.value)} className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm">
                    {['All', 'New', 'Read', 'Replied', 'Resolved', 'Archived'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-[#8C5B69]">{filteredTickets.length} support tickets</p>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-5 bg-[#FFFFFF] border border-[#F0CFD8] divide-y divide-[#F0CFD8] max-h-[600px] overflow-y-auto">
                  {filteredTickets.length === 0 ? (
                    <p className="p-6 text-sm text-center text-[#8C5B69]">No support tickets yet.</p>
                  ) : (
                    filteredTickets.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`w-full text-left p-4 hover:bg-[#FFF5F7] cursor-pointer ${selectedTicketId === t.id ? 'bg-[#FFF5F7]' : ''}`}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-mono text-xs text-[#9E4A5C] font-semibold">{t.ticketNumber}</span>
                          <span className={`px-2 py-0.5 text-[10px] font-medium ${t.status === 'New' ? 'bg-[#FCE4EC] text-[#B4234E]' : t.status === 'Resolved' ? 'bg-[#E6F4EF] text-[#1D7A5F]' : 'bg-[#FAE8EE] text-[#4A1525]'}`}>
                            {t.status}
                          </span>
                        </div>
                        <p className="font-medium text-sm text-[#4A1525] mt-1">{t.subject}</p>
                        <p className="text-xs text-[#8C5B69] mt-0.5">{t.name} · {t.phone || t.email}</p>
                      </button>
                    ))
                  )}
                </div>

                <div className="xl:col-span-7 bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
                  {!selectedTicket ? (
                    <p className="text-sm text-[#8C5B69] py-12 text-center">Select a customer support ticket to view conversation and reply.</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap justify-between items-start gap-3 border-b border-[#F0CFD8] pb-3">
                        <div>
                          <p className="font-mono text-xs text-[#9E4A5C]">{selectedTicket.ticketNumber} {selectedTicket.orderRef ? `· Order ${selectedTicket.orderRef}` : ''}</p>
                          <h3 className="font-serif text-xl text-[#4A1525]">{selectedTicket.subject}</h3>
                          <p className="text-xs text-[#8C5B69]">{selectedTicket.name} · {selectedTicket.email} {selectedTicket.phone ? `· ${selectedTicket.phone}` : ''}</p>
                        </div>
                        <select
                          value={selectedTicket.status}
                          onChange={(e) => updateSupportTicketStatus(selectedTicket.id, e.target.value as SupportTicket['status'])}
                          className="border border-[#F0CFD8] bg-white px-2.5 py-1.5 text-xs"
                        >
                          {['New', 'Read', 'Replied', 'Resolved', 'Archived'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                        {selectedTicket.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`p-3 text-xs border ${
                              m.senderRole === 'admin'
                                ? 'bg-[#FAE8EE]/70 border-[#DFB0A8] ml-6'
                                : 'bg-[#FFF5F7] border-[#F0CFD8] mr-6'
                            }`}
                          >
                            <div className="flex justify-between text-[10px] text-[#8C5B69] mb-1">
                              <strong className="text-[#4A1525]">{m.senderName} ({m.senderRole === 'admin' ? 'Support' : 'Customer'})</strong>
                              <span>{new Date(m.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="whitespace-pre-wrap text-[#4A1525]">{m.body}</p>
                          </div>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          replySupportTicket(selectedTicket.id);
                        }}
                        className="space-y-2 pt-2 border-t border-[#F0CFD8]"
                      >
                        <textarea
                          rows={3}
                          value={ticketReplyDraft}
                          onChange={(e) => setTicketReplyDraft(e.target.value)}
                          placeholder="Write your reply to the customer..."
                          className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-sm"
                        />
                        <button
                          type="submit"
                          disabled={ticketReplyBusy || ticketReplyDraft.trim().length < 2}
                          className="inline-flex items-center gap-2 bg-[#9E4A5C] px-5 py-2 text-xs uppercase tracking-[0.08em] text-white hover:bg-[#4A1525] cursor-pointer disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {ticketReplyBusy ? 'Sending...' : 'Send Reply'}
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5">
                  <h2 className="font-serif text-lg mb-3">Legacy Contact Enquiries ({data.contactMessages.length})</h2>
                  {data.contactMessages.length === 0 ? (
                    <p className="text-xs text-[#8C5B69]">No legacy messages.</p>
                  ) : (
                    <ul className="divide-y divide-[#F0CFD8] text-xs">
                      {data.contactMessages.map((m) => (
                        <li key={m.id} className="py-2.5">
                          <div className="flex justify-between text-[#8C5B69]">
                            <strong className="text-[#4A1525]">{m.name}</strong>
                            <span>{m.status}</span>
                          </div>
                          <p className="mt-1">{m.message}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5">
                  <h2 className="font-serif text-lg mb-3">Newsletter Subscribers ({data.newsletterSubscribers.length})</h2>
                  <p className="text-xs text-[#8C5B69]">
                    {data.newsletterSubscribers.map((s) => s.email).join(', ') || 'No subscribers yet.'}
                  </p>
                </div>
              </div>
            </div>
          ) : tab === 'inventory' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5">
                <h2 className="font-serif text-xl mb-4">Low & Out of Stock Alerts</h2>
                <ul className="divide-y divide-[#F0CFD8] text-sm">
                  {data.products
                    .filter((p) => p.stock <= 5)
                    .map((p) => (
                      <li key={p.id} className="py-2.5 flex justify-between">
                        <span>{p.name} <span className="font-mono text-xs text-[#8C5B69]">({p.sku})</span></span>
                        <span className="font-semibold text-[#B4234E] tabular-nums">{p.stock} left</span>
                      </li>
                    ))}
                  {data.products.filter((p) => p.stock <= 5).length === 0 && (
                    <p className="text-sm text-[#1D7A5F]">All products are well stocked above 5 units.</p>
                  )}
                </ul>
              </div>
              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5">
                <h2 className="font-serif text-xl mb-4">Recent Stock Movements</h2>
                {data.inventoryTransactions.length === 0 ? (
                  <p className="text-sm text-[#8C5B69]">No inventory adjustments recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-[#F0CFD8] text-xs">
                    {data.inventoryTransactions.slice(0, 20).map((t) => (
                      <li key={t.id} className="py-2 flex justify-between gap-2">
                        <span>{t.productName} · {t.reason}</span>
                        <span className={`font-mono font-semibold ${t.change < 0 ? 'text-[#B4234E]' : 'text-[#1D7A5F]'}`}>
                          {t.change > 0 ? `+${t.change}` : t.change}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : tab === 'coupons' ? (
            <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-5 max-w-3xl">
              <h2 className="font-serif text-xl">Coupons & Discount Codes</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await fetch('/api/admin/coupons', {
                      method: 'POST',
                      credentials: 'include',
                      headers: authHeaders({ 'Content-Type': 'application/json' }),
                      body: JSON.stringify({
                        code: newCouponCode,
                        type: newCouponType,
                        value: newCouponValue,
                        minOrderAmount: newCouponMin,
                      }),
                    });
                    const json = await parseApiJson<{ error?: string }>(res);
                    if (!res.ok) {
                      notify(json.error || 'Could not create coupon.');
                      return;
                    }
                    setNewCouponCode('');
                    await loadOverview();
                    notify('Coupon created.');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Could not create coupon.');
                  }
                }}
                className="grid grid-cols-2 sm:grid-cols-5 gap-2"
              >
                <input required value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value)} placeholder="CODE" className="border border-[#F0CFD8] bg-white px-3 py-2 text-xs uppercase" />
                <select value={newCouponType} onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'fixed')} className="border border-[#F0CFD8] bg-white px-3 py-2 text-xs">
                  <option value="percentage">% Off</option>
                  <option value="fixed">PKR Off</option>
                </select>
                <input type="number" min={1} value={newCouponValue} onChange={(e) => setNewCouponValue(Number(e.target.value))} placeholder="Value" className="border border-[#F0CFD8] bg-white px-3 py-2 text-xs" />
                <input type="number" min={0} value={newCouponMin} onChange={(e) => setNewCouponMin(Number(e.target.value))} placeholder="Min PKR" className="border border-[#F0CFD8] bg-white px-3 py-2 text-xs" />
                <button type="submit" className="bg-[#9E4A5C] px-4 py-2 text-xs text-white uppercase cursor-pointer">Create</button>
              </form>
              <ul className="divide-y divide-[#F0CFD8] text-sm">
                {data.coupons.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-3 gap-3">
                    <div>
                      <p className="font-mono font-semibold text-[#4A1525]">{c.code}</p>
                      <p className="text-xs text-[#8C5B69]">
                        {c.type === 'percentage' ? `${c.value}% off` : formatPKR(c.value) + ' off'} · Min {formatPKR(c.minOrderAmount)} · Used {c.usedCount}/{c.usageLimit}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/coupons/${c.id}`, {
                            method: 'PUT',
                            credentials: 'include',
                            headers: authHeaders({ 'Content-Type': 'application/json' }),
                            body: JSON.stringify({ active: !c.active }),
                          });
                          await loadOverview();
                        }}
                        className="border border-[#F0CFD8] px-3 py-1 text-xs cursor-pointer"
                      >
                        {c.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/coupons/${c.id}`, {
                            method: 'DELETE',
                            credentials: 'include',
                            headers: authHeaders(),
                          });
                          await loadOverview();
                        }}
                        className="text-xs text-[#B4234E] px-2 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : tab === 'reviews' ? (
            <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
              <h2 className="font-serif text-xl">Customer Review Moderation</h2>
              {data.reviews.length === 0 ? (
                <p className="text-sm text-[#8C5B69]">No customer reviews submitted yet.</p>
              ) : (
                <ul className="divide-y divide-[#F0CFD8] text-sm">
                  {data.reviews.map((r) => (
                    <li key={r.id} className="py-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="font-medium">{r.authorName} · {r.rating}/5</span>
                        <span className="text-xs text-[#8C5B69]">{r.status}</span>
                      </div>
                      <p className="text-xs text-[#6B3C49]">{r.comment}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/reviews/${r.id}`, {
                              method: 'PUT',
                              credentials: 'include',
                              headers: authHeaders({ 'Content-Type': 'application/json' }),
                              body: JSON.stringify({ status: 'Approved' }),
                            });
                            await loadOverview();
                          }}
                          className="bg-[#1D7A5F] text-white px-3 py-1 text-xs cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/reviews/${r.id}`, {
                              method: 'PUT',
                              credentials: 'include',
                              headers: authHeaders({ 'Content-Type': 'application/json' }),
                              body: JSON.stringify({ status: 'Rejected' }),
                            });
                            await loadOverview();
                          }}
                          className="border border-[#F0CFD8] px-3 py-1 text-xs cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/reviews/${r.id}`, {
                              method: 'DELETE',
                              credentials: 'include',
                              headers: authHeaders(),
                            });
                            await loadOverview();
                          }}
                          className="text-xs text-[#B4234E] px-2 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : tab === 'banners' ? (
            <div className="space-y-6">
              {flashDraft && (
                <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-3">
                  <h2 className="font-serif text-xl">Flash Sale Countdown</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input value={flashDraft.title} onChange={(e) => setFlashDraft({ ...flashDraft, title: e.target.value })} className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm" placeholder="Title" />
                    <input value={flashDraft.subtitle} onChange={(e) => setFlashDraft({ ...flashDraft, subtitle: e.target.value })} className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm" placeholder="Subtitle" />
                    <input type="datetime-local" value={flashDraft.endsAt.slice(0, 16)} onChange={(e) => setFlashDraft({ ...flashDraft, endsAt: new Date(e.target.value).toISOString() })} className="border border-[#F0CFD8] bg-white px-3 py-2 text-sm" />
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={flashDraft.active} onChange={(e) => setFlashDraft({ ...flashDraft, active: e.target.checked })} />
                      Show Flash Sale Section
                    </label>
                  </div>
                  <button type="button" onClick={() => saveSettings('flashSale', flashDraft)} className="bg-[#9E4A5C] px-5 py-2 text-xs text-white uppercase cursor-pointer">Save Flash Sale</button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {data.banners.map((b) => (
                  <BannerEditor
                    key={b.id}
                    banner={b}
                    onUpload={(file, cb) => handleUploadImageFile(file, cb)}
                    onSave={async (updated) => {
                      try {
                        const res = await fetch(`/api/admin/banners/${b.id}`, {
                          method: 'PUT',
                          credentials: 'include',
                          headers: authHeaders({ 'Content-Type': 'application/json' }),
                          body: JSON.stringify(updated),
                        });
                        if (!res.ok) {
                          const json = await parseApiJson<{ error?: string }>(res);
                          notify(json.error || 'Could not save banner.');
                          return;
                        }
                        await loadOverview();
                        notify('Banner saved.');
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Could not save banner.');
                      }
                    }}
                  />
                ))}
              </div>
            </div>
          ) : tab === 'payments' && payDraft && delDraft ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
                <h2 className="font-serif text-xl">Payment Methods</h2>
                {(['COD', 'Easypaisa', 'JazzCash', 'Bank Transfer'] as PaymentMethod[]).map((m) => (
                  <div key={m} className="border border-[#F0CFD8] p-3.5 space-y-2 bg-[#FFF5F7]/40">
                    <div className="flex items-center justify-between">
                      <strong className="text-sm">{m}</strong>
                      <label className="text-xs inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={payDraft[m].enabled}
                          onChange={(e) => setPayDraft({ ...payDraft, [m]: { ...payDraft[m], enabled: e.target.checked } })}
                        />
                        Enabled
                      </label>
                    </div>
                    {m !== 'COD' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={payDraft[m].accountName}
                          onChange={(e) => setPayDraft({ ...payDraft, [m]: { ...payDraft[m], accountName: e.target.value } })}
                          placeholder="Account Title"
                          className="border border-[#F0CFD8] bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          value={payDraft[m].accountNumber}
                          onChange={(e) => setPayDraft({ ...payDraft, [m]: { ...payDraft[m], accountNumber: e.target.value } })}
                          placeholder="Account Number"
                          className="border border-[#F0CFD8] bg-white px-2.5 py-1.5 text-xs font-mono"
                        />
                      </div>
                    )}
                    <textarea
                      rows={2}
                      value={payDraft[m].instructions}
                      onChange={(e) => setPayDraft({ ...payDraft, [m]: { ...payDraft[m], instructions: e.target.value } })}
                      className="w-full border border-[#F0CFD8] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
                <button type="button" onClick={() => saveSettings('paymentSettings', payDraft)} className="bg-[#9E4A5C] px-5 py-2.5 text-xs uppercase text-white cursor-pointer">
                  Save Payment Settings
                </button>
              </div>

              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
                <h2 className="font-serif text-xl">Delivery Charges & Policy</h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <label className="block text-xs uppercase text-[#8C5B69] mb-1">Standard Delivery Fee (PKR)</label>
                    <input type="number" value={delDraft.standardFee} onChange={(e) => setDelDraft({ ...delDraft, standardFee: Number(e.target.value) })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-[#8C5B69] mb-1">Free Shipping Minimum (PKR)</label>
                    <input type="number" value={delDraft.freeShippingMin} onChange={(e) => setDelDraft({ ...delDraft, freeShippingMin: Number(e.target.value) })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-[#8C5B69] mb-1">Estimated Delivery Timeline</label>
                    <input value={delDraft.estimatedDays} onChange={(e) => setDelDraft({ ...delDraft, estimatedDays: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-[#8C5B69] mb-1">Return Policy Note</label>
                    <textarea rows={3} value={delDraft.returnPolicyNote} onChange={(e) => setDelDraft({ ...delDraft, returnPolicyNote: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                  </div>
                </div>
                <button type="button" onClick={() => saveSettings('deliverySettings', delDraft)} className="bg-[#9E4A5C] px-5 py-2.5 text-xs uppercase text-white cursor-pointer">
                  Save Delivery Settings
                </button>
              </div>
            </div>
          ) : tab === 'settings' && webDraft ? (
            <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-6 space-y-4 max-w-4xl">
              <h2 className="font-serif text-xl">Website Branding, Contact & Policies</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">Website Name</label>
                  <input value={webDraft.brandName} onChange={(e) => setWebDraft({ ...webDraft, brandName: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">Support Phone Number</label>
                  <input value={webDraft.phoneNumber} onChange={(e) => setWebDraft({ ...webDraft, phoneNumber: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">WhatsApp Order & Support Number</label>
                  <input
                    value={webDraft.whatsappNumber || '923068439298'}
                    onChange={(e) => setWebDraft({ ...webDraft, whatsappNumber: e.target.value })}
                    placeholder="923068439298"
                    className="w-full border border-[#F0CFD8] bg-white px-3 py-2 font-mono"
                  />
                  <p className="mt-1 text-[11px] text-[#8C5B69]">
                    Enter Pakistani local (03068439298) or international (923068439298) format.
                  </p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">Announcement Bar Text</label>
                  <input value={webDraft.announcementText} onChange={(e) => setWebDraft({ ...webDraft, announcementText: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">Business Email</label>
                  <input value={webDraft.businessEmail} onChange={(e) => setWebDraft({ ...webDraft, businessEmail: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">Business Address</label>
                  <input value={webDraft.businessAddress} onChange={(e) => setWebDraft({ ...webDraft, businessAddress: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">About Us Content</label>
                  <textarea rows={3} value={webDraft.aboutContent} onChange={(e) => setWebDraft({ ...webDraft, aboutContent: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">Privacy Policy</label>
                  <textarea rows={2} value={webDraft.privacyPolicy} onChange={(e) => setWebDraft({ ...webDraft, privacyPolicy: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs uppercase text-[#8C5B69] mb-1">Return Policy</label>
                  <textarea rows={2} value={webDraft.returnPolicy} onChange={(e) => setWebDraft({ ...webDraft, returnPolicy: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-2" />
                </div>
              </div>
              <button type="button" onClick={() => saveSettings('websiteSettings', webDraft)} className="bg-[#9E4A5C] px-6 py-2.5 text-xs uppercase tracking-[0.1em] text-white cursor-pointer">
                Save Website Settings
              </button>
            </div>
          ) : tab === 'activity' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="font-serif text-xl">Notifications</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/admin/notifications/read-all', {
                        method: 'POST',
                        credentials: 'include',
                        headers: authHeaders(),
                      });
                      await loadOverview();
                    }}
                    className="text-xs underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <ul className="divide-y divide-[#F0CFD8] text-sm">
                  {data.notifications.length === 0 ? (
                    <p className="text-[#8C5B69]">No notifications yet.</p>
                  ) : (
                    data.notifications.map((n) => (
                      <li key={n.id} className={`py-3 flex items-start justify-between gap-3 ${n.read ? 'opacity-65' : ''}`}>
                        <div>
                          <p className="font-medium text-[#4A1525]">{n.title}</p>
                          <p className="text-xs text-[#8C5B69]">{n.body}</p>
                          <p className="text-[10px] text-[#8C5B69] mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {n.entityType === 'order' && n.entityId && (
                            <button
                              type="button"
                              onClick={() => {
                                const found = data.orders.find((o) => o.id === n.entityId);
                                if (found) setSelectedOrder(found);
                                setTab('orders');
                              }}
                              className="text-[11px] text-[#9E4A5C] underline cursor-pointer"
                            >
                              Open Order
                            </button>
                          )}
                          {n.entityType === 'customer' && n.entityId && (
                            <button
                              type="button"
                              onClick={() => {
                                setTab('customers');
                                openCustomerDetail(n.entityId!);
                              }}
                              className="text-[11px] text-[#9E4A5C] underline cursor-pointer"
                            >
                              View Customer
                            </button>
                          )}
                          {n.entityType === 'support' && n.entityId && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTicketId(n.entityId!);
                                setTab('messages');
                              }}
                              className="text-[11px] text-[#9E4A5C] underline cursor-pointer"
                            >
                              Open Ticket
                            </button>
                          )}
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(n.id)}
                              className="text-[10px] border border-[#F0CFD8] px-2 py-0.5 hover:bg-[#FAE8EE] cursor-pointer"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </div>
              <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-5 space-y-4">
                <h2 className="font-serif text-xl">Admin Activity Logs</h2>
                <ul className="divide-y divide-[#F0CFD8] text-xs">
                  {data.activityLogs.map((l) => (
                    <li key={l.id} className="py-2 flex justify-between gap-2">
                      <span><strong>{l.action}:</strong> {l.detail}</span>
                      <span className="text-[#8C5B69] shrink-0">{new Date(l.createdAt).toLocaleDateString()}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : tab === 'password' ? (
            <form onSubmit={handleChangePassword} className="bg-white border border-[#F0CFD8] rounded-xl p-6 max-w-md space-y-4 shadow-xs">
              <h2 className="font-serif text-xl text-[#4A1525]">Change Administrator Password</h2>
              <div className="relative">
                <input
                  required
                  type={showCurrPass ? 'text' : 'password'}
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  placeholder="Current password"
                  className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#B76E79]"
                />
                <button type="button" onClick={() => setShowCurrPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer" aria-label="Toggle current password visibility">
                  {showCurrPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="relative">
                <input
                  required
                  type={showNewPass ? 'text' : 'password'}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="New password (min. 8 characters)"
                  className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#B76E79]"
                />
                <button type="button" onClick={() => setShowNewPass((s) => !s)} className="absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer" aria-label="Toggle new password visibility">
                  {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <input
                required
                type={showNewPass ? 'text' : 'password'}
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B76E79]"
              />
              {passMsg && <p className="text-xs text-[#1D7A5F]">{passMsg}</p>}
              <button type="submit" className="rounded-lg bg-gradient-to-r from-[#9E4A5C] to-[#B76E79] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-white cursor-pointer">
                Update Password
              </button>
            </form>
          ) : null}
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {editingProd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#380D1B]/65 p-4 backdrop-blur-[2px]">
          <form onSubmit={saveProduct} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-[#F0CFD8] rounded-xl p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#F0CFD8] pb-3">
              <h2 className="font-serif text-xl text-[#4A1525]">{editingProd.id ? 'Edit Product' : 'Add New Product'}</h2>
              <button type="button" onClick={() => setEditingProd(null)} className="text-[#8C5B69] hover:text-[#4A1525] cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input required value={editingProd.name || ''} onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })} placeholder="Product name" className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-2" />
              <input required value={editingProd.sku || ''} onChange={(e) => setEditingProd({ ...editingProd, sku: e.target.value })} placeholder="SKU code" className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-2 font-mono uppercase" />
              <select value={editingProd.categoryId || ''} onChange={(e) => setEditingProd({ ...editingProd, categoryId: e.target.value })} className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-2">
                {data?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input value={editingProd.subcategory || ''} onChange={(e) => setEditingProd({ ...editingProd, subcategory: e.target.value })} placeholder="Subcategory" className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-2" />
              <input required type="number" min={0} value={editingProd.originalPrice ?? 0} onChange={(e) => setEditingProd({ ...editingProd, originalPrice: Number(e.target.value) })} placeholder="Original Price (PKR)" className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-2" />
              <input type="number" min={0} value={editingProd.discountedPrice ?? 0} onChange={(e) => setEditingProd({ ...editingProd, discountedPrice: Number(e.target.value) })} placeholder="Discounted Price (PKR)" className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-2" />
              <input type="number" min={0} value={editingProd.stock ?? 0} onChange={(e) => setEditingProd({ ...editingProd, stock: Number(e.target.value) })} placeholder="Stock Quantity" className="rounded-lg border border-[#F0CFD8] bg-white px-3 py-2" />
              <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#B76E79] bg-[#FFF5F7] px-3 py-2 text-xs text-[#9E4A5C] hover:bg-[#FAE8EE] cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>{uploadBusy ? 'Uploading...' : 'Upload Product Photos (Multiple)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleUploadMultipleProductImages(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>
            {(() => {
              const allImgs = Array.from(
                new Set([
                  ...(editingProd.image ? [editingProd.image] : []),
                  ...(Array.isArray(editingProd.gallery) ? editingProd.gallery : []),
                ])
              ).filter(Boolean);
              if (allImgs.length === 0) return null;
              return (
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.06em] text-[#8C5B69]">
                    Product Gallery ({allImgs.length} image{allImgs.length > 1 ? 's' : ''})
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {allImgs.map((imgUrl, idx) => {
                      const isPrimary = editingProd.image === imgUrl || (idx === 0 && !editingProd.image);
                      return (
                        <div key={`${imgUrl}-${idx}`} className={`relative w-24 rounded-lg border overflow-hidden ${isPrimary ? 'border-[#9E4A5C] ring-2 ring-[#B76E79]/30' : 'border-[#F0CFD8]'}`}>
                          <img src={imgUrl} alt={`Product ${idx + 1}`} className="h-20 w-full object-cover bg-[#FAE8EE]" />
                          <div className="flex items-center justify-between bg-[#FFF5F7] px-1.5 py-1 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setEditingProd((prev) => (prev ? { ...prev, image: imgUrl } : prev))}
                              className={`cursor-pointer ${isPrimary ? 'text-[#9E4A5C] font-semibold' : 'text-[#8C5B69] hover:text-[#4A1525]'}`}
                            >
                              {isPrimary ? 'Primary' : 'Set Main'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingProd((prev) => {
                                  if (!prev) return prev;
                                  const nextGallery = allImgs.filter((u) => u !== imgUrl);
                                  return {
                                    ...prev,
                                    gallery: nextGallery,
                                    image: prev.image === imgUrl ? nextGallery[0] || SAFE_FALLBACK_IMAGE : prev.image,
                                  };
                                })
                              }
                              className="text-[#B4234E] hover:underline cursor-pointer"
                              aria-label="Remove image"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
            <textarea rows={2} value={editingProd.shortDescription || ''} onChange={(e) => setEditingProd({ ...editingProd, shortDescription: e.target.value })} placeholder="Short description" className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3 py-2 text-sm" />
            <textarea rows={2} value={editingProd.ingredients || ''} onChange={(e) => setEditingProd({ ...editingProd, ingredients: e.target.value })} placeholder="Ingredients" className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3 py-2 text-sm" />
            <div className="flex flex-wrap gap-4 text-xs text-[#4A1525]">
              {(['active', 'featured', 'bestSeller', 'newArrival', 'trending'] as const).map((k) => (
                <label key={k} className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(editingProd[k])} onChange={(e) => setEditingProd({ ...editingProd, [k]: e.target.checked })} />
                  {k === 'active' ? 'Published' : k}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingProd(null)} className="rounded-lg border border-[#F0CFD8] px-4 py-2 text-xs text-[#4A1525] cursor-pointer">Cancel</button>
              <button type="submit" disabled={uploadBusy} className="rounded-lg bg-gradient-to-r from-[#9E4A5C] to-[#B76E79] px-5 py-2 text-xs font-medium uppercase text-white cursor-pointer disabled:opacity-60">
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Customer Profile Detail Modal */}
      {(customerDetail || customerDetailBusy) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#380D1B]/65 p-4 backdrop-blur-[2px]"
          onClick={() => setCustomerDetail(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white border border-[#F0CFD8] rounded-xl p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b border-[#F0CFD8] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#B76E79]">
                  {customerDetail?.customer.accountType || 'Customer'} Profile
                </p>
                <h2 className="font-serif text-2xl text-[#4A1525]">
                  {customerDetailBusy ? 'Loading customer...' : customerDetail?.customer.name}
                </h2>
              </div>
              <button type="button" onClick={() => setCustomerDetail(null)} className="text-[#8C5B69] hover:text-[#4A1525] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {customerDetail && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-[#FFF5F7] border border-[#F0CFD8] p-3">
                    <p className="text-[#8C5B69]">Orders</p>
                    <p className="font-serif text-xl text-[#4A1525]">{customerDetail.customer.totalOrders}</p>
                  </div>
                  <div className="bg-[#FFF5F7] border border-[#F0CFD8] p-3">
                    <p className="text-[#8C5B69]">Spending</p>
                    <p className="font-serif text-xl text-[#4A1525] tabular-nums">{formatPKR(customerDetail.customer.totalSpending)}</p>
                  </div>
                  <div className="bg-[#FFF5F7] border border-[#F0CFD8] p-3">
                    <p className="text-[#8C5B69]">Delivered</p>
                    <p className="font-serif text-xl text-[#1D7A5F]">{customerDetail.customer.deliveredOrders}</p>
                  </div>
                  <div className="bg-[#FFF5F7] border border-[#F0CFD8] p-3">
                    <p className="text-[#8C5B69]">Logins</p>
                    <p className="font-serif text-xl text-[#4A1525]">{customerDetail.customer.loginCount}</p>
                  </div>
                </div>

                <div className="text-xs grid grid-cols-1 sm:grid-cols-2 gap-3 border border-[#F0CFD8] p-4">
                  <p><strong>Email:</strong> {customerDetail.customer.email || '—'}</p>
                  <p><strong>Phone:</strong> {customerDetail.customer.phone || '—'}</p>
                  <p><strong>City:</strong> {customerDetail.customer.city || '—'}</p>
                  <p><strong>Status:</strong> {customerDetail.customer.status}</p>
                  <p><strong>Registered:</strong> {new Date(customerDetail.customer.createdAt).toLocaleString()}</p>
                  <p><strong>Last Login:</strong> {customerDetail.customer.lastLoginAt ? new Date(customerDetail.customer.lastLoginAt).toLocaleString() : 'Never'}</p>
                </div>

                <div>
                  <h3 className="font-serif text-lg mb-2">Order History ({customerDetail.orders.length})</h3>
                  {customerDetail.orders.length === 0 ? (
                    <p className="text-xs text-[#8C5B69]">No orders placed yet.</p>
                  ) : (
                    <div className="divide-y divide-[#F0CFD8] border border-[#F0CFD8] text-xs max-h-48 overflow-y-auto">
                      {customerDetail.orders.map((o) => (
                        <div key={o.id} className="p-2.5 flex justify-between items-center gap-2">
                          <div>
                            <span className="font-mono font-medium text-[#4A1525]">{o.orderNumber}</span>
                            <span className="ml-2 text-[#9E4A5C] font-mono">{o.trackingId}</span>
                            <p className="text-[#8C5B69]">{new Date(o.createdAt).toLocaleDateString()} · {o.orderStatus}</p>
                          </div>
                          <span className="font-medium tabular-nums">{formatPKR(o.totalAmount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {customerDetail.customer.loginHistory.length > 0 && (
                  <div>
                    <h3 className="font-serif text-lg mb-2">Recent Login History</h3>
                    <div className="divide-y divide-[#F0CFD8] border border-[#F0CFD8] text-xs max-h-40 overflow-y-auto">
                      {customerDetail.customer.loginHistory.map((lh) => (
                        <div key={lh.id} className="p-2 flex justify-between gap-2">
                          <span>{lh.method} · {lh.ipAddress}</span>
                          <span className="text-[#8C5B69]">{new Date(lh.createdAt).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {customerDetail.tickets.length > 0 && (
                  <div>
                    <h3 className="font-serif text-lg mb-2">Support Tickets ({customerDetail.tickets.length})</h3>
                    <div className="divide-y divide-[#F0CFD8] border border-[#F0CFD8] text-xs">
                      {customerDetail.tickets.map((t) => (
                        <div key={t.id} className="p-2.5 flex justify-between items-center">
                          <span><strong className="font-mono">{t.ticketNumber}</strong> — {t.subject} ({t.status})</span>
                          <button
                            type="button"
                            onClick={() => {
                              setCustomerDetail(null);
                              setSelectedTicketId(t.id);
                              setTab('messages');
                            }}
                            className="text-[#9E4A5C] underline cursor-pointer"
                          >
                            Open
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <AdminOrderModal
        order={selectedOrder}
        proofBlobUrl={proofBlobUrl}
        trackingDraft={trackingDraft}
        whatsappNumber={data?.websiteSettings.whatsappNumber}
        products={data?.products || []}
        onDraftChange={setTrackingDraft}
        onClose={() => setSelectedOrder(null)}
        onUpdateOrder={updateOrder}
        onNotify={notify}
      />
    </div>
  );
}

function BannerEditor({
  banner,
  onUpload,
  onSave,
}: {
  banner: Banner;
  onUpload: (file: File, cb: (url: string) => void) => void;
  onSave: (patch: Partial<Banner>) => void;
}) {
  const [draft, setDraft] = useState(banner);
  return (
    <div className="bg-[#FFFFFF] border border-[#F0CFD8] p-4 space-y-3">
      <img src={draft.image} alt={draft.headline} className="aspect-[16/9] w-full object-cover bg-[#4A1525]" />
      <input value={draft.headline} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-1.5 text-sm font-serif" />
      <input value={draft.subline} onChange={(e) => setDraft({ ...draft, subline: e.target.value })} className="w-full border border-[#F0CFD8] bg-white px-3 py-1.5 text-xs" />
      <div className="flex justify-between items-center gap-2">
        <label className="text-xs underline cursor-pointer">
          Replace Image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUpload(f, (url) => setDraft((d) => ({ ...d, image: url })));
            }}
          />
        </label>
        <button type="button" onClick={() => onSave(draft)} className="bg-[#9E4A5C] px-4 py-1.5 text-xs text-white uppercase cursor-pointer">
          Save Banner
        </button>
      </div>
    </div>
  );
}
