import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, DeliverySettings, Product } from '../types.ts';
import { formatPKR, getEffectivePrice, SAFE_FALLBACK_IMAGE } from '../utils/format.ts';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  products: Product[];
  deliverySettings: DeliverySettings;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  products,
  deliverySettings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const resolved = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const unitPrice = getEffectivePrice(product);
      return { ...item, product, unitPrice, lineTotal: unitPrice * item.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolved.reduce((s, i) => s + i.lineTotal, 0);
  const freeMin = deliverySettings.freeShippingMin;
  const remaining = Math.max(0, freeMin - subtotal);
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= freeMin ? 0 : deliverySettings.standardFee;
  const grandTotal = subtotal + deliveryFee;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#24060A]/55 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <button type="button" className="flex-1 cursor-default" onClick={onClose} aria-label="Close shopping bag overlay" />
      <aside className="animate-drawer-in flex h-full w-full max-w-md flex-col bg-[#FFFBF7] text-[#2A0E12] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2D3C4] px-6 py-5 bg-[#3A0C12] text-[#F7EFE6]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="font-serif text-lg tracking-wide">Your Bag ({resolved.reduce((s, i) => s + i.quantity, 0)})</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close bag" className="p-1.5 text-[#F7EFE6]/80 hover:text-[#F7EFE6] cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {subtotal > 0 && (
          <div className="border-b border-[#E2D3C4] bg-[#F7EFE6] px-6 py-3 text-xs text-[#2A0E12]">
            {remaining === 0 ? (
              <span className="font-medium text-[#014D40]">Complimentary nationwide delivery unlocked.</span>
            ) : (
              <span>Add <strong className="tabular-nums">{formatPKR(remaining)}</strong> more for complimentary delivery.</span>
            )}
            <div className="mt-2 h-1 w-full bg-[#E2D3C4] overflow-hidden">
              <div
                className="h-full bg-[#4A0F16] transition-all duration-300"
                style={{ width: `${Math.min(100, (subtotal / Math.max(1, freeMin)) * 100)}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {resolved.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-10 w-10 text-[#B76E79]/60 mb-4" />
              <p className="font-serif text-xl text-[#2A0E12]">Your bag is empty</p>
              <p className="mt-2 text-sm text-[#6C4D52] max-w-xs">
                Explore curated skincare, velvet lip color, and signature fragrances crafted for Pakistan.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 bg-[#4A0F16] px-6 py-2.5 text-xs font-medium tracking-[0.12em] text-[#F7EFE6] uppercase hover:bg-[#24060A] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2D3C4]">
              {resolved.map((item) => (
                <li key={item.key} className="flex gap-4 py-4">
                  <img
                    src={item.product.image || SAFE_FALLBACK_IMAGE}
                    alt={item.product.name}
                    referrerPolicy="no-referrer"
                    className="h-20 w-20 shrink-0 object-cover bg-[#EFE5DA]"
                  />
                  <div className="flex flex-1 flex-col min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-sm text-[#2A0E12] leading-snug">{item.product.name}</h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Remove ${item.product.name}`}
                        className="p-1 text-[#6C4D52] hover:text-[#661720] cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {(item.selectedShade || item.selectedSize) && (
                      <p className="mt-0.5 text-xs text-[#6C4D52]">
                        {[item.selectedShade, item.selectedSize].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <div className="flex items-center border border-[#E2D3C4]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 items-center justify-center hover:bg-[#F7EFE6] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.product.stock}
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 items-center justify-center hover:bg-[#F7EFE6] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-[#2A0E12]">{formatPKR(item.lineTotal)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {resolved.length > 0 && (
          <div className="border-t border-[#E2D3C4] bg-[#F7EFE6] px-6 py-5 space-y-3">
            <div className="flex justify-between text-sm text-[#6C4D52]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#2A0E12]">{formatPKR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-[#6C4D52]">
              <span>Delivery</span>
              <span className="tabular-nums text-[#2A0E12]">{deliveryFee === 0 ? 'Free' : formatPKR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E2D3C4] pt-3 text-base font-semibold text-[#2A0E12]">
              <span className="font-serif">Estimated Total</span>
              <span className="tabular-nums">{formatPKR(grandTotal)}</span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full bg-[#4A0F16] py-3 text-xs font-medium tracking-[0.14em] text-[#F7EFE6] uppercase hover:bg-[#24060A] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
            <div className="flex items-center justify-between pt-1 text-xs">
              <button type="button" onClick={onClose} className="text-[#6C4D52] underline-offset-4 hover:underline cursor-pointer">
                Continue Shopping
              </button>
              <button type="button" onClick={onClearCart} className="text-[#661720] underline-offset-4 hover:underline cursor-pointer">
                Clear Bag
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
