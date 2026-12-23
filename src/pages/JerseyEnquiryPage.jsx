import React, { useState } from 'react';
import { PhoneCall, CheckCircle2, Palette, Users, Shirt } from 'lucide-react';
import { supabase, isSupabaseConfigured, STORE_INFO } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function JerseyEnquiryPage() {
  const { user, profile } = useAuth();

  const [form, setForm] = useState({
    customer_name: profile?.full_name || '',
    phone: profile?.phone || '',
    team_name: '',
    quantity: '',
    preferred_sizes: '',
    design_preferences: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg('Database is not connected yet. Configure Supabase in .env to save callback enquiries.');
      return;
    }

    const qtyNum = Number(form.quantity);
    if (!Number.isInteger(qtyNum) || qtyNum <= 0) {
      setErrorMsg('Please enter a valid jersey quantity.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('jersey_enquiries')
        .insert({
          user_id: user?.id || null,
          customer_name: form.customer_name.trim(),
          phone: form.phone.trim(),
          team_name: form.team_name.trim(),
          quantity: qtyNum,
          preferred_sizes: form.preferred_sizes.trim(),
          design_preferences: form.design_preferences.trim(),
          message: form.message.trim(),
          status: 'new',
        })
        .select('id')
        .single();

      if (error) throw error;
      setSubmittedId(data.id);
      setForm({
        customer_name: profile?.full_name || '',
        phone: profile?.phone || '',
        team_name: '',
        quantity: '',
        preferred_sizes: '',
        design_preferences: '',
        message: '',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit enquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xl">
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center space-y-4">
          <span className="inline-block w-fit rounded-full bg-[#FF7F50] px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest">
            Category C • Callback Ordering
          </span>
          <h1 className="font-display font-extrabold italic text-3xl sm:text-5xl leading-tight">
            OG JERSEYS — <span className="text-[#FF7F50]">Play in Style</span>
          </h1>
          <p className="text-sm sm:text-base text-[#F3EADB]/85 leading-relaxed">
            Custom cricket, football, volleyball, kabaddi, and corporate tournament jerseys tailored with your team name, colors, player names, and numbers.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {[
              { icon: Palette, label: 'Custom Colors & Print' },
              { icon: Users, label: 'Bulk & Team Orders' },
              { icon: Shirt, label: 'All Youth & Adult Sizes' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-[#F3EADB]/15 bg-[#F3EADB]/5 p-3 flex items-center gap-2.5 text-xs font-bold"
                >
                  <Icon className="h-4 w-4 text-[#FF7F50] shrink-0" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[280px]">
          <img
            src="/images/jerseys-promo.jpg"
            alt="OG Customized Sports Jerseys"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Request a Call Back Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 sm:p-8 shadow-sm">
          <div className="space-y-1.5 mb-6">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D493B]">
              Request a Call Back
            </h2>
            <p className="text-sm text-[#2D493B]/75">
              Customized jerseys are made to order. Submit your team requirements below and our owner will contact you after reviewing your request.
            </p>
          </div>

          {submittedId ? (
            <div className="rounded-2xl bg-[#2D493B] text-[#F3EADB] p-6 space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 text-[#FF7F50]" />
                <h3 className="font-display font-bold text-xl">
                  Callback Request Received!
                </h3>
              </div>
              <p className="text-sm text-[#F3EADB]/85">
                Reference ID: <code className="font-mono text-[#FF7F50]">{submittedId.slice(0, 8)}</code>. Our team at OG SPORTS will contact you shortly on your phone number to finalize jersey design, sizing, and pricing.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId('')}
                className="rounded-full bg-[#FF7F50] px-5 py-2.5 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
              >
                Submit Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B] mb-1.5">
                    Customer Name *
                  </label>
                  <input
                    required
                    name="customer_name"
                    value={form.customer_name}
                    onChange={handleChange}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium focus:border-[#FF7F50] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B] mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium focus:border-[#FF7F50] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B] mb-1.5">
                    Team / Club Name *
                  </label>
                  <input
                    required
                    name="team_name"
                    value={form.team_name}
                    onChange={handleChange}
                    placeholder="e.g. Salem Strikers"
                    className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium focus:border-[#FF7F50] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B] mb-1.5">
                    Jersey Quantity *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    name="quantity"
                    value={form.quantity}
                    onChange={handleChange}
                    placeholder="e.g. 15"
                    className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium focus:border-[#FF7F50] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B] mb-1.5">
                  Preferred Sizes *
                </label>
                <input
                  required
                  name="preferred_sizes"
                  value={form.preferred_sizes}
                  onChange={handleChange}
                  placeholder="e.g. S (3), M (6), L (4), XL (2)"
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium focus:border-[#FF7F50] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B] mb-1.5">
                  Design Preferences *
                </label>
                <input
                  required
                  name="design_preferences"
                  value={form.design_preferences}
                  onChange={handleChange}
                  placeholder="e.g. Forest green & coral sublimation, collar neck, back name & numbers"
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium focus:border-[#FF7F50] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#2D493B] mb-1.5">
                  Additional Message
                </label>
                <textarea
                  rows="3"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Share match date, fabric preference, or logo printing notes..."
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium focus:border-[#FF7F50] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-bold text-[#FF7F50]">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#FF7F50] px-8 py-4 text-sm font-bold text-[#F3EADB] hover:bg-[#2D493B] transition-colors disabled:opacity-50"
              >
                <PhoneCall className="h-4 w-4" />
                <span>{submitting ? 'Submitting Request...' : 'Request a Call Back'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Store Callback Process Box */}
        <div className="lg:col-span-5 rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 sm:p-8 space-y-5">
          <h3 className="font-display font-bold text-xl text-[#FF7F50]">
            How Custom Jersey Orders Work
          </h3>
          <ol className="space-y-4 text-sm text-[#F3EADB]/85">
            <li>
              <strong className="text-[#F3EADB]">1. Submit Your Callback Request:</strong> Tell us your team name, jersey count, preferred sizes, and color/print style.
            </li>
            <li>
              <strong className="text-[#F3EADB]">2. Store Owner Contacts You:</strong> After reviewing your enquiry, our team calls you to share mockup options, fabric choices, and exact team pricing.
            </li>
            <li>
              <strong className="text-[#F3EADB]">3. Tailored Production &amp; Pickup/Delivery:</strong> Your custom kit is printed and dispatched or ready for pickup at Thammampatti.
            </li>
          </ol>

          <div className="pt-4 border-t border-[#F3EADB]/15 text-xs text-[#F3EADB]/75 space-y-1">
            <p className="font-bold text-[#F3EADB]">Store Desk: {STORE_INFO.phoneDisplay}</p>
            <a
              href={STORE_INFO.mapDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block hover:text-[#FF7F50] transition-colors"
            >
              {STORE_INFO.address}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
