import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_PRODUCTS, INITIAL_SETTINGS, calcDiscountPercent } from '../data/seedData';
import type {
  CartItem,
  ChatMessage,
  CustomerDetails,
  OrderRecord,
  OrderStatus,
  Product,
  StoreSettings,
  ToastNotice,
} from '../types';

const LS_KEYS = {
  products: 'sf_products_v1',
  cart: 'sf_cart_v1',
  wishlist: 'sf_wishlist_v1',
  recentlyViewed: 'sf_recent_v1',
  chatHistory: 'sf_chat_v1',
  checkoutDetails: 'sf_checkout_v1',
  orders: 'sf_orders_v1',
  settings: 'sf_settings_v1',
  preferences: 'sf_prefs_v1',
};

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  originalSubtotal: number;
  totalDiscount: number;
  deliveryCharge: number;
  grandTotal: number;
  amountToFreeDelivery: number;
}

interface StoreContextValue {
  // Navigation
  currentPath: string;
  currentSearch: string;
  navigate: (path: string) => void;
  // Data
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  orders: OrderRecord[];
  settings: StoreSettings;
  customerDetails: CustomerDetails;
  chatHistory: ChatMessage[];
  whatsappNumber: string;
  // UI States
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  isChatOpen: boolean;
  setChatOpen: (open: boolean) => void;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  showToast: (message: string, type?: ToastNotice['type']) => void;
  // Admin Auth (kept strictly in JS memory, never in localStorage)
  adminToken: string | null;
  adminUsername: string | null;
  setAdminSession: (token: string, username: string) => void;
  clearAdminSession: () => void;
  // Cart operations
  cartTotals: CartTotals;
  addToCart: (productId: string, size: number, color: string, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (key: string) => void;
  updateCartQuantity: (key: string, quantity: number) => void;
  updateCartVariant: (key: string, newSize: number, newColor: string) => void;
  clearCart: () => void;
  // Wishlist operations
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  moveWishlistToCart: (productId: string) => void;
  // Recently viewed
  recordProductView: (productId: string) => void;
  // Checkout & Orders
  saveCustomerDetails: (details: CustomerDetails) => void;
  addOrder: (order: OrderRecord) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  // Admin CRUD
  addProduct: (product: Omit<Product, 'discountPercent' | 'createdAt'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  updateSettings: (next: StoreSettings) => void;
  resetCatalogToDefaults: () => void;
  // Chat
  appendChatMessage: (msg: ChatMessage) => void;
  clearChatHistory: () => void;
}

const DEFAULT_CUSTOMER: CustomerDetails = {
  fullName: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  notes: '',
};

const StoreContext = createContext<StoreContextValue | null>(null);

function makeWelcomeMessage(text: string): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    text,
    timestamp: new Date().toISOString(),
  };
}

function hasLS(key: string): boolean {
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

// Safe non-destructive migration so existing saved orders, carts, wishlists, and custom items stay intact
const OLD_PRODUCT_NAMES = new Set([
  'AeroPulse Carbon Pro',
  'UrbanStride Knit V3',
  'CloudFlow Feather Women',
  'RidgeTrack Trail Grip',
  'Junior Sprint Dash',
  'PaceLite Essential Runner',
  'VelocityCore Gym Trainer',
  'StrataGlide Tempo Women',
  'TrackBlaze Relay Sports',
  'PulseFlex Youth Active',
  'EnduroLift Studio Trainer',
  'MidnightPace Stability',
]);

function migrateProducts(existing: Product[]): Product[] {
  const seedById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
  let changed = false;

  const migrated = existing.map((item) => {
    const seed = seedById.get(item.id);
    const hasOldBrand = item.brand === 'StrideForge';
    const hasOldName = OLD_PRODUCT_NAMES.has(item.name);
    if (!seed && !hasOldBrand) return item;

    if (seed && (hasOldName || hasOldBrand)) {
      changed = true;
      return {
        ...item,
        name: hasOldName ? seed.name : item.name,
        brand: hasOldBrand ? seed.brand : item.brand,
        description: hasOldName ? seed.description : item.description,
        features: hasOldName ? seed.features : item.features,
        material: hasOldName ? seed.material : item.material,
        shoeType: hasOldName ? seed.shoeType : item.shoeType,
        surface: hasOldName ? seed.surface : item.surface,
      };
    }

    if (hasOldBrand) {
      changed = true;
      return { ...item, brand: 'AURA into the Future' };
    }
    return item;
  });

  if (changed) writeLS(LS_KEYS.products, migrated);
  return migrated;
}

function migrateSettings(parsed: Partial<StoreSettings>): StoreSettings {
  const merged: StoreSettings = { ...INITIAL_SETTINGS, ...parsed };
  const isLegacyStore =
    !parsed.storeName ||
    parsed.storeName.toLowerCase() === 'strideforge';

  if (isLegacyStore) {
    merged.storeName = INITIAL_SETTINGS.storeName;
    merged.announcementText = INITIAL_SETTINGS.announcementText;
    merged.supportEmail = INITIAL_SETTINGS.supportEmail;
    merged.chatbotWelcome = INITIAL_SETTINGS.chatbotWelcome;
    merged.chatbotNotes = INITIAL_SETTINGS.chatbotNotes;
    merged.cityDispatchTime = INITIAL_SETTINGS.cityDispatchTime;
    merged.heroBanners = INITIAL_SETTINGS.heroBanners;
    writeLS(LS_KEYS.settings, merged);
  } else if (!Array.isArray(merged.heroBanners) || merged.heroBanners.length === 0) {
    merged.heroBanners = INITIAL_SETTINGS.heroBanners;
  }
  return merged;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    try {
      return window.location.pathname || '/';
    } catch {
      return '/';
    }
  });
  const [currentSearch, setCurrentSearch] = useState<string>(() => {
    try {
      return window.location.search || '';
    } catch {
      return '';
    }
  });

  // Initialize seed data ONLY when localStorage is empty (never overwrite existing data)
  const [products, setProducts] = useState<Product[]>(() => {
    if (!hasLS(LS_KEYS.products)) {
      writeLS(LS_KEYS.products, INITIAL_PRODUCTS);
      return INITIAL_PRODUCTS;
    }
    const parsed = readLS<Product[]>(LS_KEYS.products, []);
    return Array.isArray(parsed) && parsed.length > 0 ? migrateProducts(parsed) : INITIAL_PRODUCTS;
  });

  const [settings, setSettings] = useState<StoreSettings>(() => {
    if (!hasLS(LS_KEYS.settings)) {
      writeLS(LS_KEYS.settings, INITIAL_SETTINGS);
      return INITIAL_SETTINGS;
    }
    const parsed = readLS<Partial<StoreSettings>>(LS_KEYS.settings, {});
    return migrateSettings(parsed);
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = readLS<CartItem[]>(LS_KEYS.cart, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = readLS<string[]>(LS_KEYS.wishlist, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    const saved = readLS<string[]>(LS_KEYS.recentlyViewed, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    const saved = readLS<OrderRecord[]>(LS_KEYS.orders, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails>(() => ({
    ...DEFAULT_CUSTOMER,
    ...readLS<Partial<CustomerDetails>>(LS_KEYS.checkoutDetails, {}),
  }));
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const saved = readLS<ChatMessage[]>(LS_KEYS.chatHistory, []);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved.map((msg) =>
        msg.id === 'welcome' && msg.text.includes('StrideForge')
          ? { ...msg, text: INITIAL_SETTINGS.chatbotWelcome }
          : msg
      );
    }
    return [makeWelcomeMessage(INITIAL_SETTINGS.chatbotWelcome)];
  });

  const [whatsappNumber, setWhatsappNumber] = useState<string>(() => {
    const envVal = (import.meta.env?.VITE_WHATSAPP_NUMBER as string | undefined) || '';
    const cleaned = envVal.replace(/[^0-9]/g, '');
    return cleaned || '923001234567';
  });

  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [isChatOpen, setChatOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  // Admin auth stored strictly in React memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);

  // Sync runtime config from server (/api/config)
  useEffect(() => {
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { whatsappNumber?: string } | null) => {
        if (data?.whatsappNumber) {
          setWhatsappNumber(data.whatsappNumber);
        }
      })
      .catch(() => {
        // Fallback already set
      });
  }, []);

  // Persist changes to Local Storage
  useEffect(() => writeLS(LS_KEYS.products, products), [products]);
  useEffect(() => writeLS(LS_KEYS.settings, settings), [settings]);
  useEffect(() => writeLS(LS_KEYS.cart, cart), [cart]);
  useEffect(() => writeLS(LS_KEYS.wishlist, wishlist), [wishlist]);
  useEffect(() => writeLS(LS_KEYS.recentlyViewed, recentlyViewed), [recentlyViewed]);
  useEffect(() => writeLS(LS_KEYS.orders, orders), [orders]);
  useEffect(() => writeLS(LS_KEYS.checkoutDetails, customerDetails), [customerDetails]);
  useEffect(() => writeLS(LS_KEYS.chatHistory, chatHistory.slice(-40)), [chatHistory]);

  // Listen to browser back/forward
  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
      setCurrentSearch(window.location.search || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((rawPath: string) => {
    const [pathnamePart, searchPart] = rawPath.split('?');
    const targetPath = pathnamePart || '/';
    const targetSearch = searchPart ? `?${searchPart}` : '';
    const fullTarget = `${targetPath}${targetSearch}`;
    if (window.location.pathname !== targetPath || window.location.search !== targetSearch) {
      window.history.pushState({}, '', fullTarget);
    }
    setCurrentPath(targetPath);
    setCurrentSearch(targetSearch);
    setSearchOpen(false);
    setCartDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastNotice['type'] = 'success') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      window.setTimeout(() => dismissToast(id), 3000);
    },
    [dismissToast]
  );

  // Cart calculations
  const cartTotals = useMemo<CartTotals>(() => {
    let itemCount = 0;
    let subtotal = 0;
    let originalSubtotal = 0;

    for (const item of cart) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) continue;
      itemCount += item.quantity;
      subtotal += product.salePrice * item.quantity;
      originalSubtotal += product.originalPrice * item.quantity;
    }

    const totalDiscount = Math.max(0, originalSubtotal - subtotal);
    const qualifiesFree = subtotal >= settings.freeDeliveryThreshold || subtotal === 0;
    const deliveryCharge = qualifiesFree ? 0 : settings.deliveryCharge;
    const grandTotal = subtotal + deliveryCharge;
    const amountToFreeDelivery = Math.max(0, settings.freeDeliveryThreshold - subtotal);

    return {
      itemCount,
      subtotal,
      originalSubtotal,
      totalDiscount,
      deliveryCharge,
      grandTotal,
      amountToFreeDelivery,
    };
  }, [cart, products, settings.deliveryCharge, settings.freeDeliveryThreshold]);

  const addToCart = useCallback(
    (productId: string, size: number, color: string, quantity = 1, openDrawer = true) => {
      const product = products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) {
        showToast('This product is currently out of stock.', 'error');
        return;
      }
      const key = `${productId}__${size}__${color}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i));
        }
        return [
          ...prev,
          { key, productId, size, color, quantity: Math.min(product.stock, Math.max(1, quantity)) },
        ];
      });
      showToast(`Added ${product.name} (EU ${size}) to cart`);
      if (openDrawer) setCartDrawerOpen(true);
    },
    [products, showToast]
  );

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateCartQuantity = useCallback(
    (key: string, quantity: number) => {
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.key !== key) return item;
            const product = products.find((p) => p.id === item.productId);
            const maxStock = product ? Math.max(1, product.stock) : 99;
            return { ...item, quantity: Math.max(1, Math.min(maxStock, quantity)) };
          })
      );
    },
    [products]
  );

  const updateCartVariant = useCallback((key: string, newSize: number, newColor: string) => {
    setCart((prev) => {
      const target = prev.find((i) => i.key === key);
      if (!target) return prev;
      const newKey = `${target.productId}__${newSize}__${newColor}`;
      if (newKey === key) return prev;
      const existing = prev.find((i) => i.key === newKey);
      if (existing) {
        return prev
          .filter((i) => i.key !== key)
          .map((i) => (i.key === newKey ? { ...i, quantity: i.quantity + target.quantity } : i));
      }
      return prev.map((i) =>
        i.key === key ? { ...i, key: newKey, size: newSize, color: newColor } : i
      );
    });
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast(`Removed ${product?.name || 'item'} from wishlist`, 'info');
          return prev.filter((id) => id !== productId);
        }
        showToast(`Saved ${product?.name || 'item'} to wishlist`);
        return [productId, ...prev];
      });
    },
    [products, showToast]
  );

  const isInWishlist = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const moveWishlistToCart = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const size = product.availableSizes[0] ?? 42;
      const color = product.availableColors[0] ?? 'Black';
      addToCart(productId, size, color, 1, false);
      setWishlist((prev) => prev.filter((id) => id !== productId));
    },
    [addToCart, products]
  );

  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const saveCustomerDetails = useCallback((details: CustomerDetails) => {
    setCustomerDetails(details);
  }, []);

  const addOrder = useCallback((order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    // Decrement stock gracefully
    setProducts((prev) =>
      prev.map((p) => {
        const orderedQty = order.items
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (orderedQty <= 0) return p;
        return { ...p, stock: Math.max(0, p.stock - orderedQty) };
      })
    );
  }, []);

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) => prev.map((o) => (o.orderId === orderId ? { ...o, status } : o)));
      showToast(`Order ${orderId} marked as ${status}`);
    },
    [showToast]
  );

  const addProduct = useCallback(
    (input: Omit<Product, 'discountPercent' | 'createdAt'>) => {
      const discountPercent = calcDiscountPercent(input.originalPrice, input.salePrice);
      const next: Product = {
        ...input,
        discountPercent,
        createdAt: new Date().toISOString(),
      };
      setProducts((prev) => [next, ...prev]);
      showToast(`Added ${next.name}`);
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (updated: Product) => {
      const discountPercent = calcDiscountPercent(updated.originalPrice, updated.salePrice);
      setProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? { ...updated, discountPercent } : p))
      );
      showToast(`Updated ${updated.name}`);
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      setWishlist((prev) => prev.filter((id) => id !== productId));
      showToast('Product deleted', 'info');
    },
    [showToast]
  );

  const updateSettings = useCallback(
    (next: StoreSettings) => {
      setSettings(next);
      showToast('Store settings saved');
    },
    [showToast]
  );

  const resetCatalogToDefaults = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    showToast('Default product catalog restored', 'info');
  }, [showToast]);

  const appendChatMessage = useCallback((msg: ChatMessage) => {
    setChatHistory((prev) => [...prev, msg]);
  }, []);

  const clearChatHistory = useCallback(() => {
    setChatHistory([makeWelcomeMessage(settings.chatbotWelcome)]);
    showToast('Chat history cleared', 'info');
  }, [settings.chatbotWelcome, showToast]);

  const setAdminSession = useCallback((token: string, username: string) => {
    setAdminToken(token);
    setAdminUsername(username);
  }, []);

  const clearAdminSession = useCallback(() => {
    if (adminToken) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminUsername(null);
  }, [adminToken]);

  // Dynamic SEO title & meta description per route
  useEffect(() => {
    const productMatch = currentPath.match(/^\/product\/([^/]+)$/);
    let title = 'AURA into the Future – Step into the Future | Running Shoes Pakistan';
    let desc =
      'Comfort, Style and Performance in Every Step. Shop comfortable running shoes for men, women and kids across Pakistan with cash on delivery and WhatsApp ordering.';

    if (productMatch) {
      const product = products.find((p) => p.id === decodeURIComponent(productMatch[1]));
      if (product) {
        title = `${product.name} (${product.salePrice.toLocaleString()} PKR) – AURA into the Future`;
        desc = `${product.description.slice(0, 145)}...`;
      }
    } else if (currentPath === '/shop') {
      title = 'Shop All Shoes – AURA into the Future';
    } else if (currentPath === '/men') {
      title = "Men's Running Shoes – AURA into the Future";
    } else if (currentPath === '/women') {
      title = "Women's Running Shoes – AURA into the Future";
    } else if (currentPath === '/kids') {
      title = "Kids' Running Shoes – AURA into the Future";
    } else if (currentPath === '/cart') {
      title = 'Shopping Cart – AURA into the Future';
    } else if (currentPath === '/wishlist') {
      title = 'Wishlist – AURA into the Future';
    } else if (currentPath === '/checkout') {
      title = 'Complete Your Order – AURA into the Future';
    } else if (currentPath === '/sign-in' || currentPath.startsWith('/sign-in/')) {
      title = 'Sign In – AURA into the Future';
    } else if (currentPath === '/sign-up' || currentPath.startsWith('/sign-up/')) {
      title = 'Create Account – AURA into the Future';
    } else if (currentPath === '/account') {
      title = 'My Orders – AURA into the Future';
    } else if (currentPath === '/about') {
      title = 'About AURA into the Future';
    } else if (currentPath === '/contact') {
      title = 'Contact Us – AURA into the Future';
    } else if (currentPath === '/shipping-policy') {
      title = 'Shipping Policy – AURA into the Future';
    } else if (currentPath === '/return-policy') {
      title = 'Return & Exchange Policy – AURA into the Future';
    } else if (currentPath === '/privacy-policy') {
      title = 'Privacy Policy – AURA into the Future';
    } else if (currentPath === '/size-guide') {
      title = 'Size Guide – AURA into the Future';
    } else if (currentPath === '/faqs') {
      title = 'FAQs – AURA into the Future';
    } else if (currentPath === '/admin' || currentPath === '/admin/login') {
      title = 'Admin Dashboard – AURA into the Future';
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [currentPath, products]);

  const value: StoreContextValue = {
    currentPath,
    currentSearch,
    navigate,
    products,
    cart,
    wishlist,
    recentlyViewed,
    orders,
    settings,
    customerDetails,
    chatHistory,
    whatsappNumber,
    isCartDrawerOpen,
    setCartDrawerOpen,
    isSearchOpen,
    setSearchOpen,
    isChatOpen,
    setChatOpen,
    toasts,
    dismissToast,
    showToast,
    adminToken,
    adminUsername,
    setAdminSession,
    clearAdminSession,
    cartTotals,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    updateCartVariant,
    clearCart,
    toggleWishlist,
    isInWishlist,
    moveWishlistToCart,
    recordProductView,
    saveCustomerDetails,
    addOrder,
    updateOrderStatus,
    addProduct,
    updateProduct,
    deleteProduct,
    updateSettings,
    resetCatalogToDefaults,
    appendChatMessage,
    clearChatHistory,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
