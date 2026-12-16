-- Run this in the Supabase SQL Editor.
-- It makes wardrobe items private to the authenticated owner.

-- Create the inventory table if it has not been created yet.
create table if not exists public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  brand text not null,
  type text not null,
  size text not null,
  color text,
  link text,
  created_at timestamptz not null default now()
);

alter table public.clothing_items
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists brand text,
  add column if not exists type text,
  add column if not exists size text,
  add column if not exists color text,
  add column if not exists link text,
  add column if not exists created_at timestamptz default now();

alter table public.clothing_items enable row level security;

drop policy if exists "Users can view their own clothing items" on public.clothing_items;
create policy "Users can view their own clothing items"
  on public.clothing_items for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own clothing items" on public.clothing_items;
create policy "Users can insert their own clothing items"
  on public.clothing_items for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own clothing items" on public.clothing_items;
create policy "Users can update their own clothing items"
  on public.clothing_items for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own clothing items" on public.clothing_items;
create policy "Users can delete their own clothing items"
  on public.clothing_items for delete
  using ((select auth.uid()) = user_id);
