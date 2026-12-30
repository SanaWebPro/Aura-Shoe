import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SignInButton, SignUpButton } from '@clerk/react';
import {
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
  MessageCircle,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAppAuth } from '../context/AuthContext';
import { formatPKR } from '../data/seedData';
import type { CustomerDetails, OrderItemSnapshot, OrderRecord } from '../types';
import { buildOrderWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { buildAuthPath } from '../utils/authRedirect';
import { SafeImage } from '../components/SafeImage';

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    products,
    cartTotals,
    customerDetails,
    saveCustomerDetails,
    addOrder,
    clearCart,
    whatsappNumber,
    navigate,
    showToast,
  } = useStore();
  const {
    authConfigured,
    clerkServerConfigured,
    isLoaded,
    isSignedIn,
    userId,
    userEmail,
    userFullName,
    getToken,
  } = useAppAuth();

  const [form, setForm] = useState<CustomerDetails>(customerDetails);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  // Prefill name/email from authenticated Clerk profile only when fields are empty
  useEffect(() => {
    if (!isSignedIn) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName.trim() ? prev.fullName : userFullName || '',
      email: prev.email.trim() ? prev.email : userEmail || '',
    }));
  }, [isSignedIn, userEmail, userFullName]);

  const lineItems = useMemo<OrderItemSnapshot[]>(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return {
          productId: product.id,
          name: product.name,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          unitPrice: product.salePrice,
          originalPrice: product.originalPrice,
          lineTotal: product.salePrice * item.quantity,
        };
      })
      .filter((i): i is OrderItemSnapshot => Boolean(i));
  }, [cart, products]);

  const openWhatsAppLink = (whatsappMessage: string) => {
    const waUrl = buildWhatsAppUrl(whatsappNumber, whatsappMessage);
    const anchor = document.createElement('a');
    anchor.href = waUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!isSignedIn || !userId) {
      navigate(buildAuthPath('/sign-in', '/checkout'));
      return;
    }
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!form.phone.trim() || form.phone.replace(/[^0-9]/g, '').length < 10) {
      setError('Please enter a valid Pakistani phone or WhatsApp number.');
      return;
    }
    if (!form.city.trim()) {
      setError('Please enter your city.');
      return;
    }
    if (!form.address.trim() || form.address.trim().length < 8) {
      setError('Please enter your complete delivery address.');
      return;
    }
    if (lineItems.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    setSubmitting(true);
    try {
      let finalizedOrder: OrderRecord;

      if (clerkServerConfigured) {
        const token = await getToken();
        if (!token) {
          setError('Your Clerk session expired. Please sign in again to place your order.');
          setSubmitting(false);
          return;
        }

        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            idempotencyKey: idempotencyKeyRef.current,
            customer: form,
            items: lineItems.map((i) => ({
              productId: i.productId,
              size: i.size,
              color: i.color,
              quantity: i.quantity,
            })),
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          order?: OrderRecord;
          error?: string;
        };

        if (!res.ok || !data.order) {
          setError(data.error || 'Could not place your order right now. Please try again.');
          setSubmitting(false);
          return;
        }
        finalizedOrder = data.order;
      } else {
        // Real Clerk user is authenticated on frontend; store order linked to their Clerk userId
        // until CLERK_SECRET_KEY is added to Secrets for server-side JWT verification.
        const orderId = `AURA-${Date.now().toString().slice(-6)}`;
        const whatsappMessage = buildOrderWhatsAppMessage({
          orderId,
          customer: form,
          items: lineItems,
          subtotal: cartTotals.subtotal,
          totalDiscount: cartTotals.totalDiscount,
          deliveryCharge: cartTotals.deliveryCharge,
          grandTotal: cartTotals.grandTotal,
        });
        finalizedOrder = {
          orderId,
          userId,
          createdAt: new Date().toISOString(),
          status: 'Pending',
          customer: { ...form },
          items: lineItems,
          subtotal: cartTotals.subtotal,
          totalDiscount: cartTotals.totalDiscount,
          deliveryCharge: cartTotals.deliveryCharge,
          grandTotal: cartTotals.grandTotal,
          whatsappMessage,
        };
      }

      saveCustomerDetails(form);
      addOrder(finalizedOrder);
      clearCart();
      idempotencyKeyRef.current = makeIdempotencyKey();
      setConfirmedOrder(finalizedOrder);
      openWhatsAppLink(finalizedOrder.whatsappMessage);
    } catch {
      setError('Network error while submitting your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waUrl = buildWhatsAppUrl(whatsappNumber, confirmedOrder.whatsappMessage);
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-[#1C153E] p-8 rounded-sm border border-[#352A68]">
          <div className="flex items-center gap-3 text-[#34D399]">
            <CheckCircle2 className="w-7 h-7 shrink-0" />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
                Order #{confirmedOrder.orderId} Ready
              </h1>
              <p className="text-sm text-[#C8BFEF] mt-0.5">
                Your order is saved to your Clerk account. Please send the message on WhatsApp to confirm your order.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-6 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold rounded-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Open WhatsApp to Send Order
            </a>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(confirmedOrder.whatsappMessage)
                  .then(() => showToast('Order message copied'))
                  .catch(() => showToast('Select and copy the message below', 'info'));
              }}
              className="h-12 px-5 bg-[#161133] border border-[#453880] hover:border-[#A855F7] text-[#F8F7FF] text-sm font-semibold rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              Copy Message
            </button>
          </div>

          <div className="mt-7 bg-[#161133] border border-[#352A68] p-4 rounded-sm">
            <p className="text-xs font-semibold text-[#C8BFEF] mb-2">
              Pre-filled WhatsApp Order Message
            </p>
            <pre className="text-xs font-mono text-[#F8F7FF] whitespace-pre-wrap leading-relaxed">
              {confirmedOrder.whatsappMessage}
            </pre>
          </div>

          <div className="mt-6 flex justify-between items-center text-sm pt-4 border-t border-[#453880]">
            <span className="text-[#C8BFEF]">Grand Total (Cash on Delivery)</span>
            <span className="font-bold text-lg text-[#F8F7FF] tabular-nums">
              {formatPKR(confirmedOrder.grandTotal)}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="h-11 px-5 border border-[#A855F7] text-[#F8F7FF] hover:bg-[#271E54] text-sm font-semibold rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Package className="w-4 h-4" />
              View My Orders
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="h-11 px-6 bg-blue-purple text-white text-sm font-semibold rounded-sm hover:bg-[#7C3AED] transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 flex flex-col items-center gap-3 text-[#C8BFEF]">
        <Loader2 className="w-7 h-7 animate-spin text-[#C084FC]" />
        <p className="text-sm">Checking your Clerk session...</p>
      </div>
    );
  }

  // Protected Checkout Gate: real Clerk Sign In / Sign Up keeping cart intact
  if (!isSignedIn) {
    return (
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 items-start">
          <div className="bg-[#161133] border border-[#352A68] rounded-sm p-7 sm:p-8 shadow-2xl">
            <div className="w-12 h-12 rounded-sm bg-[#271E54] border border-[#453880] flex items-center justify-center text-[#C084FC] mb-5">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
              Sign in to complete checkout
            </h1>
            <p className="text-sm text-[#C8BFEF] mt-2 leading-relaxed">
              Please sign in or create an account with Clerk before placing your order. Your selected shoes, sizes, and quantities are safely saved in your cart.
            </p>

            {authConfigured ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <SignInButton
                  mode="modal"
                  forceRedirectUrl="/checkout"
                  fallbackRedirectUrl="/checkout"
                >
                  <button
                    type="button"
                    className="h-12 px-6 bg-rainbow-animated text-white text-sm font-semibold rounded-sm hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    Sign In with Clerk
                  </button>
                </SignInButton>
                <SignUpButton
                  mode="modal"
                  forceRedirectUrl="/checkout"
                  fallbackRedirectUrl="/checkout"
                >
                  <button
                    type="button"
                    className="h-12 px-6 bg-purple-700 hover:bg-purple-600 text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
                  >
                    Sign Up with Clerk
                  </button>
                </SignUpButton>
              </div>
            ) : (
              <div className="mt-5 p-4 rounded-sm bg-[#0E0A22] border border-[#352A68] text-xs font-mono text-[#E9D5FF]">
                Set VITE_CLERK_PUBLISHABLE_KEY in .env / Secrets and restart the server.
              </div>
            )}

            <p className="mt-5 text-xs text-[#9E92CA]">
              After signing in or signing up, you will stay right on this checkout page with your cart intact.
            </p>
          </div>

          <aside className="bg-[#1C153E] border border-[#352A68] p-6 rounded-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-[#F8F7FF]">
              Saved in Your Cart ({cartTotals.itemCount})
            </h2>
            {lineItems.length === 0 ? (
              <p className="text-sm text-[#C8BFEF]">
                Your cart is currently empty. Add shoes anytime before signing in.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-[#352A68]">
                  {lineItems.map((item) => {
                    const product = products.find((p) => p.id === item.productId);
                    return (
                      <li key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3">
                        <div className="w-16 h-12 bg-[#161133] rounded-sm overflow-hidden shrink-0">
                          <SafeImage src={product?.images[0] || ''} alt={item.name} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#F8F7FF] truncate">{item.name}</p>
                          <p className="text-xs text-[#C8BFEF]">
                            EU {item.size} · {item.color} · Qty {item.quantity}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-[#F8F7FF] tabular-nums shrink-0">
                          {formatPKR(item.lineTotal)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
                <div className="pt-3 border-t border-[#453880] flex justify-between text-base font-bold text-[#F8F7FF]">
                  <span>Total Amount</span>
                  <span className="tabular-nums">{formatPKR(cartTotals.grandTotal)}</span>
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    );
  }

  if (lineItems.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-24 text-center">
        <ShoppingBag className="w-12 h-12 text-[#B9B1DE] mx-auto mb-4" strokeWidth={1.4} />
        <h1 className="font-display text-3xl font-bold text-[#F8F7FF]">Your cart is empty</h1>
        <p className="text-sm text-[#C8BFEF] mt-2">
          Explore our shoes and add your favourite pair before placing an order.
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
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-16">
      <div className="pb-6 border-b border-[#352A68] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
            Complete Your Order
          </h1>
          <p className="text-sm text-[#C8BFEF] mt-1">
            Enter your delivery details to place your order on WhatsApp.
          </p>
        </div>
        <p className="text-xs text-[#34D399] font-medium inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          Signed in as {userEmail || userFullName || 'Customer'}
        </p>
      </div>

      <div className="pt-8 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 items-start">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {error && (
            <div className="p-3.5 bg-[#3B1224] border border-[#7F1D3A] text-[#FDA4AF] text-sm rounded-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-name" className="block text-xs font-semibold text-[#F8F7FF] mb-1.5">
                Full Name *
              </label>
              <input
                id="checkout-name"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                placeholder="e.g. Hamza Raza"
                className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none"
              />
            </div>

            <div>
              <label htmlFor="checkout-phone" className="block text-xs font-semibold text-[#F8F7FF] mb-1.5">
                Phone Number *
              </label>
              <input
                id="checkout-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="0300 1234567"
                className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-email" className="block text-xs font-semibold text-[#F8F7FF] mb-1.5">
                Email Address (Optional)
              </label>
              <input
                id="checkout-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none"
              />
            </div>

            <div>
              <label htmlFor="checkout-city" className="block text-xs font-semibold text-[#F8F7FF] mb-1.5">
                City *
              </label>
              <input
                id="checkout-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="Lahore, Karachi, Islamabad..."
                className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="checkout-address" className="block text-xs font-semibold text-[#F8F7FF] mb-1.5">
              Delivery Address *
            </label>
            <textarea
              id="checkout-address"
              required
              rows={3}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="House / Flat number, street, block, sector, or nearest landmark"
              className="w-full p-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none resize-none"
            />
          </div>

          <div>
            <label htmlFor="checkout-notes" className="block text-xs font-semibold text-[#F8F7FF] mb-1.5">
              Order Notes (Optional)
            </label>
            <textarea
              id="checkout-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Preferred delivery timing, alternate phone number, or sizing note"
              className="w-full p-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold rounded-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Order...</span>
              </>
            ) : (
              <>
                <MessageCircle className="w-5 h-5" />
                <span>Place Order on WhatsApp</span>
              </>
            )}
          </button>

          <p className="text-xs text-[#C8BFEF]">
            Your order details are saved under your Clerk account and formatted in WhatsApp ready to send. Payment method: Cash on Delivery or Bank Transfer confirmed via chat.
          </p>
        </form>

        <aside className="bg-[#1C153E] p-6 rounded-sm space-y-5 sticky top-28 border border-[#352A68]">
          <h2 className="font-display text-lg font-bold text-[#F8F7FF]">
            Order Summary ({cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'pair' : 'pairs'})
          </h2>

          <ul className="divide-y divide-[#352A68]">
            {lineItems.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              return (
                <li key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3">
                  <div className="w-16 h-12 bg-[#161133] rounded-sm overflow-hidden shrink-0">
                    <SafeImage src={product?.images[0] || ''} alt={item.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#F8F7FF] truncate">{item.name}</p>
                    <p className="text-xs text-[#C8BFEF]">
                      EU {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[#F8F7FF] tabular-nums shrink-0">
                    {formatPKR(item.lineTotal)}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="space-y-2 text-sm pt-3 border-t border-[#453880]">
            <div className="flex justify-between text-[#C8BFEF]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#F8F7FF]">{formatPKR(cartTotals.subtotal)}</span>
            </div>
            {cartTotals.totalDiscount > 0 && (
              <div className="flex justify-between text-[#34D399]">
                <span>Discount</span>
                <span className="tabular-nums">- {formatPKR(cartTotals.totalDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#C8BFEF]">
              <span>Delivery Charges</span>
              <span className="tabular-nums text-[#F8F7FF]">
                {cartTotals.deliveryCharge === 0 ? 'FREE' : formatPKR(cartTotals.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#F8F7FF] pt-3 border-t border-[#453880]">
              <span>Total Amount</span>
              <span className="tabular-nums">{formatPKR(cartTotals.grandTotal)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
