-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- The email below MUST match your Supabase login user exactly.

create table if not exists public.site_content (
  id int primary key default 1,
  data jsonb not null,
  updated_at timestamptz default now(),
  constraint single_row check (id = 1)
);

alter table public.site_content enable row level security;

drop policy if exists "Anyone can read" on public.site_content;
drop policy if exists "Owner can insert" on public.site_content;
drop policy if exists "Owner can update" on public.site_content;

create policy "Anyone can read" on public.site_content
  for select using (true);

create policy "Owner can insert" on public.site_content
  for insert to authenticated
  with check ((auth.jwt() ->> 'email') = 'jinjinjinn48@gmail.com');

create policy "Owner can update" on public.site_content
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'jinjinjinn48@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'jinjinjinn48@gmail.com');

-- Photo storage
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do nothing;

drop policy if exists "Public can view photos" on storage.objects;
drop policy if exists "Owner can upload photos" on storage.objects;
drop policy if exists "Owner can replace photos" on storage.objects;
drop policy if exists "Owner can delete photos" on storage.objects;

create policy "Public can view photos" on storage.objects
  for select using (bucket_id = 'portfolio');

create policy "Owner can upload photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and (auth.jwt() ->> 'email') = 'jinjinjinn48@gmail.com');

create policy "Owner can replace photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio' and (auth.jwt() ->> 'email') = 'jinjinjinn48@gmail.com');

create policy "Owner can delete photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and (auth.jwt() ->> 'email') = 'jinjinjinn48@gmail.com');
