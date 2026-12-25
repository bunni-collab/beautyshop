import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AdminCustomerRecord,
  AdminDashboardStats,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  SupportTicket,
} from './src/types.ts';
import {
  UPLOADS_DIR,
  PRIVATE_PROOFS_DIR,
  dbAddOrderStatusHistory,
  dbAddSupportMessage,
  dbCreateSession,
  dbCreateSupportTicket,
  dbDeleteSession,
  dbGetCustomerLoginHistory,
  dbGetOrderStatusHistory,
  dbGetSession,
  dbGetSupportTicketById,
  dbGetSupportTicketByNumberAndToken,
  dbHealthCheck,
  dbListSupportTickets,
  dbLogCustomerLogin,
  dbPruneExpiredSessions,
  dbUpdateSupportTicketStatus,
  ensureDirectories,
  generateTrackingId,
  hashPassword,
  initDatabase,
  isSafeHttpOrRelativeUrl,
  loadStore,
  logActivity,
  publicCustomerView,
  pushNotification,
  safeFilePath,
  sanitizeCsvCell,
  sanitizeImageUpload,
  saveStore,
  verifyPassword,
} from './src/server/db.ts';

dotenv.config();
ensureDirectories();
initDatabase();
dbPruneExpiredSessions();

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

// Security headers (iframe-compatible: no X-Frame-Options)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Never expose private database, backup JSON, env, or server source files publicly
app.use((req, res, next) => {
  const lower = req.path.toLowerCase();
  if (
    lower.startsWith('/data/') ||
    lower === '/data' ||
    lower.startsWith('/.env') ||
    lower.startsWith('/src/server') ||
    lower === '/server.ts' ||
    lower.endsWith('.sqlite') ||
    lower.endsWith('.sqlite-wal') ||
    lower.endsWith('.sqlite-shm') ||
    lower.endsWith('.db')
  ) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  next();
});

// Persistent SQLite-backed server-side sessions (zero external config required)
const ADMIN_COOKIE = 'oriflame_admin_sid';
const CUSTOMER_COOKIE = 'oriflame_customer_sid';

// Sliding-window rate limiter
const rateBuckets = new Map<string, number[]>();
function isRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= maxRequests) {
    rateBuckets.set(key, hits);
    return true;
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  return false;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie || '';
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  }
  return out;
}

function setSessionCookie(res: Response, name: string, token: string, rememberMe = false): void {
  const maxAge = rememberMe ? 60 * 60 * 24 * 14 : 60 * 60 * 12;
  res.cookie(name, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: maxAge * 1000,
    path: '/',
  });
}

function clearSessionCookie(res: Response, name: string): void {
  res.cookie(name, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 0,
    path: '/',
  });
}

function createSession(role: 'admin' | 'customer', subject: string, rememberMe = false) {
  return dbCreateSession(role, subject, rememberMe);
}

function extractToken(req: Request, cookieName: string): { token: string | null; viaCookie: boolean } {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return { token: t, viaCookie: false };
  }
  const cookies = parseCookies(req);
  if (cookies[cookieName]) {
    return { token: cookies[cookieName], viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function verifyCsrfForCookieMutation(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  if (req.headers['x-requested-with'] === 'ORIFLAME-Store') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function getEnvAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || 'jiaadmin').trim();
}

function getActiveAdminState() {
  const store = loadStore();
  const envPass = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
  const envEmail = (process.env.ADMIN_EMAIL || '').trim();
  return {
    store,
    hasEnvPassword: envPass.length > 0,
    envPass,
    envUsername: getEnvAdminUsername(),
    envEmail,
    hasClaimedAdmin: Boolean(store.admin),
  };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractToken(req, ADMIN_COOKIE);
  if (!token) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Request origin check failed.' });
    return;
  }
  const entry = dbGetSession(token);
  if (!entry || entry.role !== 'admin') {
    if (entry) dbDeleteSession(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  (req as Request & { adminToken?: string; adminUser?: string }).adminToken = token;
  (req as Request & { adminToken?: string; adminUser?: string }).adminUser = entry.subject;
  next();
}

function requireAdminReady(req: Request, res: Response, next: NextFunction): void {
  requireAdmin(req, res, () => {
    const store = loadStore();
    if (store.admin?.mustChangePassword) {
      res.status(403).json({
        error: 'Please change your initial password before accessing dashboard data.',
        mustChangePassword: true,
      });
      return;
    }
    next();
  });
}

function requireCustomer(req: Request, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractToken(req, CUSTOMER_COOKIE);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to your account.' });
    return;
  }
  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Request origin check failed.' });
    return;
  }
  const entry = dbGetSession(token);
  if (!entry || entry.role !== 'customer') {
    if (entry) dbDeleteSession(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  (req as Request & { customerId?: string; customerToken?: string }).customerId = entry.subject;
  (req as Request & { customerId?: string; customerToken?: string }).customerToken = token;
  next();
}

// Serve uploaded public product/banner images safely
app.get('/uploads/:filename', (req, res) => {
  const resolved = safeFilePath(UPLOADS_DIR, req.params.filename);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(resolved);
});

// Optional Email Notification helper (NOT required; app works 100% free without email keys)
async function sendOptionalOrderEmails(order: Order): Promise<{ sent: boolean; skipped?: boolean; detail: string }> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const ownerEmail = (process.env.OWNER_EMAIL || '').trim();
  const senderEmail = (process.env.SENDER_EMAIL || '').trim();
  if (!apiKey || !ownerEmail || !senderEmail) {
    return { sent: false, skipped: true, detail: 'Email notifications disabled (optional).' };
  }

  const escapeHtml = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

  const itemsRows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(i.name)} (${escapeHtml(i.sku)})</td><td style="padding:8px;border-bottom:1px solid #eee">${i.quantity}</td><td style="padding:8px;border-bottom:1px solid #eee">Rs. ${i.lineTotal.toLocaleString()}</td></tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#FFFBF7;border:1px solid #E2D3C4">
      <div style="background:#3A0C12;color:#F7EFE6;padding:24px;text-align:center">
        <h1 style="margin:0;letter-spacing:0.18em;font-weight:500">ORIFLAME</h1>
        <p style="margin:6px 0 0;font-size:12px;color:#D4AF37">New Order ${escapeHtml(order.orderNumber)}</p>
      </div>
      <div style="padding:24px;color:#2A0E12">
        <p><strong>Customer:</strong> ${escapeHtml(order.customerName)}</p>
        <p><strong>Mobile:</strong> ${escapeHtml(order.mobile)} | <strong>Tracking ID:</strong> ${escapeHtml(order.trackingId)}</p>
        <p><strong>Delivery Address:</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.city)}, ${escapeHtml(order.province)}</p>
        <p><strong>Payment Method:</strong> ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <thead><tr style="background:#F7EFE6"><th style="padding:8px;text-align:left">Product</th><th style="padding:8px;text-align:left">Qty</th><th style="padding:8px;text-align:left">Total</th></tr></thead>
          <tbody>${itemsRows}</tbody>
        </table>
        <p style="font-size:16px"><strong>Grand Total: Rs. ${order.totalAmount.toLocaleString()}</strong></p>
      </div>
    </div>
  `;

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: senderEmail,
        to: [ownerEmail],
        subject: `New ORIFLAME Order ${order.orderNumber} — Rs. ${order.totalAmount.toLocaleString()}`,
        html,
      }),
    });

    if (order.email) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: senderEmail,
          to: [order.email],
          subject: `Order Confirmed: ${order.orderNumber}`,
          html,
        }),
      });
    }
    return { sent: true, detail: 'Emails dispatched.' };
  } catch (err) {
    return { sent: false, detail: err instanceof Error ? err.message : 'Email send error' };
  }
}

function validatePakistanPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^(\+92|0092|92|0)3\d{9}$/.test(cleaned);
}

// ============================================================
// PUBLIC STOREFRONT API
// ============================================================

app.get('/api/health', (_req, res) => {
  try {
    const info = dbHealthCheck();
    res.json({ ...info, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(500).json({ ok: false, error: 'Database connectivity check failed.' });
  }
});

app.get('/api/products', (_req, res) => {
  const store = loadStore();
  res.json({ products: store.products.filter((p) => p.active) });
});

app.get('/api/categories', (_req, res) => {
  const store = loadStore();
  res.json({ categories: store.categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder) });
});

app.get('/api/store/bootstrap', (_req, res) => {
  const store = loadStore();
  res.json({
    categories: store.categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
    subcategories: store.subcategories.filter((s) => s.active),
    products: store.products.filter((p) => p.active),
    banners: store.banners.filter((b) => b.active).sort((a, b) => a.sortOrder - b.sortOrder),
    flashSale: store.flashSale,
    paymentSettings: store.paymentSettings,
    deliverySettings: store.deliverySettings,
    websiteSettings: store.websiteSettings,
    reviews: store.reviews.filter((r) => r.status === 'Approved'),
  });
});

app.post('/api/coupons/validate', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`cpn:${ip}`, 25, 60_000)) {
    res.status(429).json({ error: 'Too many coupon checks. Please wait a moment.' });
    return;
  }
  const { code, items } = req.body as { code?: string; items?: { productId: string; quantity: number }[] };
  if (!code || typeof code !== 'string') {
    res.status(400).json({ error: 'Enter a coupon code.' });
    return;
  }
  const store = loadStore();
  const normalized = code.trim().toUpperCase();
  const coupon = store.coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon code is invalid or inactive.' });
    return;
  }
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'This coupon has expired.' });
    return;
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    res.status(400).json({ error: 'This coupon has reached its usage limit.' });
    return;
  }
  let eligibleSubtotal = 0;
  let totalSubtotal = 0;
  for (const line of Array.isArray(items) ? items : []) {
    const prod = store.products.find((p) => p.id === line.productId && p.active);
    const qty = Math.max(0, Math.floor(Number(line.quantity) || 0));
    if (!prod || qty <= 0) continue;
    const price = prod.discountedPrice > 0 ? prod.discountedPrice : prod.originalPrice;
    const lineAmt = price * qty;
    totalSubtotal += lineAmt;
    if (!coupon.eligibleCategoryIds?.length || coupon.eligibleCategoryIds.includes(prod.categoryId)) {
      eligibleSubtotal += lineAmt;
    }
  }
  if (totalSubtotal < coupon.minOrderAmount) {
    res.status(400).json({
      error: `Minimum order of Rs. ${coupon.minOrderAmount.toLocaleString()} required for ${coupon.code}.`,
    });
    return;
  }
  const discountAmount =
    coupon.type === 'percentage'
      ? Math.round((eligibleSubtotal * coupon.value) / 100)
      : Math.min(coupon.value, eligibleSubtotal);

  res.json({
    valid: true,
    code: coupon.code,
    discountAmount,
    type: coupon.type,
    value: coupon.value,
  });
});

app.post('/api/orders', async (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`order:${ip}`, 15, 60_000)) {
    res.status(429).json({ error: 'Too many order requests. Please wait a minute.' });
    return;
  }

  const body = req.body as {
    idempotencyKey?: string;
    customerName?: string;
    mobile?: string;
    email?: string;
    province?: string;
    city?: string;
    address?: string;
    landmark?: string;
    postalCode?: string;
    notes?: string;
    couponCode?: string;
    paymentMethod?: PaymentMethod;
    transactionId?: string;
    paymentProofDataUrl?: string;
    items?: { productId: string; quantity: number; selectedShade?: string; selectedSize?: string }[];
  };

  const store = loadStore();

  // Duplicate order prevention
  const idem = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  if (idem && store.processedIdempotencyKeys.includes(idem)) {
    const existing = store.orders.find((o) => o.internalNotes?.includes(`idempotency:${idem}`));
    if (existing) {
      res.json({ order: existing, duplicatePrevented: true });
      return;
    }
    res.status(409).json({ error: 'This order was already submitted.' });
    return;
  }

  // Validate required checkout fields (only 4 fields required: Full Name, Phone Number, City, Address)
  const customerName = String(body.customerName || '').trim();
  const mobile = String(body.mobile || '').trim();
  const email = String(body.email || '').trim();
  const province = String(body.province || '').trim() || 'Pakistan';
  const city = String(body.city || '').trim();
  const address = String(body.address || '').trim();

  if (customerName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!validatePakistanPhone(mobile)) {
    res.status(400).json({ error: 'Enter a valid Pakistani mobile number (e.g. 0300-1234567).' });
    return;
  }
  if (city.length < 2 || address.length < 6) {
    res.status(400).json({ error: 'Please enter your city and complete delivery address.' });
    return;
  }
  const paymentMethod: PaymentMethod = body.paymentMethod || 'COD';
  if (!['COD', 'Easypaisa', 'JazzCash', 'Bank Transfer'].includes(paymentMethod)) {
    res.status(400).json({ error: 'Select a valid payment method.' });
    return;
  }
  if (!store.paymentSettings[paymentMethod]?.enabled) {
    res.status(400).json({ error: `${paymentMethod} is currently unavailable.` });
    return;
  }
  if (paymentMethod !== 'COD' && !String(body.transactionId || '').trim()) {
    res.status(400).json({ error: 'Transaction ID is required for manual payment verification.' });
    return;
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  // Server-side price recalculation & stock check
  const orderItems: OrderItem[] = [];
  let subtotal = 0;
  const stockUpdates: { product: Product; qty: number }[] = [];

  for (const reqItem of body.items) {
    const qty = Math.floor(Number(reqItem.quantity) || 0);
    if (qty <= 0 || qty > 50) {
      res.status(400).json({ error: 'Invalid product quantity requested.' });
      return;
    }
    const product = store.products.find((p) => p.id === reqItem.productId && p.active);
    if (!product) {
      res.status(400).json({ error: 'One or more products are no longer available.' });
      return;
    }
    if (product.stock < qty) {
      res.status(400).json({ error: `Only ${product.stock} left in stock for ${product.name}.` });
      return;
    }
    const unitPrice = product.discountedPrice > 0 ? product.discountedPrice : product.originalPrice;
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    stockUpdates.push({ product, qty });
    orderItems.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      image: product.image,
      unitPrice,
      quantity: qty,
      selectedShade: reqItem.selectedShade ? String(reqItem.selectedShade).slice(0, 60) : undefined,
      selectedSize: reqItem.selectedSize ? String(reqItem.selectedSize).slice(0, 40) : undefined,
      lineTotal,
    });
  }

  // Server-side coupon validation
  let discountAmount = 0;
  let appliedCouponCode: string | undefined;
  if (body.couponCode && String(body.couponCode).trim()) {
    const normalizedCode = String(body.couponCode).trim().toUpperCase();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === normalizedCode && c.active);
    if (
      coupon &&
      new Date(coupon.expiresAt).getTime() >= Date.now() &&
      coupon.usedCount < coupon.usageLimit &&
      subtotal >= coupon.minOrderAmount
    ) {
      const eligibleSum = orderItems.reduce((sum, item) => {
        const p = store.products.find((pr) => pr.id === item.productId);
        if (!coupon.eligibleCategoryIds?.length || (p && coupon.eligibleCategoryIds.includes(p.categoryId))) {
          return sum + item.lineTotal;
        }
        return sum;
      }, 0);
      discountAmount =
        coupon.type === 'percentage'
          ? Math.round((eligibleSum * coupon.value) / 100)
          : Math.min(coupon.value, eligibleSum);
      appliedCouponCode = coupon.code;
      coupon.usedCount += 1;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryFee =
    afterDiscount >= store.deliverySettings.freeShippingMin ? 0 : store.deliverySettings.standardFee;
  const totalAmount = afterDiscount + deliveryFee;

  // Save optional private payment proof screenshot
  let paymentProofFile: string | undefined;
  if (paymentMethod !== 'COD' && body.paymentProofDataUrl) {
    try {
      const saved = sanitizeImageUpload(body.paymentProofDataUrl, PRIVATE_PROOFS_DIR, 4 * 1024 * 1024);
      paymentProofFile = saved.filename;
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid payment screenshot.' });
      return;
    }
  }

  // Check optional logged-in customer
  let customerId: string | undefined;
  const { token: cTok } = extractToken(req, CUSTOMER_COOKIE);
  if (cTok) {
    const entry = dbGetSession(cTok);
    if (entry && entry.role === 'customer') {
      customerId = entry.subject;
    }
  }

  // Deduct inventory atomically before saving
  for (const { product, qty } of stockUpdates) {
    product.stock -= qty;
    store.inventoryTransactions.unshift({
      id: `inv-${crypto.randomUUID()}`,
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      change: -qty,
      reason: `Order placed`,
      createdAt: new Date().toISOString(),
    });
  }

  store.orderCounter += 1;
  const orderNumber = `ORI-${store.orderCounter}`;
  const trackingId = generateTrackingId();
  const trackingToken = crypto.randomBytes(16).toString('hex');
  const now = new Date().toISOString();

  const order: Order = {
    id: `ord-${crypto.randomUUID()}`,
    orderNumber,
    trackingId,
    trackingToken,
    customerId,
    customerName,
    mobile,
    email: email || undefined,
    province,
    city,
    address,
    landmark: body.landmark ? String(body.landmark).trim().slice(0, 140) : undefined,
    postalCode: body.postalCode ? String(body.postalCode).trim().slice(0, 20) : undefined,
    notes: body.notes ? String(body.notes).trim().slice(0, 500) : undefined,
    items: orderItems,
    subtotal,
    discountAmount,
    couponCode: appliedCouponCode,
    deliveryFee,
    totalAmount,
    paymentMethod,
    paymentStatus: paymentMethod === 'COD' ? 'Unpaid' : 'Pending Verification',
    transactionId: body.transactionId ? String(body.transactionId).trim().slice(0, 80) : undefined,
    paymentProofFile,
    orderStatus: 'Pending',
    internalNotes: idem ? `idempotency:${idem}` : '',
    stockRestored: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };

  store.orders.unshift(order);
  if (idem) {
    store.processedIdempotencyKeys.push(idem);
    if (store.processedIdempotencyKeys.length > 500) {
      store.processedIdempotencyKeys = store.processedIdempotencyKeys.slice(-500);
    }
  }
  const ntfTitle = customerId ? `New Customer Order ${order.trackingId}` : `New Guest Order ${order.trackingId}`;
  const notification = pushNotification(
    store,
    ntfTitle,
    `${customerName} (${city}) — Rs. ${totalAmount.toLocaleString()} via ${paymentMethod}`,
    { type: customerId ? 'order_customer' : 'order_guest', entityType: 'order', entityId: order.id }
  );
  if (paymentProofFile) {
    pushNotification(
      store,
      `Payment Proof Submitted (${order.trackingId})`,
      `${customerName} uploaded a ${paymentMethod} verification receipt.`,
      { type: 'payment_proof', entityType: 'order', entityId: order.id }
    );
  }
  for (const item of orderItems) {
    const prod = store.products.find((p) => p.id === item.productId);
    if (prod && prod.stock <= 5) {
      pushNotification(
        store,
        `Low Stock: ${prod.name}`,
        `Only ${prod.stock} unit(s) remaining (${prod.sku}).`,
        { type: 'low_stock', entityType: 'stock', entityId: prod.id }
      );
    }
  }
  saveStore(store);
  dbAddOrderStatusHistory(order.id, 'Pending', 'Order placed successfully.', customerId ? customerName : 'guest');
  order.statusHistory = dbGetOrderStatusHistory(order.id);
  broadcastAdminEvent('order:created', { order, notification });

  const emailResult = await sendOptionalOrderEmails(order);
  res.status(201).json({ order, emailStatus: emailResult });
});

app.get('/api/orders/track', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`track:${ip}`, 30, 60_000)) {
    res.status(429).json({ error: 'Too many tracking requests. Try again shortly.' });
    return;
  }
  const rawRef = String(req.query.trackingId || req.query.trackingNumber || req.query.id || '').trim();
  const ref = rawRef.toUpperCase().replace(/\s+/g, '');
  const refCompact = ref.replace(/-/g, '');

  if (!ref || refCompact.length < 8) {
    res.status(400).json({ error: 'Please enter your valid tracking number.' });
    return;
  }
  const store = loadStore();
  // Match strictly against the cryptographically random trackingId (never predictable orderNumber)
  const order = store.orders.find((o) => {
    const tid = (o.trackingId || '').toUpperCase().replace(/\s+/g, '');
    if (!tid) return false;
    return tid === ref || tid.replace(/-/g, '') === refCompact;
  });
  if (!order) {
    res.status(404).json({ error: 'Order not found. Please verify your tracking number and try again.' });
    return;
  }

  const history = dbGetOrderStatusHistory(order.id);
  // Strict public privacy payload: NO customer name, NO phone number, NO full street address, NO email, NO payment proof, NO internal notes
  res.json({
    order: {
      orderNumber: order.orderNumber,
      trackingId: order.trackingId,
      orderStatus: order.orderStatus,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      courier: order.courier || '',
      trackingNumber: order.trackingNumber || '',
      courierTrackingUrl: order.courierTrackingUrl || '',
      estimatedDeliveryDate: order.estimatedDeliveryDate || '',
      deliveryNotes: order.deliveryNotes || '',
      city: order.city,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      deliveryFee: order.deliveryFee,
      totalAmount: order.totalAmount,
      items: order.items.map((item) => ({
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        image: item.image,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        selectedShade: item.selectedShade,
        selectedSize: item.selectedSize,
        lineTotal: item.lineTotal,
      })),
      statusHistory: history.length
        ? history.map((h) => ({
            id: h.id,
            orderId: h.orderId,
            status: h.status,
            note: h.note,
            actor: 'store',
            createdAt: h.createdAt,
          }))
        : [{ id: 'initial', orderId: order.id, status: order.orderStatus, note: 'Order placed', actor: 'store', createdAt: order.createdAt }],
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    },
  });
});

app.post('/api/reviews', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`rev:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Please wait before submitting another review.' });
    return;
  }
  const { productId, authorName, rating, comment } = req.body as {
    productId?: string;
    authorName?: string;
    rating?: number;
    comment?: string;
  };
  const store = loadStore();
  const product = store.products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const numRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 0)));
  const cleanName = String(authorName || '').trim().slice(0, 60);
  const cleanComment = String(comment || '').trim().slice(0, 800);
  if (!cleanName || cleanComment.length < 6) {
    res.status(400).json({ error: 'Enter your name and a brief review.' });
    return;
  }
  const review = {
    id: `rev-${crypto.randomUUID()}`,
    productId: product.id,
    authorName: cleanName,
    rating: numRating,
    comment: cleanComment,
    status: 'Pending' as const,
    createdAt: new Date().toISOString(),
  };
  store.reviews.unshift(review);
  pushNotification(store, 'New Review Pending', `${cleanName} reviewed ${product.name} (${numRating}/5)`);
  saveStore(store);
  broadcastAdminEvent('notification:created', { notification: store.notifications[0] });
  res.status(201).json({ message: 'Thank you! Your review is submitted for moderation.', review });
});

app.post('/api/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const store = loadStore();
  if (!store.newsletterSubscribers.some((s) => s.email === email)) {
    store.newsletterSubscribers.unshift({
      id: `sub-${crypto.randomUUID()}`,
      email,
      createdAt: new Date().toISOString(),
    });
    saveStore(store);
  }
  res.json({ message: 'Thank you for joining the ORIFLAME journal.' });
});

app.post('/api/contact', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`contact:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many messages sent. Please try again later.' });
    return;
  }
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const email = String(req.body?.email || '').trim().slice(0, 120);
  const phone = String(req.body?.phone || '').trim().slice(0, 30);
  const message = String(req.body?.message || '').trim().slice(0, 1500);
  if (!name || message.length < 6) {
    res.status(400).json({ error: 'Please enter your name and message.' });
    return;
  }
  const store = loadStore();
  store.contactMessages.unshift({
    id: `msg-${crypto.randomUUID()}`,
    name,
    email,
    phone,
    message,
    status: 'New',
    createdAt: new Date().toISOString(),
  });
  pushNotification(store, 'New Contact Enquiry', `From ${name}: ${message.slice(0, 60)}`);
  saveStore(store);
  broadcastAdminEvent('notification:created', { notification: store.notifications[0] });
  res.status(201).json({ message: 'Your enquiry has been received. We will reply shortly.' });
});

// Public Customer Support Ticket API (built-in support, no login required)
app.post('/api/support/tickets', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`sup:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many support requests. Please wait a moment.' });
    return;
  }
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
  const phone = String(req.body?.phone || '').trim().slice(0, 30);
  const orderRef = String(req.body?.orderRef || '').trim().slice(0, 60);
  const subject = String(req.body?.subject || 'General Support').trim().slice(0, 140);
  const message = String(req.body?.message || '').trim().slice(0, 2000);

  if (name.length < 2 || message.length < 6) {
    res.status(400).json({ error: 'Please provide your name and a brief message.' });
    return;
  }
  if (!email && !phone) {
    res.status(400).json({ error: 'Provide an email address or phone number so we can reply.' });
    return;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  let customerId: string | undefined;
  const { token } = extractToken(req, CUSTOMER_COOKIE);
  if (token) {
    const sess = dbGetSession(token);
    if (sess && sess.role === 'customer') customerId = sess.subject;
  }

  const ticket = dbCreateSupportTicket({ customerId, name, email, phone, orderRef, subject, message });
  const store = loadStore();
  store.contactMessages.unshift({
    id: ticket.id,
    name,
    email,
    phone,
    message: `[${ticket.ticketNumber}] ${subject}: ${message}`,
    status: 'New',
    createdAt: ticket.createdAt,
  });
  const notification = pushNotification(
    store,
    `New Support Ticket ${ticket.ticketNumber}`,
    `${name}: ${subject}`,
    { type: 'support_ticket', entityType: 'support', entityId: ticket.id }
  );
  saveStore(store);
  broadcastAdminEvent('notification:created', { notification });
  res.status(201).json({ ticket });
});

app.get('/api/support/tickets/lookup', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`supl:${ip}`, 20, 60_000)) {
    res.status(429).json({ error: 'Too many requests.' });
    return;
  }
  const ticketNumber = String(req.query.ticketNumber || '').trim();
  const token = String(req.query.token || '').trim();
  if (!ticketNumber || !token) {
    res.status(400).json({ error: 'Provide both Ticket ID and secure access token.' });
    return;
  }
  const ticket = dbGetSupportTicketByNumberAndToken(ticketNumber, token);
  if (!ticket) {
    res.status(404).json({ error: 'Support ticket not found or token invalid.' });
    return;
  }
  res.json({ ticket });
});

app.post('/api/support/tickets/reply', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`supr:${ip}`, 20, 60_000)) {
    res.status(429).json({ error: 'Too many replies.' });
    return;
  }
  const ticketNumber = String(req.body?.ticketNumber || '').trim();
  const token = String(req.body?.token || '').trim();
  const body = String(req.body?.message || '').trim().slice(0, 2000);
  if (!ticketNumber || !token || body.length < 2) {
    res.status(400).json({ error: 'Enter a reply message.' });
    return;
  }
  const ticket = dbGetSupportTicketByNumberAndToken(ticketNumber, token);
  if (!ticket) {
    res.status(404).json({ error: 'Support ticket not found or access token invalid.' });
    return;
  }
  const updated = dbAddSupportMessage(ticket.id, 'customer', ticket.name, body, 'New');
  const store = loadStore();
  const notification = pushNotification(
    store,
    `Support Reply ${ticket.ticketNumber}`,
    `${ticket.name} replied to "${ticket.subject}"`,
    { type: 'support_ticket', entityType: 'support', entityId: ticket.id }
  );
  saveStore(store);
  broadcastAdminEvent('notification:created', { notification });
  res.json({ ticket: updated });
});

// ============================================================
// CUSTOMER ACCOUNT AUTH & PORTAL API
// ============================================================

function normalizePhoneTail(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

app.post('/api/auth/register', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`creg:${ip}`, 12, 60_000)) {
    res.status(429).json({ error: 'Too many registration attempts.' });
    return;
  }
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim().slice(0, 30);
  const city = String(req.body?.city || '').trim().slice(0, 60);
  const password = String(req.body?.password || '');

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Enter a valid full name and email address.' });
    return;
  }
  if (!validatePakistanPhone(phone)) {
    res.status(400).json({ error: 'Enter a valid Pakistani mobile number (e.g. 0300-1234567).' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  const store = loadStore();
  if (store.customers.some((c) => c.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }
  const phoneTail = normalizePhoneTail(phone);
  if (phoneTail && store.customers.some((c) => normalizePhoneTail(c.phone) === phoneTail)) {
    res.status(409).json({ error: 'An account with this mobile number already exists.' });
    return;
  }
  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(password);
  const customer = {
    id: `cus-${crypto.randomUUID()}`,
    name,
    email,
    phone,
    city,
    status: 'Active' as const,
    passwordHash: hash,
    passwordSalt: salt,
    addresses: [],
    wishlist: [],
    lastLoginAt: now,
    loginCount: 1,
    createdAt: now,
    updatedAt: now,
  };
  store.customers.unshift(customer);
  const notification = pushNotification(
    store,
    'New Customer Registered',
    `${name} (${email}${city ? ` · ${city}` : ''}) created an account.`,
    { type: 'customer_registered', entityType: 'customer', entityId: customer.id }
  );
  saveStore(store);
  dbLogCustomerLogin(customer.id, 'registration', ip, String(req.headers['user-agent'] || ''));
  broadcastAdminEvent('notification:created', { notification });

  const session = createSession('customer', customer.id, true);
  setSessionCookie(res, CUSTOMER_COOKIE, session.token, true);
  res.status(201).json({ token: session.token, customer: publicCustomerView(customer) });
});

app.post('/api/auth/login', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`clog:${ip}`, 15, 60_000)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
    return;
  }
  const identifier = String(req.body?.identifier || req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  const rememberMe = req.body?.rememberMe !== false;

  const store = loadStore();
  const lowerId = identifier.toLowerCase();
  const idPhoneTail = normalizePhoneTail(identifier);
  const customer = store.customers.find(
    (c) =>
      c.email.toLowerCase() === lowerId ||
      (idPhoneTail.length >= 10 && normalizePhoneTail(c.phone) === idPhoneTail)
  );
  if (!customer || !verifyPassword(password, customer.passwordHash, customer.passwordSalt)) {
    res.status(401).json({ error: 'Invalid email/mobile number or password.' });
    return;
  }
  if (customer.status === 'Blocked') {
    res.status(403).json({ error: 'Your account has been temporarily restricted. Please contact Customer Support.' });
    return;
  }
  const now = new Date().toISOString();
  customer.lastLoginAt = now;
  customer.loginCount = (customer.loginCount || 0) + 1;
  customer.updatedAt = now;
  saveStore(store);
  dbLogCustomerLogin(customer.id, 'password', ip, String(req.headers['user-agent'] || ''));

  const session = createSession('customer', customer.id, rememberMe);
  setSessionCookie(res, CUSTOMER_COOKIE, session.token, rememberMe);
  res.json({ token: session.token, customer: publicCustomerView(customer) });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`cfp:${ip}`, 8, 60_000)) {
    res.status(429).json({ error: 'Too many requests. Please wait before trying again.' });
    return;
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  const hasEmailService = Boolean(process.env.RESEND_API_KEY && process.env.SENDER_EMAIL);
  res.json({
    ok: true,
    emailConfigured: hasEmailService,
    message: hasEmailService
      ? 'If an account matches this email, recovery instructions are queued via the store owner.'
      : 'Automated password reset email is not configured on this local server. Please submit a request through Customer Support to verify ownership and recover access safely.',
  });
});

app.post('/api/auth/logout', (req, res) => {
  const { token } = extractToken(req, CUSTOMER_COOKIE);
  if (token) dbDeleteSession(token);
  clearSessionCookie(res, CUSTOMER_COOKIE);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId!;
  const store = loadStore();
  const customer = store.customers.find((c) => c.id === customerId);
  if (!customer || customer.status === 'Blocked') {
    res.status(401).json({ error: 'Session no longer active.' });
    return;
  }
  const orders = store.orders
    .filter((o) => o.customerId === customer.id || (o.email && o.email.toLowerCase() === customer.email))
    .map(({ internalNotes: _internal, paymentProofFile: _pf, ...safe }) => safe);
  const tickets = dbListSupportTickets(customer.id);
  const nonCancelled = orders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
  const stats = {
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.orderStatus === 'Pending' || o.orderStatus === 'Confirmed').length,
    processingOrders: orders.filter((o) => o.orderStatus === 'Processing' || o.orderStatus === 'Packed').length,
    shippedOrders: orders.filter((o) => o.orderStatus === 'Shipped' || o.orderStatus === 'Out for Delivery').length,
    deliveredOrders: orders.filter((o) => o.orderStatus === 'Delivered').length,
    cancelledOrders: orders.filter((o) => o.orderStatus === 'Cancelled').length,
    totalSpending: nonCancelled.reduce((s, o) => s + o.totalAmount, 0),
  };
  res.json({ customer: publicCustomerView(customer), orders, tickets, stats });
});

app.put('/api/auth/profile', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId!;
  const store = loadStore();
  const customer = store.customers.find((c) => c.id === customerId);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (req.body?.name) customer.name = String(req.body.name).trim().slice(0, 80);
  if (req.body?.city !== undefined) customer.city = String(req.body.city).trim().slice(0, 60);
  if (req.body?.phone !== undefined) {
    const newPhone = String(req.body.phone).trim().slice(0, 30);
    if (newPhone && !validatePakistanPhone(newPhone)) {
      res.status(400).json({ error: 'Enter a valid Pakistani mobile number.' });
      return;
    }
    const tail = normalizePhoneTail(newPhone);
    if (tail && store.customers.some((c) => c.id !== customer.id && normalizePhoneTail(c.phone) === tail)) {
      res.status(409).json({ error: 'This mobile number is already linked to another account.' });
      return;
    }
    customer.phone = newPhone;
  }
  if (Array.isArray(req.body?.addresses)) {
    customer.addresses = req.body.addresses.slice(0, 8).map((a: Record<string, unknown>, idx: number) => ({
      id: String(a.id || `addr-${crypto.randomUUID()}`),
      label: String(a.label || 'Home').slice(0, 40),
      province: String(a.province || 'Punjab').slice(0, 50),
      city: String(a.city || '').slice(0, 50),
      address: String(a.address || '').slice(0, 200),
      landmark: a.landmark ? String(a.landmark).slice(0, 100) : undefined,
      postalCode: a.postalCode ? String(a.postalCode).slice(0, 20) : undefined,
      isDefault: Boolean(a.isDefault) || idx === 0 && !req.body.addresses.some((x: Record<string, unknown>) => x.isDefault),
    }));
  }
  if (Array.isArray(req.body?.wishlist)) {
    const validIds = new Set(store.products.map((p) => p.id));
    const cleaned = (req.body.wishlist as unknown[])
      .map((item) => String(item))
      .filter((id) => validIds.has(id));
    customer.wishlist = Array.from(new Set(cleaned)).slice(0, 100);
  }
  customer.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json({ customer: publicCustomerView(customer) });
});

app.post('/api/auth/change-password', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId!;
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const store = loadStore();
  const customer = store.customers.find((c) => c.id === customerId);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (!verifyPassword(currentPassword, customer.passwordHash, customer.passwordSalt)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }
  const { hash, salt } = hashPassword(newPassword);
  customer.passwordHash = hash;
  customer.passwordSalt = salt;
  customer.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json({ ok: true, message: 'Password updated successfully.' });
});

app.post('/api/auth/orders/:id/cancel', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId!;
  const store = loadStore();
  const customer = store.customers.find((c) => c.id === customerId);
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!customer || !order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  // Strict ownership check
  if (order.customerId !== customer.id && order.email?.toLowerCase() !== customer.email.toLowerCase()) {
    res.status(403).json({ error: 'You do not have permission to cancel this order.' });
    return;
  }
  if (order.orderStatus !== 'Pending') {
    res.status(400).json({ error: 'Only Pending orders can be cancelled directly. Please submit a support request for assistance.' });
    return;
  }
  order.orderStatus = 'Cancelled';
  if (!order.stockRestored) {
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock += item.quantity;
        store.inventoryTransactions.unshift({
          id: `inv-${crypto.randomUUID()}`,
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          change: item.quantity,
          reason: `Customer cancelled order ${order.orderNumber}`,
          createdAt: new Date().toISOString(),
        });
      }
    }
    order.stockRestored = true;
  }
  order.updatedAt = new Date().toISOString();
  const notification = pushNotification(
    store,
    `Order Cancelled (${order.trackingId})`,
    `${customer.name} cancelled pending order ${order.orderNumber}.`,
    { type: 'order_cancelled', entityType: 'order', entityId: order.id }
  );
  saveStore(store);
  dbAddOrderStatusHistory(order.id, 'Cancelled', 'Cancelled by customer from account dashboard.', customer.name);
  broadcastAdminEvent('notification:created', { notification });
  const { internalNotes: _internal, paymentProofFile: _pf, ...safe } = order;
  res.json({ order: { ...safe, statusHistory: dbGetOrderStatusHistory(order.id) } });
});

app.get('/api/auth/tickets', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId!;
  res.json({ tickets: dbListSupportTickets(customerId) });
});

app.post('/api/auth/tickets/:id/reply', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId!;
  const ticket = dbGetSupportTicketById(String(req.params.id), false);
  if (!ticket || ticket.customerId !== customerId) {
    res.status(404).json({ error: 'Ticket not found.' });
    return;
  }
  const body = String(req.body?.message || '').trim().slice(0, 2000);
  if (body.length < 2) {
    res.status(400).json({ error: 'Enter a message.' });
    return;
  }
  const updated = dbAddSupportMessage(ticket.id, 'customer', ticket.name, body, 'New');
  const store = loadStore();
  const notification = pushNotification(
    store,
    `Customer Ticket Reply ${ticket.ticketNumber}`,
    `${ticket.name} replied to "${ticket.subject}".`,
    { type: 'support_ticket', entityType: 'support', entityId: ticket.id }
  );
  saveStore(store);
  broadcastAdminEvent('notification:created', { notification });
  res.json({ ticket: updated });
});

// ============================================================
// ADMIN AUTHENTICATION & SETUP API
// ============================================================

app.get('/api/admin/status', (req, res) => {
  const state = getActiveAdminState();
  const needsSetup = !state.hasEnvPassword && !state.hasClaimedAdmin;
  const { token } = extractToken(req, ADMIN_COOKIE);
  let authenticated = false;
  let mustChangePassword = false;
  let profile: { username: string; email: string; displayName: string } | null = null;

  if (token) {
    const entry = dbGetSession(token);
    if (entry && entry.role === 'admin') {
      authenticated = true;
      mustChangePassword = Boolean(state.store.admin?.mustChangePassword);
      profile = {
        username: state.store.admin?.username || state.envUsername,
        email: state.store.admin?.email || state.envEmail || 'configured-via-env',
        displayName: state.store.admin?.displayName || 'Store Administrator',
      };
    }
  }
  res.json({ needsSetup, authenticated, mustChangePassword, profile, defaultUsername: state.envUsername });
});

// One-time secure first-run claim when ADMIN_INITIAL_PASSWORD is not configured in env
app.post('/api/admin/bootstrap', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`aboot:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many requests.' });
    return;
  }
  const state = getActiveAdminState();
  if (state.hasEnvPassword || state.hasClaimedAdmin) {
    res.status(403).json({ error: 'Administrator account is already configured.' });
    return;
  }
  const username = String(req.body?.username || state.envUsername).trim().toLowerCase();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    res.status(400).json({ error: 'Username must be 3–32 alphanumeric characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Enter a valid private owner email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Choose a strong password of at least 8 characters.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const now = new Date().toISOString();
  state.store.admin = {
    username,
    email,
    passwordHash: hash,
    passwordSalt: salt,
    mustChangePassword: false,
    displayName: 'Store Owner',
    createdAt: now,
    updatedAt: now,
  };
  logActivity(state.store, 'Admin Claimed', `Initial administrator ${username} provisioned.`, username);
  saveStore(state.store);

  const session = createSession('admin', username, true);
  setSessionCookie(res, ADMIN_COOKIE, session.token, true);
  res.status(201).json({
    token: session.token,
    mustChangePassword: false,
    profile: { username, email, displayName: 'Store Owner' },
  });
});

app.post('/api/admin/login', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(`alog:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a minute before retrying.' });
    return;
  }
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const rememberMe = Boolean(req.body?.rememberMe);

  const state = getActiveAdminState();
  let matched = false;
  let actualUsername = state.envUsername;

  // Once the admin has changed their initial password in SQLite, always verify against SQLite.
  // Use env initial password only before the account is claimed or while mustChangePassword is still true.
  const canUseEnvInitial =
    state.hasEnvPassword &&
    username === state.envUsername.toLowerCase() &&
    (!state.store.admin || state.store.admin.mustChangePassword);

  if (canUseEnvInitial) {
    const envHash = hashPassword(state.envPass, 'env-override-salt-v1');
    matched = verifyPassword(password, envHash.hash, 'env-override-salt-v1');
    if (matched && !state.store.admin) {
      const stored = hashPassword(password);
      state.store.admin = {
        username: state.envUsername,
        email: state.envEmail || 'owner@store.local',
        passwordHash: stored.hash,
        passwordSalt: stored.salt,
        mustChangePassword: true,
        displayName: 'Store Administrator',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      saveStore(state.store);
    }
  } else if (state.store.admin && username === state.store.admin.username.toLowerCase()) {
    matched = verifyPassword(password, state.store.admin.passwordHash, state.store.admin.passwordSalt);
    actualUsername = state.store.admin.username;
  }

  if (!matched) {
    res.status(401).json({ error: 'Incorrect administrator username or password.' });
    return;
  }

  const session = createSession('admin', actualUsername, rememberMe);
  setSessionCookie(res, ADMIN_COOKIE, session.token, rememberMe);
  logActivity(state.store, 'Admin Login', `Signed in successfully`, actualUsername);
  saveStore(state.store);

  res.json({
    token: session.token,
    mustChangePassword: Boolean(state.store.admin?.mustChangePassword),
    profile: {
      username: actualUsername,
      email: state.store.admin?.email || state.envEmail || '',
      displayName: state.store.admin?.displayName || 'Store Administrator',
    },
  });
});

app.post('/api/admin/logout', (req, res) => {
  const { token } = extractToken(req, ADMIN_COOKIE);
  if (token) dbDeleteSession(token);
  clearSessionCookie(res, ADMIN_COOKIE);
  res.json({ ok: true });
});

app.post('/api/admin/change-password', requireAdmin, (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const store = loadStore();
  if (!store.admin) {
    res.status(400).json({ error: 'No administrator record found.' });
    return;
  }
  const state = getActiveAdminState();
  let validCurrent = verifyPassword(currentPassword, store.admin.passwordHash, store.admin.passwordSalt);
  if (!validCurrent && state.hasEnvPassword && store.admin.mustChangePassword) {
    const envHash = hashPassword(state.envPass, 'env-override-salt-v1');
    validCurrent = verifyPassword(currentPassword, envHash.hash, 'env-override-salt-v1');
  }
  if (!validCurrent) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }
  if (newPassword === currentPassword) {
    res.status(400).json({ error: 'Choose a new password different from the current one.' });
    return;
  }
  const { hash, salt } = hashPassword(newPassword);
  store.admin.passwordHash = hash;
  store.admin.passwordSalt = salt;
  store.admin.mustChangePassword = false;
  store.admin.updatedAt = new Date().toISOString();
  logActivity(store, 'Password Changed', 'Administrator updated account password.', store.admin.username);
  saveStore(store);
  res.json({ ok: true, message: 'Password updated successfully.' });
});

// ============================================================
// PROTECTED ADMIN DATA & MANAGEMENT API
// ============================================================

// Real-time Server-Sent Events (SSE) stream for authenticated admins (100% free, no external service)
const adminEventClients = new Set<Response>();

function broadcastAdminEvent(eventName: string, payload: unknown): void {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of adminEventClients) {
    try {
      client.write(frame);
    } catch {
      adminEventClients.delete(client);
    }
  }
}

app.get('/api/admin/events', requireAdminReady, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  adminEventClients.add(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      adminEventClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    adminEventClients.delete(res);
  });
});

app.get('/api/admin/overview', requireAdminReady, (_req, res) => {
  const store = loadStore();
  const todayStr = new Date().toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);

  const nonCancelled = store.orders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
  const totalRevenue = nonCancelled.reduce((s, o) => s + o.totalAmount, 0);
  const todayOrdersList = store.orders.filter((o) => o.createdAt.slice(0, 10) === todayStr);
  const todayRevenue = todayOrdersList
    .filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned')
    .reduce((s, o) => s + o.totalAmount, 0);
  const monthlyRevenue = nonCancelled
    .filter((o) => o.createdAt.slice(0, 7) === monthPrefix)
    .reduce((s, o) => s + o.totalAmount, 0);

  // Daily sales last 7 days
  const dailySales: { label: string; amount: number; orders: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const dayOrders = store.orders.filter((o) => o.createdAt.slice(0, 10) === key && o.orderStatus !== 'Cancelled');
    dailySales.push({
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      amount: dayOrders.reduce((s, o) => s + o.totalAmount, 0),
      orders: dayOrders.length,
    });
  }

  const statuses: OrderStatus[] = [
    'Pending',
    'Confirmed',
    'Processing',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
    'Returned',
    'Delivery Failed',
  ];
  const statusBreakdown = statuses.map((status) => ({
    status,
    count: store.orders.filter((o) => o.orderStatus === status).length,
  }));

  const salesMap = new Map<string, { productId: string; name: string; sku: string; units: number; revenue: number }>();
  for (const o of nonCancelled) {
    for (const item of o.items) {
      const prev = salesMap.get(item.productId) || {
        productId: item.productId,
        name: item.name,
        sku: item.sku,
        units: 0,
        revenue: 0,
      };
      prev.units += item.quantity;
      prev.revenue += item.lineTotal;
      salesMap.set(item.productId, prev);
    }
  }
  const bestSellingProducts = Array.from(salesMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  // Build enriched registered + guest customer summaries (ZERO passwords, hashes, salts, or tokens!)
  const registeredRecords: AdminCustomerRecord[] = store.customers.map((c) => {
    const custOrders = store.orders.filter(
      (o) => o.customerId === c.id || (o.email && o.email.toLowerCase() === c.email.toLowerCase())
    );
    const activeSpend = custOrders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
    return {
      ...publicCustomerView(c),
      accountType: 'Registered',
      totalOrders: custOrders.length,
      pendingOrders: custOrders.filter((o) => ['Pending', 'Confirmed', 'Processing', 'Packed'].includes(o.orderStatus)).length,
      deliveredOrders: custOrders.filter((o) => o.orderStatus === 'Delivered').length,
      cancelledOrders: custOrders.filter((o) => o.orderStatus === 'Cancelled').length,
      totalSpending: activeSpend.reduce((s, o) => s + o.totalAmount, 0),
    };
  });

  const guestMap = new Map<string, AdminCustomerRecord>();
  for (const o of store.orders) {
    if (o.customerId) continue;
    const phoneKey = normalizePhoneTail(o.mobile) || o.mobile;
    const alreadyRegistered = registeredRecords.some((r) => normalizePhoneTail(r.phone) === phoneKey);
    if (alreadyRegistered) continue;
    const existingGuest = guestMap.get(phoneKey) || {
      id: `guest-${phoneKey}`,
      name: o.customerName,
      email: o.email || '',
      phone: o.mobile,
      city: o.city,
      status: 'Active' as const,
      addresses: [
        {
          id: `ga-${o.id}`,
          label: 'Order Delivery',
          province: o.province,
          city: o.city,
          address: o.address,
        },
      ],
      wishlist: [],
      loginCount: 0,
      createdAt: o.createdAt,
      accountType: 'Guest' as const,
      totalOrders: 0,
      pendingOrders: 0,
      deliveredOrders: 0,
      cancelledOrders: 0,
      totalSpending: 0,
    };
    existingGuest.totalOrders += 1;
    if (['Pending', 'Confirmed', 'Processing', 'Packed'].includes(o.orderStatus)) existingGuest.pendingOrders += 1;
    if (o.orderStatus === 'Delivered') existingGuest.deliveredOrders += 1;
    if (o.orderStatus === 'Cancelled') existingGuest.cancelledOrders += 1;
    if (o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned') existingGuest.totalSpending += o.totalAmount;
    guestMap.set(phoneKey, existingGuest);
  }
  const allCustomers = [...registeredRecords, ...Array.from(guestMap.values())];
  const supportTickets: SupportTicket[] = dbListSupportTickets();

  const stats: AdminDashboardStats = {
    totalProducts: store.products.length,
    totalCategories: store.categories.length,
    totalOrders: store.orders.length,
    todayOrders: todayOrdersList.length,
    pendingOrders: store.orders.filter((o) => o.orderStatus === 'Pending').length,
    confirmedOrders: store.orders.filter((o) => o.orderStatus === 'Confirmed').length,
    processingOrders: store.orders.filter((o) => o.orderStatus === 'Processing' || o.orderStatus === 'Packed').length,
    shippedOrders: store.orders.filter((o) => o.orderStatus === 'Shipped' || o.orderStatus === 'Out for Delivery').length,
    deliveredOrders: store.orders.filter((o) => o.orderStatus === 'Delivered').length,
    cancelledOrders: store.orders.filter((o) => o.orderStatus === 'Cancelled').length,
    totalCustomers: allCustomers.length,
    totalRevenue,
    todayRevenue,
    monthlyRevenue,
    lowStockProducts: store.products.filter((p) => p.stock > 0 && p.stock <= 5).length,
    outOfStockProducts: store.products.filter((p) => p.stock <= 0).length,
    pendingPayments: store.orders.filter((o) => o.paymentStatus === 'Pending Verification').length,
    unreadNotifications: store.notifications.filter((n) => !n.read).length,
    dailySales,
    statusBreakdown,
    bestSellingProducts,
  };

  res.json({
    stats,
    products: store.products,
    categories: store.categories,
    subcategories: store.subcategories,
    orders: store.orders,
    customers: allCustomers,
    supportTickets,
    reviews: store.reviews,
    banners: store.banners,
    coupons: store.coupons,
    flashSale: store.flashSale,
    paymentSettings: store.paymentSettings,
    deliverySettings: store.deliverySettings,
    websiteSettings: store.websiteSettings,
    contactMessages: store.contactMessages,
    newsletterSubscribers: store.newsletterSubscribers,
    notifications: store.notifications,
    activityLogs: store.activityLogs.slice(0, 40),
    inventoryTransactions: store.inventoryTransactions.slice(0, 60),
    adminProfile: {
      username: store.admin?.username || getEnvAdminUsername(),
      email: store.admin?.email || '',
      displayName: store.admin?.displayName || 'Store Administrator',
    },
  });
});

// Upload public product/banner/category image
app.post('/api/admin/upload-image', requireAdminReady, (req, res) => {
  try {
    const { dataUrl } = req.body as { dataUrl?: string };
    const saved = sanitizeImageUpload(String(dataUrl || ''), UPLOADS_DIR, 5 * 1024 * 1024);
    res.json({ url: `/uploads/${saved.filename}` });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
  }
});

// Private payment proof screenshot (Admin ONLY)
app.get('/api/admin/proofs/:filename', requireAdminReady, (req, res) => {
  const resolved = safeFilePath(PRIVATE_PROOFS_DIR, req.params.filename);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Payment proof not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// Products CRUD
app.post('/api/admin/products', requireAdminReady, (req, res) => {
  const store = loadStore();
  const body = req.body as Partial<Product>;
  const name = String(body.name || '').trim();
  const sku = String(body.sku || `ORI-${Date.now().toString().slice(-5)}`).trim().toUpperCase();
  if (!name) {
    res.status(400).json({ error: 'Product name is required.' });
    return;
  }
  if (store.products.some((p) => p.sku.toUpperCase() === sku)) {
    res.status(409).json({ error: `Product code ${sku} already exists.` });
    return;
  }
  const image = String(body.image || '/src/assets/images/product_lumen_serum_1798095319655.jpg');
  if (!isSafeHttpOrRelativeUrl(image)) {
    res.status(400).json({ error: 'Invalid product image URL.' });
    return;
  }
  const originalPrice = Math.max(0, Number(body.originalPrice) || 0);
  const discountedPrice = Math.max(0, Number(body.discountedPrice) || originalPrice);
  const product: Product = {
    id: `prod-${crypto.randomUUID()}`,
    sku,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    categoryId: String(body.categoryId || 'cat-skincare'),
    subcategory: String(body.subcategory || ''),
    image,
    gallery: Array.isArray(body.gallery) && body.gallery.length ? body.gallery.filter(isSafeHttpOrRelativeUrl) : [image],
    originalPrice,
    discountedPrice,
    shortDescription: String(body.shortDescription || '').trim(),
    description: String(body.description || body.shortDescription || '').trim(),
    benefits: Array.isArray(body.benefits) ? body.benefits.filter(Boolean) : [],
    ingredients: String(body.ingredients || ''),
    howToUse: String(body.howToUse || ''),
    sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes : ['Standard'],
    shades: Array.isArray(body.shades) ? body.shades : [],
    stock: Math.max(0, Math.floor(Number(body.stock) || 0)),
    rating: 0,
    reviewCount: 0,
    active: body.active !== false,
    featured: Boolean(body.featured),
    bestSeller: Boolean(body.bestSeller),
    newArrival: Boolean(body.newArrival),
    trending: Boolean(body.trending),
    isSample: false,
    createdAt: new Date().toISOString(),
  };
  store.products.unshift(product);
  const actor = (req as Request & { adminUser?: string }).adminUser || 'admin';
  logActivity(store, 'Product Created', `${product.name} (${product.sku})`, actor);
  saveStore(store);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = store.products[idx];
  const body = req.body as Partial<Product>;
  if (body.image && !isSafeHttpOrRelativeUrl(body.image)) {
    res.status(400).json({ error: 'Invalid product image URL.' });
    return;
  }
  const safeImage = body.image && isSafeHttpOrRelativeUrl(body.image) ? String(body.image) : existing.image;
  const safeGallery = Array.isArray(body.gallery)
    ? Array.from(new Set([safeImage, ...body.gallery.filter((u): u is string => typeof u === 'string' && isSafeHttpOrRelativeUrl(u))]))
    : Array.from(new Set([safeImage, ...existing.gallery.filter(isSafeHttpOrRelativeUrl)]));
  const updated: Product = {
    ...existing,
    id: existing.id,
    name: body.name !== undefined ? String(body.name).trim() || existing.name : existing.name,
    sku: body.sku !== undefined ? String(body.sku).trim().toUpperCase() || existing.sku : existing.sku,
    slug:
      body.name !== undefined
        ? String(body.name)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || existing.slug
        : existing.slug,
    categoryId: body.categoryId !== undefined ? String(body.categoryId) : existing.categoryId,
    subcategory: body.subcategory !== undefined ? String(body.subcategory).trim() : existing.subcategory,
    image: safeImage,
    gallery: safeGallery.length ? safeGallery : [safeImage],
    shortDescription: body.shortDescription !== undefined ? String(body.shortDescription) : existing.shortDescription,
    description: body.description !== undefined ? String(body.description) : existing.description,
    ingredients: body.ingredients !== undefined ? String(body.ingredients) : existing.ingredients,
    howToUse: body.howToUse !== undefined ? String(body.howToUse) : existing.howToUse,
    benefits: Array.isArray(body.benefits) ? body.benefits.map(String) : existing.benefits,
    sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes.map(String) : existing.sizes,
    shades: Array.isArray(body.shades) ? body.shades : existing.shades,
    active: body.active !== undefined ? Boolean(body.active) : existing.active,
    featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
    bestSeller: body.bestSeller !== undefined ? Boolean(body.bestSeller) : existing.bestSeller,
    newArrival: body.newArrival !== undefined ? Boolean(body.newArrival) : existing.newArrival,
    trending: body.trending !== undefined ? Boolean(body.trending) : existing.trending,
    originalPrice: body.originalPrice !== undefined ? Math.max(0, Number(body.originalPrice) || 0) : existing.originalPrice,
    discountedPrice:
      body.discountedPrice !== undefined ? Math.max(0, Number(body.discountedPrice) || 0) : existing.discountedPrice,
    stock: body.stock !== undefined ? Math.max(0, Math.floor(Number(body.stock) || 0)) : existing.stock,
  };
  if (updated.stock !== existing.stock) {
    store.inventoryTransactions.unshift({
      id: `inv-${crypto.randomUUID()}`,
      productId: updated.id,
      sku: updated.sku,
      productName: updated.name,
      change: updated.stock - existing.stock,
      reason: 'Manual admin adjustment',
      createdAt: new Date().toISOString(),
    });
  }
  store.products[idx] = updated;
  const actor = (req as Request & { adminUser?: string }).adminUser || 'admin';
  logActivity(store, 'Product Updated', `${updated.name} (${updated.sku})`, actor);
  saveStore(store);
  res.json({ product: updated });
});

app.delete('/api/admin/products/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const prod = store.products[idx];
  const linked = store.orders.some((o) => o.items.some((i) => i.productId === prod.id));
  const actor = (req as Request & { adminUser?: string }).adminUser || 'admin';
  if (linked) {
    prod.active = false;
    logActivity(store, 'Product Archived', `${prod.name} archived (linked to orders).`, actor);
    saveStore(store);
    res.json({ archived: true, product: prod });
    return;
  }
  store.products.splice(idx, 1);
  logActivity(store, 'Product Deleted', `${prod.name} (${prod.sku}) removed.`, actor);
  saveStore(store);
  res.json({ deleted: true });
});

// Clear all sample products in 1 click
app.post('/api/admin/products/clear-samples', requireAdminReady, (req, res) => {
  const store = loadStore();
  const before = store.products.length;
  store.products = store.products.filter(
    (p) => !p.isSample || store.orders.some((o) => o.items.some((i) => i.productId === p.id))
  );
  const removed = before - store.products.length;
  const actor = (req as Request & { adminUser?: string }).adminUser || 'admin';
  logActivity(store, 'Sample Products Cleared', `Removed ${removed} sample items.`, actor);
  saveStore(store);
  res.json({ removed });
});

// Categories & Subcategories CRUD
app.post('/api/admin/categories', requireAdminReady, (req, res) => {
  const store = loadStore();
  const name = String(req.body?.name || '').trim();
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const cat = {
    id: `cat-${crypto.randomUUID()}`,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: String(req.body?.description || ''),
    image: isSafeHttpOrRelativeUrl(req.body?.image)
      ? String(req.body?.image || '/src/assets/images/product_lumen_serum_1798095319655.jpg')
      : '/src/assets/images/product_lumen_serum_1798095319655.jpg',
    active: req.body?.active !== false,
    sortOrder: Number(req.body?.sortOrder) || store.categories.length + 1,
  };
  store.categories.push(cat);
  saveStore(store);
  res.status(201).json({ category: cat });
});

app.put('/api/admin/categories/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const cat = store.categories.find((c) => c.id === req.params.id);
  if (!cat) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  if (req.body?.name) cat.name = String(req.body.name).trim();
  if (req.body?.description !== undefined) cat.description = String(req.body.description);
  if (req.body?.active !== undefined) cat.active = Boolean(req.body.active);
  if (req.body?.sortOrder !== undefined) cat.sortOrder = Number(req.body.sortOrder) || cat.sortOrder;
  if (req.body?.image && isSafeHttpOrRelativeUrl(req.body.image)) cat.image = String(req.body.image);
  saveStore(store);
  res.json({ category: cat });
});

app.delete('/api/admin/categories/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  store.categories = store.categories.filter((c) => c.id !== req.params.id);
  saveStore(store);
  res.json({ deleted: true });
});

app.post('/api/admin/subcategories', requireAdminReady, (req, res) => {
  const store = loadStore();
  const name = String(req.body?.name || '').trim();
  const categoryId = String(req.body?.categoryId || '').trim();
  if (!name || !categoryId) {
    res.status(400).json({ error: 'Category and subcategory name are required.' });
    return;
  }
  const sub = {
    id: `sub-${crypto.randomUUID()}`,
    categoryId,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    active: true,
  };
  store.subcategories.push(sub);
  saveStore(store);
  res.status(201).json({ subcategory: sub });
});

app.delete('/api/admin/subcategories/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  store.subcategories = store.subcategories.filter((s) => s.id !== req.params.id);
  saveStore(store);
  res.json({ deleted: true });
});

// Orders Management & Tracking Updates
app.put('/api/admin/orders/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const prevStatus = order.orderStatus;
  if (req.body?.orderStatus) order.orderStatus = req.body.orderStatus as OrderStatus;
  if (req.body?.paymentStatus) order.paymentStatus = req.body.paymentStatus as PaymentStatus;
  if (req.body?.courier !== undefined) order.courier = String(req.body.courier).slice(0, 80);
  if (req.body?.trackingNumber !== undefined) order.trackingNumber = String(req.body.trackingNumber).slice(0, 80);
  if (req.body?.courierTrackingUrl !== undefined) {
    const rawUrl = String(req.body.courierTrackingUrl).trim().slice(0, 300);
    if (rawUrl && !isSafeHttpOrRelativeUrl(rawUrl)) {
      res.status(400).json({ error: 'Courier tracking URL must start with https:// or http://.' });
      return;
    }
    order.courierTrackingUrl = rawUrl;
  }
  if (req.body?.estimatedDeliveryDate !== undefined) {
    order.estimatedDeliveryDate = String(req.body.estimatedDeliveryDate).slice(0, 40);
  }
  if (req.body?.deliveryNotes !== undefined) {
    order.deliveryNotes = String(req.body.deliveryNotes).slice(0, 400);
  }
  if (req.body?.internalNotes !== undefined) order.internalNotes = String(req.body.internalNotes).slice(0, 800);
  if (req.body?.archived !== undefined) order.archived = Boolean(req.body.archived);

  // Restore inventory safely ONCE when moving to Cancelled or Returned
  if (
    (order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned') &&
    prevStatus !== 'Cancelled' &&
    prevStatus !== 'Returned' &&
    !order.stockRestored
  ) {
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock += item.quantity;
        store.inventoryTransactions.unshift({
          id: `inv-${crypto.randomUUID()}`,
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          change: item.quantity,
          reason: `Restored from ${order.orderStatus} order ${order.orderNumber}`,
          createdAt: new Date().toISOString(),
        });
      }
    }
    order.stockRestored = true;
  }

  order.updatedAt = new Date().toISOString();
  const actor = (req as Request & { adminUser?: string }).adminUser || 'admin';
  const statusNote = req.body?.statusNote
    ? String(req.body.statusNote).trim().slice(0, 240)
    : order.deliveryNotes || `Status updated to ${order.orderStatus}`;
  logActivity(
    store,
    'Order Updated',
    `${order.orderNumber} (${order.trackingId}) -> ${order.orderStatus} / ${order.paymentStatus}`,
    actor
  );
  saveStore(store);
  if (order.orderStatus !== prevStatus || req.body?.statusNote) {
    dbAddOrderStatusHistory(order.id, order.orderStatus, statusNote, actor);
  }
  order.statusHistory = dbGetOrderStatusHistory(order.id);
  res.json({ order });
});

// CSV Exports
app.get('/api/admin/export/products.csv', requireAdminReady, (_req, res) => {
  const store = loadStore();
  const header = ['SKU', 'Name', 'Category', 'Subcategory', 'Original PKR', 'Discounted PKR', 'Stock', 'Active']
    .map(sanitizeCsvCell)
    .join(',');
  const rows = store.products.map((p) =>
    [p.sku, p.name, p.categoryId, p.subcategory, p.originalPrice, p.discountedPrice, p.stock, p.active]
      .map(sanitizeCsvCell)
      .join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="oriflame-products.csv"');
  res.send([header, ...rows].join('\n'));
});

app.get('/api/admin/export/orders.csv', requireAdminReady, (_req, res) => {
  const store = loadStore();
  const header = [
    'Order Number',
    'Tracking Number',
    'Date',
    'Customer',
    'Mobile',
    'City',
    'Address',
    'Payment Method',
    'Payment Status',
    'Order Status',
    'Total PKR',
  ]
    .map(sanitizeCsvCell)
    .join(',');
  const rows = store.orders.map((o) =>
    [
      o.orderNumber,
      o.trackingId || o.orderNumber,
      o.createdAt,
      o.customerName,
      o.mobile,
      o.city,
      o.address,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.totalAmount,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="oriflame-orders.csv"');
  res.send([header, ...rows].join('\n'));
});

// Coupons CRUD
app.post('/api/admin/coupons', requireAdminReady, (req, res) => {
  const store = loadStore();
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'Coupon code is required.' });
    return;
  }
  const coupon = {
    id: `cpn-${crypto.randomUUID()}`,
    code,
    type: req.body?.type === 'fixed' ? ('fixed' as const) : ('percentage' as const),
    value: Math.max(1, Number(req.body?.value) || 10),
    minOrderAmount: Math.max(0, Number(req.body?.minOrderAmount) || 0),
    usageLimit: Math.max(1, Number(req.body?.usageLimit) || 100),
    usedCount: 0,
    expiresAt: String(req.body?.expiresAt || new Date(Date.now() + 30 * 86400000).toISOString()),
    active: req.body?.active !== false,
  };
  store.coupons.unshift(coupon);
  saveStore(store);
  res.status(201).json({ coupon });
});

app.put('/api/admin/coupons/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const c = store.coupons.find((x) => x.id === req.params.id);
  if (!c) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  if (req.body?.active !== undefined) c.active = Boolean(req.body.active);
  if (req.body?.value !== undefined) c.value = Math.max(1, Number(req.body.value) || c.value);
  if (req.body?.minOrderAmount !== undefined) c.minOrderAmount = Math.max(0, Number(req.body.minOrderAmount));
  if (req.body?.usageLimit !== undefined) c.usageLimit = Math.max(1, Number(req.body.usageLimit));
  saveStore(store);
  res.json({ coupon: c });
});

app.delete('/api/admin/coupons/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
  saveStore(store);
  res.json({ deleted: true });
});

// Reviews moderation
app.put('/api/admin/reviews/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const rev = store.reviews.find((r) => r.id === req.params.id);
  if (!rev) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  if (['Pending', 'Approved', 'Rejected'].includes(req.body?.status)) {
    rev.status = req.body.status;
  }
  if (req.body?.adminReply !== undefined) {
    rev.adminReply = String(req.body.adminReply).slice(0, 500);
  }
  // Recalculate product rating from approved reviews only
  const approved = store.reviews.filter((r) => r.productId === rev.productId && r.status === 'Approved');
  const prod = store.products.find((p) => p.id === rev.productId);
  if (prod) {
    prod.reviewCount = approved.length;
    prod.rating = approved.length
      ? Number((approved.reduce((s, r) => s + r.rating, 0) / approved.length).toFixed(1))
      : 0;
  }
  saveStore(store);
  res.json({ review: rev });
});

app.delete('/api/admin/reviews/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  store.reviews = store.reviews.filter((r) => r.id !== req.params.id);
  saveStore(store);
  res.json({ deleted: true });
});

// Banners, Flash Sale, Settings
app.put('/api/admin/banners/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const banner = store.banners.find((b) => b.id === req.params.id);
  if (!banner) {
    res.status(404).json({ error: 'Banner not found.' });
    return;
  }
  Object.assign(banner, {
    kicker: req.body?.kicker !== undefined ? String(req.body.kicker) : banner.kicker,
    headline: req.body?.headline !== undefined ? String(req.body.headline) : banner.headline,
    subline: req.body?.subline !== undefined ? String(req.body.subline) : banner.subline,
    ctaLabel: req.body?.ctaLabel !== undefined ? String(req.body.ctaLabel) : banner.ctaLabel,
    ctaTarget: req.body?.ctaTarget !== undefined ? String(req.body.ctaTarget) : banner.ctaTarget,
    image:
      req.body?.image && isSafeHttpOrRelativeUrl(req.body.image) ? String(req.body.image) : banner.image,
    active: req.body?.active !== undefined ? Boolean(req.body.active) : banner.active,
  });
  saveStore(store);
  res.json({ banner });
});

app.put('/api/admin/settings', requireAdminReady, (req, res) => {
  const store = loadStore();
  if (req.body?.websiteSettings) {
    const incoming = { ...req.body.websiteSettings };
    if (incoming.whatsappNumber !== undefined) {
      const digits = String(incoming.whatsappNumber || '').replace(/\D/g, '');
      if (digits.startsWith('0092')) incoming.whatsappNumber = digits.slice(2);
      else if (digits.startsWith('92')) incoming.whatsappNumber = digits;
      else if (digits.startsWith('0') && digits.length >= 10) incoming.whatsappNumber = `92${digits.slice(1)}`;
      else if (digits.length === 10 && digits.startsWith('3')) incoming.whatsappNumber = `92${digits}`;
      else incoming.whatsappNumber = digits || '923068439298';
    }
    store.websiteSettings = { ...store.websiteSettings, ...incoming };
  }
  if (req.body?.paymentSettings) {
    store.paymentSettings = { ...store.paymentSettings, ...req.body.paymentSettings };
  }
  if (req.body?.deliverySettings) {
    store.deliverySettings = { ...store.deliverySettings, ...req.body.deliverySettings };
  }
  if (req.body?.flashSale) {
    store.flashSale = { ...store.flashSale, ...req.body.flashSale };
  }
  const actor = (req as Request & { adminUser?: string }).adminUser || 'admin';
  logActivity(store, 'Settings Saved', 'Updated store, payment, delivery, or campaign settings.', actor);
  saveStore(store);
  res.json({
    websiteSettings: store.websiteSettings,
    paymentSettings: store.paymentSettings,
    deliverySettings: store.deliverySettings,
    flashSale: store.flashSale,
  });
});

app.post('/api/admin/notifications/read-all', requireAdminReady, (_req, res) => {
  const store = loadStore();
  for (const n of store.notifications) n.read = true;
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/admin/notifications/:id/read', requireAdminReady, (req, res) => {
  const store = loadStore();
  const target = store.notifications.find((n) => n.id === req.params.id);
  if (target) {
    target.read = true;
    saveStore(store);
  }
  res.json({ ok: true });
});

// Admin Customer Management (NEVER exposes passwords, hashes, salts, or tokens!)
app.get('/api/admin/customers/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const id = String(req.params.id);
  if (id.startsWith('guest-')) {
    const phoneTail = id.slice(6);
    const guestOrders = store.orders.filter((o) => !o.customerId && normalizePhoneTail(o.mobile) === phoneTail);
    if (!guestOrders.length) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const first = guestOrders[0];
    const active = guestOrders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
    res.json({
      customer: {
        id,
        name: first.customerName,
        email: first.email || '',
        phone: first.mobile,
        city: first.city,
        status: 'Active',
        accountType: 'Guest',
        addresses: [{ id: `ga-${first.id}`, label: 'Order Address', province: first.province, city: first.city, address: first.address }],
        wishlist: [],
        loginCount: 0,
        createdAt: first.createdAt,
        totalOrders: guestOrders.length,
        pendingOrders: guestOrders.filter((o) => ['Pending', 'Confirmed', 'Processing', 'Packed'].includes(o.orderStatus)).length,
        deliveredOrders: guestOrders.filter((o) => o.orderStatus === 'Delivered').length,
        cancelledOrders: guestOrders.filter((o) => o.orderStatus === 'Cancelled').length,
        totalSpending: active.reduce((s, o) => s + o.totalAmount, 0),
        loginHistory: [],
      },
      orders: guestOrders,
      tickets: dbListSupportTickets().filter((t) => normalizePhoneTail(t.phone) === phoneTail),
    });
    return;
  }

  const c = store.customers.find((x) => x.id === id);
  if (!c) {
    res.status(404).json({ error: 'Customer not found.' });
    return;
  }
  const orders = store.orders.filter(
    (o) => o.customerId === c.id || (o.email && o.email.toLowerCase() === c.email.toLowerCase())
  );
  const active = orders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
  res.json({
    customer: {
      ...publicCustomerView(c),
      accountType: 'Registered',
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => ['Pending', 'Confirmed', 'Processing', 'Packed'].includes(o.orderStatus)).length,
      deliveredOrders: orders.filter((o) => o.orderStatus === 'Delivered').length,
      cancelledOrders: orders.filter((o) => o.orderStatus === 'Cancelled').length,
      totalSpending: active.reduce((s, o) => s + o.totalAmount, 0),
      loginHistory: dbGetCustomerLoginHistory(c.id),
    },
    orders,
    tickets: dbListSupportTickets(c.id),
  });
});

app.put('/api/admin/customers/:id/status', requireAdminReady, (req, res) => {
  const store = loadStore();
  const c = store.customers.find((x) => x.id === req.params.id);
  if (!c) {
    res.status(404).json({ error: 'Registered customer not found.' });
    return;
  }
  const nextStatus = req.body?.status === 'Blocked' ? 'Blocked' : 'Active';
  c.status = nextStatus;
  c.updatedAt = new Date().toISOString();
  const actor = (req as Request & { adminUser?: string }).adminUser || 'admin';
  logActivity(store, 'Customer Status Changed', `${c.name} (${c.email}) -> ${nextStatus}`, actor);
  saveStore(store);
  res.json({ customer: publicCustomerView(c) });
});

app.get('/api/admin/export/customers.csv', requireAdminReady, (_req, res) => {
  const store = loadStore();
  const header = ['Customer ID', 'Type', 'Full Name', 'Email', 'Mobile', 'City', 'Status', 'Total Logins', 'Last Login', 'Total Orders', 'Total Spending PKR', 'Registered At']
    .map(sanitizeCsvCell)
    .join(',');
  const rows = store.customers.map((c) => {
    const orders = store.orders.filter(
      (o) => o.customerId === c.id || (o.email && o.email.toLowerCase() === c.email.toLowerCase())
    );
    const spending = orders
      .filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned')
      .reduce((s, o) => s + o.totalAmount, 0);
    return [
      c.id,
      'Registered',
      c.name,
      c.email,
      c.phone,
      c.city || '',
      c.status || 'Active',
      c.loginCount || 0,
      c.lastLoginAt || '',
      orders.length,
      spending,
      c.createdAt,
    ]
      .map(sanitizeCsvCell)
      .join(',');
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="oriflame-customers.csv"');
  res.send([header, ...rows].join('\n'));
});

// Admin Support Tickets Management
app.post('/api/admin/support/:id/reply', requireAdminReady, (req, res) => {
  const ticket = dbGetSupportTicketById(String(req.params.id), false);
  if (!ticket) {
    res.status(404).json({ error: 'Support ticket not found.' });
    return;
  }
  const body = String(req.body?.message || '').trim().slice(0, 2000);
  if (body.length < 2) {
    res.status(400).json({ error: 'Reply message cannot be empty.' });
    return;
  }
  const actor = (req as Request & { adminUser?: string }).adminUser || 'Store Support';
  const updated = dbAddSupportMessage(ticket.id, 'admin', actor, body, 'Replied');
  res.json({ ticket: updated });
});

app.put('/api/admin/support/:id/status', requireAdminReady, (req, res) => {
  const allowed = ['New', 'Read', 'Replied', 'Resolved', 'Archived'];
  const status = String(req.body?.status || '');
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid ticket status.' });
    return;
  }
  const updated = dbUpdateSupportTicketStatus(String(req.params.id), status as SupportTicket['status']);
  if (!updated) {
    res.status(404).json({ error: 'Support ticket not found.' });
    return;
  }
  res.json({ ticket: updated });
});

app.put('/api/admin/messages/:id', requireAdminReady, (req, res) => {
  const store = loadStore();
  const m = store.contactMessages.find((x) => x.id === req.params.id);
  if (m && ['New', 'Read', 'Resolved'].includes(req.body?.status)) {
    m.status = req.body.status;
    saveStore(store);
  }
  res.json({ ok: true });
});

// Always return valid JSON for unknown /api/* routes (never fall through to HTML index.html)
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.path}` });
});

// Global JSON error handler for malformed JSON bodies, oversized payloads, and unexpected server errors
app.use((err: Error & { status?: number; type?: string }, req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err)) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    res.status(413).json({ error: 'Uploaded data is too large. Please use a smaller image.' });
    return;
  }
  console.error(`Server error on ${req.method} ${req.path}:`, err);
  if (res.headersSent) return;
  if (req.path.startsWith('/api/')) {
    res.status(500).json({ error: 'Internal server error. Please try again.' });
    return;
  }
  res.status(500).type('text/plain').send('Internal Server Error');
});

// ============================================================
// VITE DEV / PRODUCTION STATIC SERVING
// ============================================================

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ORIFLAME server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
