import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { STORE_INFO } from '../lib/supabase';
import StoreLocationCard from './StoreLocationCard';

export default function HeroSection({ banners = [] }) {
  const activeBanners = banners.length > 0
    ? banners
    : [
        {
          id: 'default-hero',
          title: 'PLAY YOUR GAME.\nOWN YOUR STYLE.',
          subtitle: 'Everything You Need for Every Game.',
          cta_text: 'Shop Now',
          cta_link: '/shop',
          image_url: '/images/hero-stadium.jpg',
        },
      ];

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  const currentBanner = activeBanners[activeIndex] || activeBanners[0];
  const lines = String(currentBanner.title || 'PLAY YOUR GAME.\nOWN YOUR STYLE.').split('\n');
  const topHeadline = lines[0] || 'PLAY YOUR GAME.';
  const bottomHeadline = lines[1] || 'OWN YOUR STYLE.';

  return (
    <section aria-label="OG SPORTS Hero" className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-2">
      <div className="relative rounded-3xl overflow-hidden bg-[#2D493B] shadow-xl grid grid-cols-1 lg:grid-cols-12 min-h-[540px] lg:min-h-[560px]">
        {/* RIGHT/FULL STADIUM PHOTO LAYER (sits behind the slanted cream left panel on desktop) */}
        <div className="relative lg:col-span-12 lg:absolute lg:inset-0 order-2 lg:order-none min-h-[420px] sm:min-h-[480px]">
          <img
            src={currentBanner.image_url || '/images/hero-stadium.jpg'}
            alt="OG SPORTS athletes in floodlit stadium with cricket, football, basketball, and badminton gear"
            className="absolute inset-0 h-full w-full object-cover object-[42%_20%] sm:object-[48%_20%] lg:object-[54%_18%] transition-opacity duration-700"
          />

          {/* Stadium atmospheric shading for crisp right-side headline legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#2D493B]/95 via-[#2D493B]/40 to-transparent"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 left-0 w-[44%] bg-gradient-to-r from-[#2D493B]/75 to-transparent"
          />

          {/* Diagonal Coral & Forest Accent Stripes on Bottom-Left of Stadium Edge */}
          <div
            aria-hidden="true"
            className="hidden lg:flex absolute bottom-0 left-[34%] z-10 gap-2 pointer-events-none"
          >
            <span className="h-10 w-3 -skew-x-[24deg] bg-[#FF7F50]" />
            <span className="h-10 w-3 -skew-x-[24deg] bg-[#2D493B] ring-1 ring-[#F3EADB]/30" />
            <span className="h-10 w-3 -skew-x-[24deg] bg-[#FF7F50]" />
          </div>

          {/* RIGHT SIDE HEADLINE & CTA */}
          <div className="relative z-10 h-full flex flex-col justify-center items-start lg:items-end px-6 py-12 sm:px-10 lg:pr-12 xl:pr-16">
            <div className="max-w-md lg:text-center space-y-4">
              <div className="space-y-1">
                <h1 className="font-display font-extrabold italic uppercase tracking-tight leading-[1.02] text-3xl sm:text-4xl xl:text-[46px]">
                  <span className="block text-[#F3EADB] drop-shadow-sm">{topHeadline}</span>
                  <span className="block text-[#FF7F50] mt-1 drop-shadow-sm">{bottomHeadline}</span>
                </h1>

                {/* Curved Coral Swoosh Underline matching reference */}
                <svg
                  viewBox="0 0 260 18"
                  className="w-56 sm:w-64 lg:mx-auto h-4 text-[#FF7F50]"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 13C78 3 175 2 256 10"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="text-base sm:text-lg font-medium italic text-[#F3EADB]/95">
                {currentBanner.subtitle || 'Everything You Need for Every Game.'}
              </p>

              <div className="pt-2">
                <Link
                  to={currentBanner.cta_link || '/shop'}
                  className="group inline-flex items-center gap-3 rounded-full bg-[#FF7F50] px-7 py-3.5 text-sm sm:text-base font-bold text-[#F3EADB] shadow-lg transition-all duration-300 hover:bg-[#F3EADB] hover:text-[#2D493B] hover:-translate-y-0.5"
                >
                  <span>{currentBanner.cta_text || 'Shop Now'}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Bottom-right Slider Indicator Dots */}
            <div className="mt-8 lg:mt-0 lg:absolute lg:bottom-5 lg:right-8 flex items-center gap-2">
              {(activeBanners.length > 1 ? activeBanners : [0, 1, 2]).map((dot, idx) => (
                <button
                  key={typeof dot === 'object' ? dot.id : idx}
                  type="button"
                  aria-label={`Hero slide ${idx + 1}`}
                  onClick={() => activeBanners.length > 1 && setActiveIndex(idx)}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? 'w-6 bg-[#FF7F50]'
                      : 'w-2.5 bg-[#F3EADB]/60 hover:bg-[#F3EADB]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* LEFT SLANTED CREAM INTRODUCTION PANEL */}
        <div className="relative z-20 lg:col-span-5 order-1 lg:order-none bg-[#F3EADB] hero-slant-left px-6 py-7 sm:px-9 sm:py-8 lg:pr-14 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.26em] text-[#2D493B]">
              WELCOME TO
            </p>

            <div>
              <h2 className="font-display font-extrabold italic text-4xl sm:text-[44px] leading-none tracking-tight">
                <span className="text-[#2D493B]">OG </span>
                <span className="text-[#FF7F50]">SPORTS</span>
              </h2>
              <svg
                viewBox="0 0 220 14"
                className="w-48 h-3 mt-1 text-[#FF7F50]"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 10C65 2 145 2 218 8"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#2D493B]/90 max-w-sm font-medium">
              Your one-stop destination for premium sports wear, gear and accessories. Play
              better, look greater!
            </p>

            <div className="pt-1">
              <Link
                to="/shop"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#FF7F50] px-6 py-2.5 text-sm font-bold text-[#F3EADB] shadow-sm transition-all duration-300 hover:bg-[#2D493B]"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Shop Address + Embedded Google Map + GET DIRECTIONS + Phone Pill */}
          <div className="space-y-3 max-w-xs sm:max-w-sm">
            <StoreLocationCard variant="compact" />

            <div>
              <a
                href={STORE_INFO.phoneHref}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#2D493B] px-5 py-2 text-sm font-bold italic tracking-wider text-[#F3EADB] shadow-sm transition-colors duration-200 hover:bg-[#FF7F50]"
              >
                <Phone className="h-4 w-4 text-[#F3EADB]" />
                <span>{STORE_INFO.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
