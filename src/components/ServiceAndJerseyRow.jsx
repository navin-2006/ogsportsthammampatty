import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Shirt, Truck, Headphones, ArrowRight } from 'lucide-react';

const HIGHLIGHTS = [
  { icon: Trophy, label: 'Premium\nQuality' },
  { icon: Shirt, label: 'Trendy\nCollections' },
  { icon: Truck, label: 'Fast\nDelivery' },
  { icon: Headphones, label: 'Customer\nSupport' },
];

export default function ServiceAndJerseyRow() {
  return (
    <section
      aria-label="Store Highlights and Custom Jerseys"
      className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-4"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Service Highlights Card (Cream) */}
        <div className="lg:col-span-7 rounded-2xl bg-[#F3EADB] border border-[#2D493B]/15 shadow-sm px-4 py-5 sm:px-6 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#2D493B]/15">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex flex-col items-center justify-center text-center px-3 py-3 sm:py-1 gap-2.5 group"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2D493B]/[0.07] text-[#2D493B] transition-colors duration-200 group-hover:bg-[#FF7F50] group-hover:text-[#F3EADB]">
                  <Icon className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <p className="text-xs sm:text-sm font-bold text-[#2D493B] whitespace-pre-line leading-snug">
                  {item.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Right: OG JERSEYS Promotion Card (Forest Green + Coral + Jersey Visual) */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-[#2D493B] text-[#F3EADB] shadow-md flex items-center justify-between min-h-[152px]">
          {/* Angled Cream/Coral Accent Bars */}
          <div
            aria-hidden="true"
            className="absolute left-0 inset-y-0 flex items-stretch pointer-events-none"
          >
            <span className="w-2.5 bg-[#FF7F50]" />
            <span className="w-1.5 bg-[#F3EADB]" />
          </div>

          <div className="relative z-10 pl-7 pr-3 py-5 space-y-2.5 max-w-[58%]">
            <div>
              <h3 className="font-display font-extrabold italic uppercase text-xl sm:text-2xl leading-none tracking-tight text-[#F3EADB]">
                OG JERSEYS
              </h3>
              <p className="font-display italic font-bold text-xl sm:text-2xl text-[#FF7F50] leading-tight mt-0.5">
                Play in Style
              </p>
            </div>

            <Link
              to="/customized-jerseys"
              className="group inline-flex items-center gap-2 rounded-full border border-[#F3EADB]/35 bg-[#2D493B]/80 px-4 py-1.5 text-xs font-bold text-[#F3EADB] transition-all duration-200 hover:bg-[#FF7F50] hover:border-[#FF7F50]"
            >
              <span>Explore Collection</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="relative h-full w-[48%] self-stretch">
            <img
              src="/images/jerseys-promo.jpg"
              alt="OG Customized Sports Jerseys in Forest Green, Cream, and Coral"
              className="h-full w-full object-cover object-right"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#2D493B] via-[#2D493B]/20 to-transparent"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
