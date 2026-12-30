import React, { useEffect, useMemo, useState } from 'react';
import { SignInButton, SignUpButton } from '@clerk/react';
import { Loader2, MessageCircle, Package, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAppAuth } from '../context/AuthContext';
import { formatPKR } from '../data/seedData';
import type { OrderRecord } from '../types';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export const AccountPage: React.FC = () => {
  const { navigate, orders: localOrders, whatsappNumber } = useStore();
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

  const [serverOrders, setServerOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!clerkServerConfigured || !isLoaded || !isSignedIn) return;
    let active = true;
    setLoading(true);
    setError('');

    (async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error('Could not verify your Clerk session. Please sign in again.');
        const res = await fetch('/api/orders/my', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          orders?: OrderRecord[];
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || 'Could not load your orders.');
        if (active) setServerOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load your orders right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [clerkServerConfigured, isLoaded, isSignedIn, getToken]);

  const myOrders = useMemo(() => {
    if (clerkServerConfigured) return serverOrders;
    if (!userId) return [];
    return localOrders
      .filter((o) => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [clerkServerConfigured, serverOrders, localOrders, userId]);

  if (!isLoaded) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 flex flex-col items-center gap-3 text-[#C8BFEF]">
        <Loader2 className="w-7 h-7 animate-spin text-[#C084FC]" />
        <p className="text-sm">Checking your Clerk account...</p>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20">
        <div className="bg-[#161133] border border-[#352A68] rounded-sm p-8 text-center">
          <ShieldCheck className="w-10 h-10 text-[#C084FC] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#F8F7FF]">Sign in to view your orders</h1>
          <p className="text-sm text-[#C8BFEF] mt-2">
            Your order history is private and linked to your Clerk account.
          </p>
          {authConfigured && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <SignInButton
                mode="modal"
                forceRedirectUrl="/account"
                fallbackRedirectUrl="/account"
              >
                <button
                  type="button"
                  className="h-11 px-6 bg-rainbow-animated text-white text-sm font-semibold rounded-sm hover:opacity-95 transition-opacity cursor-pointer"
                >
                  Sign In
                </button>
              </SignInButton>
              <SignUpButton
                mode="modal"
                forceRedirectUrl="/account"
                fallbackRedirectUrl="/account"
              >
                <button
                  type="button"
                  className="h-11 px-6 bg-purple-700 hover:bg-purple-600 text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
                >
                  Sign Up
                </button>
              </SignUpButton>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 pt-10 pb-16">
      <div className="pb-6 border-b border-[#352A68] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C084FC]">My Account</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF] mt-1">
            My Orders
          </h1>
          <p className="text-sm text-[#C8BFEF] mt-1">
            {userFullName ? `${userFullName} · ` : ''}
            {userEmail || 'Signed in customer'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="h-10 px-5 border border-[#A855F7] text-[#F8F7FF] hover:bg-[#271E54] text-xs font-semibold rounded-sm transition-colors self-start sm:self-auto cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>

      {loading && (
        <div className="py-16 flex flex-col items-center gap-3 text-[#C8BFEF]">
          <Loader2 className="w-6 h-6 animate-spin text-[#C084FC]" />
          <p className="text-sm">Loading your orders...</p>
        </div>
      )}

      {!loading && error && (
        <div className="mt-6 p-4 rounded-sm bg-[#3B1224] border border-[#7F1D3A] text-[#FDA4AF] text-sm">
          {error}
        </div>
      )}

      {!loading && !error && myOrders.length === 0 && (
        <div className="py-20 text-center">
          <ShoppingBag className="w-12 h-12 text-[#B9B1DE] mx-auto mb-4" strokeWidth={1.4} />
          <h2 className="font-display text-xl font-bold text-[#F8F7FF]">No orders yet</h2>
          <p className="text-sm text-[#C8BFEF] mt-2 max-w-md mx-auto">
            Once you place an order at checkout, it will appear here under your Clerk account.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 h-11 px-6 bg-blue-purple hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
          >
            Explore Shoes
          </button>
        </div>
      )}

      {!loading && !error && myOrders.length > 0 && (
        <div className="mt-8 space-y-5">
          {myOrders.map((order) => {
            const waUrl = buildWhatsAppUrl(whatsappNumber, order.whatsappMessage);
            return (
              <article
                key={order.orderId}
                className="bg-[#161133] border border-[#352A68] rounded-sm p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2A2054]">
                  <div className="flex items-center gap-2.5">
                    <Package className="w-5 h-5 text-[#C084FC]" />
                    <div>
                      <p className="font-display text-base font-bold text-[#F8F7FF]">
                        Order #{order.orderId}
                      </p>
                      <p className="text-xs text-[#C8BFEF]">
                        {new Date(order.createdAt).toLocaleString('en-PK')}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-[#271E54] border border-[#453880] text-[#E9D5FF]">
                    {order.status}
                  </span>
                </div>

                <ul className="divide-y divide-[#2A2054] text-sm">
                  {order.items.map((item) => (
                    <li
                      key={`${order.orderId}-${item.productId}-${item.size}-${item.color}`}
                      className="py-2.5 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#F8F7FF] truncate">{item.name}</p>
                        <p className="text-xs text-[#C8BFEF]">
                          EU {item.size} · {item.color} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold text-[#F8F7FF] tabular-nums shrink-0">
                        {formatPKR(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-[#2A2054] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <span className="text-[#C8BFEF]">Total: </span>
                    <span className="font-bold text-[#F8F7FF] tabular-nums">
                      {formatPKR(order.grandTotal)}
                    </span>
                    <span className="text-xs text-[#9E92CA] ml-2">
                      ({order.deliveryCharge === 0 ? 'Free Delivery' : `Includes ${formatPKR(order.deliveryCharge)} delivery`})
                    </span>
                  </div>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-4 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    View on WhatsApp
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
