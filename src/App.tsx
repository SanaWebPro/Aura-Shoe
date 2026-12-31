/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { AppAuthProvider } from './context/AuthContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { SearchOverlay } from './components/SearchOverlay';
import { ChatbotPopup } from './components/ChatbotPopup';
import { ToastStack } from './components/ToastStack';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { WishlistPage } from './pages/WishlistPage';
import { CheckoutPage } from './pages/CheckoutPage';
import {
  AboutPage,
  ContactPage,
  FaqsPage,
  NotFoundPage,
  PolicyPage,
  SizeGuidePage,
} from './pages/StaticPages';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { SignInPage, SignUpPage, SSOCallbackPage } from './pages/AuthPages';
import { AccountPage } from './pages/AccountPage';

const AppRouter: React.FC = () => {
  const { currentPath } = useStore();

  const renderPage = () => {
    const clean = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

    if (clean === '/' || clean === '/index.html') return <HomePage />;
    if (clean === '/shop') return <ShopPage />;
    if (clean === '/men') {
      return (
        <ShopPage
          presetCategory="Men"
          pageTitle="Men’s Running Shoes"
          pageSubtitle="Comfortable shoes for daily running and walking."
        />
      );
    }
    if (clean === '/women') {
      return (
        <ShopPage
          presetCategory="Women"
          pageTitle="Women’s Running Shoes"
          pageSubtitle="Lightweight and comfortable shoes for everyday use."
        />
      );
    }
    if (clean === '/kids') {
      return (
        <ShopPage
          presetCategory="Kids"
          pageTitle="Kids’ Running Shoes"
          pageSubtitle="Comfortable shoes for school, sports and play."
        />
      );
    }

    const productMatch = clean.match(/^\/product\/([^/]+)$/);
    if (productMatch) {
      return <ProductDetailPage productId={decodeURIComponent(productMatch[1])} />;
    }

    if (clean === '/cart') return <CartPage />;
    if (clean === '/wishlist') return <WishlistPage />;
    if (clean === '/checkout') return <CheckoutPage />;
    if (clean === '/sign-in' || clean.startsWith('/sign-in/')) return <SignInPage />;
    if (clean === '/sign-up' || clean.startsWith('/sign-up/')) return <SignUpPage />;
    if (clean === '/sso-callback' || clean.startsWith('/sso-callback/')) return <SSOCallbackPage />;
    if (clean === '/account') return <AccountPage />;
    if (clean === '/about') return <AboutPage />;
    if (clean === '/contact') return <ContactPage />;
    if (clean === '/shipping-policy') return <PolicyPage type="shipping" />;
    if (clean === '/return-policy') return <PolicyPage type="return" />;
    if (clean === '/privacy-policy') return <PolicyPage type="privacy" />;
    if (clean === '/size-guide') return <SizeGuidePage />;
    if (clean === '/faqs') return <FaqsPage />;
    if (clean === '/admin/login') return <AdminLoginPage />;
    if (clean === '/admin') return <AdminDashboardPage />;

    return <NotFoundPage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#F8F7FF]">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <ChatbotPopup />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppAuthProvider>
        <AppRouter />
      </AppAuthProvider>
    </StoreProvider>
  );
}
