import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingCart,
  Zap,
  Check,
  Ruler,
  Package,
  Plus,
  Minus,
} from 'lucide-react';
import { supabase, isSupabaseConfigured, formatINR } from '../lib/supabase';
import { useCart } from '../context/CartContext';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, setCartOpen } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchProduct() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        setErrorMsg('Supabase is not configured yet.');
        return;
      }

      setLoading(true);
      setErrorMsg('');

      const { data, error } = await supabase
        .from('products')
        .select('*, categories(id, name, slug, group_type), product_variants(*)')
        .eq('slug', slug)
        .eq('is_active', true)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setErrorMsg(error.message);
      } else if (!data) {
        setErrorMsg('Product not found or currently unavailable.');
      } else {
        setProduct(data);
        const variants = data.product_variants || [];
        const firstInStock = variants.find((v) => v.stock > 0) || variants[0];
        if (firstInStock) setSelectedVariantId(firstInStock.id);
        const initialImg =
          firstInStock?.image_url ||
          (Array.isArray(data.images) && data.images[0]) ||
          '';
        setActiveImage(initialImg);
      }
      setLoading(false);
    }

    fetchProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  const variants = product?.product_variants || [];
  const selectedVariant = variants.find((v) => v.id === selectedVariantId) || variants[0];

  const handleSelectVariant = (v) => {
    setSelectedVariantId(v.id);
    setQty(1);
    setActionError('');
    if (v.image_url) {
      setActiveImage(v.image_url);
    } else if (product?.images?.[0]) {
      setActiveImage(product.images[0]);
    }
  };

  const handleAddToCart = async (openDrawer = true) => {
    setActionError('');
    if (!selectedVariant) {
      setActionError('Please select a size or variant.');
      return false;
    }
    try {
      await addToCart(product, selectedVariant, qty);
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1400);
      if (openDrawer) setCartOpen(true);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add item to cart');
      return false;
    }
  };

  const handleBuyNow = async () => {
    const ok = await handleAddToCart(false);
    if (ok) navigate('/checkout');
  };

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-8">
        <div className="h-[460px] rounded-3xl bg-[#2D493B]/[0.06] animate-pulse" />
      </div>
    );
  }

  if (errorMsg || !product) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-12 text-center space-y-4">
        <div className="rounded-3xl border border-[#2D493B]/20 bg-[#F3EADB] p-8 space-y-4">
          <h1 className="font-display font-bold text-2xl text-[#2D493B]">
            {errorMsg || 'Product Not Found'}
          </h1>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#2D493B] px-6 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#FF7F50] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Shop</span>
          </Link>
        </div>
      </div>
    );
  }

  const gallery = Array.from(
    new Set([
      ...(Array.isArray(product.images) ? product.images : []),
      ...variants.map((v) => v.image_url).filter(Boolean),
    ])
  );

  const currentPrice = selectedVariant ? selectedVariant.price : product.base_price;
  const currentStock = selectedVariant ? Number(selectedVariant.stock) : 0;

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6 space-y-6">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#2D493B] hover:text-[#FF7F50] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to {product.categories?.name || 'Shop'}</span>
      </Link>

      <div className="rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-sm">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square rounded-2xl bg-[#2D493B]/[0.05] overflow-hidden flex items-center justify-center border border-[#2D493B]/10">
            {activeImage ? (
              <img
                src={activeImage}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-[#2D493B]/45">
                <Package className="h-14 w-14" />
                <span className="text-xs font-bold uppercase tracking-wider">No Image</span>
              </div>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex flex-wrap gap-2.5">
              {gallery.map((imgUrl) => (
                <button
                  key={imgUrl}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`h-16 w-16 rounded-xl overflow-hidden border-2 transition-all ${
                    activeImage === imgUrl
                      ? 'border-[#FF7F50] scale-105'
                      : 'border-[#2D493B]/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Variants */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#2D493B] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F3EADB]">
                {product.categories?.name}
              </span>
              {product.is_trophy && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF7F50]/15 px-3 py-1 text-[11px] font-bold text-[#FF7F50]">
                  <Ruler className="h-3.5 w-3.5" />
                  <span>Trophy Cup Sizes ({product.trophy_unit})</span>
                </span>
              )}
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#2D493B]">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-4">
              <span className="font-display font-extrabold text-3xl text-[#FF7F50]">
                {formatINR(currentPrice)}
              </span>
              <span
                className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                  currentStock > 0
                    ? 'bg-[#2D493B]/10 text-[#2D493B]'
                    : 'bg-[#FF7F50]/20 text-[#2D493B]'
                }`}
              >
                {currentStock > 0 ? `In Stock (${currentStock} available)` : 'Out of Stock'}
              </span>
            </div>

            <p className="text-sm sm:text-base text-[#2D493B]/85 leading-relaxed">
              {product.description}
            </p>

            {/* Size / Trophy Height Selector */}
            <div className="space-y-2.5 pt-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B]/75">
                {product.is_trophy ? 'Select Cup Size & Height' : 'Select Size / Variant'}
              </label>

              {variants.length === 0 ? (
                <p className="text-xs font-semibold text-[#FF7F50]">
                  No sizes configured by the store owner yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((v) => {
                    const isSelected = selectedVariant?.id === v.id;
                    const outOfStock = Number(v.stock) <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectVariant(v)}
                        className={`rounded-xl border px-4 py-2.5 text-left transition-all ${
                          isSelected
                            ? 'border-[#FF7F50] bg-[#2D493B] text-[#F3EADB] shadow-sm'
                            : 'border-[#2D493B]/20 bg-[#F3EADB] text-[#2D493B] hover:border-[#FF7F50]'
                        } ${outOfStock ? 'opacity-55' : ''}`}
                      >
                        <div className="text-xs font-bold">
                          {v.size_label}
                          {v.variant_name ? ` • ${v.variant_name}` : ''}
                        </div>
                        <div className="text-[11px] opacity-80">
                          {v.height_value ? `${v.height_value} ${v.height_unit} • ` : ''}
                          {formatINR(v.price)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quantity */}
            {currentStock > 0 && (
              <div className="space-y-2 pt-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B]/75">
                  Quantity
                </label>
                <div className="inline-flex items-center rounded-full border border-[#2D493B]/25 bg-[#F3EADB]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-2.5 hover:text-[#FF7F50]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 text-sm font-bold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(currentStock, q + 1))}
                    className="p-2.5 hover:text-[#FF7F50]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {actionError && (
              <p className="text-xs font-bold text-[#FF7F50]">{actionError}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-[#2D493B]/15">
            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={() => handleAddToCart(true)}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#2D493B] px-6 py-4 text-sm font-bold text-[#F3EADB] hover:bg-[#FF7F50] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {addedFeedback ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
              <span>{addedFeedback ? 'Added to Cart' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={handleBuyNow}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#FF7F50] px-6 py-4 text-sm font-bold text-[#F3EADB] hover:bg-[#2D493B] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Zap className="h-4 w-4" />
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
