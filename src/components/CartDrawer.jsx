import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR } from '../lib/supabase';

export default function CartDrawer() {
  const { items, subtotal, cartOpen, setCartOpen, updateQty, removeFromCart } = useCart();
  const navigate = useNavigate();

  if (!cartOpen) return null;

  const handleCheckout = () => {
    setCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      className="fixed inset-0 z-50 flex justify-end bg-[#2D493B]/65 backdrop-blur-sm animate-fade-in"
      onClick={() => setCartOpen(false)}
    >
      <div
        className="w-full max-w-md h-full bg-[#F3EADB] text-[#2D493B] shadow-2xl flex flex-col justify-between border-l border-[#2D493B]/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#2D493B]/15 px-6 py-5 bg-[#2D493B] text-[#F3EADB]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#FF7F50]" />
            <h2 className="font-display font-extrabold text-lg">Your Shopping Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F3EADB]/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-12">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2D493B]/10 text-[#2D493B]">
                <ShoppingBag className="h-7 w-7" />
              </span>
              <div className="space-y-1.5 max-w-xs">
                <p className="font-display font-bold text-lg">Your cart is empty</p>
                <p className="text-sm text-[#2D493B]/75">
                  Explore sports gear, trophies, and sportswear to add items to your cart.
                </p>
              </div>
              <Link
                to="/shop"
                onClick={() => setCartOpen(false)}
                className="rounded-full bg-[#FF7F50] px-6 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#2D493B] transition-colors"
              >
                Browse Shop
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.variant_id}
                className="flex gap-3.5 rounded-2xl border border-[#2D493B]/15 p-3.5 bg-[#F3EADB]"
              >
                <div className="h-20 w-20 shrink-0 rounded-xl bg-[#2D493B]/10 overflow-hidden flex items-center justify-center">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  ) : (
                    <ShoppingBag className="h-6 w-6 text-[#2D493B]/40" />
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="font-display font-bold text-sm text-[#2D493B] hover:text-[#FF7F50] truncate"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variant_id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#2D493B]/50 hover:text-[#FF7F50]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs font-semibold text-[#2D493B]/70">
                    Size: {item.size_label}
                    {item.variant_name ? ` • ${item.variant_name}` : ''}
                    {item.height_value ? ` (${item.height_value} ${item.height_unit})` : ''}
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <span className="font-display font-extrabold text-sm text-[#2D493B]">
                      {formatINR(item.price * item.quantity)}
                    </span>

                    <div className="inline-flex items-center rounded-full border border-[#2D493B]/20">
                      <button
                        type="button"
                        onClick={() => updateQty(item.variant_id, -1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 hover:text-[#FF7F50]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.variant_id, 1)}
                        disabled={item.quantity >= item.stock}
                        aria-label="Increase quantity"
                        className="p-1.5 hover:text-[#FF7F50] disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#2D493B]/15 px-6 py-5 space-y-4 bg-[#F3EADB]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#2D493B]/80">Subtotal</span>
              <span className="font-display font-extrabold text-xl text-[#2D493B]">
                {formatINR(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#FF7F50] px-6 py-3.5 text-sm font-bold text-[#F3EADB] hover:bg-[#2D493B] transition-colors shadow-md"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
