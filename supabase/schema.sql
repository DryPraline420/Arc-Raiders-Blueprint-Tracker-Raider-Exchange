-- Raider Exchange database schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 24),
  bio text not null default '' check (char_length(bio) <= 300),
  role text not null default 'user' check (role in ('user','admin')),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.profiles(id,username)
  values(new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'username'),''), 'Raider_'||substr(new.id::text,1,8)))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Prevent normal users from changing their own role or suspension flag.
create or replace function public.guard_profile_privileges()
returns trigger language plpgsql
as $$
begin
  if auth.uid() is not null and (new.role is distinct from old.role or new.suspended is distinct from old.suspended) then
    raise exception 'Role and suspension changes must be made by a trusted database administrator';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_profile_privileges on public.profiles;
create trigger guard_profile_privileges before update on public.profiles
for each row execute procedure public.guard_profile_privileges();

create table if not exists public.blueprint_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  blueprint_name text not null,
  learned boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(user_id,blueprint_name)
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  category text not null check (category in ('In-game','Real-world','Squad')),
  listing_type text not null default 'Offering',
  item_name text not null default '',
  description text not null check (char_length(description) between 10 and 1500),
  trade_notes text not null default '',
  status text not null default 'open' check (status in ('open','locked','closed','removed')),
  created_at timestamptz not null default now()
);

create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete restrict,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(requester_id <> owner_id)
);
create unique index if not exists one_open_trade_per_listing on public.trades(listing_id) where status in ('pending','accepted');

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid not null references public.trades(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid not null references public.trades(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique(trade_id,reviewer_id),
  check(reviewer_id <> reviewee_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  reason text not null,
  details text not null check (char_length(details) between 10 and 1500),
  status text not null default 'open' check(status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.blueprint_progress enable row level security;
alter table public.listings enable row level security;
alter table public.trades enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;

create policy "profiles visible to community" on public.profiles for select to authenticated using (true);
create policy "profile owner update" on public.profiles for update to authenticated using (auth.uid()=id) with check (auth.uid()=id);
create policy "blueprint owner read" on public.blueprint_progress for select to authenticated using (auth.uid()=user_id);
create policy "blueprint owner write" on public.blueprint_progress for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "active listings visible" on public.listings for select to authenticated using (status <> 'removed');
create policy "listing owner insert" on public.listings for insert to authenticated with check (auth.uid()=user_id);
create policy "listing owner update" on public.listings for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "trade participants read" on public.trades for select to authenticated using (auth.uid()=owner_id or auth.uid()=requester_id);
create policy "message participants read" on public.messages for select to authenticated using (exists(select 1 from public.trades t where t.id=trade_id and (t.owner_id=auth.uid() or t.requester_id=auth.uid())));
create policy "message participants send" on public.messages for insert to authenticated with check (sender_id=auth.uid() and exists(select 1 from public.trades t where t.id=trade_id and t.status in ('pending','accepted') and (t.owner_id=auth.uid() or t.requester_id=auth.uid())));
create policy "reviews visible" on public.reviews for select to authenticated using (true);
create policy "completed participants review" on public.reviews for insert to authenticated with check (
 reviewer_id=auth.uid() and exists(select 1 from public.trades t where t.id=trade_id and t.status='completed' and
 ((t.owner_id=auth.uid() and reviewee_id=t.requester_id) or (t.requester_id=auth.uid() and reviewee_id=t.owner_id)))
);
create policy "report owner insert" on public.reports for insert to authenticated with check (reporter_id=auth.uid());
create policy "reporter reads own reports" on public.reports for select to authenticated using (reporter_id=auth.uid());
create policy "admin reads reports" on public.reports for select to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "admin updates reports" on public.reports for update to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "admin removes listings" on public.listings for update to authenticated using (auth.uid()=user_id or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (auth.uid()=user_id or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

create or replace function public.request_trade(p_listing_id uuid)
returns uuid language plpgsql security definer set search_path=public
as $$
declare l public.listings; tid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if exists(select 1 from public.profiles where id=auth.uid() and suspended) then raise exception 'This account is suspended'; end if;
  select * into l from public.listings where id=p_listing_id for update;
  if not found or l.status <> 'open' then raise exception 'This listing is not available'; end if;
  if l.user_id=auth.uid() then raise exception 'You cannot request your own listing'; end if;
  insert into public.trades(listing_id,requester_id,owner_id) values(l.id,auth.uid(),l.user_id) returning id into tid;
  return tid;
end;
$$;

create or replace function public.respond_trade(p_trade_id uuid,p_decision text)
returns void language plpgsql security definer set search_path=public
as $$
declare t public.trades;
begin
  select * into t from public.trades where id=p_trade_id for update;
  if not found or t.owner_id<>auth.uid() or t.status<>'pending' then raise exception 'Trade request cannot be changed'; end if;
  if p_decision not in ('accepted','declined') then raise exception 'Invalid decision'; end if;
  update public.trades set status=p_decision,updated_at=now() where id=t.id;
  update public.listings set status=case when p_decision='accepted' then 'locked' else 'open' end where id=t.listing_id;
end;
$$;

create or replace function public.close_trade(p_trade_id uuid,p_decision text)
returns void language plpgsql security definer set search_path=public
as $$
declare t public.trades;
begin
  select * into t from public.trades where id=p_trade_id for update;
  if not found or auth.uid() not in (t.owner_id,t.requester_id) then raise exception 'Trade not found'; end if;
  if p_decision='cancelled' and t.status in ('pending','accepted') then
    update public.trades set status='cancelled',updated_at=now() where id=t.id;
    update public.listings set status='open' where id=t.listing_id and status='locked';
  elsif p_decision='completed' and t.status='accepted' then
    update public.trades set status='completed',updated_at=now() where id=t.id;
    update public.listings set status='closed' where id=t.listing_id;
  else raise exception 'This trade cannot be closed with that action'; end if;
end;
$$;

grant execute on function public.request_trade(uuid) to authenticated;
grant execute on function public.respond_trade(uuid,text) to authenticated;
grant execute on function public.close_trade(uuid,text) to authenticated;


-- One-time reputation endorsements. Signup never grants reputation.
create table if not exists public.rep_votes (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint rep_no_self_vote check (giver_id <> receiver_id),
  constraint rep_one_vote_per_pair unique (giver_id, receiver_id)
);
alter table public.rep_votes enable row level security;
drop policy if exists "rep votes visible to authenticated" on public.rep_votes;
create policy "rep votes visible to authenticated" on public.rep_votes
  for select to authenticated using (true);
drop policy if exists "raider gives own rep vote" on public.rep_votes;
create policy "raider gives own rep vote" on public.rep_votes
  for insert to authenticated with check (giver_id = auth.uid() and giver_id <> receiver_id);
grant select, insert on public.rep_votes to authenticated;
