import {
  CheckCircle2,
  Copy,
  Download,
  MessageCircle,
  Phone,
  Printer,
  X,
  XCircle,
} from 'lucide-react';
import type { Order, OrderStatus, PaymentStatus, Product } from '../../types.ts';
import { ALL_ORDER_STATUSES, formatPKR, SAFE_FALLBACK_IMAGE } from '../../utils/format.ts';
import { buildCustomerWhatsAppUrl, buildOrderWhatsAppUrl } from '../../utils/whatsapp.ts';

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Unpaid',
  'Pending Verification',
  'Paid',
  'Rejected',
  'Refunded',
];

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadOrderInvoice(order: Order) {
  const created = new Date(order.createdAt);
  const itemsRows = order.items
    .map((item) => {
      const variation = [item.selectedShade, item.selectedSize].filter(Boolean).join(' / ') || 'Standard';
      return `
        <tr>
          <td>${escapeHtml(item.name)}<br><small style="color:#666">Code: ${escapeHtml(item.sku)} · ${escapeHtml(variation)}</small></td>
          <td style="text-align:center">${item.quantity}</td>
          <td style="text-align:right">Rs. ${Math.round(item.unitPrice).toLocaleString('en-PK')}</td>
          <td style="text-align:right">Rs. ${Math.round(item.lineTotal).toLocaleString('en-PK')}</td>
        </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Invoice ${escapeHtml(order.orderNumber)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #2A0E12; max-width: 720px; margin: 24px auto; padding: 0 20px; }
  .head { background: #3A0C12; color: #F7EFE6; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0; font-size: 13px; }
  .card { border: 1px solid #E2D3C4; padding: 14px; background: #FFFBF7; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  th { background: #FAE8EE; text-align: left; padding: 10px; border-bottom: 1px solid #F0CFD8; }
  td { padding: 10px; border-bottom: 1px solid #F0CFD8; }
  .totals { margin-left: auto; max-width: 280px; font-size: 14px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .grand { border-top: 2px solid #3A0C12; font-weight: bold; font-size: 16px; margin-top: 6px; padding-top: 8px; }
</style>
</head>
<body>
  <div class="head">
    <div><h1 style="margin:0;letter-spacing:0.18em;font-weight:500;">ORIFLAME</h1><p style="margin:4px 0 0;font-size:11px;color:#D4AF37;">Order Invoice</p></div>
    <div style="text-align:right;font-size:12px;"><div><strong>${escapeHtml(order.orderNumber)}</strong></div><div>${escapeHtml(created.toLocaleDateString('en-PK'))} ${escapeHtml(created.toLocaleTimeString('en-PK'))}</div></div>
  </div>
  <div class="grid">
    <div class="card">
      <h3 style="margin:0 0 8px;font-size:12px;text-transform:uppercase;color:#8C5B69;">Customer Details</h3>
      <div><strong>${escapeHtml(order.customerName)}</strong></div>
      <div>${escapeHtml(order.mobile)}</div>
      <div>${escapeHtml(order.city)}</div>
      <div>${escapeHtml(order.address)}</div>
    </div>
    <div class="card">
      <h3 style="margin:0 0 8px;font-size:12px;text-transform:uppercase;color:#8C5B69;">Order Summary</h3>
      <div><strong>Tracking #:</strong> <span style="font-family:monospace;word-break:break-all;">${escapeHtml(order.trackingId || order.orderNumber)}</span></div>
      <div><strong>Status:</strong> ${escapeHtml(order.orderStatus)}</div>
      <div><strong>Payment:</strong> ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</div>
      ${order.courier ? `<div><strong>Courier:</strong> ${escapeHtml(order.courier)} ${escapeHtml(order.trackingNumber || '')}</div>` : ''}
    </div>
  </div>
  <table>
    <thead><tr><th>Product</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Line Total</th></tr></thead>
    <tbody>${itemsRows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>Rs. ${Math.round(order.subtotal).toLocaleString('en-PK')}</span></div>
    <div><span>Delivery Charges</span><span>Rs. ${Math.round(order.deliveryFee).toLocaleString('en-PK')}</span></div>
    <div><span>Discount</span><span>Rs. ${Math.round(order.discountAmount).toLocaleString('en-PK')}</span></div>
    <div class="grand"><span>Grand Total</span><span>Rs. ${Math.round(order.totalAmount).toLocaleString('en-PK')}</span></div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `invoice-${order.orderNumber}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface TrackingDraft {
  courier: string;
  trackingNumber: string;
  courierTrackingUrl: string;
  estimatedDeliveryDate: string;
  deliveryNotes: string;
  statusNote: string;
}

interface AdminOrderModalProps {
  order: Order | null;
  proofBlobUrl: string | null;
  trackingDraft: TrackingDraft;
  whatsappNumber?: string;
  products?: Product[];
  onDraftChange: (updater: (d: TrackingDraft) => TrackingDraft) => void;
  onClose: () => void;
  onUpdateOrder: (order: Order, patch: Partial<Order> & { statusNote?: string }) => void;
  onNotify: (msg: string) => void;
}

export function AdminOrderModal({
  order,
  proofBlobUrl,
  trackingDraft,
  whatsappNumber,
  products = [],
  onDraftChange,
  onClose,
  onUpdateOrder,
  onNotify,
}: AdminOrderModalProps) {
  if (!order) return null;

  const created = new Date(order.createdAt);
  const trackingId = order.trackingId || order.orderNumber;
  const telHref = `tel:${order.mobile.replace(/[\s\-()]/g, '')}`;
  const customerWaHref = buildCustomerWhatsAppUrl(order.mobile, order);
  const orderDetailsWaHref = buildOrderWhatsAppUrl(order, whatsappNumber, products);

  const copyText = (value: string, label: string) => {
    navigator.clipboard
      ?.writeText(value)
      .then(() => onNotify(label))
      .catch(() => onNotify('Could not copy to clipboard.'));
  };

  const customerSummaryText = [
    `Name: ${order.customerName}`,
    `Phone: ${order.mobile}`,
    `City: ${order.city}`,
    `Address: ${order.address}`,
    `Order ID: ${order.orderNumber}`,
    `Tracking Number: ${trackingId}`,
  ].join('\n');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#380D1B]/65 p-3 md:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${order.orderNumber} Details`}
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white border border-[#F0CFD8] shadow-2xl">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-[#4A1525] px-5 py-4 text-[#FFF5F7]">
          <div className="min-w-0">
            <h2 className="font-serif text-xl leading-tight">Order Details · {order.orderNumber}</h2>
            <p className="text-xs text-[#DFB0A8] font-mono break-all mt-0.5">
              Tracking: {trackingId}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              {order.orderStatus}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close order details"
              className="no-print flex h-9 w-9 items-center justify-center rounded border border-white/25 hover:bg-white/15 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 md:p-6 space-y-6">
          {/* Quick Admin Action Buttons */}
          <div className="no-print flex flex-wrap gap-2 border-b border-[#F0CFD8] pb-4">
            {order.orderStatus === 'Pending' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateOrder(order, {
                    orderStatus: 'Confirmed',
                    statusNote: trackingDraft.statusNote || 'Order confirmed by store team.',
                  })
                }
                className="inline-flex items-center gap-1.5 bg-[#014D40] px-3.5 py-2 text-xs font-medium uppercase tracking-[0.06em] text-white hover:bg-[#01382E] cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm Order
              </button>
            )}
            {order.orderStatus !== 'Cancelled' && order.orderStatus !== 'Delivered' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateOrder(order, {
                    orderStatus: 'Cancelled',
                    statusNote: trackingDraft.statusNote || 'Order cancelled by administrator.',
                  })
                }
                className="inline-flex items-center gap-1.5 border border-[#B4234E] bg-[#FFF0F4] px-3.5 py-2 text-xs font-medium uppercase tracking-[0.06em] text-[#B4234E] hover:bg-[#FCE0E9] cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel Order
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Invoice
            </button>
            <button
              type="button"
              onClick={() => downloadOrderInvoice(order)}
              className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download Invoice
            </button>
            <button
              type="button"
              onClick={() => copyText(customerSummaryText, 'Customer details copied!')}
              className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Customer Details
            </button>
            <button
              type="button"
              onClick={() => copyText(trackingId, 'Tracking number copied!')}
              className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Tracking Number
            </button>
            <a
              href={telHref}
              className="inline-flex items-center gap-1.5 border border-[#F0CFD8] bg-white px-3.5 py-2 text-xs hover:bg-[#FAE8EE]"
            >
              <Phone className="h-3.5 w-3.5 text-[#9E4A5C]" />
              Call Customer
            </a>
            <a
              href={customerWaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#16A34A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Contact on WhatsApp
            </a>
            <a
              href={orderDetailsWaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#014D40] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#01382E]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Send Order Details to WhatsApp
            </a>
          </div>

          {/* Customer Information & Order Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="border border-[#F0CFD8] bg-[#FFF5F7]/60 p-4 space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9E4A5C] mb-2">
                Customer Information
              </h3>
              <p><strong>Full Name:</strong> {order.customerName}</p>
              <p><strong>Phone Number:</strong> <span className="font-mono">{order.mobile}</span></p>
              <p><strong>City:</strong> {order.city}</p>
              <p><strong>Complete Delivery Address:</strong> {order.address}</p>
            </div>

            <div className="border border-[#F0CFD8] bg-[#FFF5F7]/60 p-4 space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9E4A5C] mb-2">
                Order Information
              </h3>
              <p><strong>Order ID:</strong> <span className="font-mono">{order.orderNumber}</span></p>
              <p><strong>Tracking Number:</strong> <span className="font-mono break-all text-xs">{trackingId}</span></p>
              <p><strong>Order Date:</strong> {created.toLocaleDateString('en-PK')}</p>
              <p><strong>Order Time:</strong> {created.toLocaleTimeString('en-PK')}</p>
              <p><strong>Payment Method:</strong> {order.paymentMethod} ({order.paymentStatus})</p>
              <p><strong>Order Status:</strong> {order.orderStatus}</p>
              {order.transactionId && (
                <p><strong>Transaction ID:</strong> <span className="font-mono">{order.transactionId}</span></p>
              )}
            </div>
          </div>

          {proofBlobUrl && (
            <div className="border border-[#F0CFD8] p-3 bg-[#FFF5F7]">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#8C5B69] mb-1.5">
                Private Payment Screenshot
              </p>
              <img src={proofBlobUrl} alt="Payment proof" className="max-h-56 w-full object-contain bg-white" />
            </div>
          )}

          {/* Complete Product Information */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9E4A5C]">
              Ordered Products ({order.items.length})
            </h3>
            <div className="overflow-x-auto border border-[#F0CFD8]">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAE8EE] text-[11px] uppercase tracking-[0.06em] text-[#8C5B69]">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">Code</th>
                    <th className="p-3">Shade / Size</th>
                    <th className="p-3 text-center">Qty</th>
                    <th className="p-3 text-right">Unit Price</th>
                    <th className="p-3 text-right">Product Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0CFD8]">
                  {order.items.map((item, i) => {
                    const variation = [item.selectedShade, item.selectedSize].filter(Boolean).join(' / ') || 'Standard';
                    return (
                      <tr key={i}>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.image || SAFE_FALLBACK_IMAGE}
                              alt={item.name}
                              loading="lazy"
                              decoding="async"
                              className="h-12 w-12 rounded object-cover border border-[#F0CFD8] shrink-0"
                            />
                            <span className="font-medium text-[#4A1525]">{item.name}</span>
                          </div>
                        </td>
                        <td className="p-3 font-mono text-xs text-[#6B3C49]">{item.sku}</td>
                        <td className="p-3 text-xs text-[#6B3C49]">{variation}</td>
                        <td className="p-3 text-center tabular-nums font-medium">{item.quantity}</td>
                        <td className="p-3 text-right tabular-nums">{formatPKR(item.unitPrice)}</td>
                        <td className="p-3 text-right tabular-nums font-semibold">{formatPKR(item.lineTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="ml-auto max-w-xs space-y-1.5 pt-2 text-sm">
              <div className="flex justify-between text-[#6B3C49]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPKR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6B3C49]">
                <span>Delivery Charges</span>
                <span className="tabular-nums">{formatPKR(order.deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-[#014D40]">
                <span>Discount</span>
                <span className="tabular-nums">
                  {order.discountAmount > 0 ? `−${formatPKR(order.discountAmount)}` : 'Rs. 0'}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#F0CFD8] pt-2 text-base font-semibold text-[#4A1525]">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatPKR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Status & Courier Update Panel */}
          <div className="no-print border border-[#F0CFD8] bg-[#FFF5F7]/60 p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9E4A5C]">
              Update Order Status & Courier Tracking
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Order Status</label>
                <select
                  value={order.orderStatus}
                  onChange={(e) =>
                    onUpdateOrder(order, {
                      orderStatus: e.target.value as OrderStatus,
                      statusNote: trackingDraft.statusNote || undefined,
                    })
                  }
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs"
                >
                  {ALL_ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Payment Status</label>
                <select
                  value={order.paymentStatus}
                  onChange={(e) =>
                    onUpdateOrder(order, { paymentStatus: e.target.value as PaymentStatus })
                  }
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs"
                >
                  {PAYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Courier Company</label>
                <input
                  value={trackingDraft.courier}
                  onChange={(e) => onDraftChange((d) => ({ ...d, courier: e.target.value }))}
                  placeholder="TCS / Leopards / Trax / PostEx"
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Courier Tracking Number</label>
                <input
                  value={trackingDraft.trackingNumber}
                  onChange={(e) => onDraftChange((d) => ({ ...d, trackingNumber: e.target.value }))}
                  placeholder="Enter courier consignment #"
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Courier Tracking Link (Optional)</label>
                <input
                  value={trackingDraft.courierTrackingUrl}
                  onChange={(e) => onDraftChange((d) => ({ ...d, courierTrackingUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Estimated Delivery Date</label>
                <input
                  type="date"
                  value={trackingDraft.estimatedDeliveryDate}
                  onChange={(e) => onDraftChange((d) => ({ ...d, estimatedDeliveryDate: e.target.value }))}
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Timeline Update Note</label>
                <input
                  value={trackingDraft.statusNote}
                  onChange={(e) => onDraftChange((d) => ({ ...d, statusNote: e.target.value }))}
                  placeholder="e.g. Dispatched from Lahore warehouse"
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase text-[#8C5B69] mb-1">Delivery Notes (Visible on Public Tracking)</label>
                <textarea
                  rows={2}
                  value={trackingDraft.deliveryNotes}
                  onChange={(e) => onDraftChange((d) => ({ ...d, deliveryNotes: e.target.value }))}
                  placeholder="Optional delivery note shown on tracking page"
                  className="w-full border border-[#F0CFD8] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateOrder(order, {
                  courier: trackingDraft.courier,
                  trackingNumber: trackingDraft.trackingNumber,
                  courierTrackingUrl: trackingDraft.courierTrackingUrl,
                  estimatedDeliveryDate: trackingDraft.estimatedDeliveryDate,
                  deliveryNotes: trackingDraft.deliveryNotes,
                  statusNote: trackingDraft.statusNote || undefined,
                })
              }
              className="w-full bg-[#9E4A5C] py-2.5 text-xs font-medium uppercase tracking-[0.1em] text-white hover:bg-[#4A1525] cursor-pointer"
            >
              Update Order Status & Save Tracking Details
            </button>
          </div>

          {/* Status History Log */}
          {order.statusHistory && order.statusHistory.length > 0 && (
            <div className="border-t border-[#F0CFD8] pt-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8C5B69]">
                Status Change History
              </p>
              <ul className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                {[...order.statusHistory].reverse().map((h) => (
                  <li
                    key={h.id}
                    className="flex flex-wrap justify-between gap-2 bg-[#FFF5F7]/70 px-3 py-2 border border-[#F0CFD8]"
                  >
                    <div>
                      <span className="font-semibold text-[#4A1525]">{h.status}</span>
                      {h.note && <span className="text-[#6B3C49]"> — {h.note}</span>}
                      <span className="block text-[10px] text-[#8C5B69]">By {h.actor}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#8C5B69] shrink-0">
                      {new Date(h.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
