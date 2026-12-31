do $$
declare
  new_listing_id uuid;
  admin_role text;
begin
  if not exists(select 1 from public.profiles where id='00000000-0000-0000-0000-000000000001' and role='admin') then
    raise exception 'Owner email was not promoted to admin';
  end if;
  if not exists(select 1 from public.profiles where id='00000000-0000-0000-0000-000000000002' and role='user') then
    raise exception 'Legacy member role was not normalized to user';
  end if;
  if not exists(select 1 from public.blueprint_progress where user_id='00000000-0000-0000-0000-000000000002' and blueprint_name='Anvil' and learned) then
    raise exception 'Legacy blueprint_key progress was not migrated';
  end if;
  if not exists(select 1 from public.listings where id='00000000-0000-0000-0000-000000000101' and user_id=owner_id) then
    raise exception 'Legacy listings.owner_id was not synchronized to user_id';
  end if;
  if not exists(select 1 from public.trades where id='00000000-0000-0000-0000-000000000201' and status='pending') then
    raise exception 'Legacy trade request was not migrated';
  end if;
  if not exists(select 1 from public.messages where id='00000000-0000-0000-0000-000000000301') then
    raise exception 'Legacy trade message was not migrated';
  end if;
  if not exists(select 1 from public.reviews where id='00000000-0000-0000-0000-000000000401') then
    raise exception 'Legacy review was not retained';
  end if;
  if not exists(select 1 from public.reports where id='00000000-0000-0000-0000-000000000501' and status='reviewed') then
    raise exception 'Legacy report status was not normalized';
  end if;
  insert into public.listings(user_id,title,category,listing_type,item_name,description,trade_notes,status)
  values('00000000-0000-0000-0000-000000000002','New app listing','Squad','Offering','','This row confirms owner compatibility on new inserts.','','open')
  returning id into new_listing_id;
  if not exists(select 1 from public.listings where id=new_listing_id and owner_id='00000000-0000-0000-0000-000000000002') then
    raise exception 'New app listings.user_id did not populate legacy owner_id';
  end if;
  insert into public.blueprint_progress(user_id,blueprint_name,learned)
  values('00000000-0000-0000-0000-000000000002','New Blueprint',true);
  if not exists(select 1 from public.blueprint_progress where user_id='00000000-0000-0000-0000-000000000002' and blueprint_key='New Blueprint') then
    raise exception 'New app blueprint progress did not populate legacy blueprint_key';
  end if;
  insert into public.live_visitors(session_id,user_id,username,last_seen)
  values('00000000-0000-0000-0000-000000000601','00000000-0000-0000-0000-000000000002','LegacyRaider',now());
  insert into public.workbench_progress(user_id,station_key,completed_levels,checked_materials)
  values('00000000-0000-0000-0000-000000000002','gunsmith',array[1], '{"1:Metal Parts":true}'::jsonb);
  insert into public.quest_progress(user_id,quest_id,completed,completed_at,completed_objectives)
  values('00000000-0000-0000-0000-000000000002','picking-up-the-pieces',true,now(),array['o1','o2']);
  if not exists(select 1 from public.workbench_progress where user_id='00000000-0000-0000-0000-000000000002' and station_key='gunsmith') then
    raise exception 'Workbench persistence table is missing';
  end if;
  if not exists(select 1 from public.quest_progress where user_id='00000000-0000-0000-0000-000000000002' and quest_id='picking-up-the-pieces' and completed and completed_objectives=array['o1','o2']) then
    raise exception 'Quest objective persistence is missing';
  end if;
  if not exists(select 1 from public.live_visitors where session_id='00000000-0000-0000-0000-000000000601' and username='LegacyRaider') then
    raise exception 'Live visitor heartbeat table is missing';
  end if;
end;
$$;

insert into auth.users(id,email,raw_user_meta_data) values
('00000000-0000-0000-0000-000000000003','lopezfabian2375@gmail.com','{"username":"OwnerSecond"}'::jsonb);
do $$
begin
  if not exists(select 1 from public.profiles where id='00000000-0000-0000-0000-000000000003' and role='admin') then
    raise exception 'New signup with owner email was not promoted to admin';
  end if;
end;
$$;
