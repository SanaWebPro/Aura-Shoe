import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  IMG_CARBON_RACER,
  IMG_DAILY_TRAINER,
  IMG_KIDS_SPRINT,
  IMG_TRAIL_GRIP,
  IMG_WOMEN_CLOUD,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
  formatPKR,
} from '../data/seedData';
import type { ProductTag } from '../types';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

const COLLECTION_TABS: Array<{ id: ProductTag; label: string }> = [
  { id: 'best-seller', label: 'Best Sellers' },
  { id: 'new-arrival', label: 'New Arrivals' },
  { id: 'featured', label: 'Featured Shoes' },
  { id: 'sale', label: 'Sale Collection' },
];

const WHY_CHOOSE_AURA = [
  {
    title: 'Comfortable Shoes',
    text: 'Soft soles and breathable uppers made for walking, running and daily use.',
  },
  {
    title: 'Stylish Designs',
    text: 'Modern looks and clean colors that match your everyday outfits.',
  },
  {
    title: 'Affordable Prices',
    text: 'Clear prices in Pakistani Rupees with regular sale discounts.',
  },
  {
    title: 'Easy Online Ordering',
    text: 'Add your size to the cart and place your order in a few simple steps.',
  },
  {
    title: 'Delivery Across Pakistan',
    text: 'Fast courier delivery with cash on delivery to your doorstep.',
  },
  {
    title: 'Customer Support',
    text: 'Helpful WhatsApp support for sizing questions and easy exchanges.',
  },
];

export const HomePage: React.FC = () => {
  const { products, settings, navigate, whatsappNumber, setChatOpen } = useStore();
  const [activeTab, setActiveTab] = useState<ProductTag>('best-seller');
  const [videoPaused, setVideoPaused] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  const toggleHeroVideo = () => {
    const vid = heroVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setVideoPaused(false);
    } else {
      vid.pause();
      setVideoPaused(true);
    }
  };

  const banners =
    Array.isArray(settings.heroBanners) && settings.heroBanners.length > 0
      ? settings.heroBanners
      : INITIAL_SETTINGS.heroBanners;
  const activeBanner = banners[0] || INITIAL_SETTINGS.heroBanners[0];
  const heroWhatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Assalam-o-Alaikum! I want to order shoes from ${settings.storeName}.`
  );

  const tabbedProducts = useMemo(() => {
    const filtered = products.filter((p) => p.tags.includes(activeTab));
    return (filtered.length > 0 ? filtered : products).slice(0, 6);
  }, [products, activeTab]);

  const categoryCards = [
    {
      title: "Men’s Running Shoes",
      subtitle: 'Comfortable shoes for daily running and walking.',
      href: '/men',
      image: IMG_DAILY_TRAINER,
      count: products.filter((p) => p.category === 'Men').length,
    },
    {
      title: "Women’s Running Shoes",
      subtitle: 'Lightweight and comfortable shoes for everyday use.',
      href: '/women',
      image: IMG_WOMEN_CLOUD,
      count: products.filter((p) => p.category === 'Women').length,
    },
    {
      title: "Kids’ Running Shoes",
      subtitle: 'Comfortable shoes for school, sports and play.',
      href: '/kids',
      image: IMG_KIDS_SPRINT,
      count: products.filter((p) => p.category === 'Kids').length,
    },
    {
      title: 'Sports & Trail Shoes',
      subtitle: 'Strong grip and comfort for outdoor activities.',
      href: '/shop?category=Sports',
      image: IMG_TRAIL_GRIP,
      count: products.filter((p) => p.category === 'Sports' || p.category === 'Training').length,
    },
  ];

  const featuredTraining = useMemo(
    () =>
      products
        .filter((p) => p.category === 'Training' || p.category === 'Sports')
        .slice(0, 3),
    [products]
  );

  const saleSpotlight = useMemo(
    () =>
      [...products]
        .filter((p) => p.discountPercent > 0)
        .sort((a, b) => b.discountPercent - a.discountPercent)
        .slice(0, 3),
    [products]
  );

  return (
    <div className="w-full">
      {/* 1. Animated Hero Video Banner */}
      <section className="relative w-full min-h-[460px] sm:min-h-[540px] lg:min-h-[580px] lg:aspect-[16/9] lg:max-h-[760px] flex items-center bg-[#090617] overflow-hidden">
        <div className="absolute inset-0">
          <video
            ref={heroVideoRef}
            src="/assets/aistudio/Footwear_commercial_3D_animation_018d66f1_a6fb51da.mp4"
            poster={activeBanner.imageUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label="AURA into the Future 3D running shoes commercial video"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to top, rgba(12, 8, 30, 0.55) 0%, rgba(12, 8, 30, 0.08) 28%, rgba(12, 8, 30, 0) 60%)',
            }}
          />
        </div>

        {/* Clean Hero CTAs anchored unobtrusively at bottom-left */}
        <div className="absolute bottom-5 sm:bottom-6 left-4 sm:left-6 z-10 flex flex-wrap items-center gap-3 sm:gap-3.5">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="h-11 sm:h-12 px-6 sm:px-7 bg-rainbow-animated text-white text-sm font-semibold rounded-sm inline-flex items-center gap-2 transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
          >
            <span>Shop Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <a
            href={heroWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 sm:h-12 px-5 bg-[#15803D]/90 hover:bg-[#15803D] backdrop-blur-sm border border-white/20 text-white text-sm font-semibold rounded-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors shadow-lg"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Order on WhatsApp</span>
          </a>
        </div>

        {/* Single Video Playback Control placed at top-right so it never overlaps the floating assistant */}
        <button
          type="button"
          onClick={toggleHeroVideo}
          aria-label={videoPaused ? 'Play background video' : 'Pause background video'}
          className="absolute top-4 sm:top-5 right-4 sm:right-6 z-10 w-10 h-10 bg-black/30 hover:bg-black/45 backdrop-blur-sm text-white flex items-center justify-center rounded-sm transition-colors cursor-pointer"
        >
          {videoPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>
      </section>

      {/* Store Benefits Section */}
      <section className="border-b border-[#352A68] bg-[#120D2A]/80 backdrop-blur-sm">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#F8F7FF] shrink-0 mt-0.5" strokeWidth={1.7} />
            <div>
              <p className="text-sm font-semibold text-[#F8F7FF]">Nationwide Delivery</p>
              <p className="text-xs text-[#C8BFEF] mt-0.5">
                Delivery across Pakistan (Free above {formatPKR(settings.freeDeliveryThreshold)})
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RefreshCw className="w-5 h-5 text-[#F8F7FF] shrink-0 mt-0.5" strokeWidth={1.7} />
            <div>
              <p className="text-sm font-semibold text-[#F8F7FF]">Easy Size Exchange</p>
              <p className="text-xs text-[#C8BFEF] mt-0.5">
                Exchange within {settings.returnWindowDays} days
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#F8F7FF] shrink-0 mt-0.5" strokeWidth={1.7} />
            <div>
              <p className="text-sm font-semibold text-[#F8F7FF]">Cash on Delivery</p>
              <p className="text-xs text-[#C8BFEF] mt-0.5">
                Pay when you receive your order
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-[#F8F7FF] shrink-0 mt-0.5" strokeWidth={1.7} />
            <div>
              <p className="text-sm font-semibold text-[#F8F7FF]">WhatsApp Ordering</p>
              <p className="text-xs text-[#C8BFEF] mt-0.5">
                Place your order on WhatsApp
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-16 sm:pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
              Shop by Category
            </h2>
            <p className="text-sm text-[#C8BFEF] mt-1">
              Explore our shoes for running, walking and sports.
            </p>
          </div>
          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
            className="text-sm font-semibold text-[#F8F7FF] hover:text-[#E879F9] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            View All Categories
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categoryCards.map((cat) => (
            <a
              key={cat.href}
              href={cat.href}
              onClick={(e) => {
                e.preventDefault();
                navigate(cat.href);
              }}
              className="group block bg-[#1C153E] rounded-sm overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
                <SafeImage
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4 flex items-end justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#F8F7FF] group-hover:text-[#E879F9] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#C8BFEF] mt-1 leading-relaxed">
                    {cat.subtitle} ({cat.count})
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#C8BFEF] group-hover:text-[#E879F9] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 3. Explore Our Shoes (Tabbed Collections) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
              Explore Our Shoes
            </h2>
            <p className="text-sm text-[#C8BFEF] mt-1">
              Explore our latest shoes and customer favourites.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter shoe collections"
            className="flex items-center gap-1 p-1 bg-[#1C153E] rounded-sm overflow-x-auto no-scrollbar max-w-full w-full md:w-auto"
          >
            {COLLECTION_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-purple text-white shadow-md'
                      : 'text-[#C8BFEF] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {tabbedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="h-11 px-7 border border-[#A855F7] text-[#F8F7FF] hover:bg-blue-purple hover:text-white text-sm font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            View All Shoes
          </button>
        </div>
      </section>

      {/* 4. Featured Shoes Highlight */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch bg-aurora-card border border-[#352A68] rounded-sm overflow-hidden">
          <div className="aspect-[4/3] lg:aspect-auto lg:h-full w-full overflow-hidden">
            <SafeImage
              src={IMG_CARBON_RACER}
              alt="AURA into the Future running shoes"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-8 sm:p-12 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#C084FC]">Step into the Future.</p>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold text-[#F8F7FF] leading-tight">
              Comfort, Style and Performance in Every Step.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#C8BFEF] leading-relaxed">
              Every pair at {settings.storeName} is selected for everyday comfort, breathable materials and strong grip so you can walk, run and stay active with confidence.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#F8F7FF]">
              <li className="border-b border-[#352A68] pb-2 flex items-baseline justify-between gap-4">
                <span>Available Sizes</span>
                <span className="font-mono text-xs sm:text-sm font-medium tabular-nums text-right">EU 29 – EU 45</span>
              </li>
              <li className="border-b border-[#352A68] pb-2 flex items-baseline justify-between gap-4">
                <span>Delivery Charges</span>
                <span className="font-mono text-xs sm:text-sm font-medium tabular-nums text-right">
                  {formatPKR(settings.deliveryCharge)} (Free above {formatPKR(settings.freeDeliveryThreshold)})
                </span>
              </li>
              <li className="pb-1 flex items-baseline justify-between gap-4">
                <span>Size Exchange</span>
                <span className="font-mono text-xs sm:text-sm font-medium tabular-nums text-right">
                  Within {settings.returnWindowDays} days
                </span>
              </li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/shop?category=Training')}
                className="h-11 px-6 bg-blue-purple text-white text-sm font-semibold rounded-sm transition-opacity hover:opacity-95 cursor-pointer"
              >
                Shop Training Shoes
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="h-11 px-6 border border-[#453880] bg-[#161133] hover:border-[#A855F7] text-[#F8F7FF] text-sm font-semibold rounded-sm transition-colors cursor-pointer"
              >
                AURA Shopping Assistant
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose AURA? */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-20">
        <div className="mb-8 max-w-xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
            Why Choose AURA?
          </h2>
          <p className="text-sm text-[#C8BFEF] mt-1">
            Simple shopping, comfortable shoes and reliable delivery across Pakistan.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {WHY_CHOOSE_AURA.map((item) => (
            <div
              key={item.title}
              className="p-5 bg-[#171135]/85 border border-[#352A68] rounded-sm flex items-start gap-3"
            >
              <span className="w-7 h-7 rounded-full bg-[#1C153E] text-[#C084FC] flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold text-[#F8F7FF]">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-[#C8BFEF] leading-relaxed">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sale Collection Highlights */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
              Best Deals & Training Shoes
            </h2>
            <p className="text-sm text-[#C8BFEF] mt-1">
              Shop our top discounted shoes and everyday workout pairs.
            </p>
          </div>
          <a
            href="/shop?tag=sale"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop?tag=sale');
            }}
            className="text-sm font-semibold text-[#C084FC] hover:underline whitespace-nowrap shrink-0"
          >
            View Sale Collection
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {Array.from(
            new Map([...saleSpotlight, ...featuredTraining].map((p) => [p.id, p])).values()
          )
            .slice(0, 3)
            .map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
        </div>
      </section>

      {/* 5. Customer Reviews */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-20">
        <div className="border-t border-[#352A68] pt-16">
          <div className="mb-10 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
              What Our Customers Say
            </h2>
            <p className="text-sm text-[#C8BFEF] mt-1">
              Real feedback from happy customers in Lahore, Karachi and Islamabad.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {INITIAL_REVIEWS.map((review) => (
              <blockquote
                key={review.id}
                className="flex flex-col justify-between pb-6 last:pb-0 border-b last:border-b-0 border-[#352A68] md:border-b-0 md:pb-0 md:border-r md:last:border-r-0 md:pr-8 md:last:pr-0"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-[#C084FC]" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-4 text-sm text-[#F8F7FF] leading-relaxed">
                    “{review.comment}”
                  </p>
                </div>
                <footer className="mt-5">
                  <p className="text-sm font-semibold text-[#F8F7FF]">{review.name}</p>
                  <p className="text-xs text-[#C8BFEF] mt-0.5">
                    {review.role} · {review.city} · {review.productName}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Contact & WhatsApp Support Band */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-20">
        <div className="bg-indigo-deep text-white rounded-sm p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-white/10">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-rainbow-light">
              Need help picking the right size?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-white/80 leading-relaxed">
              Message our team on WhatsApp or open the AURA Shopping Assistant for quick help in simple English or Roman Urdu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={buildWhatsAppUrl(
                whatsappNumber,
                `Assalam-o-Alaikum! I need help choosing a shoe size at ${settings.storeName}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-6 bg-rainbow-animated text-white text-sm font-semibold rounded-sm inline-flex items-center gap-2 transition-transform hover:scale-[1.02] whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="h-12 px-6 border border-white/25 hover:border-white text-white text-sm font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              Contact Us
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
