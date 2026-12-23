-- OG SPORTS HUB: Public Customer Reviews Table & RLS Policies
-- Run this in Supabase Dashboard -> SQL Editor -> New Query

create extension if not exists pgcrypto;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(trim(customer_name)) between 2 and 80),
  rating integer not null check (rating >= 1 and rating <= 5),
  review_text text not null check (char_length(trim(review_text)) between 5 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_created_at_desc
  on public.reviews (created_at desc);

alter table public.reviews enable row level security;

-- Allow anyone (including unauthenticated visitors) to view all reviews
drop policy if exists "Public read access for reviews" on public.reviews;
create policy "Public read access for reviews"
  on public.reviews
  for select
  to anon, authenticated
  using (true);

-- Allow anyone (including unauthenticated visitors) to submit valid reviews
drop policy if exists "Public insert access for reviews" on public.reviews;
create policy "Public insert access for reviews"
  on public.reviews
  for insert
  to anon, authenticated
  with check (
    char_length(trim(customer_name)) between 2 and 80
    and rating >= 1
    and rating <= 5
    and char_length(trim(review_text)) between 5 and 1000
  );
