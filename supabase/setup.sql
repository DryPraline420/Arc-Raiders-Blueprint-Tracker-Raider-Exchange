-- ARC Raiders ExchangeVault: single, idempotent Supabase setup. Existing account data is preserved.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 24),
  bio text not null default '' check (char_length(bio) <= 300),
  role text not null default 'user' check (role in ('user','admin')),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

-- Normalize the original Raider Exchange role vocabulary to the current app.
-- Earlier deployments used "member"; ExchangeVault uses "user".
do $exchangevault_profile_role_migration$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid='public.profiles'::regclass
      and contype='c' and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I',c.conname);
  end loop;
  update public.profiles set role='user' where role='member';
  update public.profiles set role='user' where role is null or role not in ('user','admin');
  alter table public.profiles alter column role set default 'user';
  alter table public.profiles alter column role set not null;
  alter table public.profiles
    drop constraint if exists profiles_role_check;
  alter table public.profiles
    add constraint profiles_role_check check (role in ('user','admin'));
end;
$exchangevault_profile_role_migration$;

-- Private owner setting used by the signup trigger; not available to browser roles.
create table if not exists public.exchangevault_settings (
  setting_key text primary key,
  setting_value text not null
);
alter table public.exchangevault_settings enable row level security;
revoke all on public.exchangevault_settings from public, anon, authenticated;
-- Trusted owner email configured for the ExchangeVault administrator account.
insert into public.exchangevault_settings(setting_key,setting_value)
values('owner_email',lower('lopezfabian2375@gmail.com'))
on conflict(setting_key) do update set setting_value=excluded.setting_value;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
declare
  owner_email text;
  chosen_username text;
  chosen_role text;
begin
  select setting_value into owner_email
  from public.exchangevault_settings where setting_key='owner_email';
  chosen_username := coalesce(nullif(trim(new.raw_user_meta_data->>'username'),''),'Raider_'||substr(new.id::text,1,8));
  if exists(select 1 from public.profiles where lower(username)=lower(chosen_username)) then
    chosen_username := 'Raider_'||substr(new.id::text,1,8);
  end if;
  chosen_role := case when owner_email is not null and lower(new.email)=lower(owner_email) then 'admin' else 'user' end;
  insert into public.profiles(id,username,role)
  values(new.id,chosen_username,chosen_role)
  on conflict (id) do update
    set role=case when chosen_role='admin' then 'admin' else public.profiles.role end;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_created_profile on auth.users;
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

-- Compatibility migration for older blueprint_progress tables.
-- CREATE TABLE IF NOT EXISTS does not add columns to an existing table.
alter table public.blueprint_progress
  add column if not exists blueprint_name text,
  add column if not exists learned boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

-- Backfill the current field from known older text columns when present.
do $exchangevault_migration$
declare
  legacy_column text;
begin
  foreach legacy_column in array array['name','blueprint','blueprint_title','blueprint_key','item_name','title','blueprint_id'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name='blueprint_progress'
        and column_name=legacy_column
        and data_type in ('text','character varying','character')
    ) then
      execute format(
        'update public.blueprint_progress set blueprint_name = %I
         where blueprint_name is null and %I is not null and length(btrim(%I::text)) > 0',
        legacy_column,legacy_column,legacy_column
      );
    end if;
  end loop;

  foreach legacy_column in array array['is_learned','learned_flag','is_complete','completed'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name='blueprint_progress'
        and column_name=legacy_column and data_type='boolean'
    ) then
      execute format(
        'update public.blueprint_progress set learned = coalesce(learned,false) or coalesce(%I,false)',
        legacy_column
      );
    end if;
  end loop;

  foreach legacy_column in array array['updated_on','modified_at'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name='blueprint_progress'
        and column_name=legacy_column
        and data_type in ('timestamp with time zone','timestamp without time zone')
    ) then
      execute format(
        'update public.blueprint_progress set updated_at = coalesce(%I::timestamptz,updated_at)',
        legacy_column
      );
    end if;
  end loop;
end;
$exchangevault_migration$;

-- Keep older text name columns populated where legacy tables require them.
create or replace function public.exchangevault_sync_blueprint_legacy_columns()
returns trigger language plpgsql set search_path=public
as $exchangevault_trigger$
declare
  payload jsonb;
  legacy_column text;
begin
  payload := to_jsonb(new);
  for legacy_column in
    select a.attname
    from pg_attribute a
    where a.attrelid='public.blueprint_progress'::regclass
      and a.attnum > 0 and not a.attisdropped
      and a.attname = any(array['name','blueprint','blueprint_title','blueprint_key','item_name','title','blueprint_id'])
      and a.atttypid in ('text'::regtype,'varchar'::regtype,'bpchar'::regtype)
  loop
    if coalesce(payload->>legacy_column,'') = '' then
      payload := jsonb_set(payload,array[legacy_column],to_jsonb(new.blueprint_name),true);
    end if;
  end loop;
  new := jsonb_populate_record(new,payload);
  return new;
end;
$exchangevault_trigger$;

drop trigger if exists exchangevault_sync_blueprint_legacy_columns on public.blueprint_progress;
create trigger exchangevault_sync_blueprint_legacy_columns
before insert or update on public.blueprint_progress
for each row execute function public.exchangevault_sync_blueprint_legacy_columns();

-- Consolidate duplicate aliases without losing any learned state.
with grouped as (
  select user_id,blueprint_name,bool_or(coalesce(learned,false)) as learned,max(updated_at) as updated_at
  from public.blueprint_progress
  where blueprint_name is not null
  group by user_id,blueprint_name
)
update public.blueprint_progress p
set learned=g.learned,updated_at=g.updated_at
from grouped g
where p.user_id=g.user_id and p.blueprint_name=g.blueprint_name;

delete from public.blueprint_progress p
using public.blueprint_progress keep
where p.user_id=keep.user_id
  and p.blueprint_name=keep.blueprint_name
  and p.blueprint_name is not null
  and p.ctid > keep.ctid;

-- This unique index is the conflict target used by the website's upsert.
create unique index if not exists blueprint_progress_user_blueprint_name_uidx
on public.blueprint_progress(user_id,blueprint_name);

-- Migrate corrected catalogue names without losing learned state. Update an
-- already-existing canonical row first, so the legacy blueprint_key primary key
-- cannot collide when an alias and its corrected name are both present.
with renamed(old_name,new_name) as (
  values
    ('Angled Grip I','Angled Grip II'),
    ('Compensator I','Compensator II'),
    ('Extended Shotgun Mag I','Extended Shotgun Mag II'),
    ('Trigger Nade','Trigger ''Nade')
)
update public.blueprint_progress canonical
set learned=coalesce(canonical.learned,false) or coalesce(old.learned,false),
    updated_at=greatest(canonical.updated_at,old.updated_at)
from public.blueprint_progress old
join renamed r on r.old_name=old.blueprint_name
where canonical.user_id=old.user_id
  and canonical.blueprint_name=r.new_name;

with renamed(old_name,new_name) as (
  values
    ('Angled Grip I','Angled Grip II'),
    ('Compensator I','Compensator II'),
    ('Extended Shotgun Mag I','Extended Shotgun Mag II'),
    ('Trigger Nade','Trigger ''Nade')
)
insert into public.blueprint_progress(user_id,blueprint_name,learned,updated_at)
select old.user_id,r.new_name,old.learned,old.updated_at
from public.blueprint_progress old
join renamed r on r.old_name=old.blueprint_name
where not exists (
  select 1 from public.blueprint_progress canonical
  where canonical.user_id=old.user_id and canonical.blueprint_name=r.new_name
)
on conflict(user_id,blueprint_name) do update
set learned=public.blueprint_progress.learned or excluded.learned,
    updated_at=greatest(public.blueprint_progress.updated_at,excluded.updated_at);

delete from public.blueprint_progress
where blueprint_name in ('Angled Grip I','Compensator I','Extended Shotgun Mag I','Trigger Nade');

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

-- Compatibility for existing deployments where listings used owner_id
-- rather than user_id. The app uses user_id; keep both columns synchronized.
alter table public.listings
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists user_id uuid references public.profiles(id) on delete cascade,
  add column if not exists owner_id uuid references public.profiles(id) on delete cascade,
  add column if not exists title text not null default 'Legacy listing',
  add column if not exists category text not null default 'In-game',
  add column if not exists listing_type text not null default 'Offering',
  add column if not exists item_name text not null default '',
  add column if not exists description text not null default 'Legacy listing migrated from an earlier schema.',
  add column if not exists trade_notes text not null default '',
  add column if not exists status text not null default 'open',
  add column if not exists created_at timestamptz not null default now();

-- Complete key fields for legacy rows before indexes and foreign keys use them.
update public.listings set id=gen_random_uuid() where id is null;
alter table public.listings alter column id set default gen_random_uuid();
alter table public.listings alter column id set not null;
create unique index if not exists listings_id_uidx on public.listings(id);

-- Remove retired giveaway-only rules from the original listing table; the current
-- website's form and category guidance enforce the community posting rules.
alter table public.listings
  drop constraint if exists in_game_posts_are_giveaways,
  drop constraint if exists giveaway_request_only_in_game;

-- The previous listing table limited titles to 80 characters; the current form allows 100.
do $exchangevault_listing_title_migration$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid='public.listings'::regclass
      and contype='c' and pg_get_constraintdef(oid) ilike '%char_length(title)%'
  loop
    execute format('alter table public.listings drop constraint %I',c.conname);
  end loop;
  alter table public.listings
    drop constraint if exists listings_title_length_check;
  alter table public.listings
    add constraint listings_title_length_check check (char_length(title) between 3 and 100);
end;
$exchangevault_listing_title_migration$;

-- Copy the legacy owner into the app's canonical owner field and vice versa.
update public.listings
set user_id=coalesce(user_id,owner_id),
    owner_id=coalesce(owner_id,user_id)
where user_id is null or owner_id is null;

create or replace function public.exchangevault_sync_listing_owner_columns()
returns trigger language plpgsql set search_path=public
as $exchangevault_listing_owner$
begin
  if tg_op='INSERT' then
    new.user_id := coalesce(new.user_id,new.owner_id,auth.uid());
    new.owner_id := new.user_id;
  elsif new.user_id is distinct from old.user_id then
    new.owner_id := new.user_id;
  elsif new.owner_id is distinct from old.owner_id then
    new.user_id := new.owner_id;
  else
    new.user_id := coalesce(new.user_id,new.owner_id);
    new.owner_id := new.user_id;
  end if;
  return new;
end;
$exchangevault_listing_owner$;

drop trigger if exists exchangevault_sync_listing_owner_columns on public.listings;
create trigger exchangevault_sync_listing_owner_columns
before insert or update on public.listings
for each row execute function public.exchangevault_sync_listing_owner_columns();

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

-- The first schema used reviewing/resolved; the current UI uses reviewed.
do $exchangevault_reports_status_migration$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid='public.reports'::regclass
      and contype='c' and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.reports drop constraint %I',c.conname);
  end loop;
  update public.reports
  set status=case
    when status in ('reviewing','resolved') then 'reviewed'
    when status in ('open','reviewed','dismissed') then status
    else 'open'
  end;
  alter table public.reports
    drop constraint if exists reports_status_exchangevault_check;
  alter table public.reports
    add constraint reports_status_exchangevault_check
    check (status in ('open','reviewed','dismissed'));
end;
$exchangevault_reports_status_migration$;

-- Import existing trades and messages from the original Raider Exchange schema.
-- An older deployment allowed multiple active requests for one listing; retain the
-- oldest accepted/requested record as active and mark any extras declined.
do $exchangevault_legacy_trade_migration$
begin
  if to_regclass('public.trade_requests') is not null then
    insert into public.trades(id,listing_id,requester_id,owner_id,status,created_at,updated_at)
    with ranked as (
      select tr.*,
        row_number() over (
          partition by tr.listing_id
          order by case
                     when tr.status='accepted' then 0
                     when tr.status='requested' then 1
                     else 2
                   end,
                   tr.created_at asc, tr.id
        ) as active_rank
      from public.trade_requests tr
      join public.listings l on l.id=tr.listing_id
    )
    select r.id,r.listing_id,r.requester_id,r.owner_id,
      case
        when r.status in ('requested','accepted')
          and (r.active_rank>1 or exists(
            select 1 from public.trades existing
            where existing.listing_id=r.listing_id
              and existing.status in ('pending','accepted')
              and existing.id<>r.id
          )) then 'declined'
        when r.status='requested' then 'pending'
        else r.status
      end,
      r.created_at,r.updated_at
    from ranked r
    on conflict(id) do nothing;
  end if;

  if to_regclass('public.trade_messages') is not null then
    insert into public.messages(id,trade_id,sender_id,body,created_at)
    select m.id,m.trade_id,m.sender_id,m.body,m.created_at
    from public.trade_messages m
    join public.trades t on t.id=m.trade_id
    on conflict(id) do nothing;
  end if;
end;
$exchangevault_legacy_trade_migration$;

-- Reviews created by the old app referenced trade_requests. Repoint the FK
-- after the same trade IDs have been copied into public.trades.
do $exchangevault_reviews_fk_migration$
declare c record;
begin
  if to_regclass('public.trade_requests') is not null then
    for c in
      select conname from pg_constraint
      where conrelid='public.reviews'::regclass
        and contype='f' and confrelid='public.trade_requests'::regclass
    loop
      execute format('alter table public.reviews drop constraint %I',c.conname);
    end loop;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.reviews'::regclass
      and contype='f' and confrelid='public.trades'::regclass
  ) then
    alter table public.reviews
      add constraint reviews_trade_exchangevault_fkey
      foreign key(trade_id) references public.trades(id) on delete cascade;
  end if;
end;
$exchangevault_reviews_fk_migration$;

-- Workbench and quest checklist progress, scoped to the signed-in account.
create table if not exists public.workbench_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  station_key text not null,
  completed_levels integer[] not null default '{}',
  checked_materials jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key(user_id,station_key)
);

create table if not exists public.quest_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  quest_id text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key(user_id,quest_id)
);
alter table public.quest_progress
  add column if not exists completed_objectives text[] not null default '{}';

-- Ephemeral signed-in visitor heartbeat. The owner alone can read everyone.
create table if not exists public.live_visitors (
  session_id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  username text not null,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.live_visitors enable row level security;

drop policy if exists "live visitors own insert" on public.live_visitors;
create policy "live visitors own insert" on public.live_visitors
for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "live visitors owner or self select" on public.live_visitors;
create policy "live visitors owner or self select" on public.live_visitors
for select to authenticated
using(auth.uid()=user_id OR lower(coalesce(auth.jwt()->>'email',''))='lopezfabian2375@gmail.com');
drop policy if exists "live visitors own update" on public.live_visitors;
create policy "live visitors own update" on public.live_visitors
for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists "live visitors owner or self delete" on public.live_visitors;
create policy "live visitors owner or self delete" on public.live_visitors
for delete to authenticated
using(auth.uid()=user_id OR lower(coalesce(auth.jwt()->>'email',''))='lopezfabian2375@gmail.com');

grant select,insert,update,delete on public.live_visitors to authenticated;
create index if not exists live_visitors_last_seen_idx on public.live_visitors(last_seen desc);


alter table public.workbench_progress enable row level security;
alter table public.quest_progress enable row level security;

drop policy if exists "workbench progress owner access" on public.workbench_progress;
create policy "workbench progress owner access" on public.workbench_progress
for all to authenticated
using(auth.uid()=user_id) with check(auth.uid()=user_id);

drop policy if exists "quest progress owner access" on public.quest_progress;
create policy "quest progress owner access" on public.quest_progress
for all to authenticated
using(auth.uid()=user_id) with check(auth.uid()=user_id);

grant select,insert,update,delete on public.workbench_progress to authenticated;
grant select,insert,update,delete on public.quest_progress to authenticated;

create index if not exists quest_progress_user_completed_idx
on public.quest_progress(user_id,completed);

alter table public.profiles enable row level security;
alter table public.blueprint_progress enable row level security;
alter table public.listings enable row level security;
alter table public.trades enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;

drop policy if exists "profiles visible to community" on public.profiles;
create policy "profiles visible to community" on public.profiles for select to authenticated using (true);
drop policy if exists "profile owner update" on public.profiles;
create policy "profile owner update" on public.profiles for update to authenticated using (auth.uid()=id) with check (auth.uid()=id);
drop policy if exists "blueprint owner read" on public.blueprint_progress;
create policy "blueprint owner read" on public.blueprint_progress for select to authenticated using (auth.uid()=user_id);
drop policy if exists "blueprint owner write" on public.blueprint_progress;
create policy "blueprint owner write" on public.blueprint_progress for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
drop policy if exists "active listings visible" on public.listings;
create policy "active listings visible" on public.listings for select to authenticated using (status <> 'removed');
drop policy if exists "listing owner insert" on public.listings;
create policy "listing owner insert" on public.listings for insert to authenticated with check (auth.uid()=coalesce(user_id,owner_id));
drop policy if exists "listing owner update" on public.listings;
drop policy if exists "admin removes listings" on public.listings;
drop policy if exists "listing owner or admin update" on public.listings;
create policy "listing owner or admin update" on public.listings
for update to authenticated
using(auth.uid()=coalesce(user_id,owner_id) or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
with check(auth.uid()=coalesce(user_id,owner_id) or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

drop policy if exists "trade participants read" on public.trades;
create policy "trade participants read" on public.trades for select to authenticated using (auth.uid()=owner_id or auth.uid()=requester_id);
drop policy if exists "message participants read" on public.messages;
create policy "message participants read" on public.messages for select to authenticated using (exists(select 1 from public.trades t where t.id=trade_id and (t.owner_id=auth.uid() or t.requester_id=auth.uid())));
drop policy if exists "message participants send" on public.messages;
create policy "message participants send" on public.messages for insert to authenticated with check (sender_id=auth.uid() and exists(select 1 from public.trades t where t.id=trade_id and t.status in ('pending','accepted') and (t.owner_id=auth.uid() or t.requester_id=auth.uid())));
drop policy if exists "reviews visible" on public.reviews;
create policy "reviews visible" on public.reviews for select to authenticated using (true);
drop policy if exists "completed participants review" on public.reviews;
create policy "completed participants review" on public.reviews for insert to authenticated with check (
 reviewer_id=auth.uid() and exists(select 1 from public.trades t where t.id=trade_id and t.status='completed' and
 ((t.owner_id=auth.uid() and reviewee_id=t.requester_id) or (t.requester_id=auth.uid() and reviewee_id=t.owner_id)))
);
drop policy if exists "report owner insert" on public.reports;
create policy "report owner insert" on public.reports for insert to authenticated with check (reporter_id=auth.uid());
drop policy if exists "reporter reads own reports" on public.reports;
create policy "reporter reads own reports" on public.reports for select to authenticated using (reporter_id=auth.uid());
drop policy if exists "admin reads reports" on public.reports;
create policy "admin reads reports" on public.reports for select to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
drop policy if exists "admin updates reports" on public.reports;
create policy "admin updates reports" on public.reports for update to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

create or replace function public.request_trade(p_listing_id uuid)
returns uuid language plpgsql security definer set search_path=public
as $$
declare l public.listings; tid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if exists(select 1 from public.profiles where id=auth.uid() and suspended) then raise exception 'This account is suspended'; end if;
  select * into l from public.listings where id=p_listing_id for update;
  if not found or l.status <> 'open' then raise exception 'This listing is not available'; end if;
  if coalesce(l.user_id,l.owner_id)=auth.uid() then raise exception 'You cannot request your own listing'; end if;
  insert into public.trades(listing_id,requester_id,owner_id) values(l.id,auth.uid(),coalesce(l.user_id,l.owner_id)) returning id into tid;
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

-- Helpful account/workspace indexes.
create index if not exists listings_status_created_idx on public.listings(status,created_at desc);
create index if not exists listings_owner_created_idx on public.listings(user_id,created_at desc);
create index if not exists trades_owner_created_idx on public.trades(owner_id,created_at desc);
create index if not exists trades_requester_created_idx on public.trades(requester_id,created_at desc);
create index if not exists messages_trade_created_idx on public.messages(trade_id,created_at);
create index if not exists reviews_reviewee_created_idx on public.reviews(reviewee_id,created_at desc);
create index if not exists reports_status_created_idx on public.reports(status,created_at desc);

grant usage on schema public to authenticated;
grant select,update on public.profiles to authenticated;
grant select,insert,update,delete on public.blueprint_progress to authenticated;
grant select,insert,update on public.listings to authenticated;
grant select on public.trades to authenticated;
grant select,insert on public.messages to authenticated;
grant select,insert on public.reviews to authenticated;
grant select,insert,update on public.reports to authenticated;
grant select,insert on public.rep_votes to authenticated;

revoke all on function public.request_trade(uuid) from public, anon;
revoke all on function public.respond_trade(uuid,text) from public, anon;
revoke all on function public.close_trade(uuid,text) from public, anon;
grant execute on function public.request_trade(uuid) to authenticated;
grant execute on function public.respond_trade(uuid,text) to authenticated;
grant execute on function public.close_trade(uuid,text) to authenticated;

update public.profiles p
set role='admin'
from auth.users u, public.exchangevault_settings s
where p.id=u.id and s.setting_key='owner_email'
  and lower(u.email)=lower(s.setting_value)
  and s.setting_value !~ '^YOUR_';

notify pgrst, 'reload schema';
