import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  PackageSearch,
  Printer,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type {
  CartItem,
  CustomerAccount,
  DeliverySettings,
  Order,
  PaymentSettings,
  Product,
  WebsiteSettings,
} from '../types.ts';
import {
  fetchWithTimeout,
  formatPKR,
  getEffectivePrice,
  parseApiJson,
  SAFE_FALLBACK_IMAGE,
} from '../utils/format.ts';
import { buildOrderWhatsAppUrl } from '../utils/whatsapp.ts';

interface CheckoutViewProps {
  items: CartItem[];
  products: Product[];
  paymentSettings: PaymentSettings;
  deliverySettings: DeliverySettings;
  websiteSettings: WebsiteSettings;
  currentCustomer?: CustomerAccount | null;
  onBack: () => void;
  onOrderComplete: (order: Order) => void;
  onTrackOrder?: (trackingId: string, token: string) => void;
}

function validatePakistanMobileClient(raw: string): boolean {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  return /^(\+92|0092|92|0)3\d{9}$/.test(cleaned);
}

export function CheckoutView({
  items,
  products,
  deliverySettings,
  websiteSettings,
  currentCustomer,
  onBack,
  onOrderComplete,
  onTrackOrder,
}: CheckoutViewProps) {
  // ONLY the 4 required checkout fields
  const [customerName, setCustomerName] = useState(currentCustomer?.name || '');
  const [mobile, setMobile] = useState(currentCustomer?.phone || '');
  const [city, setCity] = useState(
    currentCustomer?.addresses?.[0]?.city || currentCustomer?.city || ''
  );
  const [address, setAddress] = useState(currentCustomer?.addresses?.[0]?.address || '');

  const [copiedMsg, setCopiedMsg] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confirmedProducts, setConfirmedProducts] = useState<Product[]>([]);

  const idempotencyKeyRef = useRef(
    `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!currentCustomer) return;
    setCustomerName((prev) => prev || currentCustomer.name || '');
    setMobile((prev) => prev || currentCustomer.phone || '');
    const def =
      currentCustomer.addresses?.find((a) => a.isDefault) || currentCustomer.addresses?.[0];
    if (def) {
      setCity((prev) => prev || def.city || currentCustomer.city || '');
      setAddress((prev) => prev || def.address || '');
    } else if (currentCustomer.city) {
      setCity((prev) => prev || currentCustomer.city || '');
    }
  }, [currentCustomer]);

  const resolvedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const unitPrice = getEffectivePrice(product);
      const originalUnitPrice = product.originalPrice > unitPrice ? product.originalPrice : unitPrice;
      return {
        ...item,
        product,
        unitPrice,
        originalUnitPrice,
        itemSavings: (originalUnitPrice - unitPrice) * item.quantity,
        lineTotal: unitPrice * item.quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedItems.reduce((s, i) => s + i.lineTotal, 0);
  const productSavings = resolvedItems.reduce((s, i) => s + i.itemSavings, 0);
  const deliveryFee =
    subtotal === 0
      ? 0
      : subtotal >= deliverySettings.freeShippingMin
      ? 0
      : deliverySettings.standardFee;
  const grandTotal = subtotal + deliveryFee;

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (busy || confirmedOrder) return;
    setSubmitError('');

    const trimmedName = customerName.trim();
    const trimmedMobile = mobile.trim();
    const trimmedCity = city.trim();
    const trimmedAddress = address.trim();

    if (trimmedName.length < 2) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (!validatePakistanMobileClient(trimmedMobile)) {
      setSubmitError('Please enter a valid Pakistani mobile number (e.g. 0300-1234567).');
      return;
    }
    if (trimmedCity.length < 2) {
      setSubmitError('Please enter your city.');
      return;
    }
    if (trimmedAddress.length < 6) {
      setSubmitError('Please enter your complete delivery address.');
      return;
    }
    if (resolvedItems.length === 0) {
      setSubmitError('Your shopping bag is empty.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetchWithTimeout(
        '/api/orders',
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'ORIFLAME-Store',
          },
          body: JSON.stringify({
            idempotencyKey: idempotencyKeyRef.current,
            customerName: trimmedName,
            mobile: trimmedMobile,
            city: trimmedCity,
            address: trimmedAddress,
            paymentMethod: 'COD',
            items: resolvedItems.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              selectedShade: i.selectedShade,
              selectedSize: i.selectedSize,
            })),
          }),
        },
        15000
      );
      const data = await parseApiJson<{ order?: Order; error?: string }>(res);
      if (!res.ok || !data.order) throw new Error(data.error || 'Could not place order.');

      const savedOrder = data.order as Order;
      const snapshotProducts = resolvedItems.map((i) => i.product);
      setConfirmedProducts(snapshotProducts);
      setConfirmedOrder(savedOrder);
      onOrderComplete(savedOrder);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Order submission failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (confirmedOrder) {
    const trackingId = confirmedOrder.trackingId || confirmedOrder.orderNumber;
    const whatsappOrderUrl = buildOrderWhatsAppUrl(
      confirmedOrder,
      websiteSettings.whatsappNumber,
      confirmedProducts.length > 0 ? confirmedProducts : products
    );

    const copyTrackingNumber = () => {
      navigator.clipboard
        ?.writeText(trackingId)
        .then(() => {
          setCopiedMsg('Tracking number copied!');
          if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
          copyTimerRef.current = window.setTimeout(() => setCopiedMsg(''), 2500);
        })
        .catch(() => {
          setCopiedMsg('Copy failed — please select and copy the number above.');
        });
    };

    return (
      <section className="mx-auto max-w-3xl px-5 py-10 md:py-14">
        <div className="bg-[#FFFBF7] border border-[#E2D3C4] p-6 md:p-10 shadow-sm animate-fade-up">
          <div className="text-center border-b border-[#E2D3C4] pb-6">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#014D40]/10">
              <span className="absolute inset-0 rounded-full border-2 border-[#014D40]/25 animate-ping [animation-iteration-count:2]" />
              <CheckCircle2 className="relative h-10 w-10 text-[#014D40]" />
            </div>
            <h1 className="mt-4 font-serif text-2xl md:text-3xl text-[#2A0E12]">
              Your Order Has Been Placed Successfully
            </h1>
            <p className="mt-2 text-sm text-[#6C4D52]">
              Thank you, <strong className="text-[#2A0E12]">{confirmedOrder.customerName}</strong>! Your Cash on Delivery order is safely saved.
            </p>

            {/* Prominent Tracking Number Save Notice */}
            <div className="mt-5 rounded-lg border-2 border-[#D4AF37]/60 bg-[#FFF5F7] px-5 py-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9E4A5C]">
                Please save your tracking number
              </p>
              <p className="mt-1 text-xs text-[#6C4D52]">
                You can track your order anytime using this number.
              </p>
              <div className="mt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <span className="break-all rounded border border-[#F0CFD8] bg-white px-3.5 py-2 font-mono text-xs sm:text-sm font-semibold text-[#4A1525] select-all">
                  {trackingId}
                </span>
                <button
                  type="button"
                  onClick={copyTrackingNumber}
                  className="inline-flex items-center gap-1.5 bg-[#4A0F16] px-4 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#F7EFE6] hover:bg-[#24060A] cursor-pointer whitespace-nowrap"
                >
                  {copiedMsg === 'Tracking number copied!' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy Tracking Number
                </button>
              </div>
              {copiedMsg && (
                <p className="mt-2 text-xs font-medium text-[#014D40]">{copiedMsg}</p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-white py-3.5 px-4 border border-[#E2D3C4]">
              <div>
                <span className="block text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]">Order ID</span>
                <span className="font-mono font-semibold text-[#4A1525]">{confirmedOrder.orderNumber}</span>
              </div>
              <div>
                <span className="block text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]">Payment Method</span>
                <span className="font-medium text-[#4A1525]">Cash on Delivery</span>
              </div>
            </div>

            {/* Optional WhatsApp Confirmation Action */}
            <div className="no-print mt-5 rounded-lg border border-[#25D366]/40 bg-[#25D366]/8 p-4">
              <p className="text-xs text-[#2A0E12] mb-2.5">
                Your order is already saved in our system. Optionally, you can also share a copy of your order details with us on WhatsApp:
              </p>
              <a
                href={whatsappOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-6 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-[#15803D] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Send Order Details on WhatsApp (Optional)
              </a>
            </div>
          </div>

          <div className="py-6 space-y-4 text-sm">
            <h2 className="font-serif text-lg text-[#2A0E12]">Purchased Product Summary</h2>
            <p className="text-xs text-[#6C4D52]">
              <strong className="text-[#2A0E12]">Deliver to:</strong> {confirmedOrder.customerName} · {confirmedOrder.mobile} · {confirmedOrder.address}, {confirmedOrder.city}
            </p>
            <ul className="divide-y divide-[#E2D3C4] border-t border-b border-[#E2D3C4]">
              {confirmedOrder.items.map((item, idx) => (
                <li key={idx} className="flex items-center gap-3 py-3">
                  <img
                    src={item.image || SAFE_FALLBACK_IMAGE}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-14 object-cover bg-[#EFE5DA] border border-[#E2D3C4] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#2A0E12] truncate">{item.name}</p>
                    <p className="text-xs text-[#6C4D52]">
                      Code: {item.sku} · Qty {item.quantity}
                      {item.selectedShade ? ` · ${item.selectedShade}` : ''}
                      {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                    </p>
                    <p className="text-xs text-[#8C5B69] tabular-nums">
                      Unit Price: {formatPKR(item.unitPrice)}
                    </p>
                  </div>
                  <span className="tabular-nums font-semibold text-[#2A0E12] shrink-0">
                    {formatPKR(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="space-y-1.5 pt-2 text-sm">
              <div className="flex justify-between text-[#6C4D52]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPKR(confirmedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6C4D52]">
                <span>Delivery Charges</span>
                <span className="tabular-nums">
                  {confirmedOrder.deliveryFee === 0 ? 'Free' : formatPKR(confirmedOrder.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#014D40]">
                <span>Discount</span>
                <span className="tabular-nums">
                  {confirmedOrder.discountAmount > 0 ? `−${formatPKR(confirmedOrder.discountAmount)}` : 'Rs. 0'}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E2D3C4] pt-2 text-base font-semibold text-[#2A0E12]">
                <span>Total Payable Amount (COD)</span>
                <span className="tabular-nums">{formatPKR(confirmedOrder.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-2.5 pt-4 border-t border-[#E2D3C4]">
            <button
              type="button"
              onClick={() => {
                if (onTrackOrder) onTrackOrder(trackingId, confirmedOrder.trackingToken);
              }}
              className="inline-flex items-center gap-2 bg-[#014D40] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-white hover:bg-[#01382E] cursor-pointer"
            >
              <PackageSearch className="h-3.5 w-3.5" />
              Track My Order
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 border border-[#4A0F16] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-[#3A0C12] hover:bg-[#F7EFE6] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Invoice
            </button>
            <button
              type="button"
              onClick={onBack}
              className="ml-auto bg-[#4A0F16] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.1em] text-[#F7EFE6] hover:bg-[#24060A] cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-5 py-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-[#6C4D52] hover:text-[#2A0E12] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Store
      </button>

      <h1 className="font-serif text-3xl md:text-4xl text-[#2A0E12] mb-2">Fast Cash on Delivery Checkout</h1>
      <p className="text-sm text-[#6C4D52] mb-8">
        No account required. Just enter 4 quick details below to place your order and send it on WhatsApp.
      </p>

      {resolvedItems.length === 0 ? (
        <div className="bg-[#FFFBF7] border border-[#E2D3C4] p-12 text-center">
          <p className="font-serif text-xl">Your shopping bag is currently empty.</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-5 bg-[#4A0F16] px-6 py-2.5 text-xs uppercase tracking-[0.12em] text-[#F7EFE6] cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ONLY 4 REQUIRED FIELDS */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[#FFFBF7] border border-[#E2D3C4] p-6 md:p-7 space-y-5">
              <h2 className="font-serif text-xl text-[#2A0E12] border-b border-[#E2D3C4] pb-3">
                Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ayesha Khan"
                    autoComplete="name"
                    className="w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    id="checkout-phone"
                    required
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="0300-1234567"
                    autoComplete="tel"
                    className="w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="checkout-city" className="block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5">
                  City *
                </label>
                <input
                  id="checkout-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Lahore, Karachi, Islamabad..."
                  autoComplete="address-level2"
                  className="w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="checkout-address" className="block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5">
                  Complete Delivery Address *
                </label>
                <textarea
                  id="checkout-address"
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat #, Street, Area / Block / Sector"
                  autoComplete="street-address"
                  className="w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-[#E2D3C4] pt-4 text-xs text-[#4C3236]">
                <span className="inline-flex items-center gap-2 font-medium text-[#014D40]">
                  <ShieldCheck className="h-4 w-4" />
                  Cash on Delivery (Default)
                </span>
                <span className="inline-flex items-center gap-2 text-[#6C4D52]">
                  <Truck className="h-4 w-4 text-[#B76E79]" />
                  {deliverySettings.estimatedDays}
                </span>
              </div>
            </div>
          </div>

          {/* Automatic Order Summary */}
          <div className="lg:col-span-5 bg-[#FFFBF7] border border-[#E2D3C4] p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-serif text-xl text-[#2A0E12] border-b border-[#E2D3C4] pb-3">
              Order Summary
            </h2>
            <ul className="divide-y divide-[#E2D3C4] max-h-80 overflow-y-auto pr-1">
              {resolvedItems.map((item) => {
                const variation = [item.selectedShade, item.selectedSize].filter(Boolean).join(' / ');
                return (
                  <li key={item.key} className="flex gap-3 py-3">
                    <img
                      src={item.product.image || SAFE_FALLBACK_IMAGE}
                      alt={item.product.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 object-cover bg-[#EFE5DA] border border-[#E2D3C4]/70 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-sm text-[#2A0E12] truncate">{item.product.name}</p>
                      <p className="text-xs text-[#6C4D52]">
                        Qty: {item.quantity}
                        {variation ? ` · ${variation}` : ''}
                      </p>
                      <p className="text-xs text-[#8C5B69] tabular-nums">
                        {formatPKR(item.unitPrice)} each
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-[#2A0E12] shrink-0">
                      {formatPKR(item.lineTotal)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-2 border-t border-[#E2D3C4] pt-4 text-sm">
              <div className="flex justify-between text-[#6C4D52]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#2A0E12]">{formatPKR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6C4D52]">
                <span>Delivery Charges</span>
                <span className="tabular-nums text-[#2A0E12]">
                  {deliveryFee === 0 ? 'Free' : formatPKR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#014D40]">
                <span>Discount {productSavings > 0 ? '(included in prices)' : ''}</span>
                <span className="tabular-nums">
                  {productSavings > 0 ? `−${formatPKR(productSavings)}` : 'Rs. 0'}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E2D3C4] pt-3 text-lg font-semibold text-[#2A0E12]">
                <span className="font-serif">Total Amount</span>
                <span className="tabular-nums">{formatPKR(grandTotal)}</span>
              </div>
              <p className="text-[11px] text-[#8C5B69]">Payment Method: Cash on Delivery</p>
            </div>

            {submitError && (
              <p className="border border-[#661720]/30 bg-[#FCE4EC]/60 px-3.5 py-2.5 text-xs text-[#661720]">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#4A0F16] py-4 text-xs font-semibold tracking-[0.16em] text-[#F7EFE6] uppercase hover:bg-[#24060A] disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
            >
              <MessageCircle className="h-4 w-4 text-[#25D366]" />
              {busy ? 'Placing Order...' : `Place Order · ${formatPKR(grandTotal)}`}
            </button>
            <p className="text-[11px] text-[#6C4D52] text-center">
              Your order is saved instantly with a secure tracking number, then opens WhatsApp so you can press Send.
            </p>
          </div>
        </form>
      )}
    </section>
  );
}
