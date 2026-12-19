import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_PROJECT_ID =
  (import.meta.env.VITE_SUPABASE_PROJECT_ID as string | undefined)?.trim() || '';
export const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
export const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    SUPABASE_URL.startsWith('https://')
);

// Public browser client is strictly read-only when paired with the hardened RLS policies below.
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

export const SUPABASE_SQL_SETUP_SCRIPT = `-- =====================================================================
-- NEW HIGHWAY CHEF DHABA - HARDENED PRODUCTION SUPABASE SCHEMA & RLS
-- Paste into Supabase Dashboard -> SQL Editor -> Click 'Run'
-- =====================================================================

-- 1. Public gallery table (read-only for visitors; writes via server service_role only)
create table if not exists public.gallery (
  id text primary key,
  title text not null,
  category text not null check (category in (
    'Night View', 'Family Dining', 'Conference Hall',
    'Birthday Celebrations', 'Outdoor Dining', 'Events & Gatherings'
  )),
  image text not null,
  caption text,
  aspect text default 'wide',
  is_real_photo boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Public menu_items table (read-only for visitors; writes via server service_role only)
create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  category text not null,
  description text,
  price numeric not null check (price > 0 and price <= 50000),
  half_price numeric check (half_price is null or (half_price > 0 and half_price <= price)),
  is_veg boolean default true,
  is_signature boolean default false,
  image text,
  tag text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Private orders table (NO public read/write/update/delete — server service_role only)
create table if not exists public.orders (
  id text primary key,
  customer_name text,
  phone text,
  items jsonb not null,
  total_amount numeric not null check (total_amount >= 0),
  notes text,
  status text default 'received' check (status in ('received', 'confirmed', 'completed', 'cancelled')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Private contact enquiries table (NO public access — server service_role only)
create table if not exists public.contact_enquiries (
  id text primary key,
  name text not null,
  phone text,
  email text,
  enquiry_type text not null,
  message text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Enable Row Level Security (RLS) on every table
alter table public.gallery enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.contact_enquiries enable row level security;

-- 6. Remove any legacy permissive policies
drop policy if exists "Allow public insert gallery" on public.gallery;
drop policy if exists "Allow public update gallery" on public.gallery;
drop policy if exists "Allow public delete gallery" on public.gallery;
drop policy if exists "Allow public insert menu_items" on public.menu_items;
drop policy if exists "Allow public update menu_items" on public.menu_items;
drop policy if exists "Allow public delete menu_items" on public.menu_items;
drop policy if exists "Allow public read orders" on public.orders;
drop policy if exists "Allow public insert orders" on public.orders;
drop policy if exists "Allow public update orders" on public.orders;
drop policy if exists "Allow public delete orders" on public.orders;

-- 7. Least-privilege public read-only policies for catalog data
drop policy if exists "Allow public read gallery" on public.gallery;
create policy "Allow public read gallery" on public.gallery
  for select to anon, authenticated using (true);

drop policy if exists "Allow public read menu_items" on public.menu_items;
create policy "Allow public read menu_items" on public.menu_items
  for select to anon, authenticated using (true);

-- Note: orders and contact_enquiries intentionally have NO anon/public policies.
-- All inserts, updates, deletes, and admin reads go through the server API using
-- SUPABASE_SERVICE_ROLE_KEY (which stays strictly in server-side env vars).
`;
