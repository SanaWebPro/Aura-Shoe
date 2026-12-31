import React, { useState } from 'react';
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from '@clerk/react';
import { Heart, Menu, Package, Search, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAppAuth } from '../context/AuthContext';
import { buildAuthPath, sanitizeRedirectPath } from '../utils/authRedirect';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/shop' },
  { label: 'Men', href: '/men' },
  { label: 'Women', href: '/women' },
  { label: 'Kids', href: '/kids' },
  { label: 'Sale', href: '/shop?tag=sale' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
];

export const Header: React.FC = () => {
  const {
    currentPath,
    currentSearch,
    navigate,
    settings,
    cartTotals,
    wishlist,
    setCartDrawerOpen,
    setSearchOpen,
    adminToken,
  } = useStore();
  const { authConfigured, isSignedIn, userEmail, userFullName } = useAppAuth();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showAnnouncement =
    settings.announcementActive && !bannerDismissed && settings.announcementText.trim().length > 0;
  const rawReturnPath = currentPath.startsWith('/admin') ? '/' : `${currentPath}${currentSearch}`;
  const safeReturnPath = sanitizeRedirectPath(rawReturnPath, '/');
  const signInHref = buildAuthPath('/sign-in', safeReturnPath);
  const signUpHref = buildAuthPath('/sign-up', safeReturnPath);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#120D28]/90 backdrop-blur-md border-b border-[#352A68]">
        {/* Slim dismissible announcement bar (<=36px) */}
        {showAnnouncement && (
          <div className="bg-rainbow-animated text-white text-xs">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-3">
              <p className="truncate font-semibold tracking-[0.01em] drop-shadow-sm">
                {settings.announcementText}
              </p>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="p-1 text-white/85 hover:text-white transition-colors shrink-0 cursor-pointer"
                aria-label="Dismiss announcement"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Strict 3-zone Top Bar Contract */}
        <div className="max-w-[1280px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2 lg:gap-3">
          {/* Zone 1: Single text wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="font-display text-[15px] sm:text-lg lg:text-[15px] xl:text-lg font-bold tracking-tight text-rainbow whitespace-nowrap shrink-0"
          >
            {settings.storeName}
          </a>

          {/* Zone 2: Primary navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-3 xl:gap-5 text-[12.5px] xl:text-[13.5px] font-medium text-[#C8BFEF]"
          >
            {NAV_LINKS.map((link) => {
              const active =
                link.href === '/shop?tag=sale'
                  ? currentPath === '/shop' && currentSearch.includes('tag=sale')
                  : link.href === '/shop'
                  ? currentPath === '/shop' && !currentSearch.includes('tag=sale')
                  : currentPath === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(link.href);
                  }}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#F8F7FF] border-[#7C3AED]'
                      : 'border-transparent hover:text-white hover:border-[#352A68]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Essential shopping utilities & Official Clerk Auth */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search shoes"
              className="w-8 sm:w-9 h-9 flex items-center justify-center text-[#F8F7FF] hover:text-[#E879F9] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </button>

            <a
              href="/wishlist"
              onClick={(e) => {
                e.preventDefault();
                navigate('/wishlist');
              }}
              aria-label={`Wishlist (${wishlist.length} saved)`}
              className="relative w-8 sm:w-9 h-9 flex items-center justify-center text-[#F8F7FF] hover:text-[#E879F9] transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.8} />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-0 min-w-[15px] h-[15px] px-1 bg-blue-purple text-white text-[10px] font-semibold tabular-nums flex items-center justify-center rounded-full">
                  {wishlist.length}
                </span>
              )}
            </a>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Open shopping cart (${cartTotals.itemCount} items)`}
              className="relative h-9 px-1.5 sm:px-2 flex items-center gap-1 text-sm font-semibold text-[#F8F7FF] hover:text-[#E879F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.8} />
              <span className="tabular-nums">{cartTotals.itemCount}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(adminToken ? '/admin' : '/admin/login')}
              aria-label="Admin Panel"
              title="Admin Panel"
              className={`h-8 px-2 xl:px-2.5 flex items-center gap-1 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPath.startsWith('/admin') || adminToken
                  ? 'text-[#E9D5FF] border-[#A855F7] bg-[#271E54]'
                  : 'text-[#C8BFEF] border-[#352A68] hover:text-white hover:border-[#A855F7] hover:bg-[#1C153E]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Admin</span>
            </button>

            {/* Desktop Official Clerk Buttons */}
            <div className="hidden lg:flex items-center gap-1.5 pl-1.5 ml-1 border-l border-[#352A68]">
              {authConfigured ? (
                <>
                  <Show when="signed-out">
                    <SignInButton
                      mode="modal"
                      forceRedirectUrl={safeReturnPath}
                      fallbackRedirectUrl={safeReturnPath}
                    >
                      <button
                        type="button"
                        className="h-8 px-2.5 text-xs font-semibold text-[#F8F7FF] border border-[#453880] hover:border-[#A855F7] hover:bg-[#271E54] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Sign In
                      </button>
                    </SignInButton>
                    <SignUpButton
                      mode="modal"
                      forceRedirectUrl={safeReturnPath}
                      fallbackRedirectUrl={safeReturnPath}
                    >
                      <button
                        type="button"
                        className="h-8 px-3.5 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-600 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Sign Up
                      </button>
                    </SignUpButton>
                  </Show>
                  <Show when="signed-in">
                    <button
                      type="button"
                      onClick={() => navigate('/account')}
                      className="h-8 px-2.5 text-xs font-semibold text-[#C8BFEF] hover:text-white hover:bg-[#271E54] rounded-sm transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      aria-label="My Orders"
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">Orders</span>
                    </button>
                    <UserButton
                      appearance={{
                        elements: {
                          avatarBox: 'w-8 h-8 ring-1 ring-[#A855F7]/70',
                        },
                      }}
                    />
                  </Show>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(signInHref)}
                    className="h-8 px-2.5 text-xs font-semibold text-[#F8F7FF] border border-[#453880] hover:border-[#A855F7] hover:bg-[#271E54] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(signUpHref)}
                    className="h-8 px-3.5 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-600 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>

            {/* Mobile signed-in Clerk UserButton */}
            {authConfigured && (
              <Show when="signed-in">
                <div className="lg:hidden flex items-center pl-0.5">
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: 'w-7 h-7 ring-1 ring-[#A855F7]/70',
                      },
                    }}
                  />
                </div>
              </Show>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 flex items-center justify-center text-[#F8F7FF] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        <div className="h-[3px] w-full bg-rainbow-animated" aria-hidden="true" />
      </header>

      {/* Mobile & Tablet Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div
            className="absolute top-0 right-0 h-dvh w-72 max-w-[85vw] bg-[#161133] p-6 overflow-y-auto smooth-scroll-panel flex flex-col justify-between animate-drawer-in border-l border-[#352A68]"
            style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#352A68]">
                <span className="font-display text-base font-bold text-rainbow">
                  {settings.storeName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-10 h-10 flex items-center justify-center text-[#F8F7FF] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-5 pb-4 border-b border-[#352A68]">
                {authConfigured ? (
                  <>
                    <Show when="signed-in">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F8F7FF] truncate">
                            {userFullName || 'Account'}
                          </p>
                          <p className="text-xs text-[#C8BFEF] truncate">{userEmail}</p>
                        </div>
                        <UserButton />
                      </div>
                    </Show>
                    <Show when="signed-out">
                      <div className="grid grid-cols-2 gap-2">
                        <SignInButton
                          mode="modal"
                          forceRedirectUrl={safeReturnPath}
                          fallbackRedirectUrl={safeReturnPath}
                        >
                          <button
                            type="button"
                            onClick={() => setMobileMenuOpen(false)}
                            className="h-10 text-xs font-semibold text-[#F8F7FF] border border-[#453880] hover:border-[#A855F7] rounded-full transition-colors cursor-pointer"
                          >
                            Sign In
                          </button>
                        </SignInButton>
                        <SignUpButton
                          mode="modal"
                          forceRedirectUrl={safeReturnPath}
                          fallbackRedirectUrl={safeReturnPath}
                        >
                          <button
                            type="button"
                            onClick={() => setMobileMenuOpen(false)}
                            className="h-10 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-600 rounded-full transition-colors cursor-pointer"
                          >
                            Sign Up
                          </button>
                        </SignUpButton>
                      </div>
                    </Show>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate(signInHref);
                      }}
                      className="h-10 text-xs font-semibold text-[#F8F7FF] border border-[#453880] hover:border-[#A855F7] rounded-full transition-colors cursor-pointer"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate(signUpHref);
                      }}
                      className="h-10 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-600 rounded-full transition-colors cursor-pointer"
                    >
                      Sign Up
                    </button>
                  </div>
                )}
              </div>

              <nav className="mt-3 flex flex-col">
                {[
                  ...NAV_LINKS,
                  ...(isSignedIn ? [{ label: 'My Orders', href: '/account' }] : []),
                  { label: 'Shopping Cart', href: '/cart' },
                  { label: 'Wishlist', href: '/wishlist' },
                  { label: 'Size Guide', href: '/size-guide' },
                  { label: 'FAQs', href: '/faqs' },
                  { label: 'Admin Panel', href: adminToken ? '/admin' : '/admin/login' },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      navigate(item.href);
                    }}
                    className={`py-3 text-base font-medium border-b border-[#2A2054] ${
                      currentPath === item.href ? 'text-[#C084FC]' : 'text-[#F8F7FF]'
                    }`}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
            <div className="pt-4 text-xs text-[#C8BFEF]">
              <p className="font-semibold text-[#F8F7FF]">Step into the Future.</p>
              <p className="mt-1">Cash on Delivery across Pakistan</p>
              <p className="mt-0.5">{settings.supportEmail}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
