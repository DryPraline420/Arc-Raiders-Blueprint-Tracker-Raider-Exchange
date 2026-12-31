-- Minimal Supabase-compatible legacy schema used to integration-test setup.sql.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create or replace function auth.uid()
returns uuid language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create or replace function auth.jwt()
returns jsonb language sql stable
as $$
  select jsonb_build_object('email',current_setting('request.jwt.claim.email',true))
$$;

insert into auth.users(id,email,raw_user_meta_data) values
('00000000-0000-0000-0000-000000000001','lopezfabian2375@gmail.com','{"username":"VaultOwner"}'::jsonb),
('00000000-0000-0000-0000-000000000002','member@example.com','{"username":"LegacyRaider"}'::jsonb);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  bio text not null default '',
  role text not null default 'member' check(role in ('member','admin')),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);
insert into public.profiles(id,username,role) values
('00000000-0000-0000-0000-000000000001','VaultOwner','member'),
('00000000-0000-0000-0000-000000000002','LegacyRaider','member');

create table public.blueprint_progress (
  user_id uuid not null,
  blueprint_key text not null,
  is_learned boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(user_id,blueprint_key)
);
insert into public.blueprint_progress(user_id,blueprint_key,is_learned) values
('00000000-0000-0000-0000-000000000002','Anvil',true);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  title text not null constraint listings_title_length_check check(char_length(title) between 3 and 80),
  category text not null check(category in ('In-game','Real-world','Squad')),
  listing_type text not null default 'Offering',
  description text not null,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  constraint in_game_posts_are_giveaways check(true),
  constraint giveaway_request_only_in_game check(true)
);
insert into public.listings(id,owner_id,title,category,description,status) values
('00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000001','Legacy post','Squad','Legacy listing used by the database upgrade test.','open');

create table public.trade_requests (
  id uuid primary key,
  listing_id uuid not null references public.listings(id),
  requester_id uuid not null references public.profiles(id),
  owner_id uuid not null references public.profiles(id),
  status text not null check(status in ('requested','accepted','declined','cancelled','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.trade_requests(id,listing_id,requester_id,owner_id,status) values
('00000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','requested');

create table public.trade_messages (
  id uuid primary key,
  trade_id uuid not null references public.trade_requests(id),
  sender_id uuid not null references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);
insert into public.trade_messages(id,trade_id,sender_id,body) values
('00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000002','Legacy message.');

create table public.reviews (
  id uuid primary key,
  trade_id uuid not null references public.trade_requests(id),
  reviewer_id uuid not null references public.profiles(id),
  reviewee_id uuid not null references public.profiles(id),
  rating integer not null,
  comment text not null default '',
  created_at timestamptz not null default now()
);
insert into public.reviews(id,trade_id,reviewer_id,reviewee_id,rating,comment) values
('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001',5,'Legacy review.');

create table public.reports (
  id uuid primary key,
  reporter_id uuid not null references public.profiles(id),
  listing_id uuid references public.listings(id),
  reason text not null,
  details text not null,
  status text not null check(status in ('open','reviewing','resolved')),
  created_at timestamptz not null default now()
);
insert into public.reports(id,reporter_id,listing_id,reason,details,status) values
('00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000101','Other safety concern','Legacy report used by the schema migration test.','resolved');
