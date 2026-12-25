import { Heart, Eye } from 'lucide-react';
import type { Product } from '../types.ts';
import { formatPKR, getDiscountPercent, getEffectivePrice, getToneFilterClass, SAFE_FALLBACK_IMAGE } from '../utils/format.ts';

interface ProductCardProps {
  product: Product;
  categoryLabel?: string;
  wishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onQuickView: (product: Product) => void;
  onAddToBag: (product: Product) => void;
}

export function ProductCard({
  product,
  categoryLabel,
  wishlisted,
  onToggleWishlist,
  onQuickView,
  onAddToBag,
}: ProductCardProps) {
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col bg-[#FFFBF7] border border-[#E2D3C4]/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(58,12,18,0.22)]">
      <div className="relative aspect-square overflow-hidden bg-[#EFE5DA]">
        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="block h-full w-full text-left cursor-pointer"
          aria-label={`View details for ${product.name}`}
        >
          <img
            src={product.image || SAFE_FALLBACK_IMAGE}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = SAFE_FALLBACK_IMAGE;
            }}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${getToneFilterClass(product.imageTone)}`}
          />
        </button>

        {/* Minimal single subtle metadata line top-left (zero pill clutter) */}
        {(outOfStock || discountPct > 0) && (
          <span className="pointer-events-none absolute top-3 left-3 bg-[#F7EFE6]/92 px-2 py-0.5 text-[11px] font-medium tracking-[0.06em] text-[#3A0C12] uppercase">
            {outOfStock ? 'Out of Stock' : `−${discountPct}%`}
          </span>
        )}

        {/* Affordance icons top-right */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`flex h-9 w-9 items-center justify-center bg-[#FFFBF7]/90 transition-colors cursor-pointer hover:bg-[#3A0C12] hover:text-[#F7EFE6] ${
              wishlisted ? 'text-[#661720]' : 'text-[#2A0E12]'
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="flex h-9 w-9 items-center justify-center bg-[#FFFBF7]/90 text-[#2A0E12] opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all cursor-pointer hover:bg-[#3A0C12] hover:text-[#F7EFE6]"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center px-4 pt-4 pb-5 text-center">
        <p className="text-[11px] tracking-[0.1em] text-[#6C4D52] uppercase">
          {categoryLabel || product.subcategory || 'Collection'}
        </p>
        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="mt-1.5 font-serif text-[16px] leading-snug text-[#2A0E12] hover:text-[#661720] transition-colors cursor-pointer line-clamp-2 min-h-[2.6em]"
        >
          {product.name}
        </button>

        <div className="mt-2 flex items-baseline gap-2 tabular-nums">
          <span className="text-[15px] font-semibold text-[#2A0E12]">{formatPKR(effectivePrice)}</span>
          {discountPct > 0 && (
            <span className="text-[12px] text-[#6C4D52] line-through">{formatPKR(product.originalPrice)}</span>
          )}
        </div>

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToBag(product)}
          className={`mt-4 w-full py-2.5 px-4 text-[12px] font-medium tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
            outOfStock
              ? 'bg-[#E2D3C4] text-[#6C4D52] cursor-not-allowed'
              : 'bg-[#4A0F16] text-[#F7EFE6] hover:bg-[#24060A]'
          }`}
        >
          {outOfStock ? 'Unavailable' : 'Shop Now'}
        </button>
      </div>
    </article>
  );
}
