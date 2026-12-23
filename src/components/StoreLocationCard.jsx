import React from 'react';
import { MapPin, Navigation, ExternalLink } from 'lucide-react';
import { STORE_INFO } from '../lib/supabase';

/**
 * Reusable responsive store address, interactive Google Map, and Get Directions block.
 * Supports `compact` (hero panel) and `full` (support/contact/homepage sections).
 */
export default function StoreLocationCard({ variant = 'full', dark = false }) {
  const isCompact = variant === 'compact';

  return (
    <div className={isCompact ? 'space-y-2.5' : 'space-y-4'}>
      {/* Clickable Complete Store Address */}
      <a
        href={STORE_INFO.mapDirectionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`group flex items-start gap-2.5 rounded-xl transition-colors ${
          isCompact
            ? 'text-xs font-semibold text-[#2D493B] hover:text-[#FF7F50]'
            : dark
            ? 'text-sm text-[#F3EADB]/90 hover:text-[#FF7F50]'
            : 'text-sm text-[#2D493B] hover:text-[#FF7F50]'
        }`}
        title="Open OG SPORTS HUB location in Google Maps"
      >
        <MapPin
          className={`shrink-0 mt-0.5 ${
            isCompact ? 'h-4 w-4' : 'h-4 w-4 text-[#FF7F50]'
          }`}
        />
        <span className="leading-snug">
          {isCompact ? (
            STORE_INFO.address
          ) : (
            <span className="block space-y-0.5">
              {STORE_INFO.addressLines.map((line, i) => (
                <span
                  key={line}
                  className={i === 0 ? 'block font-display font-bold' : 'block'}
                >
                  {line}
                </span>
              ))}
            </span>
          )}
        </span>
      </a>

      {/* Interactive Responsive Google Map + Click-to-Open Overlay */}
      <div
        className={`relative overflow-hidden rounded-2xl border shadow-sm ${
          dark ? 'border-[#F3EADB]/20 bg-[#2D493B]' : 'border-[#2D493B]/20 bg-[#2D493B]/5'
        }`}
      >
        <div className={isCompact ? 'h-24 sm:h-28 w-full' : 'aspect-[16/9] sm:h-60 sm:aspect-auto w-full'}>
          <iframe
            title="OG SPORTS HUB - 1st Floor, Attur - Musiri Road, Opposite Hotel Manikanda, Thammampatti"
            src={STORE_INFO.mapEmbedUrl}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>

        {/* Clickable Map Pin Bar */}
        <a
          href={STORE_INFO.mapDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open OG SPORTS HUB in Google Maps"
          className="flex items-center justify-between bg-[#2D493B] px-3.5 py-2 text-[11px] font-bold text-[#F3EADB] hover:bg-[#FF7F50] transition-colors"
        >
          <span className="truncate">OG SPORTS HUB • Open in Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 ml-2" />
        </a>
      </div>

      {/* Prominent GET DIRECTIONS Button */}
      <a
        href={STORE_INFO.mapDirectionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-full font-extrabold uppercase tracking-wider shadow-sm transition-all duration-200 ${
          isCompact
            ? 'px-4 py-1.5 text-[11px] bg-[#FF7F50] text-[#F3EADB] hover:bg-[#2D493B]'
            : dark
            ? 'w-full sm:w-auto px-6 py-3 text-xs bg-[#FF7F50] text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B]'
            : 'w-full sm:w-auto px-6 py-3 text-xs bg-[#2D493B] text-[#F3EADB] hover:bg-[#FF7F50]'
        }`}
      >
        <Navigation className="h-3.5 w-3.5" />
        <span>GET DIRECTIONS</span>
      </a>
    </div>
  );
}
