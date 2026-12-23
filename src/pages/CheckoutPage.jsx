import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, MapPin, Tag, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { supabase, isSupabaseConfigured, formatINR } from '../lib/supabase';

export default function CheckoutPage() {
  const { user, profile } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [offerCode, setOfferCode] = useState('');
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [offerMessage, setOfferMessage] = useState('');

  const [addingAddress, setAddingAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    address_line1: '',
    city: '',
    district: 'Salem',
    state: 'Tamil Nadu',
    pincode: '',
  });

  const [paying, setPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const loadAddresses = async () => {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('customer_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false });
    const list = data || [];
    setAddresses(list);
    if (list.length > 0 && !selectedAddressId) {
      setSelectedAddressId(list[0].id);
    }
  };

  useEffect(() => {
    if (user) loadAddresses();
  }, [user]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('customer_addresses')
      .insert({ user_id: user.id, ...newAddr, is_default: addresses.length === 0 })
      .select()
      .single();
    if (!error && data) {
      setAddingAddress(false);
      await loadAddresses();
      setSelectedAddressId(data.id);
    }
  };

  const handleApplyOffer = async () => {
    setOfferMessage('');
    setAppliedOffer(null);
    if (!supabase || !offerCode.trim()) return;

    const code = offerCode.trim().toUpperCase();
    const { data, error } = await supabase
      .from('offers')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      setOfferMessage('Invalid or inactive offer code.');
      return;
    }
    if (subtotal < Number(data.min_order_amount || 0)) {
      setOfferMessage(`Minimum order of ${formatINR(data.min_order_amount)} required.`);
      return;
    }
    if (data.valid_until && new Date(data.valid_until) <= new Date()) {
      setOfferMessage('This offer code has expired.');
      return;
    }
    setAppliedOffer(data);
    setOfferMessage(`Applied: ${data.title}`);
  };

  const discountAmount = appliedOffer
    ? Math.min(
        subtotal,
        appliedOffer.discount_type === 'percentage'
          ? Math.round((subtotal * Number(appliedOffer.discount_value)) / 100)
          : Number(appliedOffer.discount_value)
      )
    : 0;

  const finalTotal = Math.max(1, subtotal - discountAmount);

  const handlePayWithRazorpay = async () => {
    setErrorMsg('');

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg('Supabase backend is not configured.');
      return;
    }
    if (!selectedAddressId) {
      setErrorMsg('Please select or add a delivery address.');
      return;
    }
    if (!window.Razorpay) {
      setErrorMsg('Razorpay checkout script failed to load. Please refresh the page.');
      return;
    }

    setPaying(true);
    try {
      const { data: orderPayload, error: createErr } = await supabase.functions.invoke(
        'create-razorpay-order',
        {
          body: {
            address_id: selectedAddressId,
            offer_code: appliedOffer?.code || null,
            items: items.map((i) => ({
              variant_id: i.variant_id,
              quantity: i.quantity,
            })),
          },
        }
      );

      if (createErr || !orderPayload?.razorpay_order_id) {
        throw new Error(
          orderPayload?.error ||
            createErr?.message ||
            'Could not initiate Razorpay payment order on the server.'
        );
      }

      const rzp = new window.Razorpay({
        key: orderPayload.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderPayload.amount,
        currency: orderPayload.currency || 'INR',
        name: 'OG SPORTS',
        description: `Order ${orderPayload.order_number}`,
        order_id: orderPayload.razorpay_order_id,
        prefill: {
          name: profile?.full_name || '',
          email: user?.email || '',
          contact: profile?.phone || '',
        },
        theme: {
          color: '#2D493B',
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
        handler: async (response) => {
          try {
            const { data: verifyData, error: verifyErr } = await supabase.functions.invoke(
              'verify-razorpay-payment',
              {
                body: {
                  order_id: orderPayload.order_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                },
              }
            );

            if (verifyErr || !verifyData?.verified) {
              throw new Error(verifyData?.error || 'Backend payment verification failed.');
            }

            await clearCart();
            setConfirmedOrder(verifyData);
          } catch (vErr) {
            setErrorMsg(vErr instanceof Error ? vErr.message : 'Payment verification failed');
          } finally {
            setPaying(false);
          }
        },
      });

      rzp.on('payment.failed', (resp) => {
        setPaying(false);
        setErrorMsg(resp?.error?.description || 'Payment failed in Razorpay.');
      });

      rzp.open();
    } catch (err) {
      setPaying(false);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start checkout');
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-12">
        <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-8 text-center space-y-4 shadow-xl">
          <CheckCircle2 className="h-14 w-14 text-[#FF7F50] mx-auto" />
          <h1 className="font-display font-extrabold text-3xl">Order Confirmed!</h1>
          <p className="text-sm text-[#F3EADB]/85">
            Your Razorpay payment was verified securely. Order Number:{' '}
            <strong className="text-[#FF7F50]">{confirmedOrder.order_number}</strong>
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/account"
              className="rounded-full bg-[#FF7F50] px-6 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B]"
            >
              Track Order
            </Link>
            <Link
              to="/shop"
              className="rounded-full border border-[#F3EADB]/30 px-6 py-3 text-sm font-bold"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-12 text-center">
        <div className="rounded-3xl border border-[#2D493B]/20 bg-[#F3EADB] p-8 space-y-4">
          <Lock className="h-10 w-10 text-[#FF7F50] mx-auto" />
          <h1 className="font-display font-extrabold text-2xl">Sign In Required for Checkout</h1>
          <p className="text-sm text-[#2D493B]/75">
            Please sign in or create a customer account to choose a delivery address and complete verified Razorpay payment.
          </p>
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="rounded-full bg-[#FF7F50] px-7 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#2D493B]"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-12 text-center">
        <div className="rounded-3xl border border-[#2D493B]/20 bg-[#F3EADB] p-8 space-y-4">
          <h1 className="font-display font-bold text-2xl">Your cart is empty</h1>
          <Link
            to="/shop"
            className="inline-block rounded-full bg-[#2D493B] px-6 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#FF7F50]"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6">
      <h1 className="font-display font-extrabold text-3xl text-[#2D493B] mb-6">
        Secure Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Delivery Address */}
        <div className="lg:col-span-7 rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#FF7F50]" />
              <span>Delivery Address</span>
            </h2>
            <button
              type="button"
              onClick={() => setAddingAddress((prev) => !prev)}
              className="text-xs font-bold text-[#FF7F50] hover:underline"
            >
              {addingAddress ? 'Cancel' : '+ Add New Address'}
            </button>
          </div>

          {addingAddress && (
            <form onSubmit={handleSaveAddress} className="rounded-2xl border border-[#2D493B]/20 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Full Name"
                  value={newAddr.full_name}
                  onChange={(e) => setNewAddr((a) => ({ ...a, full_name: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Phone"
                  value={newAddr.phone}
                  onChange={(e) => setNewAddr((a) => ({ ...a, phone: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-sm"
                />
              </div>
              <input
                required
                placeholder="Street Address"
                value={newAddr.address_line1}
                onChange={(e) => setNewAddr((a) => ({ ...a, address_line1: e.target.value }))}
                className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  required
                  placeholder="City"
                  value={newAddr.city}
                  onChange={(e) => setNewAddr((a) => ({ ...a, city: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="District"
                  value={newAddr.district}
                  onChange={(e) => setNewAddr((a) => ({ ...a, district: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="State"
                  value={newAddr.state}
                  onChange={(e) => setNewAddr((a) => ({ ...a, state: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Pincode"
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr((a) => ({ ...a, pincode: e.target.value }))}
                  className="rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#2D493B] px-5 py-2 text-xs font-bold text-[#F3EADB]"
              >
                Save &amp; Select Address
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-[#2D493B]/75">
              Please add a delivery address to proceed with Razorpay checkout.
            </p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${
                    selectedAddressId === addr.id
                      ? 'border-[#FF7F50] bg-[#2D493B]/[0.05]'
                      : 'border-[#2D493B]/15'
                  }`}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                    className="mt-1 accent-[#FF7F50]"
                  />
                  <div className="text-sm">
                    <p className="font-bold">
                      {addr.full_name} • {addr.phone}
                    </p>
                    <p className="text-xs text-[#2D493B]/80">
                      {addr.address_line1}, {addr.city}, {addr.district}, {addr.state} - {addr.pincode}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Order Summary & Razorpay */}
        <div className="lg:col-span-5 rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 space-y-5 shadow-lg">
          <h2 className="font-display font-bold text-xl">Order Summary</h2>

          <div className="space-y-2.5 text-sm border-b border-[#F3EADB]/15 pb-4">
            {items.map((item) => (
              <div key={item.variant_id} className="flex justify-between gap-2">
                <span className="text-[#F3EADB]/85">
                  {item.name} ({item.size_label}) × {item.quantity}
                </span>
                <span className="font-bold shrink-0">{formatINR(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          {/* Offer Code */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="h-4 w-4 text-[#FF7F50] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={offerCode}
                  onChange={(e) => setOfferCode(e.target.value)}
                  placeholder="Promo code"
                  className="w-full rounded-full bg-[#F3EADB]/10 border border-[#F3EADB]/25 pl-9 pr-4 py-2 text-xs font-bold uppercase text-[#F3EADB] placeholder:text-[#F3EADB]/50 focus:outline-none focus:border-[#FF7F50]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyOffer}
                className="rounded-full bg-[#F3EADB] px-4 py-2 text-xs font-bold text-[#2D493B] hover:bg-[#FF7F50] hover:text-[#F3EADB]"
              >
                Apply
              </button>
            </div>
            {offerMessage && <p className="text-xs font-semibold text-[#FF7F50]">{offerMessage}</p>}
          </div>

          <div className="space-y-2 text-sm pt-2 border-t border-[#F3EADB]/15">
            <div className="flex justify-between">
              <span className="text-[#F3EADB]/80">Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#FF7F50] font-bold">
                <span>Discount ({appliedOffer.code})</span>
                <span>-{formatINR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-display font-extrabold text-xl pt-2">
              <span>Total</span>
              <span className="text-[#FF7F50]">{formatINR(finalTotal)}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-[#FF7F50]/20 border border-[#FF7F50] p-3 text-xs font-semibold text-[#F3EADB]">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={paying}
            onClick={handlePayWithRazorpay}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#FF7F50] px-6 py-4 text-sm font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{paying ? 'Processing Razorpay...' : 'Pay Securely with Razorpay (Test Mode)'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
