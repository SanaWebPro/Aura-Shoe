import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/seedData';
import { SafeImage } from './SafeImage';

export const SearchOverlay: React.FC = () => {
  const { isSearchOpen, setSearchOpen, products, navigate } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchOpen) setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSearchOpen, setSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter((p) =>
        [
          p.name,
          p.brand,
          p.category,
          p.shoeType,
          p.surface,
          p.id,
          ...p.availableColors,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 8);
  }, [products, query]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center pt-4 sm:pt-20 px-3 sm:px-4"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-[#161133] rounded-sm overflow-hidden shadow-2xl border border-[#352A68] animate-fade-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search running shoes"
      >
        <div className="flex items-center gap-3 px-4 sm:px-5 h-14 border-b border-[#352A68]">
          <Search className="w-5 h-5 text-[#C8BFEF] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
              }
            }}
            placeholder="Search by shoe name, category, or color..."
            className="w-full text-sm sm:text-base text-[#F8F7FF] placeholder:text-[#8E82BD] outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="w-10 h-10 flex items-center justify-center text-[#C8BFEF] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[calc(100dvh-7rem)] sm:max-h-[60vh] overflow-y-auto smooth-scroll-panel p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#C8BFEF]">
              {query.trim() ? `${results.length} results found` : 'Popular Shoes'}
            </span>
            {query.trim() && (
              <button
                type="button"
                onClick={() => navigate(`/shop?q=${encodeURIComponent(query.trim())}`)}
                className="text-xs font-semibold text-[#C084FC] hover:underline flex items-center gap-1 cursor-pointer"
              >
                View all shoes
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#C8BFEF]">
              No shoes found for “{query}”. Try searching “Men”, “Women”, “Kids”, or “Black”.
            </div>
          ) : (
            <ul className="divide-y divide-[#2A2054]">
              {results.map((product) => (
                <li key={product.id}>
                  <a
                    href={`/product/${encodeURIComponent(product.id)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/product/${encodeURIComponent(product.id)}`);
                    }}
                    className="flex items-center gap-4 py-2.5 hover:bg-[#241B4D]/70 px-2 -mx-2 rounded-sm transition-colors"
                  >
                    <div className="w-16 h-12 bg-[#1C153E] shrink-0 overflow-hidden rounded-sm">
                      <SafeImage src={product.images[0] || ''} alt={product.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#F8F7FF] truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-[#C8BFEF] truncate">
                        {product.brand} · {product.category} · {product.shoeType}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-semibold text-[#F8F7FF]">
                        {formatPKR(product.salePrice)}
                      </p>
                      {product.originalPrice > product.salePrice && (
                        <p className="text-[11px] text-[#9E92CA] line-through">
                          {formatPKR(product.originalPrice)}
                        </p>
                      )}
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
