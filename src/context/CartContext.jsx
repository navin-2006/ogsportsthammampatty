import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const LOCAL_CART_KEY = 'og_sports_guest_cart_v1';

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadCart = useCallback(async () => {
    if (!supabase || !user) {
      try {
        const raw = localStorage.getItem(LOCAL_CART_KEY);
        setItems(raw ? JSON.parse(raw) : []);
      } catch {
        setItems([]);
      }
      return;
    }

    setLoading(true);
    try {
      // Sync guest cart items on login if any exist
      const rawGuest = localStorage.getItem(LOCAL_CART_KEY);
      if (rawGuest) {
        const guestItems = JSON.parse(rawGuest);
        if (Array.isArray(guestItems) && guestItems.length > 0) {
          for (const g of guestItems) {
            await supabase.from('cart_items').upsert(
              {
                user_id: user.id,
                product_id: g.product_id,
                variant_id: g.variant_id,
                quantity: g.quantity,
              },
              { onConflict: 'user_id,variant_id' }
            );
          }
        }
        localStorage.removeItem(LOCAL_CART_KEY);
      }

      const { data, error } = await supabase
        .from('cart_items')
        .select(
          `
          id,
          product_id,
          variant_id,
          quantity,
          products (id, name, slug, images, is_trophy, is_active),
          product_variants (id, size_label, variant_name, height_value, height_unit, price, stock, image_url)
        `
        )
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        const normalized = data
          .filter((row) => row.products && row.product_variants && row.products.is_active)
          .map((row) => ({
            id: row.id,
            product_id: row.product_id,
            variant_id: row.variant_id,
            quantity: row.quantity,
            name: row.products.name,
            slug: row.products.slug,
            image:
              row.product_variants.image_url ||
              (Array.isArray(row.products.images) ? row.products.images[0] : ''),
            size_label: row.product_variants.size_label,
            variant_name: row.product_variants.variant_name,
            height_value: row.product_variants.height_value,
            height_unit: row.product_variants.height_unit,
            price: Number(row.product_variants.price),
            stock: Number(row.product_variants.stock),
          }));
        setItems(normalized);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const persistGuest = (nextItems) => {
    try {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(nextItems));
    } catch {
      // ignore storage quota errors
    }
  };

  const addToCart = async (product, variant, qty = 1) => {
    if (!variant || variant.stock <= 0) {
      throw new Error('Selected size is currently out of stock.');
    }

    const existing = items.find((i) => i.variant_id === variant.id);
    const desiredQty = Math.min(variant.stock, (existing?.quantity || 0) + qty);

    if (supabase && user) {
      const { error } = await supabase.from('cart_items').upsert(
        {
          user_id: user.id,
          product_id: product.id,
          variant_id: variant.id,
          quantity: desiredQty,
        },
        { onConflict: 'user_id,variant_id' }
      );
      if (error) throw error;
      await loadCart();
      return;
    }

    const entry = {
      id: variant.id,
      product_id: product.id,
      variant_id: variant.id,
      quantity: desiredQty,
      name: product.name,
      slug: product.slug,
      image: variant.image_url || (Array.isArray(product.images) ? product.images[0] : ''),
      size_label: variant.size_label,
      variant_name: variant.variant_name || '',
      height_value: variant.height_value,
      height_unit: variant.height_unit,
      price: Number(variant.price),
      stock: Number(variant.stock),
    };

    const nextItems = existing
      ? items.map((i) => (i.variant_id === variant.id ? entry : i))
      : [entry, ...items];
    setItems(nextItems);
    persistGuest(nextItems);
  };

  const updateQty = async (variantId, delta) => {
    const target = items.find((i) => i.variant_id === variantId);
    if (!target) return;

    const nextQty = target.quantity + delta;
    if (nextQty <= 0) {
      await removeFromCart(variantId);
      return;
    }
    const cappedQty = Math.min(target.stock, nextQty);

    if (supabase && user) {
      await supabase
        .from('cart_items')
        .update({ quantity: cappedQty })
        .eq('user_id', user.id)
        .eq('variant_id', variantId);
      await loadCart();
      return;
    }

    const nextItems = items.map((i) =>
      i.variant_id === variantId ? { ...i, quantity: cappedQty } : i
    );
    setItems(nextItems);
    persistGuest(nextItems);
  };

  const removeFromCart = async (variantId) => {
    if (supabase && user) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
        .eq('variant_id', variantId);
      await loadCart();
      return;
    }

    const nextItems = items.filter((i) => i.variant_id !== variantId);
    setItems(nextItems);
    persistGuest(nextItems);
  };

  const clearCart = async () => {
    if (supabase && user) {
      await supabase.from('cart_items').delete().eq('user_id', user.id);
    }
    localStorage.removeItem(LOCAL_CART_KEY);
    setItems([]);
  };

  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        subtotal,
        loading,
        cartOpen,
        setCartOpen,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        refreshCart: loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
