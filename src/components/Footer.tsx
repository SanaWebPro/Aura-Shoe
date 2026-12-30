import React from 'react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export const Footer: React.FC = () => {
  const { navigate, settings, whatsappNumber } = useStore();

  const linkClass =
    'text-sm text-[#B9B1DE] hover:text-white transition-colors block py-1';

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="bg-indigo-deep text-white mt-20">
      <div className="h-[3px] w-full bg-rainbow-animated" aria-hidden="true" />
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="lg:col-span-1">
            <a
              href="/"
              onClick={go('/')}
              className="font-display text-xl font-bold tracking-tight text-rainbow-light inline-block"
            >
              {settings.storeName}
            </a>
            <p className="mt-2 text-xs font-semibold text-white/90">
              Step into the Future.
            </p>
            <p className="mt-2 text-sm text-[#B9B1DE] leading-relaxed max-w-xs">
              Your online store for comfortable and stylish running shoes for men, women and kids.
            </p>
            <div className="mt-5 text-xs text-[#B9B1DE] space-y-1">
              <p>{settings.storeAddress}</p>
              <p>{settings.supportPhone}</p>
              <p>{settings.supportEmail}</p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Quick Links
            </h3>
            <nav aria-label="Quick links">
              <a href="/" onClick={go('/')} className={linkClass}>Home</a>
              <a href="/shop" onClick={go('/shop')} className={linkClass}>Shop</a>
              <a href="/men" onClick={go('/men')} className={linkClass}>Men’s Shoes</a>
              <a href="/women" onClick={go('/women')} className={linkClass}>Women’s Shoes</a>
              <a href="/kids" onClick={go('/kids')} className={linkClass}>Kids’ Shoes</a>
              <a href="/shop?tag=sale" onClick={go('/shop?tag=sale')} className={linkClass}>Sale</a>
              <a href="/about" onClick={go('/about')} className={linkClass}>About Us</a>
              <a href="/contact" onClick={go('/contact')} className={linkClass}>Contact Us</a>
            </nav>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Customer Support
            </h3>
            <nav aria-label="Customer support links">
              <a href="/shipping-policy" onClick={go('/shipping-policy')} className={linkClass}>Shipping Policy</a>
              <a href="/return-policy" onClick={go('/return-policy')} className={linkClass}>Return & Exchange Policy</a>
              <a href="/size-guide" onClick={go('/size-guide')} className={linkClass}>Size Guide</a>
              <a href="/privacy-policy" onClick={go('/privacy-policy')} className={linkClass}>Privacy Policy</a>
              <a href="/faqs" onClick={go('/faqs')} className={linkClass}>FAQs</a>
              <a
                href={buildWhatsAppUrl(
                  whatsappNumber,
                  `Assalam-o-Alaikum! I need help with my order at ${settings.storeName}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                WhatsApp Support
              </a>
            </nav>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Shopping
            </h3>
            <nav aria-label="Shopping links">
              <a href="/cart" onClick={go('/cart')} className={linkClass}>Shopping Cart</a>
              <a href="/wishlist" onClick={go('/wishlist')} className={linkClass}>Wishlist</a>
              <a href="/checkout" onClick={go('/checkout')} className={linkClass}>Complete Your Order</a>
              <a href="/admin/login" onClick={go('/admin/login')} className={linkClass}>Admin Dashboard</a>
            </nav>
            <div className="mt-6 pt-5 border-t border-white/10">
              <p className="text-xs text-[#B9B1DE]">
                Payment Options
              </p>
              <p className="text-sm text-white mt-1 font-medium">
                Cash on Delivery · Bank Transfer
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#B9B1DE]">
          <p>© {settings.storeName}. All Rights Reserved.</p>
          <p>Comfort, Style and Performance in Every Step.</p>
        </div>
      </div>
    </footer>
  );
};
