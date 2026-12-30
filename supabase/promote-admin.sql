-- Run this from the Supabase SQL Editor AFTER the account has signed up.
-- Replace the email below with the exact email address of your trusted owner account.
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where lower(email) = lower('jimmywangtang23@gmail.com')
);

-- Confirm the result. This should return your account and role = admin.
select p.id, p.username, p.role, p.suspended
from public.profiles p
join auth.users u on u.id = p.id
where lower(u.email) = lower('jimmywangtang23@gmail.com');
