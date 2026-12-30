-- Preserve learned progress while updating old checklist names.
-- Run once in Supabase SQL Editor after deploying the 91-blueprint catalogue.
with renamed(old_name,new_name) as (
  values
    ('Angled Grip I','Angled Grip II'),
    ('Compensator I','Compensator II'),
    ('Extended Shotgun Mag I','Extended Shotgun Mag II'),
    ('Trigger Nade','Trigger ''Nade')
)
insert into public.blueprint_progress(user_id,blueprint_name,learned,updated_at)
select p.user_id,r.new_name,p.learned,p.updated_at
from public.blueprint_progress p
join renamed r on r.old_name=p.blueprint_name
on conflict(user_id,blueprint_name) do update
set learned=public.blueprint_progress.learned or excluded.learned,
    updated_at=greatest(public.blueprint_progress.updated_at,excluded.updated_at);

delete from public.blueprint_progress
where blueprint_name in ('Angled Grip I','Compensator I','Extended Shotgun Mag I','Trigger Nade');
