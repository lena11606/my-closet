-- Run this in the Supabase SQL Editor.
-- It makes wardrobe items private to the authenticated owner.

alter table public.clothing_items
  add column if not exists user_id uuid references auth.users(id);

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
