import type { Order, Product } from '../types.ts';
import { getEffectivePrice } from './format.ts';

export const DEFAULT_WHATSAPP_LOCAL = '03068439298';
export const DEFAULT_WHATSAPP_INTL = '923068439298';

export function normalizeWhatsAppNumber(raw?: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return DEFAULT_WHATSAPP_INTL;
  if (digits.startsWith('0092')) return digits.slice(2);
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0') && digits.length >= 10) return `92${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
  return digits;
}

export function formatWhatsAppLocal(raw?: string): string {
  const intl = normalizeWhatsAppNumber(raw);
  if (intl.startsWith('92') && intl.length >= 12) return `0${intl.slice(2)}`;
  return intl;
}

export function buildWhatsAppUrl(phoneIntl: string, message: string): string {
  const cleaned = normalizeWhatsAppNumber(phoneIntl);
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function buildSupportWhatsAppUrl(whatsappNumber?: string): string {
  return buildWhatsAppUrl(
    whatsappNumber || DEFAULT_WHATSAPP_INTL,
    'Assalamualaikum, I need some information about ORIFLAME products.'
  );
}

export function buildProductEnquiryWhatsAppUrl(
  product: Product,
  whatsappNumber?: string,
  variation?: string
): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const productUrl = `${origin}/?product=${encodeURIComponent(product.slug)}`;
  const price = getEffectivePrice(product);
  const lines = [
    'Assalamualaikum, I would like more information about this ORIFLAME product:',
    '',
    `Product Name: ${product.name}`,
    `Product Code: ${product.sku}`,
    ...(variation ? [`Selected Option: ${variation}`] : []),
    `Price: Rs. ${Math.round(price).toLocaleString('en-PK')}`,
    `Product Link: ${productUrl}`,
  ];
  return buildWhatsAppUrl(whatsappNumber || DEFAULT_WHATSAPP_INTL, lines.join('\n'));
}

export function formatOrderDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function buildOrderWhatsAppMessage(
  order: Order,
  products: Product[] = [],
  origin = typeof window !== 'undefined' ? window.location.origin : ''
): string {
  const productBlocks = order.items.map((item) => {
    const matched = products.find((p) => p.id === item.productId || p.sku === item.sku);
    const slug = matched?.slug || item.sku;
    const productUrl = origin ? `${origin}/?product=${encodeURIComponent(slug)}` : `/?product=${encodeURIComponent(slug)}`;
    const variationParts = [item.selectedShade, item.selectedSize].filter(Boolean);
    const variation = variationParts.length > 0 ? variationParts.join(' / ') : 'Standard';
    return [
      `Product Name: ${item.name}`,
      `Product Code: ${item.sku}`,
      `Quantity: ${item.quantity}`,
      `Selected Shade/Size: ${variation}`,
      `Unit Price: Rs. ${Math.round(item.unitPrice).toLocaleString('en-PK')}`,
      `Product Link: ${productUrl}`,
    ].join('\n');
  });

  const sections = [
    '🌸 NEW ORIFLAME ORDER 🌸',
    '',
    `📦 Order ID: ${order.orderNumber}`,
    `🔍 Tracking Number: ${order.trackingId || order.orderNumber}`,
    '',
    '👤 CUSTOMER DETAILS',
    '',
    `Name: ${order.customerName}`,
    `Phone: ${order.mobile}`,
    `City: ${order.city}`,
    `Address: ${order.address}`,
    '',
    '🛍️ PRODUCT DETAILS',
    '',
    productBlocks.join('\n\n'),
    '',
    '💰 PAYMENT DETAILS',
    '',
    `Subtotal: Rs. ${Math.round(order.subtotal).toLocaleString('en-PK')}`,
    `Delivery Charges: Rs. ${Math.round(order.deliveryFee).toLocaleString('en-PK')}`,
    `Discount: Rs. ${Math.round(order.discountAmount).toLocaleString('en-PK')}`,
    `Grand Total: Rs. ${Math.round(order.totalAmount).toLocaleString('en-PK')}`,
    '',
    `Payment Method: ${order.paymentMethod || 'Cash on Delivery'}`,
    '',
    `📅 Order Date: ${formatOrderDateTime(order.createdAt)}`,
    '',
    'Thank you for shopping with ORIFLAME.',
  ];

  return sections.join('\n');
}

export function buildOrderWhatsAppUrl(
  order: Order,
  whatsappNumber?: string,
  products: Product[] = []
): string {
  return buildWhatsAppUrl(
    whatsappNumber || DEFAULT_WHATSAPP_INTL,
    buildOrderWhatsAppMessage(order, products)
  );
}

export function buildCustomerWhatsAppUrl(customerPhone: string, order: Order): string {
  const intl = normalizeWhatsAppNumber(customerPhone);
  const msg = `Assalamualaikum ${order.customerName}, regarding your ORIFLAME order ${order.orderNumber} (Tracking: ${order.trackingId || order.orderNumber}). Current status: ${order.orderStatus}.`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}
