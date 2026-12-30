-- Cloud blueprint progress setup and policy repair. Existing progress rows are preserved.
create table if not exists public.blueprint_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  blueprint_name text not null,
  learned boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, blueprint_name)
);
alter table public.blueprint_progress enable row level security;
drop policy if exists "blueprint owner read" on public.blueprint_progress;
create policy "blueprint owner read" on public.blueprint_progress
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "blueprint owner write" on public.blueprint_progress;
create policy "blueprint owner write" on public.blueprint_progress
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.blueprint_progress to authenticated;
notify pgrst, 'reload schema';
