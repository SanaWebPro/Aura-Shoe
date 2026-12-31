import React, { useEffect, useState } from 'react';
import {
  LogOut,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  IMG_CARBON_RACER,
  IMG_DAILY_TRAINER,
  IMG_HERO_CAMPAIGN,
  IMG_KIDS_SPRINT,
  IMG_TRAIL_GRIP,
  IMG_WOMEN_CLOUD,
  formatPKR,
} from '../data/seedData';
import type {
  HeroBanner,
  OrderStatus,
  Product,
  ProductCategory,
  ProductTag,
  StoreSettings,
} from '../types';
import { SafeImage } from '../components/SafeImage';

type AdminTab = 'products' | 'orders' | 'banners' | 'settings';

const IMAGE_PRESETS = [
  { label: 'Speed Runner', url: IMG_CARBON_RACER },
  { label: 'Daily Runner', url: IMG_DAILY_TRAINER },
  { label: "Women's Comfort", url: IMG_WOMEN_CLOUD },
  { label: 'Trail Grip', url: IMG_TRAIL_GRIP },
  { label: 'Kids Runner', url: IMG_KIDS_SPRINT },
  { label: 'Hero Banner', url: IMG_HERO_CAMPAIGN },
];

const ALL_TAGS: ProductTag[] = ['best-seller', 'new-arrival', 'featured', 'sale'];
const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

interface ProductFormState {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  originalPrice: number;
  salePrice: number;
  stock: number;
  rating: number;
  reviewCount: number;
  sizesInput: string;
  colorsInput: string;
  imagesInput: string;
  material: string;
  shoeType: string;
  surface: string;
  description: string;
  featuresInput: string;
  tags: ProductTag[];
}

const emptyProductForm = (): ProductFormState => ({
  id: `SF-${Math.floor(200 + Math.random() * 799)}`,
  name: '',
  brand: 'AURA into the Future',
  category: 'Men',
  originalPrice: 9500,
  salePrice: 7900,
  stock: 20,
  rating: 4.8,
  reviewCount: 0,
  sizesInput: '40, 41, 42, 43, 44',
  colorsInput: 'Black / White, Grey',
  imagesInput: IMG_DAILY_TRAINER,
  material: 'Breathable Mesh & Foam Sole',
  shoeType: 'Daily Running Shoes',
  surface: 'Road & Walking Track',
  description: '',
  featuresInput: 'Lightweight foam midsole\nBreathable mesh upper\nHigh-grip rubber outsole',
  tags: ['new-arrival'],
});

function productToForm(p: Product): ProductFormState {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    originalPrice: p.originalPrice,
    salePrice: p.salePrice,
    stock: p.stock,
    rating: p.rating,
    reviewCount: p.reviewCount,
    sizesInput: p.availableSizes.join(', '),
    colorsInput: p.availableColors.join(', '),
    imagesInput: p.images.join('\n'),
    material: p.material,
    shoeType: p.shoeType,
    surface: p.surface,
    description: p.description,
    featuresInput: p.features.join('\n'),
    tags: [...p.tags],
  };
}

const StockQtyCell: React.FC<{
  product: Product;
  onCommit: (product: Product, nextStock: number) => void;
}> = ({ product, onCommit }) => {
  const [draft, setDraft] = useState(String(product.stock));

  useEffect(() => {
    setDraft(String(product.stock));
  }, [product.stock]);

  const commitValue = (raw: string) => {
    const parsed = raw.trim() === '' ? 0 : Number(raw);
    const safeStock = Math.max(0, Math.round(Number.isFinite(parsed) ? parsed : product.stock));
    setDraft(String(safeStock));
    if (safeStock !== product.stock) {
      onCommit(product, safeStock);
    }
  };

  return (
    <td className="py-3 px-3 text-right">
      <div className="inline-flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => onCommit(product, Math.max(0, product.stock - 1))}
          disabled={product.stock <= 0}
          aria-label={`Decrease stock for ${product.name}`}
          className="w-7 h-7 flex items-center justify-center rounded-sm border border-[#352A68] bg-[#161133] text-[#C8BFEF] hover:text-white hover:border-[#A855F7] disabled:opacity-40 cursor-pointer"
        >
          <Minus className="w-3 h-3" />
        </button>
        <input
          type="number"
          min={0}
          aria-label={`Stock quantity for ${product.name}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commitValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          className={`w-14 h-7 px-1.5 text-center text-xs font-semibold tabular-nums rounded-sm border border-[#352A68] bg-[#0E0A22] focus:border-[#A855F7] outline-none ${
            product.stock <= 0
              ? 'text-[#FB7185]'
              : product.stock <= 8
              ? 'text-[#FBBF24]'
              : 'text-[#34D399]'
          }`}
        />
        <button
          type="button"
          onClick={() => onCommit(product, product.stock + 1)}
          aria-label={`Increase stock for ${product.name}`}
          className="w-7 h-7 flex items-center justify-center rounded-sm border border-[#352A68] bg-[#161133] text-[#C8BFEF] hover:text-white hover:border-[#A855F7] cursor-pointer"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
      {product.stock <= 0 && (
        <p className="text-[10px] text-[#FB7185] mt-0.5 font-medium">Out of stock</p>
      )}
    </td>
  );
};

export const AdminDashboardPage: React.FC = () => {
  const {
    adminToken,
    adminUsername,
    clearAdminSession,
    navigate,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    resetCatalogToDefaults,
    orders,
    updateOrderStatus,
    settings,
    updateSettings,
    showToast,
  } = useStore();

  const [verified, setVerified] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(emptyProductForm);
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);
  const [productSearch, setProductSearch] = useState('');

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!adminToken) {
      navigate('/admin/login');
      return;
    }
    fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((res) => {
        if (!res.ok) {
          clearAdminSession();
          navigate('/admin/login');
          return;
        }
        setVerified(true);
      })
      .catch(() => {
        navigate('/admin/login');
      });
  }, [adminToken, clearAdminSession, navigate]);

  if (!verified) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-24 text-center text-sm text-[#C8BFEF]">
        Verifying admin session...
      </div>
    );
  }

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm(emptyProductForm());
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductForm(productToForm(p));
    setProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const id = productForm.id.trim();
    if (!id || !productForm.name.trim()) {
      showToast('Product ID and name are required.', 'error');
      return;
    }
    const availableSizes = productForm.sizesInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const availableColors = productForm.colorsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const images = productForm.imagesInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const features = productForm.featuresInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      id,
      name: productForm.name.trim(),
      brand: productForm.brand.trim() || 'AURA into the Future',
      category: productForm.category,
      originalPrice: Math.max(0, Number(productForm.originalPrice) || 0),
      salePrice: Math.max(0, Number(productForm.salePrice) || 0),
      stock: Math.max(0, Math.round(Number(productForm.stock) || 0)),
      rating: Math.min(5, Math.max(1, Number(productForm.rating) || 4.8)),
      reviewCount: Math.max(0, Math.round(Number(productForm.reviewCount) || 0)),
      availableSizes: availableSizes.length > 0 ? availableSizes : [40, 41, 42, 43],
      availableColors: availableColors.length > 0 ? availableColors : ['Black'],
      images: images.length > 0 ? images : [IMG_DAILY_TRAINER],
      material: productForm.material.trim() || 'Breathable Mesh',
      shoeType: productForm.shoeType.trim() || 'Running Shoes',
      surface: productForm.surface.trim() || 'Road & Track',
      description: productForm.description.trim() || 'Comfortable running shoes for daily use.',
      features: features.length > 0 ? features : ['Soft and comfortable sole'],
      tags: productForm.tags,
    };

    if (editingProduct) {
      updateProduct({
        ...payload,
        discountPercent: 0, // recalculated in context
        createdAt: editingProduct.createdAt,
      });
    } else {
      if (products.some((p) => p.id.toLowerCase() === id.toLowerCase())) {
        showToast(`Product ID "${id}" already exists.`, 'error');
        return;
      }
      addProduct(payload);
    }
    setProductModalOpen(false);
  };

  const toggleProductTag = (tag: ProductTag) => {
    setProductForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
    }));
  };

  const handleQuickStockChange = (product: Product, nextStock: number) => {
    const safeStock = Math.max(0, Math.round(Number.isFinite(nextStock) ? nextStock : 0));
    if (safeStock === product.stock) return;
    updateProduct({ ...product, stock: safeStock });
  };

  const handleAdminSignOut = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    clearAdminSession();
    navigate('/admin/login');
  };

  const filteredProducts = products.filter((p) =>
    `${p.id} ${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(productSearch.toLowerCase())
  );

  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.grandTotal, 0);

  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 8).length;

  const updateBanner = (idx: number, patch: Partial<HeroBanner>) => {
    setDraftSettings((prev) => ({
      ...prev,
      heroBanners: prev.heroBanners.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
    }));
  };

  const addBanner = () => {
    setDraftSettings((prev) => ({
      ...prev,
      heroBanners: [
        ...prev.heroBanners,
        {
          id: `hero-${Date.now()}`,
          kicker: 'Seasonal Drop',
          headline: 'New Running Collection',
          subheadline: 'Lightweight responsive cushioning built for everyday speed.',
          ctaLabel: 'Shop Now',
          ctaHref: '/shop',
          imageUrl: IMG_HERO_CAMPAIGN,
        },
      ],
    }));
  };

  const removeBanner = (idx: number) => {
    if (draftSettings.heroBanners.length <= 1) {
      showToast('Keep at least one homepage banner.', 'error');
      return;
    }
    setDraftSettings((prev) => ({
      ...prev,
      heroBanners: prev.heroBanners.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 pb-20">
      {/* Header */}
      <div className="pb-6 border-b border-[#352A68] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F8F7FF]">Admin Dashboard</h1>
          <p className="text-sm text-[#C8BFEF] mt-0.5">
            {settings.storeName} · Signed in as <strong className="text-[#F8F7FF]">{adminUsername}</strong> · Manage shoes, orders, banners and assistant info
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="h-10 px-4 border border-[#352A68] hover:border-[#A855F7] text-xs font-semibold text-[#F8F7FF] rounded-sm cursor-pointer"
          >
            View Store
          </button>
          <button
            type="button"
            onClick={handleAdminSignOut}
            className="h-10 px-4 bg-blue-purple hover:bg-[#7C3AED] text-white text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-6 border-b border-[#352A68]">
        <div className="bg-aurora-card border border-[#352A68] p-4 rounded-sm">
          <p className="text-xs text-[#C8BFEF]">Total Products</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F8F7FF] tabular-nums">
            {products.length}
          </p>
        </div>
        <div className="bg-aurora-card border border-[#352A68] p-4 rounded-sm">
          <p className="text-xs text-[#C8BFEF]">Low Stock (≤ 8)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#FBBF24] tabular-nums">
            {lowStockCount}
          </p>
        </div>
        <div className="bg-aurora-card border border-[#352A68] p-4 rounded-sm">
          <p className="text-xs text-[#C8BFEF]">Total Orders</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F8F7FF] tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="bg-aurora-card border border-[#352A68] p-4 rounded-sm">
          <p className="text-xs text-[#C8BFEF]">Order Volume</p>
          <p className="mt-1 font-display text-2xl font-bold text-rainbow tabular-nums">
            {formatPKR(totalRevenue)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-1 p-1 bg-[#1C153E] rounded-sm w-fit overflow-x-auto max-w-full">
        {(
          [
            ['products', 'Products'],
            ['orders', `Orders (${orders.length})`],
            ['banners', 'Homepage Banners'],
            ['settings', 'Settings & Chatbot'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2 text-xs font-semibold rounded-sm whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === id
                ? 'bg-blue-purple text-white shadow-md'
                : 'text-[#C8BFEF] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search by SKU, name, brand, or category..."
              className="h-10 px-3.5 text-sm bg-[#161133] border border-[#352A68] rounded-sm w-full sm:w-80 outline-none focus:border-[#A855F7]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetCatalogToDefaults}
                className="h-10 px-3.5 border border-[#352A68] hover:border-[#A855F7] text-xs font-semibold text-[#C8BFEF] hover:text-white rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={openAddProduct}
                className="h-10 px-4 bg-blue-purple text-white text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Product
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#352A68] rounded-sm">
            <table className="w-full text-sm text-left min-w-[780px]">
              <thead className="bg-[#1C153E] text-xs font-semibold text-[#C8BFEF] border-b border-[#352A68]">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-3">ID</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-right">Sale Price</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#352A68]">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#241B4D]/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-9 bg-[#1C153E] rounded-sm overflow-hidden shrink-0">
                          <SafeImage src={p.images[0] || ''} alt={p.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F8F7FF] truncate max-w-[220px]">
                            {p.name}
                          </p>
                          <p className="text-xs text-[#C8BFEF]">{p.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[#C8BFEF]">{p.id}</td>
                    <td className="py-3 px-3 text-xs text-[#F8F7FF]">{p.category}</td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums">
                      {formatPKR(p.salePrice)}
                    </td>
                    <td className="py-3 px-3 text-right text-xs tabular-nums text-[#C084FC]">
                      {p.discountPercent > 0 ? `${p.discountPercent}%` : '—'}
                    </td>
                    <StockQtyCell product={p} onCommit={handleQuickStockChange} />
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-2 text-[#C8BFEF] hover:text-white cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="p-2 text-[#C8BFEF] hover:text-[#E879F9] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="mt-6">
          {orders.length === 0 ? (
            <div className="bg-[#1C153E] p-12 text-center rounded-sm">
              <p className="font-display text-lg font-semibold text-[#F8F7FF]">No orders recorded yet</p>
              <p className="text-sm text-[#C8BFEF] mt-1">
                Orders placed through the WhatsApp checkout form will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.orderId}
                  className="border border-[#352A68] rounded-sm p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#2A2054]">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#F8F7FF]">
                        {order.orderId}
                      </p>
                      <p className="text-xs text-[#C8BFEF] mt-0.5">
                        {new Date(order.createdAt).toLocaleString()} · {order.customer.fullName} · {order.customer.city} ({order.customer.phone})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-[#F8F7FF] tabular-nums">
                        {formatPKR(order.grandTotal)}
                      </span>
                      <select
                        aria-label={`Order status for ${order.orderId}`}
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatus(order.orderId, e.target.value as OrderStatus)
                        }
                        className="h-9 px-2.5 text-xs font-semibold bg-[#1C153E] border border-[#453880] rounded-sm"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="font-semibold text-[#F8F7FF] mb-1">Items</p>
                      <ul className="space-y-1 text-[#C8BFEF]">
                        {order.items.map((item, idx) => (
                          <li key={idx}>
                            {item.quantity}× {item.name} (EU {item.size}, {item.color}) —{' '}
                            {formatPKR(item.lineTotal)}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#F8F7FF] mb-1">Delivery Address</p>
                      <p className="text-[#C8BFEF]">{order.customer.address}</p>
                      {order.customer.notes && (
                        <p className="text-[#C8BFEF] mt-1">Notes: {order.customer.notes}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Banners Tab */}
      {activeTab === 'banners' && (
        <div className="mt-6 space-y-5 max-w-3xl">
          {draftSettings.heroBanners.map((banner, idx) => (
            <div key={banner.id} className="border border-[#352A68] p-5 rounded-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#F8F7FF]">
                  Banner {idx + 1}
                </h3>
                <button
                  type="button"
                  onClick={() => removeBanner(idx)}
                  className="text-xs text-[#C084FC] hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Kicker"
                  value={banner.kicker}
                  onChange={(e) => updateBanner(idx, { kicker: e.target.value })}
                  className="h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                />
                <input
                  type="text"
                  placeholder="Headline"
                  value={banner.headline}
                  onChange={(e) => updateBanner(idx, { headline: e.target.value })}
                  className="h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Subheadline"
                value={banner.subheadline}
                onChange={(e) => updateBanner(idx, { subheadline: e.target.value })}
                className="w-full p-3 text-sm border border-[#352A68] rounded-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="CTA Label"
                  value={banner.ctaLabel}
                  onChange={(e) => updateBanner(idx, { ctaLabel: e.target.value })}
                  className="h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                />
                <input
                  type="text"
                  placeholder="CTA Route (/shop)"
                  value={banner.ctaHref}
                  onChange={(e) => updateBanner(idx, { ctaHref: e.target.value })}
                  className="h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                />
                <select
                  value={banner.imageUrl}
                  onChange={(e) => updateBanner(idx, { imageUrl: e.target.value })}
                  className="h-10 px-3 text-sm border border-[#352A68] rounded-sm bg-[#161133]"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      Preset: {preset.label}
                    </option>
                  ))}
                  {!IMAGE_PRESETS.some((p) => p.url === banner.imageUrl) && (
                    <option value={banner.imageUrl}>Custom URL</option>
                  )}
                </select>
              </div>
              <input
                type="text"
                placeholder="Image URL"
                value={banner.imageUrl}
                onChange={(e) => updateBanner(idx, { imageUrl: e.target.value })}
                className="w-full h-10 px-3 text-xs font-mono border border-[#352A68] rounded-sm"
              />
            </div>
          ))}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={addBanner}
              className="h-10 px-4 border border-[#A855F7] text-xs font-semibold rounded-sm cursor-pointer"
            >
              + Add Banner
            </button>
            <button
              type="button"
              onClick={() => updateSettings(draftSettings)}
              className="h-10 px-6 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold rounded-sm cursor-pointer"
            >
              Save Banners
            </button>
          </div>
        </div>
      )}

      {/* Settings & Chatbot Tab */}
      {activeTab === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateSettings(draftSettings);
          }}
          className="mt-6 max-w-2xl space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">Store Name</label>
              <input
                type="text"
                value={draftSettings.storeName}
                onChange={(e) => setDraftSettings((s) => ({ ...s, storeName: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">
                Return / Exchange Window (Days)
              </label>
              <input
                type="number"
                min={1}
                value={draftSettings.returnWindowDays}
                onChange={(e) =>
                  setDraftSettings((s) => ({ ...s, returnWindowDays: Number(e.target.value) || 7 }))
                }
                className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">
                Delivery Charge (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={draftSettings.deliveryCharge}
                onChange={(e) =>
                  setDraftSettings((s) => ({ ...s, deliveryCharge: Number(e.target.value) || 0 }))
                }
                className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">
                Free Delivery Threshold (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={draftSettings.freeDeliveryThreshold}
                onChange={(e) =>
                  setDraftSettings((s) => ({
                    ...s,
                    freeDeliveryThreshold: Number(e.target.value) || 0,
                  }))
                }
                className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#F8F7FF] mb-1.5">
              <input
                type="checkbox"
                checked={draftSettings.announcementActive}
                onChange={(e) =>
                  setDraftSettings((s) => ({ ...s, announcementActive: e.target.checked }))
                }
                className="accent-[#7C3AED]"
              />
              Show Announcement Bar
            </label>
            <input
              type="text"
              value={draftSettings.announcementText}
              onChange={(e) =>
                setDraftSettings((s) => ({ ...s, announcementText: e.target.value }))
              }
              className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              Dispatch / Delivery Timeframe Text
            </label>
            <input
              type="text"
              value={draftSettings.cityDispatchTime}
              onChange={(e) =>
                setDraftSettings((s) => ({ ...s, cityDispatchTime: e.target.value }))
              }
              className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">Support Email</label>
              <input
                type="email"
                value={draftSettings.supportEmail}
                onChange={(e) => setDraftSettings((s) => ({ ...s, supportEmail: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">Support Phone</label>
              <input
                type="text"
                value={draftSettings.supportPhone}
                onChange={(e) => setDraftSettings((s) => ({ ...s, supportPhone: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              Store Address
            </label>
            <input
              type="text"
              value={draftSettings.storeAddress}
              onChange={(e) => setDraftSettings((s) => ({ ...s, storeAddress: e.target.value }))}
              className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
            />
          </div>

          <div className="pt-4 border-t border-[#352A68] space-y-4">
            <h3 className="font-display text-base font-bold text-[#F8F7FF]">
              AURA Shopping Assistant Settings
            </h3>
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">
                Assistant Welcome Message
              </label>
              <textarea
                rows={2}
                value={draftSettings.chatbotWelcome}
                onChange={(e) =>
                  setDraftSettings((s) => ({ ...s, chatbotWelcome: e.target.value }))
                }
                className="w-full p-3 text-sm border border-[#352A68] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#F8F7FF] mb-1">
                Store Policy & Extra Info fed to AI Chatbot
              </label>
              <textarea
                rows={3}
                value={draftSettings.chatbotNotes}
                onChange={(e) => setDraftSettings((s) => ({ ...s, chatbotNotes: e.target.value }))}
                className="w-full p-3 text-sm border border-[#352A68] rounded-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="h-11 px-7 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold rounded-sm cursor-pointer"
          >
            Save Store Settings
          </button>
        </form>
      )}

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-2xl max-h-[90dvh] bg-[#161133] rounded-sm overflow-y-auto smooth-scroll-panel shadow-2xl">
            <div className="sticky top-0 bg-[#161133] px-6 py-4 border-b border-[#352A68] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F8F7FF]">
                {editingProduct ? `Edit ${editingProduct.name}` : 'Add Running Shoe'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-[#C8BFEF] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Product ID *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingProduct)}
                    value={productForm.id}
                    onChange={(e) => setProductForm((f) => ({ ...f, id: e.target.value }))}
                    className="w-full h-10 px-3 text-sm font-mono border border-[#352A68] rounded-sm disabled:bg-[#1E1740]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Brand</label>
                  <input
                    type="text"
                    value={productForm.brand}
                    onChange={(e) => setProductForm((f) => ({ ...f, brand: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        category: e.target.value as ProductCategory,
                      }))
                    }
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm bg-[#161133]"
                  >
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Kids">Kids</option>
                    <option value="Sports">Sports</option>
                    <option value="Training">Training</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Original PKR</label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.originalPrice}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, originalPrice: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Sale PKR</label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.salePrice}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, salePrice: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.stock}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, stock: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Rating</label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={productForm.rating}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, rating: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Sizes (comma-separated EU)
                  </label>
                  <input
                    type="text"
                    value={productForm.sizesInput}
                    onChange={(e) => setProductForm((f) => ({ ...f, sizesInput: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Colors (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={productForm.colorsInput}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, colorsInput: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Shoe Type</label>
                  <input
                    type="text"
                    value={productForm.shoeType}
                    onChange={(e) => setProductForm((f) => ({ ...f, shoeType: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Material</label>
                  <input
                    type="text"
                    value={productForm.material}
                    onChange={(e) => setProductForm((f) => ({ ...f, material: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Running Surface</label>
                  <input
                    type="text"
                    value={productForm.surface}
                    onChange={(e) => setProductForm((f) => ({ ...f, surface: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#352A68] rounded-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Collection Tags</label>
                <div className="flex flex-wrap gap-2">
                  {ALL_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleProductTag(tag)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm border cursor-pointer ${
                        productForm.tags.includes(tag)
                          ? 'bg-blue-purple text-white border-[#A855F7]'
                          : 'bg-[#161133] text-[#C8BFEF] border-[#352A68]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full p-3 text-sm border border-[#352A68] rounded-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Features (one per line)
                </label>
                <textarea
                  rows={3}
                  value={productForm.featuresInput}
                  onChange={(e) =>
                    setProductForm((f) => ({ ...f, featuresInput: e.target.value }))
                  }
                  className="w-full p-3 text-sm border border-[#352A68] rounded-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold">Image URLs (one per line)</label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setProductForm((f) => ({
                        ...f,
                        imagesInput: f.imagesInput.trim()
                          ? `${f.imagesInput.trim()}\n${e.target.value}`
                          : e.target.value,
                      }));
                      e.target.value = '';
                    }}
                    className="text-xs border border-[#352A68] rounded-sm px-2 py-1 bg-[#161133]"
                  >
                    <option value="">+ Insert studio preset</option>
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={productForm.imagesInput}
                  onChange={(e) =>
                    setProductForm((f) => ({ ...f, imagesInput: e.target.value }))
                  }
                  className="w-full p-3 text-xs font-mono border border-[#352A68] rounded-sm"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="h-10 px-5 border border-[#352A68] text-xs font-semibold rounded-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-6 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold rounded-sm cursor-pointer"
                >
                  {editingProduct ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
