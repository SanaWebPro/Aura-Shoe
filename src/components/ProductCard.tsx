import React from 'react';
import { Heart, Plus } from 'lucide-react';
import { formatPKR } from '../data/seedData';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, toggleWishlist, isInWishlist, addToCart } = useStore();
  const wished = isInWishlist(product.id);
  const defaultSize = product.availableSizes[0] ?? 42;
  const defaultColor = product.availableColors[0] ?? 'Black';
  const outOfStock = product.stock <= 0;

  const badgeLabel = outOfStock
    ? 'Out of Stock'
    : product.discountPercent > 0
    ? 'Sale'
    : product.tags.includes('new-arrival')
    ? 'New'
    : product.tags.includes('best-seller')
    ? 'Best Seller'
    : '';

  const handleOpen = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(`/product/${encodeURIComponent(product.id)}`);
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (outOfStock) return;
    addToCart(product.id, defaultSize, defaultColor, 1, true);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    toggleWishlist(product.id);
  };

  return (
    <article className="group flex flex-col h-full transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] w-full bg-[#1C153E] overflow-hidden rounded-sm">
        <a
          href={`/product/${encodeURIComponent(product.id)}`}
          onClick={handleOpen}
          className="block w-full h-full focus-visible:outline-none"
          aria-label={`View Details: ${product.name}`}
        >
          <SafeImage
            src={product.images[0] || ''}
            alt={`${product.name} running shoe`}
            fallbackTitle={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </a>

        {/* Clean single status label */}
        {badgeLabel && (
          <span
            className={`absolute top-3 left-3 text-[11px] font-semibold tracking-wide px-2 py-0.5 pointer-events-none ${
              outOfStock
                ? 'bg-blue-purple text-white'
                : 'bg-[#1A133A]/95 text-[#C084FC]'
            }`}
          >
            {badgeLabel}
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Add to Wishlist: ${product.name}`}
          className="absolute top-2.5 right-2.5 w-10 h-10 flex items-center justify-center bg-[#120D28]/90 hover:bg-[#271E54] text-[#F8F7FF] rounded-full transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${wished ? 'fill-[#C084FC] text-[#C084FC]' : 'text-[#F8F7FF]'}`}
            strokeWidth={1.75}
          />
        </button>

        {!outOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="absolute bottom-3 right-3 h-10 px-3.5 bg-blue-purple text-white text-xs font-semibold flex items-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer rounded-sm shadow-md"
            aria-label={`Add to Cart: ${product.name} size EU ${defaultSize}`}
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Add to Cart</span>
          </button>
        )}
      </div>

      {/* Clean unboxed product details */}
      <div className="pt-3.5 flex flex-col flex-1">
        <div className="flex items-center gap-1.5 text-xs text-[#C8BFEF]">
          <span className="font-medium">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className={outOfStock ? 'text-[#C084FC] font-medium' : 'text-[#34D399] font-medium'}>
            {outOfStock ? 'Out of Stock' : 'In Stock'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{product.rating.toFixed(1)} rating</span>
        </div>

        <a
          href={`/product/${encodeURIComponent(product.id)}`}
          onClick={handleOpen}
          className="mt-1 font-display text-[16px] font-semibold text-[#F8F7FF] group-hover:text-[#E879F9] transition-colors leading-snug line-clamp-1"
        >
          {product.name}
        </a>

        <p className="mt-0.5 text-xs text-[#C8BFEF] line-clamp-1">
          Available Colors: {product.availableColors.length} · Available Sizes: {product.availableSizes.length}
        </p>

        <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#F8F7FF]">
              {formatPKR(product.salePrice)}
            </span>
            {product.originalPrice > product.salePrice && (
              <span className="text-xs text-[#9E92CA] line-through">
                {formatPKR(product.originalPrice)}
              </span>
            )}
          </div>
          <a
            href={`/product/${encodeURIComponent(product.id)}`}
            onClick={handleOpen}
            className="text-xs font-semibold text-[#C084FC] hover:underline whitespace-nowrap"
          >
            View Details
          </a>
        </div>
      </div>
    </article>
  );
};
