export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned'
  | 'Delivery Failed';

export type PaymentMethod = 'COD' | 'Easypaisa' | 'JazzCash' | 'Bank Transfer';

export type PaymentStatus =
  | 'Unpaid'
  | 'Pending Verification'
  | 'Paid'
  | 'Rejected'
  | 'Refunded';

export interface Subcategory {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  active: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  active: boolean;
  sortOrder: number;
}

export interface ProductShade {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  categoryId: string;
  subcategory: string;
  image: string;
  gallery: string[];
  originalPrice: number;
  discountedPrice: number;
  shortDescription: string;
  description: string;
  benefits: string[];
  ingredients: string;
  howToUse: string;
  sizes: string[];
  shades: ProductShade[];
  stock: number;
  rating: number;
  reviewCount: number;
  active: boolean;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  trending: boolean;
  isSample?: boolean;
  imageTone?: 'default' | 'rose' | 'amber' | 'plum' | 'warm';
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  customerId?: string;
  authorName: string;
  rating: number;
  comment: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminReply?: string;
  createdAt: string;
}

export interface Banner {
  id: string;
  kicker: string;
  headline: string;
  subline: string;
  ctaLabel: string;
  ctaTarget: string;
  secondaryLabel?: string;
  secondaryTarget?: string;
  image: string;
  active: boolean;
  sortOrder: number;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  eligibleCategoryIds?: string[];
}

export interface FlashSale {
  active: boolean;
  title: string;
  subtitle: string;
  endsAt: string;
  discountPercent: number;
  ctaTarget: string;
}

export interface PaymentMethodConfig {
  enabled: boolean;
  label: string;
  accountName: string;
  accountNumber: string;
  bankName?: string;
  instructions: string;
}

export interface PaymentSettings {
  COD: PaymentMethodConfig;
  Easypaisa: PaymentMethodConfig;
  JazzCash: PaymentMethodConfig;
  'Bank Transfer': PaymentMethodConfig;
}

export interface DeliverySettings {
  standardFee: number;
  freeShippingMin: number;
  estimatedDays: string;
  expressCities: string;
  returnDays: number;
  returnPolicyNote: string;
}

export interface WebsiteSettings {
  brandName: string;
  tagline: string;
  sellerNotice: string;
  announcementText: string;
  phoneNumber: string;
  whatsappNumber?: string;
  businessEmail: string;
  businessAddress: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  aboutContent: string;
  privacyPolicy: string;
  returnPolicy: string;
  termsContent: string;
  seoTitle: string;
  seoDescription: string;
  logoUrl?: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  selectedShade?: string;
  selectedSize?: string;
  lineTotal: number;
}

export interface OrderStatusHistoryEntry {
  id: string;
  orderId: string;
  status: OrderStatus;
  note: string;
  actor: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  trackingId: string;
  trackingToken: string;
  customerId?: string;
  customerName: string;
  mobile: string;
  email?: string;
  province: string;
  city: string;
  address: string;
  landmark?: string;
  postalCode?: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionId?: string;
  paymentProofFile?: string;
  orderStatus: OrderStatus;
  courier?: string;
  trackingNumber?: string;
  courierTrackingUrl?: string;
  estimatedDeliveryDate?: string;
  deliveryNotes?: string;
  internalNotes?: string;
  statusHistory?: OrderStatusHistoryEntry[];
  stockRestored?: boolean;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  province: string;
  city: string;
  address: string;
  landmark?: string;
  postalCode?: string;
  isDefault?: boolean;
}

export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  city?: string;
  status: 'Active' | 'Blocked';
  addresses: CustomerAddress[];
  wishlist: string[];
  lastLoginAt?: string;
  loginCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerLoginLog {
  id: string;
  customerId: string;
  method: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

export interface AdminCustomerRecord extends CustomerAccount {
  accountType: 'Registered' | 'Guest';
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalSpending: number;
  loginHistory?: CustomerLoginLog[];
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderRole: 'customer' | 'admin';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  accessToken?: string;
  customerId?: string;
  name: string;
  email: string;
  phone: string;
  orderRef?: string;
  subject: string;
  message: string;
  status: 'New' | 'Read' | 'Replied' | 'Resolved' | 'Archived';
  createdAt: string;
  updatedAt: string;
  messages: SupportMessage[];
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: 'New' | 'Read' | 'Resolved';
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface AdminActivityLog {
  id: string;
  action: string;
  detail: string;
  actor: string;
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  body: string;
  type?: string;
  entityType?: 'order' | 'customer' | 'support' | 'stock';
  entityId?: string;
  read: boolean;
  createdAt: string;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  change: number;
  reason: string;
  createdAt: string;
}

export interface CartItem {
  key: string;
  productId: string;
  quantity: number;
  selectedShade?: string;
  selectedSize?: string;
}

export interface PublicStoreBootstrap {
  categories: Category[];
  subcategories: Subcategory[];
  products: Product[];
  banners: Banner[];
  flashSale: FlashSale;
  paymentSettings: PaymentSettings;
  deliverySettings: DeliverySettings;
  websiteSettings: WebsiteSettings;
  reviews: Review[];
}

export interface AdminDashboardStats {
  totalProducts: number;
  totalCategories: number;
  totalOrders: number;
  todayOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  todayRevenue: number;
  monthlyRevenue: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  pendingPayments: number;
  unreadNotifications: number;
  dailySales: { label: string; amount: number; orders: number }[];
  statusBreakdown: { status: OrderStatus; count: number }[];
  bestSellingProducts: { productId: string; name: string; sku: string; units: number; revenue: number }[];
}
