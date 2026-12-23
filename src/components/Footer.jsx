import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, MapPin, MessageCircle, Navigation, Instagram, Facebook, Youtube } from 'lucide-react';
import { STORE_INFO } from '../lib/supabase';

export default function Footer() {
  return (
    <footer className="mt-12 bg-[#2D493B] text-[#F3EADB]">
      {/* Reference-matched Location Strip */}
      <div className="border-b border-[#F3EADB]/15">
        <div className="max-w-[1440px] mx-auto px-5 py-3.5 flex items-center justify-center gap-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-center">
          <span className="hidden md:block h-px w-20 bg-[#F3EADB]/35" />
          <span>
            OG SPORTS HUB <span className="text-[#FF7F50]">•</span> 1ST FLOOR, ATTUR - MUSIRI ROAD, OPPOSITE HOTEL MANIKANDA{' '}
            <span className="text-[#FF7F50]">•</span> THAMMAMPATTI, TAMIL NADU - 636113
          </span>
          <span className="hidden md:block h-px w-20 bg-[#F3EADB]/35" />
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <h3 className="font-display font-extrabold italic text-2xl tracking-tight">
            OG <span className="text-[#FF7F50]">SPORTS</span>
          </h3>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#F3EADB]/70">
            {STORE_INFO.tagline}
          </p>
          <p className="text-sm text-[#F3EADB]/80 leading-relaxed">
            Premium sports equipment, performance activewear, championship trophies, and custom team jerseys in Salem District.
          </p>
          <div className="flex items-center gap-2.5 pt-1">
            {[
              { icon: Instagram, label: 'Instagram', href: STORE_INFO.whatsappHref },
              { icon: Facebook, label: 'Facebook', href: STORE_INFO.whatsappHref },
              { icon: Youtube, label: 'YouTube', href: STORE_INFO.whatsappHref },
            ].map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F3EADB]/25 text-[#F3EADB] hover:border-[#FF7F50] hover:bg-[#FF7F50] transition-colors"
                >
                  <Icon className="h-4 w-4" />
                </a>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[#FF7F50]">
            Categories
          </h4>
          <ul className="space-y-2 text-sm text-[#F3EADB]/85">
            <li>
              <Link to="/shop?group=sports_games" className="hover:text-[#FF7F50] transition-colors">
                Sports &amp; Games Equipment
              </Link>
            </li>
            <li>
              <Link to="/shop?category=trophies-cups" className="hover:text-[#FF7F50] transition-colors">
                Trophies &amp; Cups
              </Link>
            </li>
            <li>
              <Link to="/shop?group=sports_wear" className="hover:text-[#FF7F50] transition-colors">
                Sports Wear &amp; Apparel
              </Link>
            </li>
            <li>
              <Link to="/customized-jerseys" className="hover:text-[#FF7F50] transition-colors">
                Customized Jerseys
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[#FF7F50]">
            Customer Care
          </h4>
          <ul className="space-y-2 text-sm text-[#F3EADB]/85">
            <li>
              <Link to="/account" className="hover:text-[#FF7F50] transition-colors">
                My Account &amp; Orders
              </Link>
            </li>
            <li>
              <Link to="/checkout" className="hover:text-[#FF7F50] transition-colors">
                Checkout &amp; Bag
              </Link>
            </li>
            <li>
              <Link to="/support" className="hover:text-[#FF7F50] transition-colors">
                Support &amp; Order Help
              </Link>
            </li>
            <li>
              <Link to="/customized-jerseys" className="hover:text-[#FF7F50] transition-colors">
                Request Jersey Callback
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[#FF7F50]">
            Visit &amp; Contact
          </h4>
          <div className="space-y-2.5 text-sm text-[#F3EADB]/85">
            <a
              href={STORE_INFO.mapDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 hover:text-[#FF7F50] transition-colors"
            >
              <MapPin className="h-4 w-4 text-[#FF7F50] shrink-0 mt-0.5" />
              <span className="space-y-0.5 text-xs sm:text-sm leading-snug">
                {STORE_INFO.addressLines.map((line, i) => (
                  <span key={line} className={i === 0 ? 'block font-bold text-[#F3EADB]' : 'block'}>
                    {line}
                  </span>
                ))}
              </span>
            </a>
            <a
              href={STORE_INFO.phoneHref}
              className="flex items-center gap-2 font-bold hover:text-[#FF7F50] transition-colors"
            >
              <Phone className="h-4 w-4 text-[#FF7F50]" />
              <span>{STORE_INFO.phoneDisplay}</span>
            </a>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={STORE_INFO.mapDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>GET DIRECTIONS</span>
              </a>
              <a
                href={STORE_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#F3EADB]/30 px-4 py-2 text-xs font-bold text-[#F3EADB] hover:border-[#FF7F50] hover:text-[#FF7F50] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#F3EADB]/10 px-5 py-4 text-center text-xs text-[#F3EADB]/60">
        © {new Date().getFullYear()} OG SPORTS. All rights reserved.
      </div>
    </footer>
  );
}
