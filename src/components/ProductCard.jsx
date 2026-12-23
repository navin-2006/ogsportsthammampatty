import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Package } from 'lucide-react';
import { formatINR } from '../lib/supabase';

export default function ProductCard({ product }) {
  const variants = Array.isArray(product.product_variants) ? product.product_variants : [];
  const totalStock = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);

  const prices = variants
    .map((v) => Number(v.price))
    .filter((p) => Number.isFinite(p));
  const minPrice = prices.length > 0 ? Math.min(...prices) : Number(product.base_price);

  const primaryImage =
    (Array.isArray(product.images) && product.images[0]) ||
    variants.find((v) => v.image_url)?.image_url ||
    '';

  const badgeLabels = {
    trending: 'Trending',
    new_arrival: 'New Arrival',
    best_seller: 'Best Seller',
  };

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group flex flex-col justify-between rounded-2xl border border-[#2D493B]/15 bg-[#F3EADB] overflow-hidden shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#FF7F50] hover:shadow-md"
    >
      <div>
        <div className="relative aspect-[4/3] w-full bg-[#2D493B]/[0.06] overflow-hidden flex items-center justify-center">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-[#2D493B]/45">
              <Package className="h-10 w-10" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                No Image Uploaded
              </span>
            </div>
          )}

          {product.badge && product.badge !== 'none' && (
            <span className="absolute top-3 left-3 rounded-full bg-[#FF7F50] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F3EADB]">
              {badgeLabels[product.badge] || product.badge}
            </span>
          )}

          {variants.length > 0 && totalStock === 0 && (
            <span className="absolute top-3 right-3 rounded-full bg-[#2D493B] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F3EADB]">
              Out of Stock
            </span>
          )}
        </div>

        <div className="p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[#2D493B]/65">
            <span>{product.categories?.name || 'Sports Gear'}</span>
            {product.is_trophy && (
              <span className="text-[#FF7F50]">Cup Sizes ({product.trophy_unit})</span>
            )}
          </div>

          <h3 className="font-display font-bold text-base text-[#2D493B] group-hover:text-[#FF7F50] transition-colors line-clamp-1">
            {product.name}
          </h3>

          <p className="text-xs text-[#2D493B]/75 line-clamp-2 min-h-[2rem]">
            {product.description || 'Explore available sizes and specifications.'}
          </p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 border-t border-[#2D493B]/10 flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#2D493B]/60 block">
            {variants.length > 1 ? 'Starting from' : 'Price'}
          </span>
          <span className="font-display font-extrabold text-lg text-[#2D493B]">
            {formatINR(minPrice)}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-[#2D493B] px-3.5 py-2 text-xs font-bold text-[#F3EADB] transition-colors group-hover:bg-[#FF7F50]">
          <span>Select</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
