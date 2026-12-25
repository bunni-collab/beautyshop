import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  HeadphonesIcon,
  PackageSearch,
  Truck,
  X,
} from 'lucide-react';
import type { OrderItem, OrderStatus, OrderStatusHistoryEntry, PaymentStatus } from '../types.ts';
import { fetchWithTimeout, formatPKR, ORDER_TRACKING_STEPS, parseApiJson, SAFE_FALLBACK_IMAGE } from '../utils/format.ts';

export interface TrackedOrderSummary {
  orderNumber: string;
  trackingId: string;
  orderStatus: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  courier?: string;
  trackingNumber?: string;
  courierTrackingUrl?: string;
  estimatedDeliveryDate?: string;
  deliveryNotes?: string;
  city?: string;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  items: OrderItem[];
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt?: string;
}

function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function OrderTimeline({ order }: { order: TrackedOrderSummary }) {
  const isException =
    order.orderStatus === 'Cancelled' ||
    order.orderStatus === 'Returned' ||
    order.orderStatus === 'Delivery Failed';

  const currentIdx = ORDER_TRACKING_STEPS.findIndex((s) => s.status === order.orderStatus);
  const historyMap = new Map<OrderStatus, OrderStatusHistoryEntry>();
  for (const h of order.statusHistory || []) {
    historyMap.set(h.status, h);
  }

  return (
    <div className="space-y-4">
      {isException && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F0B4C5] bg-[#FFF0F4] p-4 text-sm text-[#8F1D3F]">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Order Status: {order.orderStatus}</p>
            <p className="text-xs mt-0.5 text-[#6E3B49]">
              {historyMap.get(order.orderStatus)?.note || 'Please contact Customer Support if you need assistance.'}
            </p>
          </div>
        </div>
      )}

      <div className="relative pl-1">
        {ORDER_TRACKING_STEPS.map((step, idx) => {
          const hist = historyMap.get(step.status);
          const completed = !isException && currentIdx >= 0 && idx < currentIdx;
          const isCurrent = !isException && idx === currentIdx;
          const reached = Boolean(hist) || completed || isCurrent;
          const isLast = idx === ORDER_TRACKING_STEPS.length - 1;

          return (
            <div key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && (
                <div
                  className={`absolute left-[13px] top-7 bottom-0 w-0.5 transition-colors duration-500 ${
                    completed ? 'bg-[#014D40]' : 'bg-[#EADCE0]'
                  }`}
                />
              )}
              <div className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 bg-white">
                {completed || (isCurrent && step.status === 'Delivered') ? (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#014D40] text-white">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                ) : isCurrent ? (
                  <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#B76E79] text-white">
                    <span className="absolute inset-0 rounded-full bg-[#B76E79] animate-ping opacity-40" />
                    <Clock className="h-3.5 w-3.5 relative z-10" />
                  </span>
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D8C5CC]" />
                )}
              </div>
              <div className="flex-1 pt-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`text-sm font-medium ${reached ? 'text-[#4A1525]' : 'text-[#A08A92]'}`}>
                    {step.label}
                  </p>
                  {hist && (
                    <span className="text-[11px] font-mono text-[#8C5B69]">
                      {new Date(hist.createdAt).toLocaleString()}
                    </span>
                  )}
                </div>
                {hist?.note && <p className="mt-0.5 text-xs text-[#6B3C49]">{hist.note}</p>}
              </div>
            </div>
          );
        })}
      </div>

      {order.statusHistory && order.statusHistory.length > 0 && (
        <div className="border-t border-[#F0CFD8] pt-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8C5B69] mb-2">
            Status Update History
          </p>
          <ul className="space-y-1.5 text-xs">
            {[...order.statusHistory].reverse().map((h) => (
              <li key={h.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-[#FFF5F7] px-3 py-2">
                <span className="text-[#4A1525]">
                  <strong>{h.status}</strong> — {h.note || 'Updated'}
                </span>
                <span className="text-[#8C5B69] font-mono">{new Date(h.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function TrackingResultCard({
  result,
  onOpenSupport,
}: {
  result: TrackedOrderSummary;
  onOpenSupport?: (subject: string) => void;
}) {
  const safeCourierUrl = safeExternalUrl(result.courierTrackingUrl);
  return (
    <div className="space-y-6 rounded-xl border border-[#F0CFD8] bg-white p-5 md:p-6 shadow-xs animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0CFD8] pb-4">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[#8C5B69]">Tracking Number</p>
          <p className="font-mono text-sm sm:text-base font-semibold text-[#4A1525] break-all">
            {result.trackingId}
          </p>
          <p className="text-xs text-[#8C5B69] mt-0.5">
            Order Date: {new Date(result.createdAt).toLocaleString()}
          </p>
        </div>
        <span className="rounded-full bg-[#FAE8EE] px-3.5 py-1 text-xs font-semibold text-[#9E4A5C] shrink-0">
          {result.orderStatus}
        </span>
      </div>

      <OrderTimeline order={result} />

      {(result.courier || result.trackingNumber || result.estimatedDeliveryDate || result.deliveryNotes) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#FFF5F7] border border-[#F0CFD8] p-4 text-xs">
          {result.courier && (
            <div>
              <span className="block uppercase tracking-[0.06em] text-[#8C5B69]">Courier Name</span>
              <span className="font-medium text-[#4A1525] inline-flex items-center gap-1.5 mt-0.5">
                <Truck className="h-3.5 w-3.5 text-[#B76E79]" />
                {result.courier}
              </span>
            </div>
          )}
          {result.trackingNumber && (
            <div>
              <span className="block uppercase tracking-[0.06em] text-[#8C5B69]">Courier Tracking Number</span>
              <span className="font-mono font-medium text-[#4A1525] mt-0.5 inline-flex items-center gap-1.5">
                {result.trackingNumber}
                {safeCourierUrl && (
                  <a
                    href={safeCourierUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#014D40] hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </span>
            </div>
          )}
          {result.estimatedDeliveryDate && (
            <div>
              <span className="block uppercase tracking-[0.06em] text-[#8C5B69]">Estimated Delivery Date</span>
              <span className="font-medium text-[#4A1525] mt-0.5 block">{result.estimatedDeliveryDate}</span>
            </div>
          )}
          {result.deliveryNotes && (
            <div className="sm:col-span-2">
              <span className="block uppercase tracking-[0.06em] text-[#8C5B69]">Delivery Notes</span>
              <span className="text-[#4A1525] mt-0.5 block">{result.deliveryNotes}</span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2 border-t border-[#F0CFD8] pt-4 text-sm">
        <p className="text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]">Items in Parcel</p>
        <ul className="divide-y divide-[#F6E4E9]">
          {result.items.map((item, idx) => (
            <li key={idx} className="flex items-center gap-3 py-2">
              <img
                src={item.image || SAFE_FALLBACK_IMAGE}
                alt={item.name}
                loading="lazy"
                decoding="async"
                className="h-11 w-11 rounded object-cover border border-[#F0CFD8] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[#4A1525] truncate">{item.name}</p>
                <p className="text-xs text-[#8C5B69]">
                  Qty {item.quantity}
                  {item.selectedShade ? ` · ${item.selectedShade}` : ''}
                  {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                </p>
              </div>
              <span className="tabular-nums font-medium text-[#4A1525]">{formatPKR(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-[#F0CFD8] pt-3 font-semibold text-[#4A1525]">
          <span>Total ({result.paymentMethod})</span>
          <span className="tabular-nums">{formatPKR(result.totalAmount)}</span>
        </div>
      </div>

      {onOpenSupport && (
        <button
          type="button"
          onClick={() => onOpenSupport(`Order Tracking Enquiry: ${result.trackingId}`)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#B76E79] bg-white px-4 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#4A1525] hover:bg-[#FFF5F7] cursor-pointer"
        >
          <HeadphonesIcon className="h-3.5 w-3.5 text-[#B76E79]" />
          Contact Customer Support
        </button>
      )}
    </div>
  );
}

export function TrackOrderPage({
  initialTrackingId = '',
  onBack,
  onOpenSupport,
}: {
  initialTrackingId?: string;
  initialToken?: string;
  onBack: () => void;
  onOpenSupport: (subject?: string) => void;
}) {
  const [trackingId, setTrackingId] = useState(initialTrackingId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrderSummary | null>(null);

  const performLookup = useCallback(async (idVal: string) => {
    const cleaned = idVal.trim();
    if (!cleaned) {
      setError('Please enter your tracking number.');
      return;
    }
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const qs = new URLSearchParams({ trackingId: cleaned });
      const res = await fetchWithTimeout(`/api/orders/track?${qs.toString()}`, {}, 10000);
      const data = await parseApiJson<{ order?: TrackedOrderSummary; error?: string }>(res);
      if (!res.ok || !data.order) throw new Error(data.error || 'Order not found.');
      setResult(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to track order.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qId = initialTrackingId || params.get('trackingId') || params.get('id') || '';
    if (qId) {
      setTrackingId(qId);
      performLookup(qId);
    }
  }, [initialTrackingId, performLookup]);

  return (
    <section className="mx-auto max-w-3xl px-5 py-10 md:py-14 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[#8C5B69] hover:text-[#4A1525] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Storefront
      </button>

      <div className="rounded-2xl border border-[#F0CFD8] bg-gradient-to-br from-white via-[#FFF5F7] to-[#FAE8EE]/50 p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4A1525] text-[#DFB0A8] shrink-0">
            <PackageSearch className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl md:text-3xl text-[#4A1525]">Track My Order</h1>
            <p className="text-xs text-[#8C5B69]">
              Enter your unique tracking number below — no phone number or login required.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(trackingId);
          }}
          className="mt-6 space-y-3.5"
        >
          <div>
            <label htmlFor="track-number-input" className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C5B69] mb-1.5">
              Enter Your Tracking Number
            </label>
            <input
              id="track-number-input"
              required
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="ORF-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
              className="w-full rounded-lg border border-[#F0CFD8] bg-white px-4 py-3 text-sm font-mono uppercase focus:outline-none focus:border-[#B76E79]"
            />
          </div>
          {error && <p className="text-xs text-[#B4234E]">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#4A1525] py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Checking Order Status...' : 'Track My Order'}
          </button>
        </form>
      </div>

      {result && <TrackingResultCard result={result} onOpenSupport={(s) => onOpenSupport(s)} />}
    </section>
  );
}

export function TrackOrderModal({
  open,
  onClose,
  onOpenFullPage,
}: {
  open: boolean;
  onClose: () => void;
  onOpenFullPage?: (trackingId?: string) => void;
}) {
  const [trackingId, setTrackingId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrderSummary | null>(null);

  if (!open) return null;

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const qs = new URLSearchParams({ trackingId: trackingId.trim() });
      const res = await fetchWithTimeout(`/api/orders/track?${qs.toString()}`, {}, 10000);
      const data = await parseApiJson<{ order?: TrackedOrderSummary; error?: string }>(res);
      if (!res.ok || !data.order) throw new Error(data.error || 'Order not found.');
      setResult(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to track order.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#380D1B]/65 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Track My Order">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white border border-[#F0CFD8] shadow-2xl">
        <div className="flex items-center justify-between bg-[#4A1525] px-6 py-4 text-[#FFF5F7]">
          <div className="flex items-center gap-2">
            <PackageSearch className="h-4 w-4 text-[#DFB0A8]" />
            <h2 className="font-serif text-lg">Track My Order</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close order tracker" className="cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleTrack} className="p-6 space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-[0.06em] text-[#8C5B69] mb-1">
              Enter Your Tracking Number
            </label>
            <input
              required
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="ORF-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
              className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3 py-2.5 text-sm font-mono uppercase"
            />
          </div>
          {error && <p className="text-xs text-[#B4234E]">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#4A1525] py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer"
          >
            {busy ? 'Checking...' : 'Track My Order'}
          </button>
          {onOpenFullPage && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullPage(trackingId);
              }}
              className="w-full text-center text-xs text-[#9E4A5C] hover:underline cursor-pointer"
            >
              Open Full Order Tracking Page
            </button>
          )}
          {result && <TrackingResultCard result={result} />}
        </form>
      </div>
    </div>
  );
}
