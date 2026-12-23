import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  ShieldCheck,
  Shirt,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured, formatINR } from '../lib/supabase';

const ORDER_STEPS = ['paid', 'processing', 'shipped', 'delivered'];

export default function AccountPage() {
  const { user, profile, isOwner, loading, signIn, signUp, signOut } = useAuth();

  const [authMode, setAuthMode] = useState('signin');
  const [authForm, setAuthForm] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
  });
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState('orders');
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [jerseyEnquiries, setJerseyEnquiries] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [addrForm, setAddrForm] = useState({
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    district: 'Salem',
    state: 'Tamil Nadu',
    pincode: '',
  });
  const [addrBusy, setAddrBusy] = useState(false);

  const loadAccountData = async () => {
    if (!supabase || !user) return;
    setDataLoading(true);
    try {
      const [addrRes, ordRes, jerRes] = await Promise.all([
        supabase
          .from('customer_addresses')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('jersey_enquiries')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);
      setAddresses(addrRes.data || []);
      setOrders(ordRes.data || []);
      setJerseyEnquiries(jerRes.data || []);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadAccountData();
  }, [user]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthBusy(true);
    try {
      if (authMode === 'signin') {
        await signIn({ email: authForm.email, password: authForm.password });
      } else {
        await signUp({
          email: authForm.email,
          password: authForm.password,
          fullName: authForm.fullName,
          phone: authForm.phone,
        });
        setAuthNotice('Account created! Check your email if confirmation is enabled, or sign in.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setAddrBusy(true);
    try {
      const { error } = await supabase.from('customer_addresses').insert({
        user_id: user.id,
        ...addrForm,
        is_default: addresses.length === 0,
      });
      if (!error) {
        setAddrForm({
          full_name: '',
          phone: '',
          address_line1: '',
          address_line2: '',
          city: '',
          district: 'Salem',
          state: 'Tamil Nadu',
          pincode: '',
        });
        await loadAccountData();
      }
    } finally {
      setAddrBusy(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!supabase) return;
    await supabase.from('customer_addresses').delete().eq('id', id);
    await loadAccountData();
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-12">
        <div className="h-64 rounded-3xl bg-[#2D493B]/10 animate-pulse" />
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-10">
        <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-8 space-y-3 text-center">
          <h1 className="font-display font-bold text-2xl">Customer Accounts Require Supabase</h1>
          <p className="text-sm text-[#F3EADB]/80">
            Configure <code className="font-mono text-[#FF7F50]">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono text-[#FF7F50]">VITE_SUPABASE_ANON_KEY</code> in your{' '}
            <code className="font-mono">.env</code> file and run the SQL migration to enable authentication, addresses, and order history.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 pt-10">
        <div className="rounded-3xl border border-[#2D493B]/20 bg-[#F3EADB] p-7 sm:p-8 shadow-md space-y-6">
          <div className="text-center space-y-1">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2D493B] text-[#FF7F50] mb-2">
              <User className="h-6 w-6" />
            </span>
            <h1 className="font-display font-extrabold text-2xl text-[#2D493B]">
              {authMode === 'signin' ? 'Sign In to OG SPORTS' : 'Create Customer Account'}
            </h1>
            <p className="text-xs text-[#2D493B]/70">
              Manage delivery addresses, checkout faster, and track your orders.
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-full bg-[#2D493B]/10 p-1">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`rounded-full py-2 text-xs font-bold transition-colors ${
                authMode === 'signin' ? 'bg-[#2D493B] text-[#F3EADB]' : 'text-[#2D493B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`rounded-full py-2 text-xs font-bold transition-colors ${
                authMode === 'signup' ? 'bg-[#FF7F50] text-[#F3EADB]' : 'text-[#2D493B]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === 'signup' && (
              <>
                <input
                  required
                  placeholder="Full Name"
                  value={authForm.fullName}
                  onChange={(e) => setAuthForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
                />
                <input
                  required
                  type="tel"
                  placeholder="Phone Number"
                  value={authForm.phone}
                  onChange={(e) => setAuthForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
                />
              </>
            )}

            <input
              required
              type="email"
              placeholder="Email Address"
              value={authForm.email}
              onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Password (min 6 characters)"
              value={authForm.password}
              onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
            />

            {authError && <p className="text-xs font-bold text-[#FF7F50]">{authError}</p>}
            {authNotice && <p className="text-xs font-bold text-[#2D493B]">{authNotice}</p>}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-full bg-[#FF7F50] py-3.5 text-sm font-bold text-[#F3EADB] hover:bg-[#2D493B] transition-colors disabled:opacity-50"
            >
              {authBusy ? 'Please wait...' : authMode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6 space-y-6">
      {/* Account Header */}
      <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#FF7F50]">
            {isOwner ? 'Verified Store Owner' : 'Customer Account'}
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
            {profile?.full_name || user.email}
          </h1>
          <p className="text-xs sm:text-sm text-[#F3EADB]/75">{user.email}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          {isOwner && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-5 py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Owner Dashboard</span>
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-full border border-[#F3EADB]/30 px-5 py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { key: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
          { key: 'jerseys', label: `Jersey Enquiries (${jerseyEnquiries.length})`, icon: Shirt },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                tab === t.key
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

      {dataLoading ? (
        <div className="h-48 rounded-3xl bg-[#2D493B]/10 animate-pulse" />
      ) : tab === 'orders' ? (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#2D493B]/25 p-10 text-center space-y-3">
              <p className="font-display font-bold text-lg">No orders placed yet</p>
              <Link
                to="/shop"
                className="inline-block rounded-full bg-[#2D493B] px-6 py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#FF7F50]"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            orders.map((order) => {
              const currentStepIdx = ORDER_STEPS.indexOf(order.status);
              return (
                <div
                  key={order.id}
                  className="rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-5 sm:p-6 space-y-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2D493B]/10 pb-3">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#FF7F50]">
                        {order.order_number}
                      </span>
                      <p className="text-xs text-[#2D493B]/70">
                        {new Date(order.created_at).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#2D493B] px-3 py-1 text-[11px] font-bold uppercase text-[#F3EADB]">
                        {order.status.replace('_', ' ')}
                      </span>
                      <span className="font-display font-extrabold text-lg">
                        {formatINR(order.total_amount)}
                      </span>
                    </div>
                  </div>

                  {/* Order Status Tracking Bar */}
                  {order.status !== 'cancelled' && (
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {ORDER_STEPS.map((step, idx) => {
                        const completed = currentStepIdx >= idx;
                        return (
                          <div key={step} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full ${
                                completed ? 'bg-[#FF7F50]' : 'bg-[#2D493B]/15'
                              }`}
                            />
                            <p
                              className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                                completed ? 'text-[#2D493B]' : 'text-[#2D493B]/45'
                              }`}
                            >
                              {completed && <CheckCircle2 className="h-3 w-3 text-[#FF7F50]" />}
                              <span>{step}</span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-1.5 text-xs">
                    {(order.order_items || []).map((item) => (
                      <div key={item.id} className="flex justify-between font-medium">
                        <span>
                          {item.product_name} ({item.size_label}) × {item.quantity}
                        </span>
                        <span className="font-bold">{formatINR(item.line_total)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : tab === 'addresses' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-3">
            {addresses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#2D493B]/25 p-8 text-center text-sm">
                No saved addresses yet. Add one on the right.
              </div>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-2xl border border-[#2D493B]/15 p-4 flex items-start justify-between gap-3"
                >
                  <div className="text-sm space-y-0.5">
                    <p className="font-bold">{addr.full_name}</p>
                    <p className="text-xs text-[#2D493B]/80">{addr.address_line1}</p>
                    {addr.address_line2 && (
                      <p className="text-xs text-[#2D493B]/80">{addr.address_line2}</p>
                    )}
                    <p className="text-xs text-[#2D493B]/80">
                      {addr.city}, {addr.district}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="text-xs font-bold text-[#FF7F50]">Phone: {addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Delete address"
                    className="text-[#2D493B]/50 hover:text-[#FF7F50]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-6 rounded-3xl border border-[#2D493B]/15 p-6 space-y-3"
          >
            <h3 className="font-display font-bold text-lg">Add Delivery Address</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Recipient Name"
                value={addrForm.full_name}
                onChange={(e) => setAddrForm((f) => ({ ...f, full_name: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Phone Number"
                value={addrForm.phone}
                onChange={(e) => setAddrForm((f) => ({ ...f, phone: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
              />
            </div>
            <input
              required
              placeholder="House / Street / Main Road"
              value={addrForm.address_line1}
              onChange={(e) => setAddrForm((f) => ({ ...f, address_line1: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Landmark (Optional)"
              value={addrForm.address_line2}
              onChange={(e) => setAddrForm((f) => ({ ...f, address_line2: e.target.value }))}
              className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                required
                placeholder="City / Town"
                value={addrForm.city}
                onChange={(e) => setAddrForm((f) => ({ ...f, city: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="District"
                value={addrForm.district}
                onChange={(e) => setAddrForm((f) => ({ ...f, district: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm((f) => ({ ...f, state: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Pincode"
                value={addrForm.pincode}
                onChange={(e) => setAddrForm((f) => ({ ...f, pincode: e.target.value }))}
                className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={addrBusy}
              className="inline-flex items-center gap-2 rounded-full bg-[#2D493B] px-6 py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#FF7F50]"
            >
              <Plus className="h-4 w-4" />
              <span>{addrBusy ? 'Saving...' : 'Save Address'}</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-3">
          {jerseyEnquiries.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#2D493B]/25 p-10 text-center space-y-3">
              <p className="font-display font-bold text-lg">No custom jersey callback enquiries yet</p>
              <Link
                to="/customized-jerseys"
                className="inline-block rounded-full bg-[#FF7F50] px-6 py-2.5 text-xs font-bold text-[#F3EADB]"
              >
                Request a Call Back
              </Link>
            </div>
          ) : (
            jerseyEnquiries.map((jq) => (
              <div
                key={jq.id}
                className="rounded-2xl border border-[#2D493B]/15 p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-display font-bold text-base">
                    {jq.team_name} ({jq.quantity} Jerseys)
                  </p>
                  <p className="text-xs text-[#2D493B]/75">
                    Sizes: {jq.preferred_sizes} • Design: {jq.design_preferences}
                  </p>
                </div>
                <span className="rounded-full bg-[#2D493B] px-3 py-1 text-[11px] font-bold uppercase text-[#F3EADB]">
                  {jq.status.replace('_', ' ')}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
