import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAppAuth } from '../context/AuthContext';
import { buildAuthPath } from '../utils/authRedirect';
import { formatPKR } from '../data/seedData';
import { SafeImage } from '../components/SafeImage';

export const CartPage: React.FC = () => {
  const {
    cart,
    products,
    cartTotals,
    settings,
    updateCartQuantity,
    updateCartVariant,
    removeFromCart,
    clearCart,
    navigate,
  } = useStore();
  const { isSignedIn } = useAppAuth();

  const handleCheckout = () => {
    if (isSignedIn) {
      navigate('/checkout');
    } else {
      navigate(buildAuthPath('/sign-in', '/checkout'));
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-24 text-center">
        <ShoppingBag className="w-12 h-12 text-[#B9B1DE] mx-auto mb-4" strokeWidth={1.4} />
        <h1 className="font-display text-3xl font-bold text-[#F8F7FF]">
          Shopping Cart
        </h1>
        <p className="text-sm text-[#C8BFEF] mt-2 max-w-md mx-auto">
          Your cart is empty. Explore our shoes and add your favourite pair.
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
      <div className="pb-6 border-b border-[#352A68] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
            Shopping Cart
          </h1>
          <p className="text-sm text-[#C8BFEF] mt-1">
            Review your selected shoes before placing your order. ({cartTotals.itemCount}{' '}
            {cartTotals.itemCount === 1 ? 'pair' : 'pairs'})
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-[#C8BFEF] hover:text-[#E879F9] underline underline-offset-4 self-start sm:self-auto cursor-pointer"
        >
          Clear cart
        </button>
      </div>

      <div className="pt-8 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10 items-start">
        {/* Line items */}
        <ul className="divide-y divide-[#352A68]">
          {cart.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            if (!product) return null;
            return (
              <li key={item.key} className="py-6 flex flex-col sm:flex-row gap-5">
                <a
                  href={`/product/${encodeURIComponent(product.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/product/${encodeURIComponent(product.id)}`);
                  }}
                  className="w-full sm:w-36 aspect-[4/3] bg-[#1C153E] rounded-sm overflow-hidden shrink-0"
                >
                  <SafeImage src={product.images[0] || ''} alt={product.name} />
                </a>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#C8BFEF]">
                        {product.brand} · {product.id}
                      </p>
                      <a
                        href={`/product/${encodeURIComponent(product.id)}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/product/${encodeURIComponent(product.id)}`);
                        }}
                        className="font-display text-lg font-semibold text-[#F8F7FF] hover:text-[#E879F9] transition-colors"
                      >
                        {product.name}
                      </a>
                      <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                        <span className="text-sm font-semibold text-[#F8F7FF]">
                          {formatPKR(product.salePrice)}
                        </span>
                        {product.originalPrice > product.salePrice && (
                          <span className="text-xs text-[#9E92CA] line-through">
                            {formatPKR(product.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${product.name}`}
                      className="px-2 py-1 text-xs font-medium text-[#9E92CA] hover:text-[#E879F9] inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  {/* Variant & Qty controls */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs text-[#C8BFEF] flex items-center gap-1.5">
                        Size
                        <select
                          value={item.size}
                          onChange={(e) =>
                            updateCartVariant(item.key, Number(e.target.value), item.color)
                          }
                          className="h-9 px-2 bg-[#161133] border border-[#352A68] rounded-sm text-xs font-semibold text-[#F8F7FF]"
                        >
                          {product.availableSizes.map((s) => (
                            <option key={s} value={s}>
                              EU {s}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-xs text-[#C8BFEF] flex items-center gap-1.5">
                        Color
                        <select
                          value={item.color}
                          onChange={(e) =>
                            updateCartVariant(item.key, item.size, e.target.value)
                          }
                          className="h-9 px-2 bg-[#161133] border border-[#352A68] rounded-sm text-xs font-semibold text-[#F8F7FF]"
                        >
                          {product.availableColors.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-xs text-[#C8BFEF] flex items-center gap-1.5">
                        Quantity
                        <div className="flex items-center border border-[#352A68] rounded-sm h-9 bg-[#161133]">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label="Decrease quantity"
                            className="w-8 h-full flex items-center justify-center text-[#F8F7FF] disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                            disabled={item.quantity >= product.stock}
                            aria-label="Increase quantity"
                            className="w-8 h-full flex items-center justify-center text-[#F8F7FF] disabled:opacity-30 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </label>
                    </div>

                    <div className="text-right">
                      <span className="block text-[11px] text-[#C8BFEF]">Price</span>
                      <p className="text-base font-bold text-[#F8F7FF] tabular-nums">
                        {formatPKR(product.salePrice * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Summary Card */}
        <aside className="bg-[#1C153E] p-6 rounded-sm sticky top-28 space-y-5">
          <h2 className="font-display text-lg font-bold text-[#F8F7FF]">Order Summary</h2>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[#C8BFEF]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#F8F7FF]">
                {formatPKR(cartTotals.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#C8BFEF]">
              <span>Discount</span>
              <span className="tabular-nums font-medium text-[#34D399]">
                {cartTotals.totalDiscount > 0
                  ? `- ${formatPKR(cartTotals.totalDiscount)}`
                  : 'Rs. 0'}
              </span>
            </div>
            <div className="flex justify-between text-[#C8BFEF]">
              <span>Delivery Charges</span>
              <span className="tabular-nums font-medium text-[#F8F7FF]">
                {cartTotals.deliveryCharge === 0 ? 'FREE' : formatPKR(cartTotals.deliveryCharge)}
              </span>
            </div>
            {cartTotals.amountToFreeDelivery > 0 && (
              <p className="text-xs text-[#C8BFEF]">
                Add {formatPKR(cartTotals.amountToFreeDelivery)} more for free delivery above{' '}
                {formatPKR(settings.freeDeliveryThreshold)}.
              </p>
            )}
            <div className="flex justify-between text-lg font-bold text-[#F8F7FF] pt-3 border-t border-[#453880]">
              <span>Total Amount</span>
              <span className="tabular-nums">{formatPKR(cartTotals.grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            className="w-full h-12 bg-rainbow-animated text-white text-sm font-semibold rounded-sm inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="w-full h-11 border border-[#A855F7] text-[#F8F7FF] hover:bg-[#271E54] text-sm font-semibold rounded-sm transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </aside>
      </div>
    </div>
  );
};
