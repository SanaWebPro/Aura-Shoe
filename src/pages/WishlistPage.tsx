import React from 'react';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/seedData';
import { SafeImage } from '../components/SafeImage';

export const WishlistPage: React.FC = () => {
  const { wishlist, products, toggleWishlist, moveWishlistToCart, navigate } = useStore();

  const savedProducts = wishlist
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (savedProducts.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-24 text-center">
        <Heart className="w-12 h-12 text-[#B9B1DE] mx-auto mb-4" strokeWidth={1.4} />
        <h1 className="font-display text-3xl font-bold text-[#F8F7FF]">
          Your wishlist is empty
        </h1>
        <p className="text-sm text-[#C8BFEF] mt-2 max-w-md mx-auto">
          Tap the heart icon on any shoe to save your favourites here.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-7 h-12 px-7 bg-blue-purple hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-12">
      <div className="pb-6 border-b border-[#352A68]">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
          Saved Wishlist
        </h1>
        <p className="text-sm text-[#C8BFEF] mt-1 tabular-nums">
          {savedProducts.length} saved {savedProducts.length === 1 ? 'model' : 'models'}
        </p>
      </div>

      <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
        {savedProducts.map((product) => (
          <article key={product.id} className="flex flex-col h-full">
            <a
              href={`/product/${encodeURIComponent(product.id)}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/product/${encodeURIComponent(product.id)}`);
              }}
              className="aspect-[4/3] bg-[#1C153E] overflow-hidden rounded-sm block"
            >
              <SafeImage
                src={product.images[0] || ''}
                alt={product.name}
                className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
              />
            </a>
            <div className="pt-3.5 flex flex-col flex-1">
              <p className="text-xs text-[#C8BFEF]">
                {product.brand} · {product.category}
              </p>
              <a
                href={`/product/${encodeURIComponent(product.id)}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/product/${encodeURIComponent(product.id)}`);
                }}
                className="mt-1 font-display text-base font-semibold text-[#F8F7FF] hover:text-[#E879F9]"
              >
                {product.name}
              </a>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-sm font-semibold text-[#F8F7FF]">
                  {formatPKR(product.salePrice)}
                </span>
                {product.originalPrice > product.salePrice && (
                  <span className="text-xs text-[#9E92CA] line-through">
                    {formatPKR(product.originalPrice)}
                  </span>
                )}
              </div>

              <div className="mt-auto pt-4 flex items-center gap-2">
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => moveWishlistToCart(product.id)}
                  className="flex-1 h-10 bg-blue-purple hover:bg-[#7C3AED] disabled:opacity-40 text-white text-xs font-semibold rounded-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={`Remove ${product.name} from wishlist`}
                  className="w-10 h-10 border border-[#352A68] hover:border-[#7C3AED] text-[#C8BFEF] hover:text-[#E879F9] rounded-sm flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
