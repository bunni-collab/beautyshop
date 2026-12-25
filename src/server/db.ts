import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AdminActivityLog,
  AdminNotification,
  Banner,
  Category,
  ContactMessage,
  Coupon,
  CustomerAccount,
  CustomerLoginLog,
  DeliverySettings,
  FlashSale,
  InventoryTransaction,
  NewsletterSubscriber,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistoryEntry,
  PaymentSettings,
  Product,
  Review,
  Subcategory,
  SupportMessage,
  SupportTicket,
  WebsiteSettings,
} from '../types.ts';
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_DELIVERY_SETTINGS,
  SEED_FLASH_SALE,
  SEED_PAYMENT_SETTINGS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SUBCATEGORIES,
  SEED_WEBSITE_SETTINGS,
} from './seedData.ts';

export interface AdminRecord {
  username: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  mustChangePassword: boolean;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRecord extends CustomerAccount {
  passwordHash: string;
  passwordSalt: string;
}

export interface SessionRecord {
  token: string;
  role: 'admin' | 'customer';
  subject: string;
  expiresAt: number;
  rememberMe: boolean;
}

export interface StoreSchema {
  admin: AdminRecord | null;
  categories: Category[];
  subcategories: Subcategory[];
  products: Product[];
  reviews: Review[];
  banners: Banner[];
  coupons: Coupon[];
  flashSale: FlashSale;
  paymentSettings: PaymentSettings;
  deliverySettings: DeliverySettings;
  websiteSettings: WebsiteSettings;
  orders: Order[];
  customers: CustomerRecord[];
  contactMessages: ContactMessage[];
  newsletterSubscribers: NewsletterSubscriber[];
  activityLogs: AdminActivityLog[];
  notifications: AdminNotification[];
  inventoryTransactions: InventoryTransaction[];
  processedIdempotencyKeys: string[];
  orderCounter: number;
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const PRIVATE_PROOFS_DIR = path.join(DATA_DIR, 'private-proofs');
export const SQLITE_DB_PATH = path.join(DATA_DIR, 'oriflame.sqlite');
const LEGACY_JSON_PATH = path.join(DATA_DIR, 'store.json');

export function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_PROOFS_DIR, { recursive: true });
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function createInitialStore(): StoreSchema {
  return {
    admin: null,
    categories: structuredClone(SEED_CATEGORIES),
    subcategories: structuredClone(SEED_SUBCATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    reviews: structuredClone(SEED_REVIEWS),
    banners: structuredClone(SEED_BANNERS),
    coupons: structuredClone(SEED_COUPONS),
    flashSale: structuredClone(SEED_FLASH_SALE),
    paymentSettings: structuredClone(SEED_PAYMENT_SETTINGS),
    deliverySettings: structuredClone(SEED_DELIVERY_SETTINGS),
    websiteSettings: structuredClone(SEED_WEBSITE_SETTINGS),
    orders: [],
    customers: [],
    contactMessages: [],
    newsletterSubscribers: [],
    activityLogs: [],
    notifications: [],
    inventoryTransactions: [],
    processedIdempotencyKeys: [],
    orderCounter: 1000,
  };
}

let dbInstance: DatabaseSync | null = null;
let cachedStore: StoreSchema | null = null;

function getDb(): DatabaseSync {
  ensureDirectories();
  if (dbInstance) return dbInstance;

  const db = new DatabaseSync(SQLITE_DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  // Automatically create all local SQLite tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_accounts (
      username TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      must_change_password INTEGER NOT NULL DEFAULT 0,
      display_name TEXT NOT NULL DEFAULT 'Store Administrator',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      subject TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      remember_me INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS subcategories (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      category_id TEXT NOT NULL,
      subcategory TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      gallery_json TEXT NOT NULL DEFAULT '[]',
      original_price REAL NOT NULL DEFAULT 0,
      discounted_price REAL NOT NULL DEFAULT 0,
      short_description TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      benefits_json TEXT NOT NULL DEFAULT '[]',
      ingredients TEXT NOT NULL DEFAULT '',
      how_to_use TEXT NOT NULL DEFAULT '',
      sizes_json TEXT NOT NULL DEFAULT '[]',
      shades_json TEXT NOT NULL DEFAULT '[]',
      stock INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      best_seller INTEGER NOT NULL DEFAULT 0,
      new_arrival INTEGER NOT NULL DEFAULT 0,
      trending INTEGER NOT NULL DEFAULT 0,
      is_sample INTEGER NOT NULL DEFAULT 0,
      image_tone TEXT DEFAULT 'default',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      customer_id TEXT,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      admin_reply TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS banners (
      id TEXT PRIMARY KEY,
      kicker TEXT NOT NULL DEFAULT '',
      headline TEXT NOT NULL,
      subline TEXT NOT NULL DEFAULT '',
      cta_label TEXT NOT NULL DEFAULT '',
      cta_target TEXT NOT NULL DEFAULT '',
      secondary_label TEXT,
      secondary_target TEXT,
      image TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      value REAL NOT NULL,
      min_order_amount REAL NOT NULL DEFAULT 0,
      usage_limit INTEGER NOT NULL DEFAULT 100,
      used_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      eligible_category_ids_json TEXT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      tracking_token TEXT NOT NULL,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      mobile TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      email TEXT,
      province TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      landmark TEXT,
      postal_code TEXT,
      notes TEXT,
      subtotal REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT,
      delivery_fee REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      transaction_id TEXT,
      payment_proof_file TEXT,
      order_status TEXT NOT NULL,
      courier TEXT,
      tracking_number TEXT,
      internal_notes TEXT,
      stock_restored INTEGER NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      sku TEXT NOT NULL,
      name TEXT NOT NULL,
      image TEXT NOT NULL DEFAULT '',
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      selected_shade TEXT,
      selected_size TEXT,
      line_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      addresses_json TEXT NOT NULL DEFAULT '[]',
      wishlist_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      action TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      actor TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_transactions (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      sku TEXT NOT NULL,
      product_name TEXT NOT NULL,
      change_qty INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_profiles (
      customer_id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      last_login_at TEXT,
      login_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customer_addresses (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT 'Home',
      province TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      landmark TEXT NOT NULL DEFAULT '',
      postal_code TEXT NOT NULL DEFAULT '',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customer_login_history (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      method TEXT NOT NULL DEFAULT 'password',
      ip_address TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customer_sessions (
      token TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      remember_me INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_tracking (
      order_id TEXT PRIMARY KEY,
      tracking_id TEXT NOT NULL UNIQUE,
      tracking_token TEXT NOT NULL,
      courier_name TEXT NOT NULL DEFAULT '',
      courier_tracking_number TEXT NOT NULL DEFAULT '',
      courier_tracking_url TEXT NOT NULL DEFAULT '',
      estimated_delivery_date TEXT NOT NULL DEFAULT '',
      delivery_notes TEXT NOT NULL DEFAULT '',
      current_status TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_status_history (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      actor TEXT NOT NULL DEFAULT 'system',
      created_at TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(customer_id, product_id),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_notifications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      entity_type TEXT,
      entity_id TEXT,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      ticket_number TEXT NOT NULL UNIQUE,
      access_token TEXT NOT NULL,
      customer_id TEXT,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      order_ref TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_messages (
      id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
    );
  `);

  // Safe idempotent column migrations for existing databases (never drops data)
  ensureColumn(db, 'orders', 'tracking_id', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'courier_tracking_url', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'estimated_delivery_date', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'delivery_notes', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'customers', 'city', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'customers', 'status', "TEXT NOT NULL DEFAULT 'Active'");
  ensureColumn(db, 'customers', 'last_login_at', 'TEXT');
  ensureColumn(db, 'customers', 'login_count', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'customers', 'updated_at', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'notifications', 'type', "TEXT NOT NULL DEFAULT 'info'");
  ensureColumn(db, 'notifications', 'entity_type', 'TEXT');
  ensureColumn(db, 'notifications', 'entity_id', 'TEXT');

  // Backfill unique tracking_id on any legacy orders missing one
  const missingTrackingOrders = db
    .prepare("SELECT id, order_number, created_at, order_status FROM orders WHERE tracking_id = '' OR tracking_id IS NULL")
    .all();
  for (const row of missingTrackingOrders) {
    const tid = generateTrackingId();
    db.prepare('UPDATE orders SET tracking_id = ? WHERE id = ?').run(tid, String(row.id));
    const existingHist = db
      .prepare('SELECT COUNT(*) AS c FROM order_status_history WHERE order_id = ?')
      .get(String(row.id));
    if (Number(existingHist?.c || 0) === 0) {
      db.prepare(
        'INSERT INTO order_status_history (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(`osh-${crypto.randomUUID()}`, String(row.id), String(row.order_status || 'Pending'), 'Order placed', 'system', String(row.created_at));
    }
  }

  // Performance indexes for orders, tracking, customer accounts, sessions, and support tickets
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_orders_tracking_id ON orders(tracking_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);
    CREATE INDEX IF NOT EXISTS idx_customer_login_history_customer_id ON customer_login_history(customer_id);
    CREATE INDEX IF NOT EXISTS idx_support_tickets_customer_id ON support_tickets(customer_id);
    CREATE INDEX IF NOT EXISTS idx_support_messages_ticket_id ON support_messages(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_subject ON sessions(subject);
    CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category_id, active);
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
  `);

  dbInstance = db;
  return db;
}

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => String(c.name));
  if (!cols.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export function generateTrackingId(): string {
  // 16 cryptographically random bytes = 128 bits of entropy, non-sequential and unguessable
  const hex = crypto.randomBytes(16).toString('hex').toUpperCase();
  return `ORF-${hex.slice(0, 8)}-${hex.slice(8, 16)}-${hex.slice(16, 24)}-${hex.slice(24, 32)}`;
}

export function generateTicketNumber(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(5);
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  const year = new Date().getFullYear();
  return `SUP-${year}-${suffix}`;
}

function parseJson<T>(raw: unknown, fallback: T): T {
  try {
    return raw ? (JSON.parse(String(raw)) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function initDatabase(): StoreSchema {
  const db = getDb();
  const initialized = db.prepare('SELECT value_json FROM store_settings WHERE key = ?').get('db_initialized');
  if (!initialized) {
    let seed = createInitialStore();
    // Migrate seamlessly from legacy store.json if present
    if (fs.existsSync(LEGACY_JSON_PATH)) {
      try {
        const legacy = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf8')) as Partial<StoreSchema>;
        seed = {
          ...seed,
          ...legacy,
          paymentSettings: { ...seed.paymentSettings, ...(legacy.paymentSettings || {}) },
          deliverySettings: { ...seed.deliverySettings, ...(legacy.deliverySettings || {}) },
          websiteSettings: { ...seed.websiteSettings, ...(legacy.websiteSettings || {}) },
          flashSale: { ...seed.flashSale, ...(legacy.flashSale || {}) },
        };
      } catch {
        // Fallback to clean seed
      }
    }
    saveStore(seed);
    db.prepare('INSERT OR REPLACE INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'db_initialized',
      'true',
      new Date().toISOString()
    );
  }
  return loadStore();
}

export function loadStore(): StoreSchema {
  if (cachedStore) return cachedStore;
  const db = getDb();

  const initialized = db.prepare('SELECT value_json FROM store_settings WHERE key = ?').get('db_initialized');
  if (!initialized) {
    return initDatabase();
  }

  const base = createInitialStore();

  const adminRow = db.prepare('SELECT * FROM admin_accounts LIMIT 1').get();
  const admin: AdminRecord | null = adminRow
    ? {
        username: String(adminRow.username),
        email: String(adminRow.email),
        passwordHash: String(adminRow.password_hash),
        passwordSalt: String(adminRow.password_salt),
        mustChangePassword: Boolean(adminRow.must_change_password),
        displayName: String(adminRow.display_name),
        createdAt: String(adminRow.created_at),
        updatedAt: String(adminRow.updated_at),
      }
    : null;

  const categories: Category[] = db
    .prepare('SELECT * FROM categories ORDER BY sort_order ASC')
    .all()
    .map((r) => ({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      description: String(r.description),
      image: String(r.image),
      active: Boolean(r.active),
      sortOrder: Number(r.sort_order),
    }));

  const subcategories: Subcategory[] = db
    .prepare('SELECT * FROM subcategories')
    .all()
    .map((r) => ({
      id: String(r.id),
      categoryId: String(r.category_id),
      name: String(r.name),
      slug: String(r.slug),
      active: Boolean(r.active),
    }));

  const products: Product[] = db
    .prepare('SELECT * FROM products ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: String(r.id),
      sku: String(r.sku),
      name: String(r.name),
      slug: String(r.slug),
      categoryId: String(r.category_id),
      subcategory: String(r.subcategory),
      image: String(r.image),
      gallery: parseJson<string[]>(r.gallery_json, []),
      originalPrice: Number(r.original_price),
      discountedPrice: Number(r.discounted_price),
      shortDescription: String(r.short_description),
      description: String(r.description),
      benefits: parseJson<string[]>(r.benefits_json, []),
      ingredients: String(r.ingredients),
      howToUse: String(r.how_to_use),
      sizes: parseJson<string[]>(r.sizes_json, ['Standard']),
      shades: parseJson<{ name: string; hex: string }[]>(r.shades_json, []),
      stock: Number(r.stock),
      rating: Number(r.rating),
      reviewCount: Number(r.review_count),
      active: Boolean(r.active),
      featured: Boolean(r.featured),
      bestSeller: Boolean(r.best_seller),
      newArrival: Boolean(r.new_arrival),
      trending: Boolean(r.trending),
      isSample: Boolean(r.is_sample),
      imageTone: (r.image_tone ? String(r.image_tone) : 'default') as Product['imageTone'],
      createdAt: String(r.created_at),
    }));

  const reviews: Review[] = db
    .prepare('SELECT * FROM reviews ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: String(r.id),
      productId: String(r.product_id),
      customerId: r.customer_id ? String(r.customer_id) : undefined,
      authorName: String(r.author_name),
      rating: Number(r.rating),
      comment: String(r.comment),
      status: String(r.status) as Review['status'],
      adminReply: r.admin_reply ? String(r.admin_reply) : undefined,
      createdAt: String(r.created_at),
    }));

  const banners: Banner[] = db
    .prepare('SELECT * FROM banners ORDER BY sort_order ASC')
    .all()
    .map((r) => ({
      id: String(r.id),
      kicker: String(r.kicker),
      headline: String(r.headline),
      subline: String(r.subline),
      ctaLabel: String(r.cta_label),
      ctaTarget: String(r.cta_target),
      secondaryLabel: r.secondary_label ? String(r.secondary_label) : undefined,
      secondaryTarget: r.secondary_target ? String(r.secondary_target) : undefined,
      image: String(r.image),
      active: Boolean(r.active),
      sortOrder: Number(r.sort_order),
    }));

  const coupons: Coupon[] = db
    .prepare('SELECT * FROM coupons')
    .all()
    .map((r) => ({
      id: String(r.id),
      code: String(r.code),
      type: String(r.type) as Coupon['type'],
      value: Number(r.value),
      minOrderAmount: Number(r.min_order_amount),
      usageLimit: Number(r.usage_limit),
      usedCount: Number(r.used_count),
      expiresAt: String(r.expires_at),
      active: Boolean(r.active),
      eligibleCategoryIds: r.eligible_category_ids_json
        ? parseJson<string[]>(r.eligible_category_ids_json, [])
        : undefined,
    }));

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const ir of db.prepare('SELECT * FROM order_items ORDER BY id ASC').all()) {
    const oid = String(ir.order_id);
    const list = itemsByOrder.get(oid) || [];
    list.push({
      productId: String(ir.product_id),
      sku: String(ir.sku),
      name: String(ir.name),
      image: String(ir.image),
      unitPrice: Number(ir.unit_price),
      quantity: Number(ir.quantity),
      selectedShade: ir.selected_shade ? String(ir.selected_shade) : undefined,
      selectedSize: ir.selected_size ? String(ir.selected_size) : undefined,
      lineTotal: Number(ir.line_total),
    });
    itemsByOrder.set(oid, list);
  }

  const historyRows = db.prepare('SELECT * FROM order_status_history ORDER BY created_at ASC').all();
  const historyByOrder = new Map<string, OrderStatusHistoryEntry[]>();
  for (const hr of historyRows) {
    const oid = String(hr.order_id);
    const list = historyByOrder.get(oid) || [];
    list.push({
      id: String(hr.id),
      orderId: oid,
      status: String(hr.status) as OrderStatus,
      note: String(hr.note || ''),
      actor: String(hr.actor || 'system'),
      createdAt: String(hr.created_at),
    });
    historyByOrder.set(oid, list);
  }

  const orders: Order[] = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: String(r.id),
      orderNumber: String(r.order_number),
      trackingId: String(r.tracking_id || r.order_number),
      trackingToken: String(r.tracking_token),
      customerId: r.customer_id ? String(r.customer_id) : undefined,
      customerName: String(r.customer_name),
      mobile: String(r.mobile),
      email: r.email ? String(r.email) : undefined,
      province: String(r.province),
      city: String(r.city),
      address: String(r.address),
      landmark: r.landmark ? String(r.landmark) : undefined,
      postalCode: r.postal_code ? String(r.postal_code) : undefined,
      notes: r.notes ? String(r.notes) : undefined,
      items: itemsByOrder.get(String(r.id)) || [],
      subtotal: Number(r.subtotal),
      discountAmount: Number(r.discount_amount),
      couponCode: r.coupon_code ? String(r.coupon_code) : undefined,
      deliveryFee: Number(r.delivery_fee),
      totalAmount: Number(r.total_amount),
      paymentMethod: String(r.payment_method) as Order['paymentMethod'],
      paymentStatus: String(r.payment_status) as Order['paymentStatus'],
      transactionId: r.transaction_id ? String(r.transaction_id) : undefined,
      paymentProofFile: r.payment_proof_file ? String(r.payment_proof_file) : undefined,
      orderStatus: String(r.order_status) as Order['orderStatus'],
      courier: r.courier ? String(r.courier) : undefined,
      trackingNumber: r.tracking_number ? String(r.tracking_number) : undefined,
      courierTrackingUrl: r.courier_tracking_url ? String(r.courier_tracking_url) : undefined,
      estimatedDeliveryDate: r.estimated_delivery_date ? String(r.estimated_delivery_date) : undefined,
      deliveryNotes: r.delivery_notes ? String(r.delivery_notes) : undefined,
      internalNotes: r.internal_notes ? String(r.internal_notes) : undefined,
      statusHistory: historyByOrder.get(String(r.id)) || [],
      stockRestored: Boolean(r.stock_restored),
      archived: Boolean(r.archived),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));

  const customers: CustomerRecord[] = db
    .prepare('SELECT * FROM customers ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: String(r.id),
      name: String(r.name),
      email: String(r.email),
      phone: String(r.phone),
      city: r.city ? String(r.city) : '',
      status: String(r.status || 'Active') === 'Blocked' ? 'Blocked' : 'Active',
      passwordHash: String(r.password_hash),
      passwordSalt: String(r.password_salt),
      addresses: parseJson(r.addresses_json, []),
      wishlist: parseJson(r.wishlist_json, []),
      lastLoginAt: r.last_login_at ? String(r.last_login_at) : undefined,
      loginCount: Number(r.login_count || 0),
      createdAt: String(r.created_at),
      updatedAt: r.updated_at ? String(r.updated_at) : String(r.created_at),
    }));

  const contactMessages: ContactMessage[] = db
    .prepare('SELECT * FROM contact_messages ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: String(r.id),
      name: String(r.name),
      email: String(r.email),
      phone: String(r.phone),
      message: String(r.message),
      status: String(r.status) as ContactMessage['status'],
      createdAt: String(r.created_at),
    }));

  const newsletterSubscribers: NewsletterSubscriber[] = db
    .prepare('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: String(r.id),
      email: String(r.email),
      createdAt: String(r.created_at),
    }));

  const activityLogs: AdminActivityLog[] = db
    .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 200')
    .all()
    .map((r) => ({
      id: String(r.id),
      action: String(r.action),
      detail: String(r.detail),
      actor: String(r.actor),
      createdAt: String(r.created_at),
    }));

  const notifications: AdminNotification[] = db
    .prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100')
    .all()
    .map((r) => ({
      id: String(r.id),
      title: String(r.title),
      body: String(r.body),
      type: r.type ? String(r.type) : 'info',
      entityType: r.entity_type ? (String(r.entity_type) as AdminNotification['entityType']) : undefined,
      entityId: r.entity_id ? String(r.entity_id) : undefined,
      read: Boolean(r.read),
      createdAt: String(r.created_at),
    }));

  const inventoryTransactions: InventoryTransaction[] = db
    .prepare('SELECT * FROM inventory_transactions ORDER BY created_at DESC LIMIT 200')
    .all()
    .map((r) => ({
      id: String(r.id),
      productId: String(r.product_id),
      sku: String(r.sku),
      productName: String(r.product_name),
      change: Number(r.change_qty),
      reason: String(r.reason),
      createdAt: String(r.created_at),
    }));

  const readSetting = <T>(key: string, fallback: T): T => {
    const row = db.prepare('SELECT value_json FROM store_settings WHERE key = ?').get(key);
    return row ? parseJson<T>(row.value_json, fallback) : fallback;
  };

  cachedStore = {
    admin,
    categories,
    subcategories,
    products,
    reviews,
    banners,
    coupons,
    flashSale: readSetting('flashSale', base.flashSale),
    paymentSettings: { ...base.paymentSettings, ...readSetting('paymentSettings', {}) },
    deliverySettings: { ...base.deliverySettings, ...readSetting('deliverySettings', {}) },
    websiteSettings: (() => {
      const merged = { ...base.websiteSettings, ...readSetting<Partial<typeof base.websiteSettings>>('websiteSettings', {}) };
      if (!merged.whatsappNumber || !String(merged.whatsappNumber).trim()) {
        merged.whatsappNumber = '923068439298';
      }
      return merged;
    })(),
    orders,
    customers,
    contactMessages,
    newsletterSubscribers,
    activityLogs,
    notifications,
    inventoryTransactions,
    processedIdempotencyKeys: readSetting<string[]>('processedIdempotencyKeys', []),
    orderCounter: readSetting<number>('orderCounter', 1000),
  };

  return cachedStore;
}

export function saveStore(store: StoreSchema): void {
  const db = getDb();
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.exec('DELETE FROM admin_accounts;');
    if (store.admin) {
      db.prepare(
        'INSERT INTO admin_accounts (username, email, password_hash, password_salt, must_change_password, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(
        store.admin.username,
        store.admin.email,
        store.admin.passwordHash,
        store.admin.passwordSalt,
        store.admin.mustChangePassword ? 1 : 0,
        store.admin.displayName,
        store.admin.createdAt,
        store.admin.updatedAt
      );
    }

    db.exec('DELETE FROM categories;');
    const insCat = db.prepare(
      'INSERT INTO categories (id, name, slug, description, image, active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const c of store.categories) {
      insCat.run(c.id, c.name, c.slug, c.description, c.image, c.active ? 1 : 0, c.sortOrder);
    }

    db.exec('DELETE FROM subcategories;');
    const insSub = db.prepare(
      'INSERT INTO subcategories (id, category_id, name, slug, active) VALUES (?, ?, ?, ?, ?)'
    );
    for (const s of store.subcategories) {
      insSub.run(s.id, s.categoryId, s.name, s.slug, s.active ? 1 : 0);
    }

    db.exec('DELETE FROM products;');
    const insProd = db.prepare(
      `INSERT INTO products (
        id, sku, name, slug, category_id, subcategory, image, gallery_json,
        original_price, discounted_price, short_description, description,
        benefits_json, ingredients, how_to_use, sizes_json, shades_json,
        stock, rating, review_count, active, featured, best_seller,
        new_arrival, trending, is_sample, image_tone, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of store.products) {
      insProd.run(
        p.id,
        p.sku,
        p.name,
        p.slug,
        p.categoryId,
        p.subcategory,
        p.image,
        JSON.stringify(p.gallery || []),
        p.originalPrice,
        p.discountedPrice,
        p.shortDescription,
        p.description,
        JSON.stringify(p.benefits || []),
        p.ingredients,
        p.howToUse,
        JSON.stringify(p.sizes || []),
        JSON.stringify(p.shades || []),
        p.stock,
        p.rating,
        p.reviewCount,
        p.active ? 1 : 0,
        p.featured ? 1 : 0,
        p.bestSeller ? 1 : 0,
        p.newArrival ? 1 : 0,
        p.trending ? 1 : 0,
        p.isSample ? 1 : 0,
        p.imageTone || 'default',
        p.createdAt
      );
    }

    db.exec('DELETE FROM reviews;');
    const insRev = db.prepare(
      'INSERT INTO reviews (id, product_id, customer_id, author_name, rating, comment, status, admin_reply, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const r of store.reviews) {
      insRev.run(r.id, r.productId, r.customerId || null, r.authorName, r.rating, r.comment, r.status, r.adminReply || null, r.createdAt);
    }

    db.exec('DELETE FROM banners;');
    const insBan = db.prepare(
      'INSERT INTO banners (id, kicker, headline, subline, cta_label, cta_target, secondary_label, secondary_target, image, active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const b of store.banners) {
      insBan.run(
        b.id,
        b.kicker,
        b.headline,
        b.subline,
        b.ctaLabel,
        b.ctaTarget,
        b.secondaryLabel || null,
        b.secondaryTarget || null,
        b.image,
        b.active ? 1 : 0,
        b.sortOrder
      );
    }

    db.exec('DELETE FROM coupons;');
    const insCpn = db.prepare(
      'INSERT INTO coupons (id, code, type, value, min_order_amount, usage_limit, used_count, expires_at, active, eligible_category_ids_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const c of store.coupons) {
      insCpn.run(
        c.id,
        c.code,
        c.type,
        c.value,
        c.minOrderAmount,
        c.usageLimit,
        c.usedCount,
        c.expiresAt,
        c.active ? 1 : 0,
        c.eligibleCategoryIds ? JSON.stringify(c.eligibleCategoryIds) : null
      );
    }

    const upsertOrd = db.prepare(
      `INSERT INTO orders (
        id, order_number, tracking_id, tracking_token, customer_id, customer_name, mobile, whatsapp,
        email, province, city, address, landmark, postal_code, notes,
        subtotal, discount_amount, coupon_code, delivery_fee, total_amount,
        payment_method, payment_status, transaction_id, payment_proof_file,
        order_status, courier, tracking_number, courier_tracking_url, estimated_delivery_date, delivery_notes,
        internal_notes, stock_restored, archived, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        order_number = excluded.order_number,
        tracking_id = excluded.tracking_id,
        tracking_token = excluded.tracking_token,
        customer_id = excluded.customer_id,
        customer_name = excluded.customer_name,
        mobile = excluded.mobile,
        whatsapp = excluded.whatsapp,
        email = excluded.email,
        province = excluded.province,
        city = excluded.city,
        address = excluded.address,
        landmark = excluded.landmark,
        postal_code = excluded.postal_code,
        notes = excluded.notes,
        subtotal = excluded.subtotal,
        discount_amount = excluded.discount_amount,
        coupon_code = excluded.coupon_code,
        delivery_fee = excluded.delivery_fee,
        total_amount = excluded.total_amount,
        payment_method = excluded.payment_method,
        payment_status = excluded.payment_status,
        transaction_id = excluded.transaction_id,
        payment_proof_file = excluded.payment_proof_file,
        order_status = excluded.order_status,
        courier = excluded.courier,
        tracking_number = excluded.tracking_number,
        courier_tracking_url = excluded.courier_tracking_url,
        estimated_delivery_date = excluded.estimated_delivery_date,
        delivery_notes = excluded.delivery_notes,
        internal_notes = excluded.internal_notes,
        stock_restored = excluded.stock_restored,
        archived = excluded.archived,
        updated_at = excluded.updated_at`
    );
    const upsertTrack = db.prepare(
      `INSERT INTO order_tracking (
        order_id, tracking_id, tracking_token, courier_name, courier_tracking_number,
        courier_tracking_url, estimated_delivery_date, delivery_notes, current_status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(order_id) DO UPDATE SET
        tracking_id = excluded.tracking_id,
        tracking_token = excluded.tracking_token,
        courier_name = excluded.courier_name,
        courier_tracking_number = excluded.courier_tracking_number,
        courier_tracking_url = excluded.courier_tracking_url,
        estimated_delivery_date = excluded.estimated_delivery_date,
        delivery_notes = excluded.delivery_notes,
        current_status = excluded.current_status,
        updated_at = excluded.updated_at`
    );
    const delOrderItems = db.prepare('DELETE FROM order_items WHERE order_id = ?');
    const insItem = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, sku, name, image, unit_price, quantity, selected_shade, selected_size, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const o of store.orders) {
      const tid = o.trackingId || generateTrackingId();
      o.trackingId = tid;
      upsertOrd.run(
        o.id,
        o.orderNumber,
        tid,
        o.trackingToken,
        o.customerId || null,
        o.customerName,
        o.mobile,
        '',
        o.email || null,
        o.province,
        o.city,
        o.address,
        o.landmark || null,
        o.postalCode || null,
        o.notes || null,
        o.subtotal,
        o.discountAmount,
        o.couponCode || null,
        o.deliveryFee,
        o.totalAmount,
        o.paymentMethod,
        o.paymentStatus,
        o.transactionId || null,
        o.paymentProofFile || null,
        o.orderStatus,
        o.courier || null,
        o.trackingNumber || null,
        o.courierTrackingUrl || '',
        o.estimatedDeliveryDate || '',
        o.deliveryNotes || '',
        o.internalNotes || null,
        o.stockRestored ? 1 : 0,
        o.archived ? 1 : 0,
        o.createdAt,
        o.updatedAt
      );
      upsertTrack.run(
        o.id,
        tid,
        o.trackingToken,
        o.courier || '',
        o.trackingNumber || '',
        o.courierTrackingUrl || '',
        o.estimatedDeliveryDate || '',
        o.deliveryNotes || '',
        o.orderStatus,
        o.updatedAt
      );
      delOrderItems.run(o.id);
      for (const item of o.items) {
        insItem.run(
          o.id,
          item.productId,
          item.sku,
          item.name,
          item.image,
          item.unitPrice,
          item.quantity,
          item.selectedShade || null,
          item.selectedSize || null,
          item.lineTotal
        );
      }
    }

    // True UPSERT for customers so ON DELETE CASCADE never wipes login history, addresses, or profiles
    const upsertCus = db.prepare(
      `INSERT INTO customers (
        id, name, email, phone, city, status, password_hash, password_salt,
        addresses_json, wishlist_json, last_login_at, login_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        email = excluded.email,
        phone = excluded.phone,
        city = excluded.city,
        status = excluded.status,
        password_hash = excluded.password_hash,
        password_salt = excluded.password_salt,
        addresses_json = excluded.addresses_json,
        wishlist_json = excluded.wishlist_json,
        last_login_at = excluded.last_login_at,
        login_count = excluded.login_count,
        updated_at = excluded.updated_at`
    );
    const upsertProfile = db.prepare(
      `INSERT INTO customer_profiles (
        customer_id, full_name, city, status, last_login_at, login_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(customer_id) DO UPDATE SET
        full_name = excluded.full_name,
        city = excluded.city,
        status = excluded.status,
        last_login_at = excluded.last_login_at,
        login_count = excluded.login_count,
        updated_at = excluded.updated_at`
    );
    const delAddr = db.prepare('DELETE FROM customer_addresses WHERE customer_id = ?');
    const insAddr = db.prepare(
      `INSERT INTO customer_addresses (id, customer_id, label, province, city, address, landmark, postal_code, is_default, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const delWish = db.prepare('DELETE FROM wishlist WHERE customer_id = ?');
    const insWish = db.prepare(
      'INSERT OR IGNORE INTO wishlist (customer_id, product_id, created_at) VALUES (?, ?, ?)'
    );
    for (const c of store.customers) {
      const updated = c.updatedAt || now;
      upsertCus.run(
        c.id,
        c.name,
        c.email,
        c.phone,
        c.city || '',
        c.status || 'Active',
        c.passwordHash,
        c.passwordSalt,
        JSON.stringify(c.addresses || []),
        JSON.stringify(c.wishlist || []),
        c.lastLoginAt || null,
        c.loginCount || 0,
        c.createdAt,
        updated
      );
      upsertProfile.run(
        c.id,
        c.name,
        c.city || '',
        c.status || 'Active',
        c.lastLoginAt || null,
        c.loginCount || 0,
        updated
      );
      delAddr.run(c.id);
      for (const a of c.addresses || []) {
        insAddr.run(
          a.id || `addr-${crypto.randomUUID()}`,
          c.id,
          a.label || 'Home',
          a.province || 'Punjab',
          a.city || '',
          a.address || '',
          a.landmark || '',
          a.postalCode || '',
          a.isDefault ? 1 : 0,
          now
        );
      }
      delWish.run(c.id);
      for (const pid of c.wishlist || []) {
        insWish.run(c.id, pid, now);
      }
    }

    db.exec('DELETE FROM contact_messages;');
    const insMsg = db.prepare(
      'INSERT INTO contact_messages (id, name, email, phone, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const m of store.contactMessages) {
      insMsg.run(m.id, m.name, m.email, m.phone, m.message, m.status, m.createdAt);
    }

    db.exec('DELETE FROM newsletter_subscribers;');
    const insNs = db.prepare('INSERT INTO newsletter_subscribers (id, email, created_at) VALUES (?, ?, ?)');
    for (const s of store.newsletterSubscribers) {
      insNs.run(s.id, s.email, s.createdAt);
    }

    db.exec('DELETE FROM activity_logs;');
    const insLog = db.prepare('INSERT INTO activity_logs (id, action, detail, actor, created_at) VALUES (?, ?, ?, ?, ?)');
    for (const l of store.activityLogs.slice(0, 200)) {
      insLog.run(l.id, l.action, l.detail, l.actor, l.createdAt);
    }

    db.exec('DELETE FROM notifications;');
    db.exec('DELETE FROM admin_notifications;');
    const insNtf = db.prepare(
      'INSERT INTO notifications (id, title, body, type, entity_type, entity_id, read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const insAdminNtf = db.prepare(
      'INSERT INTO admin_notifications (id, title, body, type, entity_type, entity_id, read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const n of store.notifications.slice(0, 100)) {
      insNtf.run(n.id, n.title, n.body, n.type || 'info', n.entityType || null, n.entityId || null, n.read ? 1 : 0, n.createdAt);
      insAdminNtf.run(n.id, n.title, n.body, n.type || 'info', n.entityType || null, n.entityId || null, n.read ? 1 : 0, n.createdAt);
    }

    db.exec('DELETE FROM inventory_transactions;');
    const insInv = db.prepare(
      'INSERT INTO inventory_transactions (id, product_id, sku, product_name, change_qty, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const t of store.inventoryTransactions.slice(0, 200)) {
      insInv.run(t.id, t.productId, t.sku, t.productName, t.change, t.reason, t.createdAt);
    }

    const upsertSetting = db.prepare(
      'INSERT OR REPLACE INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)'
    );
    upsertSetting.run('flashSale', JSON.stringify(store.flashSale), now);
    upsertSetting.run('paymentSettings', JSON.stringify(store.paymentSettings), now);
    upsertSetting.run('deliverySettings', JSON.stringify(store.deliverySettings), now);
    upsertSetting.run('websiteSettings', JSON.stringify(store.websiteSettings), now);
    upsertSetting.run('processedIdempotencyKeys', JSON.stringify(store.processedIdempotencyKeys.slice(-500)), now);
    upsertSetting.run('orderCounter', JSON.stringify(store.orderCounter), now);
    upsertSetting.run('db_initialized', 'true', now);

    db.exec('COMMIT;');
    cachedStore = store;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // transaction may already be rolled back by SQLite
    }
    cachedStore = null;
    throw err;
  }
}

export function invalidateStoreCache(): void {
  cachedStore = null;
}

export function dbHealthCheck(): {
  ok: boolean;
  database: 'sqlite';
  tables: number;
  products: number;
  categories: number;
  orders: number;
  customers: number;
} {
  const db = getDb();
  const tables = Number(db.prepare("SELECT COUNT(*) AS c FROM sqlite_master WHERE type = 'table'").get()?.c || 0);
  const products = Number(db.prepare('SELECT COUNT(*) AS c FROM products').get()?.c || 0);
  const categories = Number(db.prepare('SELECT COUNT(*) AS c FROM categories').get()?.c || 0);
  const orders = Number(db.prepare('SELECT COUNT(*) AS c FROM orders').get()?.c || 0);
  const customers = Number(db.prepare('SELECT COUNT(*) AS c FROM customers').get()?.c || 0);
  return { ok: true, database: 'sqlite', tables, products, categories, orders, customers };
}

// Persistent SQLite-backed server-side sessions (survives server restarts!)
export function dbCreateSession(role: 'admin' | 'customer', subject: string, rememberMe = false): SessionRecord {
  const db = getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const ttlMs = rememberMe ? 14 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const expiresAt = Date.now() + ttlMs;
  db.prepare(
    'INSERT INTO sessions (token, role, subject, expires_at, remember_me, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(token, role, subject, expiresAt, rememberMe ? 1 : 0, new Date().toISOString());
  return { token, role, subject, expiresAt, rememberMe };
}

export function dbGetSession(token: string): SessionRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT token, role, subject, expires_at, remember_me FROM sessions WHERE token = ?').get(token);
  if (!row) return null;
  const expiresAt = Number(row.expires_at);
  if (expiresAt < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return {
    token: String(row.token),
    role: String(row.role) as 'admin' | 'customer',
    subject: String(row.subject),
    expiresAt,
    rememberMe: Boolean(row.remember_me),
  };
}

export function dbDeleteSession(token: string): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function dbPruneExpiredSessions(): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
}

export function logActivity(store: StoreSchema, action: string, detail: string, actor: string): void {
  store.activityLogs.unshift({
    id: `log-${crypto.randomUUID()}`,
    action,
    detail,
    actor,
    createdAt: new Date().toISOString(),
  });
  if (store.activityLogs.length > 200) {
    store.activityLogs = store.activityLogs.slice(0, 200);
  }
}

export function pushNotification(
  store: StoreSchema,
  title: string,
  body: string,
  meta?: { type?: string; entityType?: AdminNotification['entityType']; entityId?: string }
): AdminNotification {
  const ntf: AdminNotification = {
    id: `ntf-${crypto.randomUUID()}`,
    title,
    body,
    type: meta?.type || 'info',
    entityType: meta?.entityType,
    entityId: meta?.entityId,
    read: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(ntf);
  if (store.notifications.length > 100) {
    store.notifications = store.notifications.slice(0, 100);
  }
  return ntf;
}

export function dbLogCustomerLogin(customerId: string, method: string, ipAddress: string, userAgent: string): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO customer_login_history (id, customer_id, method, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`clh-${crypto.randomUUID()}`, customerId, method, ipAddress.slice(0, 64), userAgent.slice(0, 240), new Date().toISOString());
}

export function dbGetCustomerLoginHistory(customerId: string): CustomerLoginLog[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM customer_login_history WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(customerId)
    .map((r) => ({
      id: String(r.id),
      customerId: String(r.customer_id),
      method: String(r.method),
      ipAddress: String(r.ip_address),
      userAgent: String(r.user_agent),
      createdAt: String(r.created_at),
    }));
}

export function dbAddOrderStatusHistory(orderId: string, status: OrderStatus, note: string, actor: string): OrderStatusHistoryEntry {
  const db = getDb();
  const entry: OrderStatusHistoryEntry = {
    id: `osh-${crypto.randomUUID()}`,
    orderId,
    status,
    note,
    actor,
    createdAt: new Date().toISOString(),
  };
  db.prepare(
    'INSERT INTO order_status_history (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(entry.id, entry.orderId, entry.status, entry.note, entry.actor, entry.createdAt);
  cachedStore = null;
  return entry;
}

export function dbGetOrderStatusHistory(orderId: string): OrderStatusHistoryEntry[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC')
    .all(orderId)
    .map((r) => ({
      id: String(r.id),
      orderId: String(r.order_id),
      status: String(r.status) as OrderStatus,
      note: String(r.note || ''),
      actor: String(r.actor || 'system'),
      createdAt: String(r.created_at),
    }));
}

export function dbCreateSupportTicket(input: {
  customerId?: string;
  name: string;
  email: string;
  phone: string;
  orderRef?: string;
  subject: string;
  message: string;
}): SupportTicket {
  const db = getDb();
  const now = new Date().toISOString();
  const id = `tkt-${crypto.randomUUID()}`;
  const ticketNumber = generateTicketNumber();
  const accessToken = crypto.randomBytes(16).toString('hex');
  db.prepare(
    `INSERT INTO support_tickets (id, ticket_number, access_token, customer_id, name, email, phone, order_ref, subject, message, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?, ?)`
  ).run(id, ticketNumber, accessToken, input.customerId || null, input.name, input.email, input.phone, input.orderRef || '', input.subject, input.message, now, now);

  const msgId = `smsg-${crypto.randomUUID()}`;
  db.prepare(
    'INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(msgId, id, 'customer', input.name, input.message, now);

  return {
    id,
    ticketNumber,
    accessToken,
    customerId: input.customerId,
    name: input.name,
    email: input.email,
    phone: input.phone,
    orderRef: input.orderRef || '',
    subject: input.subject,
    message: input.message,
    status: 'New',
    createdAt: now,
    updatedAt: now,
    messages: [{ id: msgId, ticketId: id, senderRole: 'customer', senderName: input.name, body: input.message, createdAt: now }],
  };
}

function mapSupportTicketRow(db: DatabaseSync, r: Record<string, unknown>, includeToken = false): SupportTicket {
  const id = String(r.id);
  const messages: SupportMessage[] = db
    .prepare('SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC')
    .all(id)
    .map((m) => ({
      id: String(m.id),
      ticketId: id,
      senderRole: String(m.sender_role) === 'admin' ? 'admin' : 'customer',
      senderName: String(m.sender_name),
      body: String(m.body),
      createdAt: String(m.created_at),
    }));
  return {
    id,
    ticketNumber: String(r.ticket_number),
    ...(includeToken ? { accessToken: String(r.access_token) } : {}),
    customerId: r.customer_id ? String(r.customer_id) : undefined,
    name: String(r.name),
    email: String(r.email || ''),
    phone: String(r.phone || ''),
    orderRef: r.order_ref ? String(r.order_ref) : '',
    subject: String(r.subject),
    message: String(r.message),
    status: String(r.status) as SupportTicket['status'],
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    messages,
  };
}

export function dbListSupportTickets(customerId?: string): SupportTicket[] {
  const db = getDb();
  const rows = customerId
    ? db.prepare('SELECT * FROM support_tickets WHERE customer_id = ? ORDER BY updated_at DESC').all(customerId)
    : db.prepare('SELECT * FROM support_tickets ORDER BY updated_at DESC').all();
  if (rows.length === 0) return [];

  // Single batched query for messages (avoids N+1 query overhead)
  const msgRows = customerId
    ? db
        .prepare(
          `SELECT m.* FROM support_messages m
           INNER JOIN support_tickets t ON t.id = m.ticket_id
           WHERE t.customer_id = ?
           ORDER BY m.created_at ASC`
        )
        .all(customerId)
    : db.prepare('SELECT * FROM support_messages ORDER BY created_at ASC').all();

  const msgsByTicket = new Map<string, SupportMessage[]>();
  for (const m of msgRows) {
    const tid = String(m.ticket_id);
    const list = msgsByTicket.get(tid) || [];
    list.push({
      id: String(m.id),
      ticketId: tid,
      senderRole: String(m.sender_role) === 'admin' ? 'admin' : 'customer',
      senderName: String(m.sender_name),
      body: String(m.body),
      createdAt: String(m.created_at),
    });
    msgsByTicket.set(tid, list);
  }

  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const id = String(r.id);
    return {
      id,
      ticketNumber: String(r.ticket_number),
      customerId: r.customer_id ? String(r.customer_id) : undefined,
      name: String(r.name),
      email: String(r.email || ''),
      phone: String(r.phone || ''),
      orderRef: r.order_ref ? String(r.order_ref) : '',
      subject: String(r.subject),
      message: String(r.message),
      status: String(r.status) as SupportTicket['status'],
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      messages: msgsByTicket.get(id) || [],
    };
  });
}

export function dbGetSupportTicketById(id: string, includeToken = false): SupportTicket | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id);
  return row ? mapSupportTicketRow(db, row as Record<string, unknown>, includeToken) : null;
}

export function dbGetSupportTicketByNumberAndToken(ticketNumber: string, token: string): SupportTicket | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM support_tickets WHERE UPPER(ticket_number) = UPPER(?)')
    .get(ticketNumber.trim());
  if (!row) return null;
  const stored = String(row.access_token || '');
  const a = Buffer.from(stored);
  const b = Buffer.from(token.trim());
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return mapSupportTicketRow(db, row as Record<string, unknown>, false);
}

export function dbAddSupportMessage(
  ticketId: string,
  senderRole: 'customer' | 'admin',
  senderName: string,
  body: string,
  nextStatus?: SupportTicket['status']
): SupportTicket | null {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`smsg-${crypto.randomUUID()}`, ticketId, senderRole, senderName, body, now);
  if (nextStatus) {
    db.prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?').run(nextStatus, now, ticketId);
  } else {
    db.prepare('UPDATE support_tickets SET updated_at = ? WHERE id = ?').run(now, ticketId);
  }
  return dbGetSupportTicketById(ticketId, false);
}

export function dbUpdateSupportTicketStatus(ticketId: string, status: SupportTicket['status']): SupportTicket | null {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?').run(status, now, ticketId);
  return dbGetSupportTicketById(ticketId, false);
}

export function sanitizeImageUpload(
  dataUrl: string,
  targetDir: string,
  maxBytes = 5 * 1024 * 1024
): { filename: string; ext: string } {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw new Error('Invalid image upload format.');
  }
  const match = dataUrl.match(/^data:(image\/(jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }
  const mime = match[1];
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error(`Image size must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`);
  }

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  let ext = '';
  if ((mime === 'image/jpeg' || mime === 'image/jpg') && isJpeg) ext = '.jpg';
  else if (mime === 'image/png' && isPng) ext = '.png';
  else if (mime === 'image/webp' && isWebp) ext = '.webp';
  else {
    throw new Error('Uploaded file content does not match a valid image.');
  }

  ensureDirectories();
  const filename = `${crypto.randomUUID()}${ext}`;
  const resolvedBase = path.resolve(targetDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid upload target path.');
  }
  fs.writeFileSync(resolvedTarget, buffer);
  return { filename, ext };
}

export function safeFilePath(baseDir: string, requestedName: string): string | null {
  if (!requestedName || typeof requestedName !== 'string') return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(requestedName)) return null;
  const resolvedBase = path.resolve(baseDir);
  const resolved = path.resolve(resolvedBase, requestedName);
  if (!resolved.startsWith(resolvedBase + path.sep)) return null;
  return resolved;
}

export function isSafeHttpOrRelativeUrl(url: string | undefined): boolean {
  if (!url) return true;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeCsvCell(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  const trimmed = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${trimmed.replace(/"/g, '""')}"`;
}

export function computeProductDiscountPercent(originalPrice: number, discountedPrice: number): number {
  if (originalPrice <= 0 || discountedPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
}

export function publicCustomerView(c: CustomerRecord): CustomerAccount {
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    city: c.city || '',
    status: c.status || 'Active',
    addresses: c.addresses,
    wishlist: c.wishlist,
    lastLoginAt: c.lastLoginAt,
    loginCount: c.loginCount || 0,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}
