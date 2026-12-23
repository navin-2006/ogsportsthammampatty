import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Trophy,
  Shirt,
  Dumbbell,
  Phone,
  MessageCircle,
  Sparkles,
  Flame,
  Award,
  AlertCircle,
} from 'lucide-react';
import HeroSection from '../components/HeroSection';
import ServiceAndJerseyRow from '../components/ServiceAndJerseyRow';
import ProductCard from '../components/ProductCard';
import StoreLocationCard from '../components/StoreLocationCard';
import {
  supabase,
  isSupabaseConfigured,
  DEFAULT_CATEGORY_TILES,
  STORE_INFO,
} from '../lib/supabase';

function ProductSection({ title, icon: Icon, products, loading, viewAllTo }) {
  return (
    <section className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-10">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2D493B] text-[#FF7F50]">
            <Icon className="h-5 w-5" />
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D493B] tracking-tight">
            {title}
          </h2>
        </div>

        <Link
          to={viewAllTo}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#2D493B] hover:text-[#FF7F50] transition-colors"
        >
          <span>View All</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-72 rounded-2xl border border-[#2D493B]/10 bg-[#2D493B]/[0.05] animate-pulse"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2D493B]/25 bg-[#F3EADB] p-8 text-center space-y-2">
          <p className="font-display font-bold text-base text-[#2D493B]">
            No products listed in {title} yet
          </p>
          <p className="text-xs sm:text-sm text-[#2D493B]/70">
            Products added and tagged by the store owner in the Admin Dashboard will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORY_TILES);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;

    async function loadHomepageData() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg('');

      try {
        const [bannerRes, catRes, prodRes] = await Promise.all([
          supabase
            .from('homepage_banners')
            .select('*')
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
          supabase.from('categories').select('*').order('sort_order', { ascending: true }),
          supabase
            .from('products')
            .select('*, categories(name, slug, group_type), product_variants(*)')
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
        ]);

        if (!active) return;

        if (bannerRes.data && bannerRes.data.length > 0) {
          setBanners(bannerRes.data);
        }
        if (catRes.data && catRes.data.length > 0) {
          setCategories(catRes.data);
        }
        if (prodRes.error) {
          setErrorMsg(prodRes.error.message);
        } else {
          setProducts(prodRes.data || []);
        }
      } catch (err) {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Unable to load store data');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHomepageData();
    return () => {
      active = false;
    };
  }, []);

  const trending = products.filter((p) => p.badge === 'trending');
  const newArrivals = products.filter((p) => p.badge === 'new_arrival');
  const bestSellers = products.filter((p) => p.badge === 'best_seller');

  const sportsGamesCats = categories.filter((c) => c.group_type === 'sports_games');
  const sportsWearCats = categories.filter((c) => c.group_type === 'sports_wear');

  return (
    <div>
      {/* 1. Reference-Matched Split Hero */}
      <HeroSection banners={banners} />

      {/* 2. Reference-Matched Service Highlights + OG Jerseys Promo Row */}
      <ServiceAndJerseyRow />

      {/* Supabase Notice if .env not configured yet */}
      {!isSupabaseConfigured && (
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6">
          <div className="rounded-2xl border border-[#FF7F50] bg-[#2D493B] text-[#F3EADB] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-[#FF7F50] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <span className="font-bold text-[#FF7F50]">Backend Connection Needed:</span>{' '}
                Add your <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono">.env</code> to load live products, authentication, cart, orders, and Razorpay checkout.
              </div>
            </div>
            <Link
              to="/customized-jerseys"
              className="shrink-0 rounded-full bg-[#FF7F50] px-4 py-2 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
            >
              Jersey Enquiry
            </Link>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6">
          <div className="rounded-2xl border border-[#FF7F50] bg-[#FF7F50]/10 px-5 py-3 text-sm font-semibold text-[#2D493B]">
            Error loading catalog: {errorMsg}
          </div>
        </div>
      )}

      {/* 3. Shop by Category */}
      <section className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF7F50]">
              Collections
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D493B] tracking-tight mt-0.5">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2D493B] hover:text-[#FF7F50] transition-colors"
          >
            <span>Explore Full Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* A. Sports & Games */}
          <div className="lg:col-span-2 rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2D493B] text-[#FF7F50]">
                  <Dumbbell className="h-5 w-5" />
                </span>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF7F50]">
                    Category A
                  </span>
                  <h3 className="font-display font-extrabold text-xl text-[#2D493B]">
                    Sports &amp; Games
                  </h3>
                </div>
              </div>
              <Link
                to="/shop?group=sports_games"
                className="text-xs font-bold text-[#2D493B] hover:text-[#FF7F50]"
              >
                All Gear →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {sportsGamesCats.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/shop?category=${cat.slug}`}
                  className="group rounded-xl border border-[#2D493B]/15 bg-[#2D493B]/[0.03] px-3.5 py-3 flex items-center justify-between gap-2 transition-all hover:border-[#FF7F50] hover:bg-[#2D493B] hover:text-[#F3EADB]"
                >
                  <span className="text-xs sm:text-sm font-bold truncate">{cat.name}</span>
                  {cat.slug === 'trophies-cups' ? (
                    <Trophy className="h-4 w-4 text-[#FF7F50] shrink-0" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 text-[#FF7F50] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* B. Sports Wear + C. Customized Jerseys */}
          <div className="flex flex-col gap-5">
            <div className="flex-1 rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 shadow-sm flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2D493B] text-[#FF7F50]">
                  <Shirt className="h-5 w-5" />
                </span>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF7F50]">
                    Category B
                  </span>
                  <h3 className="font-display font-extrabold text-xl text-[#2D493B]">
                    Sports Wear
                  </h3>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#2D493B]/80">
                Sports T-Shirts, athletic shorts, track pants, and performance training apparel.
              </p>
              <Link
                to={`/shop?category=${sportsWearCats[0]?.slug || 'sports-wear'}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2D493B] px-5 py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#FF7F50] transition-colors"
              >
                <span>Shop Sports Wear</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex-1 rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 shadow-md flex flex-col justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF7F50]">
                  Category C • Custom Orders
                </span>
                <h3 className="font-display font-extrabold text-xl mt-0.5">
                  Customized Jerseys
                </h3>
                <p className="text-xs sm:text-sm text-[#F3EADB]/80 mt-1.5">
                  Team kits with custom names, numbers, and colors. Request a callback from our store.
                </p>
              </div>
              <Link
                to="/customized-jerseys"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF7F50] px-5 py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
              >
                <span>Request a Call Back</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Trending Products, New Arrivals, Best Sellers */}
      <ProductSection
        title="Trending Products"
        icon={Flame}
        products={trending}
        loading={loading}
        viewAllTo="/shop?badge=trending"
      />
      <ProductSection
        title="New Arrivals"
        icon={Sparkles}
        products={newArrivals}
        loading={loading}
        viewAllTo="/shop?badge=new_arrival"
      />
      <ProductSection
        title="Best Sellers"
        icon={Award}
        products={bestSellers}
        loading={loading}
        viewAllTo="/shop?badge=best_seller"
      />

      {/* 5. Customer Support Banner */}
      <section className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-12">
        <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-lg">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-block rounded-full bg-[#FF7F50] px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#F3EADB]">
              Customer Support
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl leading-tight">
              Need Gear Advice, Order Help, or Custom Team Kits?
            </h2>
            <p className="text-sm sm:text-base text-[#F3EADB]/80 max-w-2xl">
              Visit us at {STORE_INFO.address} or connect directly with our store team via WhatsApp, phone, or support form.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={STORE_INFO.phoneHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#F3EADB] px-6 py-3 text-sm font-bold text-[#2D493B] hover:bg-[#FF7F50] hover:text-[#F3EADB] transition-colors"
              >
                <Phone className="h-4 w-4" />
                <span>Call {STORE_INFO.phoneDisplay}</span>
              </a>
              <a
                href={STORE_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-6 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Now</span>
              </a>
              <Link
                to="/support#contact-form"
                className="inline-flex items-center gap-2 rounded-full border border-[#F3EADB]/35 px-6 py-3 text-sm font-bold text-[#F3EADB] hover:border-[#FF7F50] hover:text-[#FF7F50] transition-colors"
              >
                <span>Open Support Form</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <StoreLocationCard variant="full" dark />
          </div>
        </div>
      </section>
    </div>
  );
}
