# OG SPORTS — Supabase & Razorpay Setup Guide

## 1. Environment Variables (`.env`)
Copy `.env.example` to `.env` in the project root and populate:
- `VITE_SUPABASE_URL` — Your Supabase Project URL
- `VITE_SUPABASE_ANON_KEY` — Your Supabase Project Anon Public Key
- `VITE_RAZORPAY_KEY_ID` — Your Razorpay Test Key ID (`rzp_test_...`)
- `VITE_WHATSAPP_NUMBER` — `916381399295`

## 2. Database Schema & RLS Policies
Run `supabase/migrations/001_initial_schema.sql` in the **Supabase SQL Editor** (or via `supabase db push`).
This creates:
- Tables: `profiles`, `categories`, `products`, `product_variants`, `customer_addresses`, `cart_items`, `offers`, `orders`, `order_items`, `jersey_enquiries`, `customer_enquiries`, `homepage_banners`
- Storage bucket: `product-images`
- Backend trigger enforcing **max 50 products per category** (`enforce_max_50_products_per_category`)
- Strict Row Level Security (`public.is_owner()`)

## 3. Promote Your Store Owner Account
1. Create your account normally on `/account` in the app.
2. In the **Supabase SQL Editor**, run:
   ```sql
   update public.profiles
   set role = 'owner'
   where email = 'your-owner-email@example.com';
   ```
3. Refresh the app — the **Admin** button will appear in the header and `/admin` will unlock.

## 4. Deploy Razorpay Edge Functions (Test Mode)
Set secrets on Supabase (never in frontend `.env`):
```bash
supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx RAZORPAY_KEY_SECRET=your_razorpay_test_secret
supabase functions deploy create-razorpay-order
supabase functions deploy verify-razorpay-payment
```
