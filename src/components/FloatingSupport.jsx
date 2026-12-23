import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { STORE_INFO } from '../lib/supabase';

export default function FloatingSupport() {
  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
      <a
        href={STORE_INFO.phoneHref}
        aria-label="Call OG SPORTS"
        className="inline-flex items-center gap-2 rounded-full bg-[#2D493B] px-4 py-2.5 text-xs font-bold text-[#F3EADB] shadow-lg ring-2 ring-[#F3EADB] transition-transform duration-200 hover:scale-105 hover:bg-[#FF7F50]"
      >
        <Phone className="h-3.5 w-3.5 text-[#FF7F50]" />
        <span className="hidden sm:inline">Call {STORE_INFO.phoneDisplay}</span>
      </a>

      <a
        href={STORE_INFO.whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp with OG SPORTS"
        className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-4 py-3 text-xs font-bold text-[#F3EADB] shadow-xl ring-2 ring-[#F3EADB] transition-transform duration-200 hover:scale-105 hover:bg-[#2D493B]"
      >
        <MessageCircle className="h-4 w-4" />
        <span>WhatsApp Support</span>
      </a>
    </div>
  );
}
