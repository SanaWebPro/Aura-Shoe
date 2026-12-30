import React, { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ALL_COLORS, formatPKR } from '../data/seedData';
import type { ProductCategory, ProductTag } from '../types';
import { ProductCard } from '../components/ProductCard';

interface ShopPageProps {
  presetCategory?: ProductCategory;
  pageTitle?: string;
  pageSubtitle?: string;
}

type SortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'newest'
  | 'best-selling'
  | 'discount';

const CATEGORIES: Array<ProductCategory | 'All'> = [
  'All',
  'Men',
  'Women',
  'Kids',
  'Sports',
  'Training',
];

export const ShopPage: React.FC<ShopPageProps> = ({
  presetCategory,
  pageTitle,
  pageSubtitle,
}) => {
  const { products, currentSearch } = useStore();

  const searchParams = useMemo(() => new URLSearchParams(currentSearch), [currentSearch]);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'All'>(
    presetCategory || (searchParams.get('category') as ProductCategory) || 'All'
  );
  const [selectedTag, setSelectedTag] = useState<ProductTag | ''>(
    (searchParams.get('tag') as ProductTag) || ''
  );
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedColor, setSelectedColor] = useState<string>('All');
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [maxPrice, setMaxPrice] = useState<number>(20000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [onSaleOnly, setOnSaleOnly] = useState<boolean>(searchParams.get('tag') === 'sale');
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption) || 'featured'
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync preset route category when navigating between /men, /women, /kids, /shop
  useEffect(() => {
    const params = new URLSearchParams(currentSearch);
    setSelectedCategory(presetCategory || (params.get('category') as ProductCategory) || 'All');
    setSelectedTag((params.get('tag') as ProductTag) || '');
    setOnSaleOnly(params.get('tag') === 'sale');
    if (params.get('q') !== null) setQuery(params.get('q') || '');
    if (params.get('sort')) setSortBy(params.get('sort') as SortOption);
  }, [presetCategory, currentSearch]);

  const brands = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.brand)))],
    [products]
  );

  const availableSizesInCatalog = useMemo(() => {
    const set = new Set<number>();
    products.forEach((p) => p.availableSizes.forEach((s) => set.add(s)));
    return Array.from(set).sort((a, b) => a - b);
  }, [products]);

  const priceCeiling = useMemo(() => {
    const max = Math.max(15000, ...products.map((p) => p.salePrice));
    return Math.ceil(max / 1000) * 1000;
  }, [products]);

  useEffect(() => {
    setMaxPrice(priceCeiling);
  }, [priceCeiling]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedTag && !p.tags.includes(selectedTag)) return false;
      if (selectedBrand !== 'All' && p.brand !== selectedBrand) return false;
      if (selectedSize !== null && !p.availableSizes.includes(selectedSize)) return false;
      if (
        selectedColor !== 'All' &&
        !p.availableColors.some((c) => c.toLowerCase().includes(selectedColor.toLowerCase()))
      ) {
        return false;
      }
      if (p.salePrice > maxPrice) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (onSaleOnly && p.discountPercent <= 0) return false;
      if (q) {
        const hay = [
          p.name,
          p.brand,
          p.category,
          p.id,
          p.shoeType,
          p.surface,
          p.material,
          ...p.availableColors,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.salePrice - b.salePrice);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.salePrice - a.salePrice);
        break;
      case 'newest':
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'best-selling':
        sorted.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      case 'discount':
        sorted.sort((a, b) => b.discountPercent - a.discountPercent);
        break;
      default:
        sorted.sort((a, b) => {
          const af = a.tags.includes('featured') ? 1 : 0;
          const bf = b.tags.includes('featured') ? 1 : 0;
          return bf - af || b.rating - a.rating;
        });
    }
    return sorted;
  }, [
    products,
    query,
    selectedCategory,
    selectedTag,
    selectedBrand,
    selectedSize,
    selectedColor,
    maxPrice,
    inStockOnly,
    onSaleOnly,
    sortBy,
  ]);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory(presetCategory || 'All');
    setSelectedTag('');
    setSelectedBrand('All');
    setSelectedColor('All');
    setSelectedSize(null);
    setMaxPrice(priceCeiling);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setSortBy('featured');
  };

  const heading =
    pageTitle ||
    (selectedTag === 'sale'
      ? 'Sale Collection'
      : selectedTag === 'new-arrival'
      ? 'New Arrivals'
      : selectedTag === 'best-seller'
      ? 'Best Sellers'
      : selectedTag === 'featured'
      ? 'Featured Shoes'
      : selectedCategory !== 'All'
      ? `${selectedCategory}’s Running Shoes`
      : 'Explore Our Shoes');

  const subtitle =
    pageSubtitle ||
    `Filter by size, color and price in PKR. ${filteredProducts.length} ${
      filteredProducts.length === 1 ? 'shoe' : 'shoes'
    } available.`;

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Category */}
      {!presetCategory && (
        <div>
          <h3 className="text-xs font-semibold text-[#F8F7FF] mb-2.5">Category</h3>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-blue-purple text-white border-[#A855F7]'
                    : 'bg-[#161133] text-[#C8BFEF] border-[#352A68] hover:border-[#A855F7] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Max Price */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-[#F8F7FF]">Max Price</h3>
          <span className="text-xs font-mono font-semibold text-[#F8F7FF] tabular-nums">
            {formatPKR(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={3000}
          max={priceCeiling}
          step={500}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#7C3AED] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-[#9E92CA] tabular-nums mt-1">
          <span>Rs. 3,000</span>
          <span>{formatPKR(priceCeiling)}</span>
        </div>
      </div>

      {/* Size */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-[#F8F7FF]">EU Size</h3>
          {selectedSize !== null && (
            <button
              type="button"
              onClick={() => setSelectedSize(null)}
              className="text-[11px] text-[#C084FC] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {availableSizesInCatalog.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(selectedSize === size ? null : size)}
              className={`h-9 text-xs font-medium tabular-nums border rounded-sm transition-colors cursor-pointer ${
                selectedSize === size
                  ? 'bg-blue-purple text-white border-[#A855F7]'
                  : 'bg-[#161133] text-[#F8F7FF] border-[#352A68] hover:border-[#A855F7]'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <h3 className="text-xs font-semibold text-[#F8F7FF] mb-2.5">Color</h3>
        <div className="flex flex-wrap gap-1.5">
          {['All', ...ALL_COLORS].map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setSelectedColor(color)}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                selectedColor === color
                  ? 'bg-blue-purple text-white border-[#A855F7]'
                  : 'bg-[#161133] text-[#C8BFEF] border-[#352A68] hover:border-[#A855F7]'
              }`}
            >
              {color}
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <h3 className="text-xs font-semibold text-[#F8F7FF] mb-2.5">Brand</h3>
        <select
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          className="w-full h-10 px-3 text-sm bg-[#161133] border border-[#352A68] rounded-sm text-[#F8F7FF]"
        >
          {brands.map((brand) => (
            <option key={brand} value={brand}>
              {brand === 'All' ? 'All Brands' : brand}
            </option>
          ))}
        </select>
      </div>

      {/* Availability & Discount */}
      <div className="space-y-2.5 pt-2 border-t border-[#352A68]">
        <label className="flex items-center gap-2.5 text-sm text-[#F8F7FF] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-[#7C3AED]"
          />
          <span>In Stock only</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#F8F7FF] cursor-pointer">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) => setOnSaleOnly(e.target.checked)}
            className="w-4 h-4 accent-[#7C3AED]"
          />
          <span>On Sale only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full h-10 border border-[#352A68] hover:border-[#A855F7] text-xs font-semibold text-[#F8F7FF] rounded-sm transition-colors cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-8">
      {/* Page Header */}
      <div className="pb-8 border-b border-[#352A68] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
            {heading}
          </h1>
          <p className="text-sm text-[#C8BFEF] mt-1.5">{subtitle}</p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#9E92CA] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search shoes..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-[#1C153E] border border-transparent focus:border-[#A855F7] rounded-sm outline-none"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-10 px-3 text-sm bg-[#161133] border border-[#352A68] rounded-sm text-[#F8F7FF] shrink-0"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
            <option value="best-selling">Best Selling</option>
            <option value="discount">Highest Discount</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-3.5 border border-[#A855F7] text-xs font-semibold text-[#F8F7FF] rounded-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-10">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block sticky top-28 self-start" aria-label="Product filters">
          {filterPanelContent}
        </aside>

        {/* Product Grid */}
        <div>
          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center bg-[#1C153E] rounded-sm px-6">
              <p className="font-display text-xl font-semibold text-[#F8F7FF]">
                No shoes match your filters
              </p>
              <p className="text-sm text-[#C8BFEF] mt-1.5">
                Try changing the price, size, or search word.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 h-11 px-6 bg-blue-purple text-white text-sm font-semibold rounded-sm hover:bg-[#7C3AED] transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-10">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[90vw] bg-[#161133] h-dvh p-5 overflow-y-auto smooth-scroll-panel animate-drawer-in" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#352A68]">
              <h2 className="font-display text-base font-semibold text-[#F8F7FF]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 flex items-center justify-center text-[#F8F7FF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanelContent}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full h-11 bg-blue-purple text-white text-sm font-semibold rounded-sm cursor-pointer"
            >
              Show {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
