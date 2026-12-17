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
  image_url text,
  image_path text,
  created_at timestamptz not null default now(),
  category text,
  subcategory text,
  image_zoom double precision not null default 1,
  image_position_x double precision not null default 50,
  image_position_y double precision not null default 50
);

alter table public.clothing_items
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists brand text,
  add column if not exists type text,
  add column if not exists size text,
  add column if not exists color text,
  add column if not exists link text,
  add column if not exists image_url text,
  add column if not exists image_path text,
  add column if not exists created_at timestamptz default now(),
  add column if not exists category text,
  add column if not exists subcategory text,
  add column if not exists image_zoom double precision not null default 1,
  add column if not exists image_position_x double precision not null default 50,
  add column if not exists image_position_y double precision not null default 50;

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

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wardrobe-images',
  'wardrobe-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can view wardrobe images" on storage.objects;
create policy "Users can view wardrobe images"
  on storage.objects for select
  using (bucket_id = 'wardrobe-images');

drop policy if exists "Users can upload wardrobe images" on storage.objects;
create policy "Users can upload wardrobe images"
  on storage.objects for insert
  with check (
    bucket_id = 'wardrobe-images'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can replace wardrobe images" on storage.objects;
create policy "Users can replace wardrobe images"
  on storage.objects for update
  using (
    bucket_id = 'wardrobe-images'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'wardrobe-images'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can delete wardrobe images" on storage.objects;
create policy "Users can delete wardrobe images"
  on storage.objects for delete
  using (
    bucket_id = 'wardrobe-images'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

-- Reusable AI cutouts linked to inventory items.
create table if not exists public.garment_cutouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  item_id uuid references public.clothing_items(id) on delete cascade,
  source_image_url text,
  cutout_url text not null,
  cutout_path text not null,
  description text,
  provider text,
  created_at timestamptz not null default now()
);

alter table public.garment_cutouts
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists item_id uuid references public.clothing_items(id) on delete cascade,
  add column if not exists source_image_url text,
  add column if not exists cutout_url text,
  add column if not exists cutout_path text,
  add column if not exists description text,
  add column if not exists provider text,
  add column if not exists created_at timestamptz default now();

create index if not exists garment_cutouts_item_id_idx on public.garment_cutouts(item_id);
create index if not exists garment_cutouts_user_id_idx on public.garment_cutouts(user_id);
alter table public.garment_cutouts enable row level security;

drop policy if exists "Users can view their own garment cutouts" on public.garment_cutouts;
create policy "Users can view their own garment cutouts"
  on public.garment_cutouts for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own garment cutouts" on public.garment_cutouts;
create policy "Users can insert their own garment cutouts"
  on public.garment_cutouts for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own garment cutouts" on public.garment_cutouts;
create policy "Users can update their own garment cutouts"
  on public.garment_cutouts for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own garment cutouts" on public.garment_cutouts;
create policy "Users can delete their own garment cutouts"
  on public.garment_cutouts for delete
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'garment-cutouts',
  'garment-cutouts',
  true,
  10485760,
  array['image/png']
)
 on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can view garment cutouts" on storage.objects;
create policy "Users can view garment cutouts"
  on storage.objects for select
  using (bucket_id = 'garment-cutouts');

drop policy if exists "Users can upload garment cutouts" on storage.objects;
create policy "Users can upload garment cutouts"
  on storage.objects for insert
  with check (
    bucket_id = 'garment-cutouts'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can delete garment cutouts" on storage.objects;
create policy "Users can delete garment cutouts"
  on storage.objects for delete
  using (
    bucket_id = 'garment-cutouts'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );
