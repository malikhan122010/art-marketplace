-- =============================================================================
-- Stage 7a · Catalogue tables, accounts basics and security rules (RLS)
-- BLUEPRINT §7–8, decisions D28–D31.
--
-- Plain-language guide:
--   * Each "create table" is a spreadsheet tab.
--   * "enable row level security" switches the lock ON for a table: nobody can
--     read or change a row unless a "policy" below allows it.
--   * Money is whole rupees (integer). Commission rate lives in platform_settings.
-- Shopping tables (carts, orders, commission ledger) arrive in Stage 10.
-- =============================================================================

-- ---------- Shared helpers ---------------------------------------------------

create type public.app_role as enum ('customer', 'artist', 'admin');
create type public.verification_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.artwork_status as enum ('draft', 'pending_review', 'published', 'rejected', 'sold', 'archived');
create type public.artwork_kind as enum ('original', 'print', 'handmade');
create type public.mat_tone as enum ('ivory', 'stone', 'charcoal');
create type public.image_kind as enum ('main', 'detail', 'process', 'in_room');

-- keeps updated_at current on every change
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Accounts ---------------------------------------------------------

-- One row per signed-up person (created automatically, see trigger below).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  phone_verified boolean not null default false,  -- set only by the server after an SMS check (D28)
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Is the person asking an admin? Used by the rules below.
-- "security definer" lets it look at profiles without tripping the profiles rules.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- New sign-up → create their profile (name and phone from the sign-up form).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Catalogue --------------------------------------------------------

-- Artist shops. user_id is empty for sample artists (they have no login).
create table public.artist_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  city text not null,
  discipline text not null,
  bio text not null default '',
  years_practising integer not null default 0 check (years_practising >= 0),
  custom_orders boolean not null default false,
  commission_time text,
  joined text not null default to_char(now(), 'YYYY'),
  verification_status public.verification_status not null default 'pending',
  -- homepage "Artist stories" (optional)
  story_quote text,
  story text,
  story_rank integer,
  featured_artwork_id uuid,  -- linked after artworks exists
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger artist_profiles_updated_at before update on public.artist_profiles
  for each row execute function public.set_updated_at();

create table public.categories (
  slug text primary key,
  name text not null,
  blurb text not null,
  studio text not null,
  headline text not null,
  intro text not null,
  notes jsonb not null default '[]'::jsonb,   -- [{ "title": "...", "text": "..." }]
  story text not null,
  highlights text[] not null default '{}',
  sort_order integer not null,
  cover_artwork_id uuid                        -- linked after artworks exists
);

create table public.artworks (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artist_profiles (id) on delete cascade,
  category_slug text not null references public.categories (slug),
  craft text check (craft in ('woodwork', 'pottery', 'embroidery', 'resin', 'paper')),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  medium text not null,
  dimensions text not null,
  price_pkr integer not null check (price_pkr >= 0),
  mat public.mat_tone not null default 'ivory',
  palette text[] not null default '{}',
  kind public.artwork_kind not null,
  is_original boolean not null default true,
  cod_available boolean not null default true,
  custom_orders boolean not null default false,
  year integer,
  description text not null default '',
  process text not null default '',
  materials text[] not null default '{}',
  quantity integer not null default 1 check (quantity >= 0),
  shipping_fee_pkr integer not null default 0 check (shipping_fee_pkr >= 0),
  dispatch_days text not null default '3–5 working days',
  framing text,
  status public.artwork_status not null default 'draft',
  listed_at date,
  featured_rank integer,   -- curators' picks on the homepage (1, 2, 3…)
  trending_rank integer,   -- "Trending" row (later: real analytics)
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index artworks_artist_idx on public.artworks (artist_id);
create index artworks_category_idx on public.artworks (category_slug);
create index artworks_status_idx on public.artworks (status);
create trigger artworks_updated_at before update on public.artworks
  for each row execute function public.set_updated_at();

alter table public.categories
  add constraint categories_cover_fk foreign key (cover_artwork_id) references public.artworks (id) on delete set null;
alter table public.artist_profiles
  add constraint artist_featured_fk foreign key (featured_artwork_id) references public.artworks (id) on delete set null;

-- Photos of a piece. width/height are the real pixel size: artwork is never cropped.
create table public.artwork_images (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  src text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  alt text not null default '',
  kind public.image_kind not null default 'main',
  sort_order integer not null default 0
);
create index artwork_images_artwork_idx on public.artwork_images (artwork_id, sort_order);

-- Buyer reviews (written by customers from Stage 11; samples for now).
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  author_name text not null,
  city text,
  rating integer not null check (rating between 1 and 5),
  text text not null,
  reviewed_on date not null default current_date,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index reviews_artwork_idx on public.reviews (artwork_id);

-- Settings the admin can change without code (D24). Exactly one row.
create table public.platform_settings (
  id integer primary key default 1 check (id = 1),
  commission_rate numeric(5, 4) not null default 0.05 check (commission_rate >= 0 and commission_rate <= 0.5),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger platform_settings_updated_at before update on public.platform_settings
  for each row execute function public.set_updated_at();
insert into public.platform_settings (id, commission_rate) values (1, 0.05);

-- Record of every admin decision (approvals, rejections, setting changes).
create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users (id),
  action text not null,
  target_type text not null,
  target_id text,
  note text,
  created_at timestamptz not null default now()
);

-- ---------- Who may see what (RLS) -------------------------------------------

alter table public.profiles enable row level security;
alter table public.artist_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.artworks enable row level security;
alter table public.artwork_images enable row level security;
alter table public.reviews enable row level security;
alter table public.platform_settings enable row level security;
alter table public.admin_actions enable row level security;

-- Is this artwork on public view? (published or sold, by an approved artist)
create function public.artwork_is_public(a public.artworks) returns boolean
language sql stable security definer set search_path = '' as $$
  select a.status in ('published', 'sold')
     and exists (
       select 1 from public.artist_profiles p
       where p.id = a.artist_id and p.verification_status = 'approved'
     );
$$;

-- profiles: you see and edit your own; admins see everyone.
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles: admin updates" on public.profiles
  for update to authenticated using ((select public.is_admin()));

-- artist shops: approved ones are public; owners see their own; admins manage all.
create policy "artists: public approved" on public.artist_profiles
  for select to anon, authenticated using (verification_status = 'approved');
create policy "artists: owner reads own" on public.artist_profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "artists: admin manages" on public.artist_profiles
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- categories: public; admins manage.
create policy "categories: public" on public.categories
  for select to anon, authenticated using (true);
create policy "categories: admin manages" on public.categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- artworks: public when published/sold by an approved artist; owners see their own; admins manage.
create policy "artworks: public" on public.artworks
  for select to anon, authenticated using (public.artwork_is_public(artworks));
create policy "artworks: owner reads own" on public.artworks
  for select to authenticated using (
    exists (select 1 from public.artist_profiles p where p.id = artist_id and p.user_id = (select auth.uid()))
  );
create policy "artworks: admin manages" on public.artworks
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- images follow their artwork.
create policy "images: public with artwork" on public.artwork_images
  for select to anon, authenticated using (
    exists (select 1 from public.artworks a where a.id = artwork_id and public.artwork_is_public(a))
  );
create policy "images: admin manages" on public.artwork_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- reviews: public on public artworks; admins manage (customers write from Stage 11).
create policy "reviews: public" on public.reviews
  for select to anon, authenticated using (
    exists (select 1 from public.artworks a where a.id = artwork_id and public.artwork_is_public(a))
  );
create policy "reviews: admin manages" on public.reviews
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- settings: everyone may read (the commission rate is public); only admins change.
create policy "settings: public" on public.platform_settings
  for select to anon, authenticated using (true);
create policy "settings: admin updates" on public.platform_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- admin log: admins only.
create policy "admin log: admins read" on public.admin_actions
  for select to authenticated using ((select public.is_admin()));
create policy "admin log: admins write" on public.admin_actions
  for insert to authenticated with check ((select public.is_admin()) and admin_id = (select auth.uid()));

-- ---------- Table permissions (the doors; RLS above decides which rows) ------

revoke all on all tables in schema public from anon, authenticated;

grant select on public.artist_profiles, public.categories, public.artworks,
  public.artwork_images, public.reviews, public.platform_settings to anon, authenticated;

grant insert, update, delete on public.artist_profiles, public.categories, public.artworks,
  public.artwork_images, public.reviews to authenticated;
grant update on public.platform_settings to authenticated;
grant select, insert on public.admin_actions to authenticated;

-- profiles: people may change only their name and phone, never their role or
-- the "phone verified" mark (admins change roles through a server-side tool).
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
