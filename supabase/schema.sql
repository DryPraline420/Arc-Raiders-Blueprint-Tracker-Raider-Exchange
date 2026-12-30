-- RAIDER EXCHANGE: complete Supabase schema
-- Run this ONCE in the SQL Editor of a NEW Supabase project.
-- After first successful run, do not rerun over a database containing live user data.

create extension if not exists pgcrypto;

-- Public profile fields only. Email/passwords stay in Supabase Auth and are never copied here.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 3 and 24),
  bio text not null default '' check (char_length(bio) <= 300),
  role text not null default 'member' check (role in ('member','admin')),
  suspended boolean not null default false,
  verified_trade_count integer not null default 0 check (verified_trade_count >= 0),
  created_at timestamptz not null default now()
);
create unique index profiles_username_lower_unique on public.profiles (lower(username));

create table public.blueprint_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  blueprint_key text not null check (char_length(blueprint_key) between 1 and 100),
  learned boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, blueprint_key)
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text not null check (char_length(description) between 10 and 1500),
  category text not null check (category in ('In-game','Real-world','Squad')),
  listing_type text not null check (listing_type in ('Offering','Looking for','Looking for players','Free giveaway wanted')),
  constraint in_game_posts_are_giveaways check (category <> 'In-game' or listing_type in ('Offering','Free giveaway wanted','Looking for players')),
  constraint giveaway_request_only_in_game check (listing_type <> 'Free giveaway wanted' or category = 'In-game'),
  item_name text check (item_name is null or char_length(item_name) <= 80),
  trade_notes text check (trade_notes is null or char_length(trade_notes) <= 700),
  status text not null default 'open' check (status in ('open','locked','closed','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_open_created_idx on public.listings(status, created_at desc);
create index listings_owner_idx on public.listings(owner_id);

create table public.trade_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  listing_title text not null,
  requester_id uuid not null references auth.users(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested','accepted','declined','cancelled','completed')),
  requester_confirmed boolean not null default false,
  owner_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> owner_id)
);
create index trade_requests_requester_idx on public.trade_requests(requester_id, created_at desc);
create index trade_requests_owner_idx on public.trade_requests(owner_id, created_at desc);
create unique index trade_requests_one_active_per_listing_user
  on public.trade_requests(listing_id, requester_id) where status in ('requested','accepted');

create table public.trade_messages (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid not null references public.trade_requests(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index trade_messages_thread_idx on public.trade_messages(trade_id, created_at);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid not null references public.trade_requests(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  reviewee_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (trade_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);
create index reviews_reviewee_idx on public.reviews(reviewee_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  reported_user_id uuid references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) between 3 and 100),
  details text not null check (char_length(details) between 10 and 1500),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  moderator_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reports_status_created_idx on public.reports(status, created_at desc);

create table public.moderation_audit (
  id bigint generated always as identity primary key,
  moderator_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- Create a public profile on sign-up. Never store raw passwords in public tables.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare chosen_name text;
begin
  chosen_name := coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), split_part(new.email, '@', 1));
  chosen_name := left(chosen_name, 24);
  if char_length(chosen_name) < 3 then chosen_name := 'Raider' || right(new.id::text, 6); end if;
  if exists(select 1 from public.profiles p where lower(p.username)=lower(chosen_name)) then
    chosen_name := left(chosen_name, 17) || '-' || right(new.id::text, 6);
  end if;
  insert into public.profiles(id, username) values (new.id, chosen_name)
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security helpers are SECURITY DEFINER to avoid recursive profile RLS checks.
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$ select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and not p.suspended); $$;

create or replace function public.is_active_user()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$ select exists(select 1 from public.profiles p where p.id = auth.uid() and not p.suspended); $$;
revoke all on function public.is_admin() from public;
revoke all on function public.is_active_user() from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_active_user() to authenticated;

-- Basic per-account abuse throttles. Configure Supabase Auth rate limits too; this starter has no front-end CAPTCHA widget.
create or replace function public.enforce_submission_rate_limits()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare recent_count integer;
begin
  if auth.uid() is null or not public.is_active_user() then raise exception 'Active account required'; end if;
  if tg_table_name = 'listings' then
    select count(*) into recent_count from public.listings
      where owner_id = auth.uid() and created_at > now() - interval '10 minutes';
    if recent_count >= 5 then raise exception 'Listing rate limit reached. Try again in a few minutes.'; end if;
  elsif tg_table_name = 'trade_messages' then
    select count(*) into recent_count from public.trade_messages
      where sender_id = auth.uid() and created_at > now() - interval '1 minute';
    if recent_count >= 20 then raise exception 'Message rate limit reached. Please slow down.'; end if;
  elsif tg_table_name = 'reports' then
    select count(*) into recent_count from public.reports
      where reporter_id = auth.uid() and created_at > now() - interval '24 hours';
    if recent_count >= 5 then raise exception 'Report rate limit reached. Please contact a moderator for urgent issues.'; end if;
  elsif tg_table_name = 'trade_requests' then
    select count(*) into recent_count from public.trade_requests
      where requester_id = auth.uid() and created_at > now() - interval '10 minutes';
    if recent_count >= 10 then raise exception 'Trade request rate limit reached. Try again shortly.'; end if;
  end if;
  return new;
end;
$$;
create trigger listings_submission_rate_limit before insert on public.listings
  for each row execute function public.enforce_submission_rate_limits();
create trigger message_submission_rate_limit before insert on public.trade_messages
  for each row execute function public.enforce_submission_rate_limits();
create trigger report_submission_rate_limit before insert on public.reports
  for each row execute function public.enforce_submission_rate_limits();
create trigger trade_request_submission_rate_limit before insert on public.trade_requests
  for each row execute function public.enforce_submission_rate_limits();


-- A member can edit their own public profile, but not grant themselves admin or unsuspend themselves.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() = old.id and not public.is_admin() then
    new.role := old.role;
    new.suspended := old.suspended;
  end if;
  return new;
end;
$$;
create trigger protect_profile_fields_trigger before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Enable row-level security on every public table.
grant usage on schema public to anon, authenticated;
alter table public.profiles enable row level security;
alter table public.blueprint_progress enable row level security;
alter table public.listings enable row level security;
alter table public.trade_requests enable row level security;
alter table public.trade_messages enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_audit enable row level security;

-- Explicit grants: only the columns/actions required by the browser are exposed.
revoke all on public.profiles, public.blueprint_progress, public.listings, public.trade_requests,
  public.trade_messages, public.reviews, public.reports, public.moderation_audit from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update(username, bio) on public.profiles to authenticated;
grant select, insert, update, delete on public.blueprint_progress to authenticated;
grant select on public.listings to anon, authenticated;
grant insert on public.listings to authenticated;
grant update(title, description, category, listing_type, item_name, trade_notes, updated_at) on public.listings to authenticated;
grant select on public.trade_requests to authenticated;
grant select, insert on public.trade_messages to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant select, insert on public.reports to authenticated;
grant select on public.moderation_audit to authenticated;

-- Profiles: public identity fields only; role changes happen only through trusted SQL/admin functions.
drop policy if exists "profiles_public_read" on public.profiles;
create policy "profiles_public_read" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "profiles_owner_update" on public.profiles;
create policy "profiles_owner_update" on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_active_user()) with check (id = auth.uid() and public.is_active_user());

-- Blueprint progress is private to the account owner.
drop policy if exists "progress_owner_select" on public.blueprint_progress;
create policy "progress_owner_select" on public.blueprint_progress for select to authenticated using (user_id = auth.uid());
drop policy if exists "progress_owner_insert" on public.blueprint_progress;
create policy "progress_owner_insert" on public.blueprint_progress for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());
drop policy if exists "progress_owner_update" on public.blueprint_progress;
create policy "progress_owner_update" on public.blueprint_progress for update to authenticated using (user_id = auth.uid() and public.is_active_user()) with check (user_id = auth.uid() and public.is_active_user());
drop policy if exists "progress_owner_delete" on public.blueprint_progress;
create policy "progress_owner_delete" on public.blueprint_progress for delete to authenticated using (user_id = auth.uid() and public.is_active_user());

-- Listings: visitors see active public listings. Owners/participants can still see their own trade records.
drop policy if exists "listings_public_read" on public.listings;
create policy "listings_public_read" on public.listings for select to anon, authenticated using (
  (status = 'open' and exists(select 1 from public.profiles p where p.id = owner_id and not p.suspended))
  or owner_id = auth.uid()
  or public.is_admin()
);
drop policy if exists "listings_owner_insert" on public.listings;
create policy "listings_owner_insert" on public.listings for insert to authenticated
  with check (owner_id = auth.uid() and public.is_active_user());
drop policy if exists "listings_owner_update" on public.listings;
create policy "listings_owner_update" on public.listings for update to authenticated
  using (owner_id = auth.uid() and status = 'open' and public.is_active_user())
  with check (owner_id = auth.uid() and status = 'open' and public.is_active_user());

-- Trade requests are created/changed only through guarded RPC functions below.
drop policy if exists "trade_participants_read" on public.trade_requests;
create policy "trade_participants_read" on public.trade_requests for select to authenticated
  using (requester_id = auth.uid() or owner_id = auth.uid() or public.is_admin());

-- Trade conversations stay readable to participants after closure; new messages are accepted only while active.
drop policy if exists "trade_message_participant_read" on public.trade_messages;
create policy "trade_message_participant_read" on public.trade_messages for select to authenticated using (
  exists(select 1 from public.trade_requests tr where tr.id = trade_id
    and (tr.requester_id = auth.uid() or tr.owner_id = auth.uid()))
);
drop policy if exists "trade_message_participant_insert" on public.trade_messages;
create policy "trade_message_participant_insert" on public.trade_messages for insert to authenticated with check (
  sender_id = auth.uid() and public.is_active_user() and exists(
    select 1 from public.trade_requests tr where tr.id = trade_id
      and tr.status in ('requested','accepted')
      and (tr.requester_id = auth.uid() or tr.owner_id = auth.uid())
  )
);

-- Reviews are public, but each participant gets one review after a completed trade.
drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews for select to anon, authenticated using (true);
drop policy if exists "reviews_completed_trade_insert" on public.reviews;
create policy "reviews_completed_trade_insert" on public.reviews for insert to authenticated with check (
  reviewer_id = auth.uid() and public.is_active_user() and exists(
    select 1 from public.trade_requests tr where tr.id = trade_id and tr.status = 'completed'
      and ((tr.requester_id = auth.uid() and tr.owner_id = reviewee_id)
        or (tr.owner_id = auth.uid() and tr.requester_id = reviewee_id))
  )
);

-- Reports are private to the reporter and moderators.
drop policy if exists "reports_read_own_or_admin" on public.reports;
create policy "reports_read_own_or_admin" on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());
drop policy if exists "reports_insert_active_member" on public.reports;
create policy "reports_insert_active_member" on public.reports for insert to authenticated with check (
  reporter_id = auth.uid() and public.is_active_user()
  and (listing_id is not null or reported_user_id is not null)
);
drop policy if exists "audit_admin_read" on public.moderation_audit;
create policy "audit_admin_read" on public.moderation_audit for select to authenticated using (public.is_admin());

-- Transactional trade RPCs. The listing row is locked while a request is accepted.
create or replace function public.request_trade(p_listing_id uuid)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare l public.listings%rowtype; v_trade_id uuid;
begin
  if auth.uid() is null or not public.is_active_user() then raise exception 'Active account required'; end if;
  select * into l from public.listings where id = p_listing_id for update;
  if not found or l.status <> 'open' then raise exception 'Listing is no longer available'; end if;
  if l.owner_id = auth.uid() then raise exception 'You cannot request your own listing'; end if;
  if exists(select 1 from public.profiles p where p.id = l.owner_id and p.suspended) then raise exception 'Listing owner is unavailable'; end if;
  insert into public.trade_requests(listing_id, listing_title, requester_id, owner_id)
    values(l.id, l.title, auth.uid(), l.owner_id) returning id into v_trade_id;
  return v_trade_id;
end;
$$;

create or replace function public.accept_trade(p_trade_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare t public.trade_requests%rowtype; l public.listings%rowtype; v_listing_id uuid; v_owner_id uuid;
begin
  if auth.uid() is null or not public.is_active_user() then raise exception 'Active account required'; end if;
  -- Lock the listing before the request row. Concurrent accepts for the same listing
  -- now serialize without a request-row/listing-row lock inversion.
  select listing_id, owner_id into v_listing_id, v_owner_id from public.trade_requests where id=p_trade_id;
  if not found or v_owner_id <> auth.uid() then raise exception 'Only the listing owner can accept'; end if;
  select * into l from public.listings where id=v_listing_id for update;
  if not found or l.status <> 'open' then raise exception 'Listing is already locked or unavailable'; end if;
  select * into t from public.trade_requests where id=p_trade_id for update;
  if not found or t.owner_id <> auth.uid() then raise exception 'Only the listing owner can accept'; end if;
  if t.status <> 'requested' then raise exception 'Request is no longer pending'; end if;
  update public.trade_requests set status='accepted', updated_at=now() where id=p_trade_id;
  update public.listings set status='locked', updated_at=now() where id=t.listing_id;
  update public.trade_requests set status='declined', updated_at=now()
    where listing_id=t.listing_id and id<>p_trade_id and status='requested';
end;
$$;

create or replace function public.decline_trade(p_trade_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  update public.trade_requests set status='declined', updated_at=now()
    where id=p_trade_id and owner_id=auth.uid() and status='requested';
  if not found then raise exception 'Not authorized or request is no longer pending'; end if;
end;
$$;

create or replace function public.cancel_trade(p_trade_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare t public.trade_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select * into t from public.trade_requests where id=p_trade_id for update;
  if not found or (t.requester_id<>auth.uid() and t.owner_id<>auth.uid()) then raise exception 'Not authorized'; end if;
  if t.status not in ('requested','accepted') then raise exception 'Trade cannot be cancelled'; end if;
  update public.trade_requests set status='cancelled', updated_at=now() where id=p_trade_id;
  if t.status='accepted' then update public.listings set status='open',updated_at=now() where id=t.listing_id and status='locked'; end if;
end;
$$;

-- Each side confirms completion. The trade closes only after both participants confirm.
create or replace function public.complete_trade(p_trade_id uuid)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare t public.trade_requests%rowtype; v_done boolean;
begin
  if auth.uid() is null or not public.is_active_user() then raise exception 'Active account required'; end if;
  select * into t from public.trade_requests where id=p_trade_id for update;
  if not found or (t.requester_id<>auth.uid() and t.owner_id<>auth.uid()) then raise exception 'Not authorized'; end if;
  if t.status <> 'accepted' then raise exception 'Only accepted trades can be confirmed'; end if;
  update public.trade_requests set
    requester_confirmed = requester_confirmed or (requester_id=auth.uid()),
    owner_confirmed = owner_confirmed or (owner_id=auth.uid()),
    updated_at=now()
    where id=p_trade_id
    returning (requester_confirmed and owner_confirmed) into v_done;
  if v_done then
    update public.trade_requests set status='completed',updated_at=now() where id=p_trade_id;
    update public.listings set status='closed',updated_at=now() where id=t.listing_id;
    update public.profiles set verified_trade_count=verified_trade_count+1 where id in (t.requester_id,t.owner_id);
    return 'completed';
  end if;
  return 'waiting_for_other_party';
end;
$$;

create or replace function public.close_listing(p_listing_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare l public.listings%rowtype;
begin
  if auth.uid() is null or not public.is_active_user() then raise exception 'Active account required'; end if;
  select * into l from public.listings where id=p_listing_id for update;
  if not found or l.owner_id<>auth.uid() then raise exception 'Only the listing owner can close it'; end if;
  if l.status<>'open' then raise exception 'Only open listings can be closed'; end if;
  update public.listings set status='closed',updated_at=now() where id=p_listing_id;
  update public.trade_requests set status='declined',updated_at=now() where listing_id=p_listing_id and status='requested';
end;
$$;

-- Moderator-only RPCs. Browser users cannot write moderation fields directly.
create or replace function public.moderate_report(p_report_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_status not in ('reviewing','resolved','dismissed') then raise exception 'Invalid report status'; end if;
  update public.reports set status=p_status,moderator_id=auth.uid(),updated_at=now() where id=p_report_id;
  if not found then raise exception 'Report not found'; end if;
  insert into public.moderation_audit(moderator_id,action,target_type,target_id,notes)
    values(auth.uid(),'report_'||p_status,'report',p_report_id::text,'');
end;
$$;

create or replace function public.moderate_listing(p_listing_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare current_status text;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_status not in ('removed','open') then raise exception 'Invalid listing status'; end if;
  select status into current_status from public.listings where id=p_listing_id for update;
  if not found then raise exception 'Listing not found'; end if;
  if p_status='open' and current_status<>'removed' then raise exception 'Only removed listings can be restored'; end if;
  if p_status='removed' and current_status='locked' then raise exception 'Resolve the active trade before removing this listing'; end if;
  update public.listings set status=p_status,updated_at=now() where id=p_listing_id;
  if p_status='removed' then
    update public.trade_requests set status='declined',updated_at=now() where listing_id=p_listing_id and status='requested';
  end if;
  insert into public.moderation_audit(moderator_id,action,target_type,target_id,notes)
    values(auth.uid(),'listing_'||p_status,'listing',p_listing_id::text,'');
end;
$$;

create or replace function public.set_user_suspended(p_user_id uuid, p_suspended boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare t record;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_user_id=auth.uid() then raise exception 'You cannot change your own suspension'; end if;
  if exists(select 1 from public.profiles where id=p_user_id and role='admin') then raise exception 'Admin accounts cannot be suspended here'; end if;
  update public.profiles set suspended=p_suspended where id=p_user_id;
  if not found then raise exception 'Member not found'; end if;
  if p_suspended then
    for t in select * from public.trade_requests where status='accepted' and (owner_id=p_user_id or requester_id=p_user_id) loop
      update public.trade_requests set status='cancelled',updated_at=now() where id=t.id;
      update public.listings set status='open',updated_at=now() where id=t.listing_id and status='locked';
    end loop;
    update public.trade_requests set status='cancelled',updated_at=now()
      where status='requested' and (owner_id=p_user_id or requester_id=p_user_id);
    update public.listings set status='removed',updated_at=now() where owner_id=p_user_id and status='open';
  end if;
  insert into public.moderation_audit(moderator_id,action,target_type,target_id,notes)
    values(auth.uid(),case when p_suspended then 'user_suspended' else 'user_reinstated' end,'profile',p_user_id::text,'');
end;
$$;

-- Lock down RPC execution to authenticated users. Admin checks are inside privileged functions.
revoke all on function public.request_trade(uuid) from public, anon;
revoke all on function public.accept_trade(uuid) from public, anon;
revoke all on function public.decline_trade(uuid) from public, anon;
revoke all on function public.cancel_trade(uuid) from public, anon;
revoke all on function public.complete_trade(uuid) from public, anon;
revoke all on function public.close_listing(uuid) from public, anon;
revoke all on function public.moderate_report(uuid,text) from public, anon;
revoke all on function public.moderate_listing(uuid,text) from public, anon;
revoke all on function public.set_user_suspended(uuid,boolean) from public, anon;
grant execute on function public.request_trade(uuid) to authenticated;
grant execute on function public.accept_trade(uuid) to authenticated;
grant execute on function public.decline_trade(uuid) to authenticated;
grant execute on function public.cancel_trade(uuid) to authenticated;
grant execute on function public.complete_trade(uuid) to authenticated;
grant execute on function public.close_listing(uuid) to authenticated;
grant execute on function public.moderate_report(uuid,text) to authenticated;
grant execute on function public.moderate_listing(uuid,text) to authenticated;
grant execute on function public.set_user_suspended(uuid,boolean) to authenticated;

-- Realtime enables near-live trade chat and request updates.
alter table public.trade_messages replica identity full;
alter table public.trade_requests replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.trade_messages;
exception when duplicate_object then null; when undefined_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.trade_requests;
exception when duplicate_object then null; when undefined_object then null;
end $$;
