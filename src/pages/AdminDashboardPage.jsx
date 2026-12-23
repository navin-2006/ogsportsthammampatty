import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Shirt,
  Image as ImageIcon,
  Tag,
  MessageSquare,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Phone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured, formatINR, slugify } from '../lib/supabase';

const TABS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'products', label: 'Products & Sizes', icon: Package },
  { key: 'categories', label: 'Categories', icon: FolderTree },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'jerseys', label: 'Jersey Enquiries', icon: Shirt },
  { key: 'marketing', label: 'Banners, Offers & Support', icon: ImageIcon },
];

export default function AdminDashboardPage() {
  const { user, isOwner, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [jerseyEnquiries, setJerseyEnquiries] = useState([]);
  const [supportEnquiries, setSupportEnquiries] = useState([]);
  const [banners, setBanners] = useState([]);
  const [offers, setOffers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Product Form State
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    category_id: '',
    base_price: '',
    description: '',
    badge: 'none',
    is_trophy: false,
    trophy_unit: 'inches',
    is_active: true,
    images: [],
  });

  // Variant Form State
  const [variantTargetProduct, setVariantTargetProduct] = useState(null);
  const [variantForm, setVariantForm] = useState({
    size_label: '',
    variant_name: '',
    height_value: '',
    height_unit: 'inches',
    price: '',
    stock: '',
    image_url: '',
  });

  // Category Form State
  const [editingCatId, setEditingCatId] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    group_type: 'sports_games',
    description: '',
    is_enquiry_only: false,
    sort_order: 0,
  });

  // Banner & Offer Form State
  const [bannerForm, setBannerForm] = useState({
    title: 'PLAY YOUR GAME.\nOWN YOUR STYLE.',
    subtitle: 'Everything You Need for Every Game.',
    cta_text: 'Shop Now',
    cta_link: '/shop',
    image_url: '',
    sort_order: 0,
  });

  const [offerForm, setOfferForm] = useState({
    code: '',
    title: '',
    discount_type: 'percentage',
    discount_value: '',
    min_order_amount: '0',
  });

  const loadAllAdminData = async () => {
    if (!supabase || !isOwner) return;
    setBusy(true);
    try {
      const [catRes, prodRes, ordRes, jerRes, supRes, banRes, offRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order', { ascending: true }),
        supabase
          .from('products')
          .select('*, categories(name, slug), product_variants(*)')
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*, order_items(*)')
          .order('created_at', { ascending: false }),
        supabase.from('jersey_enquiries').select('*').order('created_at', { ascending: false }),
        supabase.from('customer_enquiries').select('*').order('created_at', { ascending: false }),
        supabase.from('homepage_banners').select('*').order('sort_order', { ascending: true }),
        supabase.from('offers').select('*').order('created_at', { ascending: false }),
      ]);

      setCategories(catRes.data || []);
      setProducts(prodRes.data || []);
      setOrders(ordRes.data || []);
      setJerseyEnquiries(jerRes.data || []);
      setSupportEnquiries(supRes.data || []);
      setBanners(banRes.data || []);
      setOffers(offRes.data || []);

      if (!productForm.category_id && catRes.data?.[0]?.id) {
        setProductForm((f) => ({ ...f, category_id: catRes.data[0].id }));
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (isOwner) loadAllAdminData();
  }, [isOwner]);

  const uploadImageToStorage = async (file, folder = 'products') => {
    if (!supabase || !file) return '';
    const ext = file.name.split('.').pop();
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('product-images').upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleProductImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback('');
    try {
      const url = await uploadImageToStorage(file, 'products');
      setProductForm((f) => ({ ...f, images: [...f.images, url] }));
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Image upload failed');
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      const payload = {
        name: productForm.name.trim(),
        slug: slugify(productForm.name) + (editingProductId ? '' : `-${Date.now().toString().slice(-4)}`),
        category_id: productForm.category_id,
        base_price: Number(productForm.base_price),
        description: productForm.description.trim(),
        badge: productForm.badge,
        is_trophy: Boolean(productForm.is_trophy),
        trophy_unit: productForm.trophy_unit,
        is_active: Boolean(productForm.is_active),
        images: productForm.images,
      };

      if (editingProductId) {
        const { slug: _ignoreSlug, ...updateFields } = payload;
        const { error } = await supabase
          .from('products')
          .update(updateFields)
          .eq('id', editingProductId);
        if (error) throw error;
        setFeedback('Product updated.');
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
        setFeedback('Product created.');
      }

      setEditingProductId(null);
      setProductForm({
        name: '',
        category_id: categories[0]?.id || '',
        base_price: '',
        description: '',
        badge: 'none',
        is_trophy: false,
        trophy_unit: 'inches',
        is_active: true,
        images: [],
      });
      await loadAllAdminData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (id) => {
    setFeedback('');
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) setFeedback(error.message);
    else await loadAllAdminData();
  };

  const handleAddVariant = async (e) => {
    e.preventDefault();
    if (!variantTargetProduct) return;
    setFeedback('');
    try {
      const { error } = await supabase.from('product_variants').insert({
        product_id: variantTargetProduct.id,
        size_label: variantForm.size_label.trim(),
        variant_name: variantForm.variant_name.trim(),
        height_value: variantTargetProduct.is_trophy && variantForm.height_value ? Number(variantForm.height_value) : null,
        height_unit: variantTargetProduct.is_trophy ? variantForm.height_unit : null,
        price: Number(variantForm.price),
        stock: Number(variantForm.stock),
        image_url: variantForm.image_url || null,
      });
      if (error) throw error;
      setVariantForm({
        size_label: '',
        variant_name: '',
        height_value: '',
        height_unit: variantTargetProduct.trophy_unit || 'inches',
        price: '',
        stock: '',
        image_url: '',
      });
      await loadAllAdminData();
      setFeedback('Size/variant saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to add variant');
    }
  };

  const handleUpdateVariantStock = async (variantId, nextStock) => {
    const val = Math.max(0, Number(nextStock));
    await supabase.from('product_variants').update({ stock: val }).eq('id', variantId);
    await loadAllAdminData();
  };

  const handleDeleteVariant = async (variantId) => {
    await supabase.from('product_variants').delete().eq('id', variantId);
    await loadAllAdminData();
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setFeedback('');
    const payload = {
      name: catForm.name.trim(),
      slug: slugify(catForm.name),
      group_type: catForm.group_type,
      description: catForm.description.trim(),
      is_enquiry_only: catForm.group_type === 'customized_jerseys' || catForm.is_enquiry_only,
      sort_order: Number(catForm.sort_order || 0),
    };
    const { error } = editingCatId
      ? await supabase.from('categories').update(payload).eq('id', editingCatId)
      : await supabase.from('categories').insert(payload);

    if (error) setFeedback(error.message);
    else {
      setEditingCatId(null);
      setCatForm({
        name: '',
        group_type: 'sports_games',
        description: '',
        is_enquiry_only: false,
        sort_order: 0,
      });
      await loadAllAdminData();
    }
  };

  const handleDeleteCategory = async (id) => {
    setFeedback('');
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) setFeedback(error.message);
    else await loadAllAdminData();
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    await loadAllAdminData();
  };

  const handleUpdateJerseyStatus = async (id, status) => {
    await supabase.from('jersey_enquiries').update({ status }).eq('id', id);
    await loadAllAdminData();
  };

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    setFeedback('');
    const { error } = await supabase.from('homepage_banners').insert({
      ...bannerForm,
      sort_order: Number(bannerForm.sort_order || 0),
      is_active: true,
    });
    if (error) setFeedback(error.message);
    else {
      setBannerForm({
        title: 'PLAY YOUR GAME.\nOWN YOUR STYLE.',
        subtitle: 'Everything You Need for Every Game.',
        cta_text: 'Shop Now',
        cta_link: '/shop',
        image_url: '',
        sort_order: 0,
      });
      await loadAllAdminData();
    }
  };

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    setFeedback('');
    const { error } = await supabase.from('offers').insert({
      code: offerForm.code.trim().toUpperCase(),
      title: offerForm.title.trim(),
      discount_type: offerForm.discount_type,
      discount_value: Number(offerForm.discount_value),
      min_order_amount: Number(offerForm.min_order_amount || 0),
      is_active: true,
    });
    if (error) setFeedback(error.message);
    else {
      setOfferForm({
        code: '',
        title: '',
        discount_type: 'percentage',
        discount_value: '',
        min_order_amount: '0',
      });
      await loadAllAdminData();
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-12">
        <div className="h-64 rounded-3xl bg-[#2D493B]/10 animate-pulse" />
      </div>
    );
  }

  if (!isSupabaseConfigured || !user || !isOwner) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-12 text-center">
        <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-8 space-y-4 shadow-xl">
          <ShieldAlert className="h-12 w-12 text-[#FF7F50] mx-auto" />
          <h1 className="font-display font-extrabold text-2xl">
            Owner Authorization Required
          </h1>
          <p className="text-sm text-[#F3EADB]/80">
            This dashboard is strictly restricted to the authorized OG SPORTS owner account via Supabase role verification and Row Level Security.
          </p>
          <Link
            to="/account"
            className="inline-block rounded-full bg-[#FF7F50] px-6 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B]"
          >
            Go to Account Sign In
          </Link>
        </div>
      </div>
    );
  }

  const paidOrders = orders.filter((o) => o.payment_status === 'verified');
  const totalRevenue = paidOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const refreshedTargetProduct = variantTargetProduct
    ? products.find((p) => p.id === variantTargetProduct.id) || variantTargetProduct
    : null;

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6 space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#FF7F50]">
            Owner Control Center
          </span>
          <h1 className="font-display font-extrabold text-3xl">OG SPORTS Admin</h1>
        </div>
        <button
          type="button"
          onClick={loadAllAdminData}
          className="self-start rounded-full border border-[#F3EADB]/30 px-5 py-2 text-xs font-bold hover:border-[#FF7F50] hover:text-[#FF7F50]"
        >
          {busy ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === t.key
                  ? 'bg-[#FF7F50] text-[#F3EADB]'
                  : 'border border-[#2D493B]/20 text-[#2D493B] hover:border-[#FF7F50]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-2xl border border-[#FF7F50] bg-[#FF7F50]/15 px-5 py-3 text-sm font-bold text-[#2D493B]">
          {feedback}
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Verified Sales', value: formatINR(totalRevenue) },
            { label: 'Total Orders', value: orders.length },
            { label: 'Published Products', value: products.length },
            {
              label: 'New Jersey Callbacks',
              value: jerseyEnquiries.filter((j) => j.status === 'new').length,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 shadow-sm space-y-1"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-[#2D493B]/65">
                {stat.label}
              </p>
              <p className="font-display font-extrabold text-3xl text-[#2D493B]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* PRODUCTS & VARIANTS TAB */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add/Edit Product Form */}
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 space-y-4"
          >
            <h2 className="font-display font-bold text-xl">
              {editingProductId ? 'Edit Product' : 'Add New Product'}
            </h2>

            <input
              required
              placeholder="Product Name"
              value={productForm.name}
              onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-2.5 text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                required
                value={productForm.category_id}
                onChange={(e) => setProductForm((f) => ({ ...f, category_id: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2.5 text-sm font-semibold"
              >
                {categories.map((c) => {
                  const count = products.filter((p) => p.category_id === c.id).length;
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name} ({count}/50)
                    </option>
                  );
                })}
              </select>

              <input
                required
                type="number"
                min="0"
                step="0.01"
                placeholder="Base Price (₹)"
                value={productForm.base_price}
                onChange={(e) => setProductForm((f) => ({ ...f, base_price: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-2.5 text-sm"
              />
            </div>

            <textarea
              rows="3"
              placeholder="Product description..."
              value={productForm.description}
              onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-2.5 text-sm"
            />

            <div className="grid grid-cols-2 gap-3 items-center">
              <select
                value={productForm.badge}
                onChange={(e) => setProductForm((f) => ({ ...f, badge: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2.5 text-sm font-semibold"
              >
                <option value="none">No Homepage Tag</option>
                <option value="trending">Trending Products</option>
                <option value="new_arrival">New Arrivals</option>
                <option value="best_seller">Best Sellers</option>
              </select>

              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={productForm.is_trophy}
                  onChange={(e) => setProductForm((f) => ({ ...f, is_trophy: e.target.checked }))}
                  className="accent-[#FF7F50]"
                />
                <span>Trophy / Cup (Height Sizes)</span>
              </label>
            </div>

            {productForm.is_trophy && (
              <select
                value={productForm.trophy_unit}
                onChange={(e) => setProductForm((f) => ({ ...f, trophy_unit: e.target.value }))}
                className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2.5 text-sm font-semibold"
              >
                <option value="inches">Height Unit: Inches</option>
                <option value="cm">Height Unit: Centimeters (cm)</option>
              </select>
            )}

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 rounded-full border border-[#2D493B]/25 px-4 py-2 text-xs font-bold cursor-pointer hover:border-[#FF7F50]">
                <Upload className="h-3.5 w-3.5 text-[#FF7F50]" />
                <span>Upload Product Image</span>
                <input type="file" accept="image/*" onChange={handleProductImageUpload} className="hidden" />
              </label>
              {productForm.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {productForm.images.map((url, idx) => (
                    <div key={url} className="relative h-14 w-14 rounded-lg overflow-hidden border">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm((f) => ({
                            ...f,
                            images: f.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute top-0 right-0 bg-[#2D493B] text-[#F3EADB] text-[10px] px-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-full bg-[#FF7F50] py-3 text-xs font-bold text-[#F3EADB] hover:bg-[#2D493B]"
              >
                {editingProductId ? 'Update Product' : 'Create Product'}
              </button>
              {editingProductId && (
                <button
                  type="button"
                  onClick={() => setEditingProductId(null)}
                  className="rounded-full border border-[#2D493B]/25 px-4 py-3 text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Product List + Per-Size/Cup Variant Manager */}
          <div className="lg:col-span-7 space-y-4">
            {refreshedTargetProduct && (
              <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg">
                    Sizes &amp; Stock: {refreshedTargetProduct.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setVariantTargetProduct(null)}
                    className="text-xs font-bold text-[#FF7F50]"
                  >
                    Close
                  </button>
                </div>

                {/* Existing Variants */}
                <div className="space-y-2">
                  {(refreshedTargetProduct.product_variants || []).map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F3EADB]/10 px-4 py-2.5 text-xs"
                    >
                      <div>
                        <strong>{v.size_label}</strong>
                        {v.variant_name ? ` (${v.variant_name})` : ''}
                        {v.height_value ? ` • ${v.height_value} ${v.height_unit}` : ''} —{' '}
                        <span className="text-[#FF7F50] font-bold">{formatINR(v.price)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Stock:</span>
                        <input
                          type="number"
                          min="0"
                          defaultValue={v.stock}
                          onBlur={(e) => handleUpdateVariantStock(v.id, e.target.value)}
                          className="w-16 rounded-lg bg-[#F3EADB] text-[#2D493B] px-2 py-1 text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteVariant(v.id)}
                          className="text-[#FF7F50] hover:text-[#F3EADB]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Size / Cup Size Form */}
                <form onSubmit={handleAddVariant} className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#F3EADB]/15">
                  <input
                    required
                    placeholder="Size (e.g. M, Custom, Cup A)"
                    value={variantForm.size_label}
                    onChange={(e) => setVariantForm((f) => ({ ...f, size_label: e.target.value }))}
                    className="rounded-xl bg-[#F3EADB] text-[#2D493B] px-3 py-2 text-xs font-semibold"
                  />
                  <input
                    placeholder="Color / Variant (optional)"
                    value={variantForm.variant_name}
                    onChange={(e) => setVariantForm((f) => ({ ...f, variant_name: e.target.value }))}
                    className="rounded-xl bg-[#F3EADB] text-[#2D493B] px-3 py-2 text-xs font-semibold"
                  />
                  {refreshedTargetProduct.is_trophy && (
                    <div className="flex gap-1">
                      <input
                        required
                        type="number"
                        step="0.1"
                        placeholder="Height"
                        value={variantForm.height_value}
                        onChange={(e) => setVariantForm((f) => ({ ...f, height_value: e.target.value }))}
                        className="w-full rounded-xl bg-[#F3EADB] text-[#2D493B] px-3 py-2 text-xs font-semibold"
                      />
                      <select
                        value={variantForm.height_unit}
                        onChange={(e) => setVariantForm((f) => ({ ...f, height_unit: e.target.value }))}
                        className="rounded-xl bg-[#F3EADB] text-[#2D493B] px-2 py-2 text-xs font-semibold"
                      >
                        <option value="inches">in</option>
                        <option value="cm">cm</option>
                      </select>
                    </div>
                  )}
                  <input
                    required
                    type="number"
                    min="0"
                    placeholder="Price (₹)"
                    value={variantForm.price}
                    onChange={(e) => setVariantForm((f) => ({ ...f, price: e.target.value }))}
                    className="rounded-xl bg-[#F3EADB] text-[#2D493B] px-3 py-2 text-xs font-semibold"
                  />
                  <input
                    required
                    type="number"
                    min="0"
                    placeholder="Stock Qty"
                    value={variantForm.stock}
                    onChange={(e) => setVariantForm((f) => ({ ...f, stock: e.target.value }))}
                    className="rounded-xl bg-[#F3EADB] text-[#2D493B] px-3 py-2 text-xs font-semibold"
                  />
                  <label className="rounded-xl bg-[#F3EADB]/15 px-3 py-2 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                    <Upload className="h-3.5 w-3.5 text-[#FF7F50]" />
                    <span>{variantForm.image_url ? 'Image Ready' : 'Cup/Size Img'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const url = await uploadImageToStorage(f, 'variants');
                          setVariantForm((prev) => ({ ...prev, image_url: url }));
                        }
                      }}
                    />
                  </label>
                  <button
                    type="submit"
                    className="col-span-2 sm:col-span-3 rounded-full bg-[#FF7F50] py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B]"
                  >
                    + Add Size / Variant
                  </button>
                </form>
              </div>
            )}

            <div className="space-y-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[#2D493B]/15 bg-[#F3EADB] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF7F50]">
                      {p.categories?.name} • {(p.product_variants || []).length} sizes
                    </span>
                    <h3 className="font-display font-bold text-base">{p.name}</h3>
                    <p className="text-xs font-bold text-[#2D493B]/75">
                      Base: {formatINR(p.base_price)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setVariantTargetProduct(p);
                        setVariantForm((f) => ({ ...f, height_unit: p.trophy_unit || 'inches' }));
                      }}
                      className="rounded-full bg-[#2D493B] px-3.5 py-1.5 text-xs font-bold text-[#F3EADB] hover:bg-[#FF7F50]"
                    >
                      Sizes &amp; Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProductId(p.id);
                        setProductForm({
                          name: p.name,
                          category_id: p.category_id,
                          base_price: p.base_price,
                          description: p.description,
                          badge: p.badge,
                          is_trophy: p.is_trophy,
                          trophy_unit: p.trophy_unit,
                          is_active: p.is_active,
                          images: p.images || [],
                        });
                      }}
                      className="p-2 rounded-full border border-[#2D493B]/20 hover:border-[#FF7F50]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="p-2 rounded-full border border-[#2D493B]/20 hover:border-[#FF7F50] text-[#FF7F50]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-4 rounded-3xl border border-[#2D493B]/15 p-6 space-y-3"
          >
            <h2 className="font-display font-bold text-xl">
              {editingCatId ? 'Edit Category' : 'Create Category'}
            </h2>
            <input
              required
              placeholder="Category Name"
              value={catForm.name}
              onChange={(e) => setCatForm((c) => ({ ...c, name: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-2.5 text-sm"
            />
            <select
              value={catForm.group_type}
              onChange={(e) => setCatForm((c) => ({ ...c, group_type: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2.5 text-sm font-semibold"
            >
              <option value="sports_games">A. Sports &amp; Games</option>
              <option value="sports_wear">B. Sports Wear</option>
              <option value="customized_jerseys">C. Customized Jerseys</option>
            </select>
            <textarea
              rows="2"
              placeholder="Description"
              value={catForm.description}
              onChange={(e) => setCatForm((c) => ({ ...c, description: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-full bg-[#FF7F50] py-3 text-xs font-bold text-[#F3EADB] hover:bg-[#2D493B]"
            >
              {editingCatId ? 'Update Category' : 'Save Category'}
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((cat) => {
              const prodCount = products.filter((p) => p.category_id === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-[#2D493B]/15 p-4 flex items-center justify-between"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#FF7F50]">
                      {cat.group_type.replace('_', ' ')} • {prodCount}/50 products
                    </span>
                    <h3 className="font-display font-bold text-base">{cat.name}</h3>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setCatForm({
                          name: cat.name,
                          group_type: cat.group_type,
                          description: cat.description,
                          is_enquiry_only: cat.is_enquiry_only,
                          sort_order: cat.sort_order,
                        });
                      }}
                      className="p-2 rounded-full border border-[#2D493B]/20"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="p-2 rounded-full border border-[#2D493B]/20 text-[#FF7F50]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#2D493B]/25 p-10 text-center text-sm">
              No customer orders yet.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[#2D493B]/15 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <p className="font-display font-bold">
                    {order.order_number} •{' '}
                    <span className="text-[#FF7F50]">{formatINR(order.total_amount)}</span>
                  </p>
                  <p className="text-xs text-[#2D493B]/75">
                    Payment: <strong>{order.payment_status}</strong> •{' '}
                    {order.shipping_address?.full_name} ({order.shipping_address?.phone})
                  </p>
                </div>
                <select
                  value={order.status}
                  onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                  className="rounded-full bg-[#2D493B] text-[#F3EADB] px-4 py-2 text-xs font-bold"
                >
                  <option value="pending_payment">Pending Payment</option>
                  <option value="paid">Paid</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {/* JERSEY ENQUIRIES TAB */}
      {activeTab === 'jerseys' && (
        <div className="space-y-3">
          {jerseyEnquiries.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#2D493B]/25 p-10 text-center text-sm">
              No customized jersey callback requests yet.
            </div>
          ) : (
            jerseyEnquiries.map((jq) => (
              <div
                key={jq.id}
                className="rounded-2xl border border-[#2D493B]/15 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <p className="font-display font-bold">
                    {jq.customer_name} — {jq.team_name} ({jq.quantity} pcs)
                  </p>
                  <p className="text-xs text-[#2D493B]/80">
                    Sizes: {jq.preferred_sizes} • Design: {jq.design_preferences}
                  </p>
                  {jq.message && <p className="text-xs italic text-[#2D493B]/70">"{jq.message}"</p>}
                </div>
                <div className="flex items-center gap-2.5">
                  <a
                    href={`tel:${jq.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FF7F50] px-4 py-2 text-xs font-bold text-[#F3EADB]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Call {jq.phone}</span>
                  </a>
                  <select
                    value={jq.status}
                    onChange={(e) => handleUpdateJerseyStatus(jq.id, e.target.value)}
                    className="rounded-full bg-[#2D493B] text-[#F3EADB] px-3.5 py-2 text-xs font-bold"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="in_production">In Production</option>
                    <option value="completed">Completed</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* BANNERS, OFFERS & SUPPORT TAB */}
      {activeTab === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Homepage Banners */}
          <div className="rounded-3xl border border-[#2D493B]/15 p-6 space-y-4">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-[#FF7F50]" />
              <span>Homepage Banners</span>
            </h2>
            <form onSubmit={handleSaveBanner} className="space-y-2.5">
              <textarea
                required
                rows="2"
                placeholder="Banner Headline (use newline for 2nd coral line)"
                value={bannerForm.title}
                onChange={(e) => setBannerForm((b) => ({ ...b, title: e.target.value }))}
                className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-xs font-semibold"
              />
              <input
                placeholder="Subtitle"
                value={bannerForm.subtitle}
                onChange={(e) => setBannerForm((b) => ({ ...b, subtitle: e.target.value }))}
                className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-xs"
              />
              <div className="flex gap-2 items-center">
                <input
                  required
                  placeholder="Image URL or upload"
                  value={bannerForm.image_url}
                  onChange={(e) => setBannerForm((b) => ({ ...b, image_url: e.target.value }))}
                  className="flex-1 rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-xs"
                />
                <label className="rounded-full bg-[#2D493B] px-3 py-2 text-xs font-bold text-[#F3EADB] cursor-pointer">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const url = await uploadImageToStorage(f, 'banners');
                        setBannerForm((b) => ({ ...b, image_url: url }));
                      }
                    }}
                  />
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-full bg-[#FF7F50] px-5 py-2 text-xs font-bold text-[#F3EADB]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Banner</span>
              </button>
            </form>
            <div className="space-y-2 pt-2">
              {banners.map((b) => (
                <div key={b.id} className="flex items-center justify-between text-xs border-t pt-2">
                  <span className="font-bold truncate">{b.title.replace('\n', ' ')}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('homepage_banners').delete().eq('id', b.id);
                      await loadAllAdminData();
                    }}
                    className="text-[#FF7F50]"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Offers & Discounts + Support Enquiries */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#2D493B]/15 p-6 space-y-4">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <Tag className="h-5 w-5 text-[#FF7F50]" />
                <span>Offers &amp; Discounts</span>
              </h2>
              <form onSubmit={handleSaveOffer} className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  placeholder="Code (e.g. OG10)"
                  value={offerForm.code}
                  onChange={(e) => setOfferForm((o) => ({ ...o, code: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-xs uppercase"
                />
                <input
                  required
                  placeholder="Title"
                  value={offerForm.title}
                  onChange={(e) => setOfferForm((o) => ({ ...o, title: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-xs"
                />
                <select
                  value={offerForm.discount_type}
                  onChange={(e) => setOfferForm((o) => ({ ...o, discount_type: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-xs font-semibold"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="Value"
                  value={offerForm.discount_value}
                  onChange={(e) => setOfferForm((o) => ({ ...o, discount_value: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="col-span-2 rounded-full bg-[#FF7F50] py-2 text-xs font-bold text-[#F3EADB]"
                >
                  Create Offer Code
                </button>
              </form>
              <div className="space-y-2">
                {offers.map((o) => (
                  <div key={o.id} className="flex items-center justify-between text-xs border-t pt-2">
                    <span>
                      <strong>{o.code}</strong> — {o.title}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('offers').delete().eq('id', o.id);
                        await loadAllAdminData();
                      }}
                      className="text-[#FF7F50]"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-[#2D493B]/15 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-[#FF7F50]" />
                <span>Support Enquiries ({supportEnquiries.length})</span>
              </h2>
              {supportEnquiries.map((se) => (
                <div key={se.id} className="text-xs border-t pt-2.5 flex justify-between gap-2">
                  <div>
                    <p className="font-bold">
                      {se.name} ({se.phone}) — {se.subject}
                    </p>
                    <p className="text-[#2D493B]/75">{se.message}</p>
                  </div>
                  <select
                    value={se.status}
                    onChange={async (e) => {
                      await supabase
                        .from('customer_enquiries')
                        .update({ status: e.target.value })
                        .eq('id', se.id);
                      await loadAllAdminData();
                    }}
                    className="h-8 rounded-full bg-[#2D493B] text-[#F3EADB] px-3 text-[11px] font-bold"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
