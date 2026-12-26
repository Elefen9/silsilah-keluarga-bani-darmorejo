-- Jalankan seluruh SQL ini di Supabase SQL Editor.
-- Untuk data keluarga, gunakan email admin yang dipercaya dan aktifkan RLS.
create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'admin' check (role in ('superadmin','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_family_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.admins where user_id = auth.uid()) $$;

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  nickname text,
  life_status text not null default 'unknown' check (life_status in ('living','deceased','unknown')),
  birth_place text,
  birth_date date,
  death_date date,
  branch_id uuid references public.branches(id) on delete set null,
  father_id uuid references public.members(id) on delete set null,
  mother_id uuid references public.members(id) on delete set null,
  biography text,
  notes text,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (death_date is null or birth_date is null or death_date >= birth_date)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date,
  location text,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  caption text,
  image_url text not null,
  event_id uuid references public.events(id) on delete set null,
  member_id uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.event_attendees (
  event_id uuid references public.events(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  attendance_note text,
  primary key(event_id, member_id)
);

create table if not exists public.family_timeline (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date,
  description text,
  member_id uuid references public.members(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.branches enable row level security;
alter table public.members enable row level security;
alter table public.events enable row level security;
alter table public.gallery enable row level security;
alter table public.event_attendees enable row level security;
alter table public.family_timeline enable row level security;

-- Semua pengunjung boleh membaca arsip.
create policy "admins read admins" on public.admins for select using (public.is_family_admin());
create policy "public read branches" on public.branches for select using (true);
create policy "public read members" on public.members for select using (true);
create policy "public read events" on public.events for select using (true);
create policy "public read gallery" on public.gallery for select using (true);
create policy "public read attendees" on public.event_attendees for select using (true);
create policy "public read timeline" on public.family_timeline for select using (true);

-- Hanya akun yang tercatat di admins boleh menulis.
create policy "admins manage admins" on public.admins for all using (public.is_family_admin()) with check (public.is_family_admin());
create policy "admins manage branches" on public.branches for all using (public.is_family_admin()) with check (public.is_family_admin());
create policy "admins manage members" on public.members for all using (public.is_family_admin()) with check (public.is_family_admin());
create policy "admins manage events" on public.events for all using (public.is_family_admin()) with check (public.is_family_admin());
create policy "admins manage gallery" on public.gallery for all using (public.is_family_admin()) with check (public.is_family_admin());
create policy "admins manage attendees" on public.event_attendees for all using (public.is_family_admin()) with check (public.is_family_admin());
create policy "admins manage timeline" on public.family_timeline for all using (public.is_family_admin()) with check (public.is_family_admin());

-- Bucket foto publik agar pengunjung dapat melihat foto.
insert into storage.buckets (id, name, public) values ('family-photos','family-photos',true)
on conflict (id) do update set public = true;
create policy "public view family photos" on storage.objects for select using (bucket_id = 'family-photos');
create policy "admins upload family photos" on storage.objects for insert with check (bucket_id = 'family-photos' and public.is_family_admin());
create policy "admins update family photos" on storage.objects for update using (bucket_id = 'family-photos' and public.is_family_admin()) with check (bucket_id = 'family-photos' and public.is_family_admin());
create policy "admins delete family photos" on storage.objects for delete using (bucket_id = 'family-photos' and public.is_family_admin());

-- Setelah akun admin pertama dibuat melalui Authentication > Users,
-- masukkan UUID akun tersebut ke tabel admins:
-- insert into public.admins(user_id, display_name, role)
-- values ('UUID-AKUN-ADMIN', 'Admin Utama', 'superadmin');
