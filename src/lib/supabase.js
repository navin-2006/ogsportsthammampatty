import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseKey.includes('your-supabase-anon-key') &&
    !supabaseKey.includes('your_key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey)
  : null;

export const isReviewsSupabaseConfigured = isSupabaseConfigured;
export const reviewsSupabase = supabase;

export const STORE_INFO = {
  name: 'OG SPORTS',
  storeTitle: 'OG SPORTS HUB',
  tagline: 'PLAY • WEAR • WIN',
  addressLines: [
    'OG SPORTS HUB',
    '1st Floor, Attur - Musiri Road,',
    'Opposite Hotel Manikanda,',
    'Thammampatti, Tamil Nadu - 636113, India.',
  ],
  address:
    'OG SPORTS HUB, 1st Floor, Attur - Musiri Road, Opposite Hotel Manikanda, Thammampatti, Tamil Nadu - 636113, India.',
  phoneDisplay: '6381399295',
  phoneHref: 'tel:+916381399295',
  whatsappHref: `https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER || '916381399295'}?text=${encodeURIComponent(
    'Hello OG SPORTS, I would like to enquire about sports products.'
  )}`,
  mapEmbedUrl:
    'https://www.google.com/maps?q=OG+SPORTS+HUB,+1st+Floor,+Attur+-+Musiri+Road,+Opposite+Hotel+Manikanda,+Thammampatti,+Tamil+Nadu+636113&output=embed',
  mapDirectionsUrl:
    'https://www.google.com/maps/search/?api=1&query=OG+SPORTS+HUB%2C+1st+Floor%2C+Attur+-+Musiri+Road%2C+Opposite+Hotel+Manikanda%2C+Thammampatti%2C+Tamil+Nadu+636113',
};

export const CATEGORY_GROUPS = [
  {
    key: 'sports_games',
    title: 'A. Sports & Games',
    subtitle: 'Cricket, Badminton, Volleyball, Football, Basketball, Carrom, Indoor Games & Trophies',
  },
  {
    key: 'sports_wear',
    title: 'B. Sports Wear',
    subtitle: 'Sports T-Shirts, Shorts, Track Pants & Athletic Apparel',
  },
  {
    key: 'customized_jerseys',
    title: 'C. Customized Jerseys',
    subtitle: 'Team Kits & Custom Sublimation via Request a Call Back',
  },
];

export const DEFAULT_CATEGORY_TILES = [
  { name: 'Cricket', slug: 'cricket', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Badminton', slug: 'badminton', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Volleyball', slug: 'volleyball', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Football', slug: 'football', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Basketball', slug: 'basketball', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Carrom', slug: 'carrom', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Other Sports & Games', slug: 'other-sports-games', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Trophies & Cups', slug: 'trophies-cups', group_type: 'sports_games', is_enquiry_only: false },
  { name: 'Sports Wear', slug: 'sports-wear', group_type: 'sports_wear', is_enquiry_only: false },
  { name: 'Customized Jerseys', slug: 'customized-jerseys', group_type: 'customized_jerseys', is_enquiry_only: true },
];

export function formatINR(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return `₹${num.toLocaleString('en-IN')}`;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
