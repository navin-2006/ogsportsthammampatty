import React, { useState } from 'react';
import { Phone, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { supabase, isSupabaseConfigured, STORE_INFO } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import StoreLocationCard from '../components/StoreLocationCard';

export default function SupportPage() {
  const { user, profile } = useAuth();
  const [form, setForm] = useState({
    name: profile?.full_name || '',
    phone: profile?.phone || '',
    email: user?.email || '',
    order_number: '',
    subject: 'Product Enquiry',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg('Database is not configured yet. Please call or WhatsApp our store directly.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('customer_enquiries').insert({
        user_id: user?.id || null,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        order_number: form.order_number.trim(),
        subject: form.subject,
        message: form.message.trim(),
        status: 'open',
      });
      if (error) throw error;
      setSent(true);
      setForm({
        name: profile?.full_name || '',
        phone: profile?.phone || '',
        email: user?.email || '',
        order_number: '',
        subject: 'Product Enquiry',
        message: '',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send support message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6 space-y-8">
      {/* About OG SPORTS */}
      <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF7F50]">
            About &amp; Customer Support
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl">
            OG SPORTS — <span className="text-[#FF7F50]">PLAY • WEAR • WIN</span>
          </h1>
          <p className="text-sm sm:text-base text-[#F3EADB]/85 leading-relaxed">
            Located at {STORE_INFO.address}, OG SPORTS is dedicated to supplying athletes, schools, clubs, and everyday sports enthusiasts with reliable equipment, stylish sportswear, trophies, and custom team jerseys.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={STORE_INFO.phoneHref}
              className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-6 py-3 text-sm font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
            >
              <Phone className="h-4 w-4" />
              <span>Call Now • {STORE_INFO.phoneDisplay}</span>
            </a>
            <a
              href={STORE_INFO.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#F3EADB]/35 px-6 py-3 text-sm font-bold text-[#F3EADB] hover:border-[#FF7F50] hover:text-[#FF7F50] transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp Support</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <StoreLocationCard variant="full" dark />
        </div>
      </div>

      {/* Contact & Order Support Form */}
      <div
        id="contact-form"
        className="rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 sm:p-10 shadow-sm max-w-3xl mx-auto"
      >
        <div className="space-y-1.5 mb-6">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D493B]">
            Contact &amp; Order-Related Support
          </h2>
          <p className="text-sm text-[#2D493B]/75">
            Have a question about an order, product sizing, or trophy customization? Send us a message below.
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl bg-[#2D493B] text-[#F3EADB] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-6 w-6 text-[#FF7F50]" />
              <h3 className="font-display font-bold text-lg">Support Message Sent</h3>
            </div>
            <p className="text-sm text-[#F3EADB]/80">
              Our store support team has logged your enquiry and will reach out to you soon.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="rounded-full bg-[#FF7F50] px-5 py-2 text-xs font-bold text-[#F3EADB]"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                  Your Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                  Phone Number *
                </label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                  Order Number (If Order Support)
                </label>
                <input
                  value={form.order_number}
                  onChange={(e) => setForm((f) => ({ ...f, order_number: e.target.value }))}
                  placeholder="e.g. OG-123456-789"
                  className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                Topic *
              </label>
              <select
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm font-semibold focus:border-[#FF7F50] focus:outline-none"
              >
                <option>Product Enquiry</option>
                <option>Order Status / Tracking</option>
                <option>Size Exchange / Return</option>
                <option>Bulk Trophy / School Order</option>
                <option>Other Support</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                Message *
              </label>
              <textarea
                required
                rows="4"
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="How can we help you?"
                className="w-full rounded-xl border border-[#2D493B]/25 bg-[#F3EADB] px-4 py-3 text-sm focus:border-[#FF7F50] focus:outline-none"
              />
            </div>

            {errorMsg && <p className="text-xs font-bold text-[#FF7F50]">{errorMsg}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#2D493B] px-7 py-3.5 text-sm font-bold text-[#F3EADB] hover:bg-[#FF7F50] transition-colors disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Sending...' : 'Send Support Request'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
