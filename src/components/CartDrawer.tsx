import React, { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAppAuth } from '../context/AuthContext';
import { buildAuthPath } from '../utils/authRedirect';
import { formatPKR } from '../data/seedData';
import { SafeImage } from './SafeImage';

export const CartDrawer: React.FC = () => {
  const {
    isCartDrawerOpen,
    setCartDrawerOpen,
    cart,
    products,
    cartTotals,
    settings,
    updateCartQuantity,
    removeFromCart,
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCartDrawerOpen) setCartDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartDrawerOpen, setCartDrawerOpen]);

  if (!isCartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/45"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside
        className="relative z-10 w-full max-w-md bg-[#161133] h-dvh flex flex-col shadow-2xl animate-drawer-in"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Shopping bag"
      >
        <div className="px-5 h-16 border-b border-[#352A68] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#F8F7FF]" />
            <h2 className="font-display text-base font-semibold text-[#F8F7FF]">
              Shopping Cart ({cartTotals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center text-[#C8BFEF] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery meter */}
        {cart.length > 0 && (
          <div className="px-5 py-3 bg-[#1C153E] border-b border-[#352A68] shrink-0">
            <p className="text-xs text-[#F8F7FF] font-medium">
              {cartTotals.amountToFreeDelivery === 0
                ? 'You have unlocked FREE nationwide delivery.'
                : `Add ${formatPKR(cartTotals.amountToFreeDelivery)} more for free delivery across Pakistan.`}
            </p>
            <div className="mt-2 h-1.5 bg-[#312562] rounded-full overflow-hidden">
              <div
                className="h-full bg-rainbow transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((cartTotals.subtotal / Math.max(1, settings.freeDeliveryThreshold)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto smooth-scroll-panel px-5 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#B9B1DE] mb-3" strokeWidth={1.4} />
              <p className="font-display text-lg font-semibold text-[#F8F7FF]">
                Your cart is empty
              </p>
              <p className="text-sm text-[#C8BFEF] mt-1 max-w-xs">
                Explore our shoes and add your favourite pair.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-3 bg-blue-purple hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#352A68]">
              {cart.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                if (!product) return null;
                return (
                  <li key={item.key} className="py-4 flex gap-3.5">
                    <a
                      href={`/product/${encodeURIComponent(product.id)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/product/${encodeURIComponent(product.id)}`);
                      }}
                      className="w-20 h-16 bg-[#1C153E] shrink-0 overflow-hidden rounded-sm"
                    >
                      <SafeImage src={product.images[0] || ''} alt={product.name} />
                    </a>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={`/product/${encodeURIComponent(product.id)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/product/${encodeURIComponent(product.id)}`);
                          }}
                          className="text-sm font-semibold text-[#F8F7FF] hover:text-[#E879F9] truncate"
                        >
                          {product.name}
                        </a>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label={`Remove ${product.name}`}
                          className="text-[#9E92CA] hover:text-[#E879F9] p-0.5 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#C8BFEF] mt-0.5">
                        EU {item.size} · {item.color}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center border border-[#352A68] rounded-sm">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#F8F7FF] disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                            disabled={item.quantity >= product.stock}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#F8F7FF] disabled:opacity-30 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#F8F7FF] tabular-nums">
                          {formatPKR(product.salePrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#352A68] p-5 space-y-3 bg-[#161133] shrink-0">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#C8BFEF]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPKR(cartTotals.subtotal)}</span>
              </div>
              {cartTotals.totalDiscount > 0 && (
                <div className="flex justify-between text-[#34D399]">
                  <span>Discount</span>
                  <span className="tabular-nums">- {formatPKR(cartTotals.totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#C8BFEF]">
                <span>Delivery Charges</span>
                <span className="tabular-nums">
                  {cartTotals.deliveryCharge === 0 ? 'FREE' : formatPKR(cartTotals.deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#F8F7FF] pt-2 border-t border-[#352A68]">
                <span>Total Amount</span>
                <span className="tabular-nums">{formatPKR(cartTotals.grandTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigate('/cart')}
                className="h-11 border border-[#A855F7] text-[#F8F7FF] hover:bg-[#271E54] text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                Shopping Cart
              </button>
              <button
                type="button"
                onClick={handleCheckout}
                className="h-11 bg-blue-purple text-white text-xs font-semibold rounded-sm transition-opacity hover:opacity-95 whitespace-nowrap cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
