import type { OrderStatus, Product } from '../types.ts';

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function getEffectivePrice(product: Product): number {
  return product.discountedPrice > 0 ? product.discountedPrice : product.originalPrice;
}

export function getDiscountPercent(product: Product): number {
  if (product.originalPrice <= 0 || product.discountedPrice >= product.originalPrice) return 0;
  return Math.round(((product.originalPrice - product.discountedPrice) / product.originalPrice) * 100);
}

export function getToneFilterClass(tone?: Product['imageTone']): string {
  switch (tone) {
    case 'rose':
      return 'hue-rotate-[-10deg] saturate-[1.08]';
    case 'amber':
      return 'sepia-[0.18] saturate-[1.12]';
    case 'plum':
      return 'contrast-[1.06] saturate-[1.14] brightness-[0.95]';
    case 'warm':
      return 'brightness-[1.04] sepia-[0.08]';
    default:
      return '';
  }
}

export function normalizePakistanPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length >= 12) return `0${digits.slice(2)}`;
  return digits;
}

export const ORDER_TRACKING_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'Pending', label: 'Order Placed' },
  { status: 'Confirmed', label: 'Order Confirmed' },
  { status: 'Processing', label: 'Processing' },
  { status: 'Packed', label: 'Packed' },
  { status: 'Shipped', label: 'Shipped' },
  { status: 'Out for Delivery', label: 'Out for Delivery' },
  { status: 'Delivered', label: 'Delivered' },
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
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

export function checkPasswordStrength(password: string): { score: number; label: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { score, label: 'Weak' };
  if (score <= 3) return { score, label: 'Good' };
  return { score, label: 'Strong' };
}

export const PAKISTAN_PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Islamabad Capital Territory',
  'Balochistan',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

export const SAFE_FALLBACK_IMAGE = '/src/assets/images/product_lumen_serum_1798095319655.jpg';

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  if (externalSignal?.aborted) {
    controller.abort();
  }
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError' && !externalSignal?.aborted) {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function parseApiJson<T = Record<string, unknown>>(res: Response): Promise<T> {
  const raw = await res.text();
  if (!raw || !raw.trim()) {
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status} with no data.`);
    }
    return {} as T;
  }
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const trimmed = raw.trim();
  if (trimmed.startsWith('<') || (!contentType.includes('application/json') && trimmed.startsWith('<!'))) {
    throw new Error(
      res.ok
        ? 'Backend returned an HTML page instead of JSON. Please make sure the Node.js server is running.'
        : `Server error (HTTP ${res.status}). Backend returned an unexpected response.`
    );
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error('Server returned invalid JSON data. Please try again.');
  }
}

