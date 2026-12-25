import { useState } from 'react';
import { HeadphonesIcon, Heart, MessageCircle, Minus, Plus, Share2, Star, Truck, RotateCcw, X } from 'lucide-react';
import type { DeliverySettings, Product, Review, WebsiteSettings } from '../types.ts';
import {
  formatPKR,
  getDiscountPercent,
  getEffectivePrice,
  getToneFilterClass,
  parseApiJson,
  SAFE_FALLBACK_IMAGE,
} from '../utils/format.ts';
import { buildProductEnquiryWhatsAppUrl } from '../utils/whatsapp.ts';

interface ProductDetailModalProps {
  product: Product | null;
  categoryName?: string;
  reviews: Review[];
  relatedProducts: Product[];
  deliverySettings: DeliverySettings;
  websiteSettings: WebsiteSettings;
  wishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToBag: (product: Product, qty: number, shade?: string, size?: string) => void;
  onBuyNow: (product: Product, qty: number, shade?: string, size?: string) => void;
  onSelectRelated: (product: Product) => void;
  onReviewSubmitted: (msg: string) => void;
  onOpenSupport?: (subject: string) => void;
}

export function ProductDetailModal({
  product,
  categoryName,
  reviews,
  relatedProducts,
  deliverySettings,
  websiteSettings,
  wishlisted,
  onClose,
  onToggleWishlist,
  onAddToBag,
  onBuyNow,
  onSelectRelated,
  onReviewSubmitted,
  onOpenSupport,
}: ProductDetailModalProps) {
  const [selectedImg, setSelectedImg] = useState(0);
  const [selectedShade, setSelectedShade] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'details' | 'ingredients' | 'delivery' | 'reviews'>('details');
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);
  const [revError, setRevError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!product) return null;

  const images = product.gallery?.length ? product.gallery : [product.image];
  const activeImg = images[selectedImg] || product.image || SAFE_FALLBACK_IMAGE;
  const activeShade = selectedShade || product.shades?.[0]?.name || undefined;
  const activeSize = selectedSize || product.sizes?.[0] || undefined;
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const outOfStock = product.stock <= 0;
  const productReviews = reviews.filter((r) => r.productId === product.id);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setRevError('');
    setRevBusy(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          authorName: revName,
          rating: revRating,
          comment: revComment,
        }),
      });
      const data = await parseApiJson<{ message?: string; error?: string }>(res);
      if (!res.ok) throw new Error(data.error || 'Could not submit review.');
      setRevName('');
      setRevComment('');
      setRevRating(5);
      onReviewSubmitted(data.message || 'Review submitted for approval.');
    } catch (err) {
      setRevError(err instanceof Error ? err.message : 'Failed to submit review.');
    } finally {
      setRevBusy(false);
    }
  }

  function handleShare() {
    if (!product) return;
    const shareUrl = `${window.location.origin}/?product=${encodeURIComponent(product.slug)}`;
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24060A]/65 p-3 md:p-6 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto bg-[#FFFBF7] text-[#2A0E12] shadow-2xl border border-[#E2D3C4]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="sticky top-3 float-right mr-3 z-20 flex h-10 w-10 items-center justify-center bg-[#FFFBF7]/95 text-[#2A0E12] border border-[#E2D3C4] hover:bg-[#3A0C12] hover:text-[#F7EFE6] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-5 md:p-9 clear-both md:clear-none">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="aspect-square overflow-hidden bg-[#EFE5DA] border border-[#E2D3C4]/60">
              <img
                src={activeImg}
                alt={product.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = SAFE_FALLBACK_IMAGE;
                }}
                className={`h-full w-full object-cover transition-transform duration-500 hover:scale-105 ${getToneFilterClass(product.imageTone)}`}
              />
            </div>
            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setSelectedImg(i)}
                    className={`h-16 w-16 shrink-0 overflow-hidden border transition-colors cursor-pointer ${
                      selectedImg === i ? 'border-[#4A0F16]' : 'border-[#E2D3C4]'
                    }`}
                  >
                    <img src={img} alt={`${product.name} view ${i + 1}`} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Purchase Module */}
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-xs tracking-[0.1em] text-[#6C4D52] uppercase">
              <span>{categoryName || product.subcategory}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{product.sku}</span>
            </div>

            <h2 className="mt-2 font-serif text-3xl leading-tight text-[#2A0E12]">{product.name}</h2>

            <div className="mt-3 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#3A0C12]">{formatPKR(effectivePrice)}</span>
              {discountPct > 0 && (
                <>
                  <span className="text-sm text-[#6C4D52] line-through">{formatPKR(product.originalPrice)}</span>
                  <span className="text-xs font-medium text-[#014D40]">Save {discountPct}%</span>
                </>
              )}
            </div>

            <p className="mt-2 text-xs text-[#6C4D52]">
              {outOfStock ? (
                <span className="font-medium text-[#661720]">Currently Out of Stock</span>
              ) : (
                <span className="text-[#014D40] font-medium">In Stock · {product.stock} units available</span>
              )}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[#4C3236]">{product.shortDescription}</p>

            {/* Shade selector */}
            {product.shades?.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-medium tracking-[0.08em] text-[#2A0E12] uppercase">
                  Shade: <span className="font-normal text-[#6C4D52] normal-case">{activeShade}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {product.shades.map((sh) => {
                    const active = activeShade === sh.name;
                    return (
                      <button
                        key={sh.name}
                        type="button"
                        onClick={() => setSelectedShade(sh.name)}
                        title={sh.name}
                        className={`flex items-center gap-2 border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                          active ? 'border-[#4A0F16] bg-[#F7EFE6] text-[#2A0E12]' : 'border-[#E2D3C4] hover:border-[#B76E79]'
                        }`}
                      >
                        <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: sh.hex }} />
                        <span>{sh.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size selector */}
            {product.sizes?.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-medium tracking-[0.08em] text-[#2A0E12] uppercase">Size</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`border px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                        activeSize === sz
                          ? 'border-[#4A0F16] bg-[#4A0F16] text-[#F7EFE6]'
                          : 'border-[#E2D3C4] text-[#2A0E12] hover:border-[#4A0F16]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Actions */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center border border-[#E2D3C4] bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-11 w-10 items-center justify-center hover:bg-[#F7EFE6] cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-medium tabular-nums">{qty}</span>
                <button
                  type="button"
                  disabled={qty >= product.stock}
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-11 w-10 items-center justify-center hover:bg-[#F7EFE6] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToBag(product, qty, activeShade, activeSize);
                  onClose();
                }}
                className="flex-1 bg-[#4A0F16] h-11 px-5 text-xs font-medium tracking-[0.14em] text-[#F7EFE6] uppercase hover:bg-[#24060A] disabled:bg-[#E2D3C4] disabled:text-[#6C4D52] cursor-pointer"
              >
                {outOfStock ? 'Out of Stock' : 'Add to Bag'}
              </button>
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`flex h-11 w-11 items-center justify-center border border-[#E2D3C4] hover:border-[#4A0F16] cursor-pointer ${
                  wishlisted ? 'text-[#661720]' : 'text-[#2A0E12]'
                }`}
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onBuyNow(product, qty, activeShade, activeSize);
                  onClose();
                }}
                className="border border-[#4A0F16] bg-[#F7EFE6] py-2.5 text-xs font-medium tracking-[0.12em] text-[#3A0C12] uppercase hover:bg-[#EFE5DA] disabled:opacity-40 cursor-pointer"
              >
                Buy Now
              </button>
              <a
                href={buildProductEnquiryWhatsAppUrl(
                  product,
                  websiteSettings.whatsappNumber,
                  [activeShade, activeSize].filter(Boolean).join(' / ') || undefined
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-[#16A34A] py-2.5 text-xs font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#15803D] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Enquiry
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenSupport) onOpenSupport(`Question about ${product.name} (${product.sku})`);
                else window.history.pushState({}, '', '/customer-support.html');
              }}
              className="mt-2.5 flex w-full items-center justify-center gap-2 border border-[#B76E79] bg-white py-2 text-xs font-medium tracking-[0.12em] text-[#4A1525] uppercase hover:bg-[#FFF5F7] cursor-pointer"
            >
              <HeadphonesIcon className="h-3.5 w-3.5 text-[#B76E79]" />
              Ask Customer Support
            </button>

            <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#E2D3C4] pt-4 text-xs text-[#6C4D52]">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#B76E79]" />
                {deliverySettings.estimatedDays}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-[#B76E79]" />
                {deliverySettings.returnDays}-day returns
              </span>
              <button type="button" onClick={handleShare} className="ml-auto inline-flex items-center gap-1 hover:text-[#2A0E12] cursor-pointer">
                <Share2 className="h-3.5 w-3.5" />
                {copied ? 'Link Copied' : 'Share'}
              </button>
            </div>
          </div>
        </div>

        {/* Details / Ingredients / Delivery / Reviews Tabs */}
        <div className="border-t border-[#E2D3C4] px-5 md:px-9 py-6">
          <div className="flex gap-6 border-b border-[#E2D3C4] overflow-x-auto">
            {(
              [
                ['details', 'Description & Benefits'],
                ['ingredients', 'Ingredients & Usage'],
                ['delivery', 'Delivery & Returns'],
                ['reviews', `Reviews (${productReviews.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`pb-3 text-xs font-medium tracking-[0.08em] uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  tab === key
                    ? 'border-[#4A0F16] text-[#2A0E12]'
                    : 'border-transparent text-[#6C4D52] hover:text-[#2A0E12]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pt-5 text-sm leading-relaxed text-[#4C3236]">
            {tab === 'details' && (
              <div className="space-y-3">
                <p>{product.description}</p>
                {product.benefits?.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1">
                    {product.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {tab === 'ingredients' && (
              <div className="space-y-3">
                <div>
                  <h4 className="font-serif text-base text-[#2A0E12]">Ingredients</h4>
                  <p className="mt-1">{product.ingredients || 'See product packaging for full ingredients.'}</p>
                </div>
                <div>
                  <h4 className="font-serif text-base text-[#2A0E12]">How to Use</h4>
                  <p className="mt-1">{product.howToUse || 'Follow packaging usage instructions.'}</p>
                </div>
              </div>
            )}
            {tab === 'delivery' && (
              <div className="space-y-2">
                <p><strong>Standard Delivery Fee:</strong> {formatPKR(deliverySettings.standardFee)} (Free over {formatPKR(deliverySettings.freeShippingMin)})</p>
                <p><strong>Timeline:</strong> {deliverySettings.estimatedDays}. Express cities: {deliverySettings.expressCities}.</p>
                <p><strong>Returns:</strong> {deliverySettings.returnPolicyNote}</p>
              </div>
            )}
            {tab === 'reviews' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  {productReviews.length === 0 ? (
                    <p className="text-[#6C4D52]">No published customer reviews yet. Only genuine approved reviews appear here.</p>
                  ) : (
                    productReviews.map((rev) => (
                      <div key={rev.id} className="border-b border-[#E2D3C4] pb-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[#2A0E12]">{rev.authorName}</span>
                          <span className="flex items-center gap-0.5 text-[#D4AF37]">
                            {Array.from({ length: rev.rating }).map((_, idx) => (
                              <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </span>
                        </div>
                        <p className="mt-1 text-sm">{rev.comment}</p>
                        {rev.adminReply && (
                          <p className="mt-2 bg-[#F7EFE6] px-3 py-2 text-xs text-[#3A0C12]">
                            <strong>Store Reply:</strong> {rev.adminReply}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={submitReview} className="space-y-3 bg-[#F7EFE6] p-4 border border-[#E2D3C4]">
                  <h4 className="font-serif text-base text-[#2A0E12]">Write a Review</h4>
                  <input
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Your name"
                    className="w-full border border-[#E2D3C4] bg-white px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-2 text-xs">
                    <span>Rating:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRevRating(n)}
                        className={`p-1 cursor-pointer ${n <= revRating ? 'text-[#D4AF37]' : 'text-[#E2D3C4]'}`}
                        aria-label={`Rate ${n} stars`}
                      >
                        <Star className="h-4 w-4 fill-current" />
                      </button>
                    ))}
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share your honest experience..."
                    className="w-full border border-[#E2D3C4] bg-white px-3 py-2 text-sm"
                  />
                  {revError && <p className="text-xs text-[#661720]">{revError}</p>}
                  <button
                    type="submit"
                    disabled={revBusy}
                    className="bg-[#4A0F16] px-4 py-2 text-xs font-medium tracking-[0.1em] text-[#F7EFE6] uppercase hover:bg-[#24060A] cursor-pointer disabled:opacity-50"
                  >
                    {revBusy ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="border-t border-[#E2D3C4] bg-[#F7EFE6]/60 px-5 md:px-9 py-6">
            <h3 className="font-serif text-xl text-[#2A0E12] mb-4">You May Also Like</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.slice(0, 4).map((rp) => (
                <button
                  key={rp.id}
                  type="button"
                  onClick={() => {
                    setSelectedImg(0);
                    setSelectedShade('');
                    setSelectedSize('');
                    setQty(1);
                    onSelectRelated(rp);
                  }}
                  className="text-left bg-[#FFFBF7] border border-[#E2D3C4] hover:border-[#B76E79] transition-colors cursor-pointer"
                >
                  <img src={rp.image || SAFE_FALLBACK_IMAGE} alt={rp.name} referrerPolicy="no-referrer" className="aspect-square w-full object-cover bg-[#EFE5DA]" />
                  <div className="p-2.5">
                    <p className="font-serif text-xs text-[#2A0E12] line-clamp-1">{rp.name}</p>
                    <p className="mt-0.5 text-xs font-semibold tabular-nums text-[#3A0C12]">{formatPKR(getEffectivePrice(rp))}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
