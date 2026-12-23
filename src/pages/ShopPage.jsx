import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ArrowRight, PackageOpen } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import {
  supabase,
  isSupabaseConfigured,
  CATEGORY_GROUPS,
  DEFAULT_CATEGORY_TILES,
} from '../lib/supabase';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || 'all';
  const initialGroup = searchParams.get('group') || 'all';
  const initialBadge = searchParams.get('badge') || 'all';

  const [categories, setCategories] = useState(DEFAULT_CATEGORY_TILES);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState(initialQuery);
  const [selectedGroup, setSelectedGroup] = useState(initialGroup);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBadge, setSelectedBadge] = useState(initialBadge);
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedGroup(searchParams.get('group') || 'all');
    setSelectedBadge(searchParams.get('badge') || 'all');
  }, [searchParams]);

  useEffect(() => {
    let active = true;

    async function fetchCatalog() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg('');
      try {
        const [catRes, prodRes] = await Promise.all([
          supabase.from('categories').select('*').order('sort_order', { ascending: true }),
          supabase
            .from('products')
            .select('*, categories(id, name, slug, group_type, is_enquiry_only), product_variants(*)')
            .eq('is_active', true),
        ]);

        if (!active) return;
        if (catRes.data && catRes.data.length > 0) setCategories(catRes.data);
        if (prodRes.error) setErrorMsg(prodRes.error.message);
        else setProducts(prodRes.data || []);
      } catch (err) {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Failed to load catalog');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchCatalog();
    return () => {
      active = false;
    };
  }, []);

  const isJerseyCategorySelected =
    selectedGroup === 'customized_jerseys' || selectedCategory === 'customized-jerseys';

  const visibleCategories = useMemo(() => {
    if (selectedGroup === 'all') return categories;
    return categories.filter((c) => c.group_type === selectedGroup);
  }, [categories, selectedGroup]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedGroup !== 'all' && p.categories?.group_type !== selectedGroup) return false;
      if (selectedCategory !== 'all' && p.categories?.slug !== selectedCategory) return false;
      if (selectedBadge !== 'all' && p.badge !== selectedBadge) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.categories?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const getMinPrice = (p) => {
      const vars = p.product_variants || [];
      if (vars.length === 0) return Number(p.base_price || 0);
      return Math.min(...vars.map((v) => Number(v.price)));
    };

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return getMinPrice(a) - getMinPrice(b);
      if (sortBy === 'price_desc') return getMinPrice(b) - getMinPrice(a);
      return new Date(b.created_at) - new Date(a.created_at);
    });
  }, [products, selectedGroup, selectedCategory, selectedBadge, search, sortBy]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all' || !value) next.delete(key);
    else next.set(key, value);
    if (key === 'group') next.delete('category');
    setSearchParams(next);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6 space-y-6">
      {/* Page Header */}
      <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] px-6 py-8 sm:px-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF7F50]">
            OG SPORTS Catalog
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">
            Gear, Apparel &amp; Trophies
          </h1>
          <p className="text-sm text-[#F3EADB]/80 max-w-xl">
            Browse authentic sports equipment, activewear, and championship trophies. Looking for custom team jerseys? Use our callback enquiry system.
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="h-4 w-4 text-[#FF7F50] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                updateFilter('q', e.target.value);
              }}
              placeholder="Search products..."
              className="w-full rounded-full bg-[#F3EADB] text-[#2D493B] pl-10 pr-4 py-2.5 text-sm font-medium placeholder:text-[#2D493B]/50 focus:outline-none focus:ring-2 focus:ring-[#FF7F50]"
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EADB]/10 border border-[#F3EADB]/25 px-4 py-2">
            <SlidersHorizontal className="h-4 w-4 text-[#FF7F50]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="bg-transparent text-sm font-semibold text-[#F3EADB] focus:outline-none"
            >
              <option value="newest" className="text-[#2D493B]">Newest First</option>
              <option value="price_asc" className="text-[#2D493B]">Price: Low to High</option>
              <option value="price_desc" className="text-[#2D493B]">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Group Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => updateFilter('group', 'all')}
          className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
            selectedGroup === 'all'
              ? 'bg-[#2D493B] text-[#F3EADB]'
              : 'border border-[#2D493B]/20 text-[#2D493B] hover:border-[#FF7F50]'
          }`}
        >
          All Collections
        </button>
        {CATEGORY_GROUPS.map((grp) => (
          <button
            key={grp.key}
            type="button"
            onClick={() => updateFilter('group', grp.key)}
            className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
              selectedGroup === grp.key
                ? 'bg-[#FF7F50] text-[#F3EADB]'
                : 'border border-[#2D493B]/20 text-[#2D493B] hover:border-[#FF7F50]'
            }`}
          >
            {grp.title}
          </button>
        ))}
      </div>

      {/* Subcategory Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => updateFilter('category', 'all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
            selectedCategory === 'all'
              ? 'bg-[#FF7F50] text-[#F3EADB]'
              : 'bg-[#2D493B]/[0.06] text-[#2D493B] hover:bg-[#2D493B]/15'
          }`}
        >
          All Categories
        </button>
        {visibleCategories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => updateFilter('category', cat.slug)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              selectedCategory === cat.slug
                ? 'bg-[#FF7F50] text-[#F3EADB]'
                : 'bg-[#2D493B]/[0.06] text-[#2D493B] hover:bg-[#2D493B]/15'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Enquiry-only Customized Jerseys Callout */}
      {isJerseyCategorySelected ? (
        <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="rounded-full bg-[#FF7F50] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              Enquiry-Based Custom Ordering
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl">
              OG JERSEYS — Play in Style
            </h2>
            <p className="text-sm sm:text-base text-[#F3EADB]/85 leading-relaxed">
              Customized team jerseys are crafted to your team colors, sizes, names, and numbers. Rather than standard checkout, submit a Request a Call Back enquiry and our store team will call you directly.
            </p>
            <Link
              to="/customized-jerseys"
              className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-7 py-3.5 text-sm font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
            >
              <span>Request a Call Back</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#F3EADB]/20">
            <img
              src="/images/jerseys-promo.jpg"
              alt="Customized OG Jerseys"
              className="w-full h-64 object-cover"
            />
          </div>
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-[#FF7F50] bg-[#FF7F50]/10 p-6 text-sm font-semibold text-[#2D493B]">
          Unable to load products: {errorMsg}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-[#2D493B]/[0.06] animate-pulse"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#2D493B]/25 bg-[#F3EADB] p-12 text-center space-y-3">
          <PackageOpen className="h-12 w-12 text-[#FF7F50] mx-auto" />
          <h2 className="font-display font-bold text-xl text-[#2D493B]">
            No products found
          </h2>
          <p className="text-sm text-[#2D493B]/75 max-w-md mx-auto">
            {products.length === 0
              ? 'No products have been published to the store database yet. Store owners can add products, sizes, and images from the Admin Dashboard.'
              : 'Try adjusting your category filter or search keywords.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
