import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAppAuth } from '../context/AuthContext';
import { buildAuthPath } from '../utils/authRedirect';
import { formatPKR } from '../data/seedData';
import { buildSingleProductWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { SafeImage } from '../components/SafeImage';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  productId: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId }) => {
  const {
    products,
    settings,
    whatsappNumber,
    navigate,
    addToCart,
    toggleWishlist,
    isInWishlist,
    recordProductView,
    recentlyViewed,
  } = useStore();
  const { isSignedIn } = useAppAuth();

  const product = useMemo(
    () => products.find((p) => p.id.toLowerCase() === productId.toLowerCase()) || null,
    [products, productId]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number>(42);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!product) return;
    setActiveImageIdx(0);
    setSelectedSize(product.availableSizes[0] ?? 42);
    setSelectedColor(product.availableColors[0] ?? 'Black');
    setQuantity(1);
    recordProductView(product.id);
  }, [product, recordProductView]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && (p.category === product.category || p.brand === product.brand))
      .slice(0, 3);
  }, [products, product]);

  const recentProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewed
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 3);
  }, [products, recentlyViewed, product]);

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#F8F7FF]">Shoe not found</h1>
        <p className="text-sm text-[#C8BFEF] mt-2">
          This shoe may have been removed or the link may be wrong.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 h-11 px-6 bg-blue-purple text-white text-sm font-semibold rounded-sm hover:bg-[#7C3AED] transition-colors cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const wished = isInWishlist(product.id);
  const unitDiscount = Math.max(0, product.originalPrice - product.salePrice);
  const subtotal = product.salePrice * quantity;
  const deliveryCharge = subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryCharge;
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    buildSingleProductWhatsAppMessage({
      productName: product.name,
      productId: product.id,
      size: selectedSize,
      color: selectedColor,
      quantity,
      unitPrice: product.salePrice,
      discount: unitDiscount * quantity,
      deliveryCharge,
    })
  );

  const handleMouseMoveZoom = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#C8BFEF]">
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Shop
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/${product.category.toLowerCase()}`)}
          className="hover:text-white transition-colors cursor-pointer"
        >
          {product.category}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#F8F7FF] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Purchase Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-14 items-start">
        {/* Left: Image Gallery with Hover Zoom */}
        <div className="lg:sticky lg:top-28 space-y-3">
          <div
            className="relative aspect-[4/3] w-full bg-[#1C153E] overflow-hidden rounded-sm cursor-crosshair"
            onMouseMove={handleMouseMoveZoom}
            onMouseLeave={() => setZoomOrigin(null)}
          >
            <SafeImage
              src={product.images[activeImageIdx] || product.images[0] || ''}
              alt={`${product.name} view ${activeImageIdx + 1}`}
              loading="eager"
              className="w-full h-full object-cover transition-transform duration-150"
            />
            {zoomOrigin && (
              <div
                aria-hidden="true"
                className="hidden md:block absolute inset-0 pointer-events-none bg-no-repeat"
                style={{
                  backgroundImage: `url("${product.images[activeImageIdx] || product.images[0]}")`,
                  backgroundSize: '200%',
                  backgroundPosition: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }}
              />
            )}
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`aspect-[4/3] bg-[#1C153E] overflow-hidden rounded-sm border-2 transition-colors cursor-pointer ${
                    idx === activeImageIdx ? 'border-[#A855F7]' : 'border-transparent hover:border-[#6D56B8]'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.name} photo ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
          <p className="hidden md:block text-[11px] text-[#9E92CA]">
            Move your mouse over the photo to zoom in.
          </p>
        </div>

        {/* Right: Product Details & Actions */}
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#C084FC] mb-1">Product Details</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8BFEF]">
              <span className="font-semibold text-[#F8F7FF]">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">ID: {product.id}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#C084FC] text-[#C084FC]" />
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF] leading-tight">
              {product.name}
            </h1>

            <div className="mt-4">
              <p className="text-xs font-semibold text-[#C8BFEF] mb-1">Price</p>
              <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
                <span className="text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
                  {formatPKR(product.salePrice)}
                </span>
                {product.originalPrice > product.salePrice && (
                  <>
                    <span className="text-base text-[#9E92CA] line-through">
                      {formatPKR(product.originalPrice)}
                    </span>
                    <span className="text-sm font-semibold text-[#C084FC]">
                      Sale · Save {product.discountPercent}% ({formatPKR(unitDiscount)})
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="mt-3">
              <p className="text-xs font-semibold text-[#C8BFEF] mb-0.5">Stock Availability</p>
              <p
                className={`text-sm font-medium ${
                  outOfStock
                    ? 'text-[#C084FC]'
                    : product.stock <= 8
                    ? 'text-[#FBBF24]'
                    : 'text-[#34D399]'
                }`}
              >
                {outOfStock
                  ? 'Out of Stock'
                  : product.stock <= 8
                  ? `In Stock — only ${product.stock} pairs left`
                  : `In Stock — ${product.stock} pairs available`}
              </p>
            </div>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-[#F8F7FF] mb-1.5">
              About This Shoe
            </h2>
            <p className="text-sm sm:text-[15px] text-[#C8BFEF] leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Available Colors */}
          <div>
            <p className="text-xs font-semibold text-[#F8F7FF] mb-2.5">
              Available Colors: <span className="font-normal text-[#C8BFEF]">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.availableColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`px-3.5 h-10 text-xs font-semibold rounded-sm border transition-colors cursor-pointer ${
                    selectedColor === color
                      ? 'border-[#A855F7] bg-blue-purple text-white'
                      : 'border-[#352A68] bg-[#161133] text-[#F8F7FF] hover:border-[#A855F7]'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Available Sizes */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-[#F8F7FF]">
                Available Sizes: <span className="font-normal text-[#C8BFEF]">EU {selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => navigate('/size-guide')}
                className="text-xs font-semibold text-[#C084FC] hover:underline cursor-pointer"
              >
                Size Guide
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {product.availableSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`h-11 text-sm font-semibold tabular-nums rounded-sm border transition-colors cursor-pointer ${
                    selectedSize === size
                      ? 'border-[#A855F7] bg-blue-purple text-white'
                      : 'border-[#352A68] bg-[#161133] text-[#F8F7FF] hover:border-[#A855F7]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <p className="text-xs font-semibold text-[#F8F7FF]">Quantity</p>
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center border border-[#352A68] rounded-sm h-12 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || outOfStock}
                  aria-label="Decrease quantity"
                  className="w-9 sm:w-11 h-full flex items-center justify-center text-[#F8F7FF] disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-7 sm:w-9 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  disabled={quantity >= product.stock || outOfStock}
                  aria-label="Increase quantity"
                  className="w-9 sm:w-11 h-full flex items-center justify-center text-[#F8F7FF] disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product.id, selectedSize, selectedColor, quantity, true)}
                className="flex-1 min-w-0 h-12 px-3 bg-blue-purple hover:bg-[#7C3AED] disabled:opacity-40 text-white text-xs sm:text-sm font-semibold rounded-sm inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="truncate">{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={wished ? 'Remove from Wishlist' : 'Add to Wishlist'}
                className="w-11 sm:w-12 h-12 border border-[#352A68] hover:border-[#A855F7] flex items-center justify-center rounded-sm shrink-0 transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 ${wished ? 'fill-[#C084FC] text-[#C084FC]' : 'text-[#F8F7FF]'}`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  addToCart(product.id, selectedSize, selectedColor, quantity, false);
                  if (isSignedIn) {
                    navigate('/checkout');
                  } else {
                    navigate(buildAuthPath('/sign-in', '/checkout'));
                  }
                }}
                className="h-12 bg-rainbow-animated disabled:opacity-40 text-white text-sm font-semibold rounded-sm transition-opacity hover:opacity-95 cursor-pointer"
              >
                Buy Now
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 border border-[#15803D] text-[#34D399] hover:bg-[#15803D] hover:text-white text-sm font-semibold rounded-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                Order on WhatsApp
              </a>
            </div>

            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="w-full h-11 border border-[#352A68] hover:border-[#A855F7] text-[#F8F7FF] text-xs font-semibold rounded-sm transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>

          {/* Delivery Information & Return & Exchange */}
          <div className="border-t border-[#352A68] pt-5 space-y-4 text-sm">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F8F7FF] mb-2">
                Delivery Information
              </h2>
              <div className="flex items-start gap-3">
                <Truck className="w-4 h-4 text-[#F8F7FF] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#F8F7FF]">
                    Delivery Charges: {deliveryCharge === 0 ? 'FREE on this order' : formatPKR(deliveryCharge)}
                  </p>
                  <p className="text-xs text-[#C8BFEF] mt-0.5">{settings.cityDispatchTime}</p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-[#F8F7FF] mb-2">
                Return & Exchange
              </h2>
              <div className="flex items-start gap-3">
                <RefreshCw className="w-4 h-4 text-[#F8F7FF] mt-0.5 shrink-0" />
                <p className="text-xs text-[#C8BFEF] mt-0.5">
                  Easy size exchange within {settings.returnWindowDays} days if shoes are unworn and in the original box.
                </p>
              </div>
            </div>
          </div>

          {/* Key Features & Specifications */}
          <div className="border-t border-[#352A68] pt-6">
            <h2 className="font-display text-base font-semibold text-[#F8F7FF] mb-3">
              Key Features
            </h2>
            <ul className="space-y-2 text-sm text-[#C8BFEF]">
              {product.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#C084FC] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-7 divide-y divide-[#2A2054] text-sm border-t border-[#352A68]">
              {[
                ['Product ID', product.id],
                ['Brand', product.brand],
                ['Category', product.category],
                ['Shoe Type', product.shoeType],
                ['Material', product.material],
                ['Best For', product.surface],
              ].map(([label, val]) => (
                <div key={label} className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#C8BFEF]">{label}</dt>
                  <dd className="font-medium text-[#F8F7FF] text-right">{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Related Shoes */}
      {relatedProducts.length > 0 && (
        <section className="pt-20 border-t border-[#352A68] mt-16">
          <h2 className="font-display text-2xl font-bold text-[#F8F7FF] mb-8">
            Related Shoes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="pt-16">
          <h2 className="font-display text-xl font-bold text-[#F8F7FF] mb-6">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar */}
      <div
        className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-[#161133] border-t border-[#352A68] px-4 pt-2.5 flex items-center justify-between gap-3"
        style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
      >
        <div className="min-w-0 tabular-nums">
          <p className="text-xs text-[#C8BFEF] truncate">EU {selectedSize}</p>
          <p className="text-base font-bold text-[#F8F7FF]">{formatPKR(product.salePrice)}</p>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => addToCart(product.id, selectedSize, selectedColor, quantity, true)}
          className="h-11 px-6 bg-rainbow-animated disabled:opacity-40 text-white text-sm font-semibold rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          {outOfStock ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
};
