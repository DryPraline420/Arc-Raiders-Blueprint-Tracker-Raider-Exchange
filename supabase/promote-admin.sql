-- Run only after registering your own trusted account. Replace the email.
update public.profiles p set role='admin'
from auth.users u
where p.id=u.id and lower(u.email)=lower('YOUR_OWNER_EMAIL@example.com');

-- Verify:
select u.email,p.username,p.role from public.profiles p
join auth.users u on u.id=p.id
where p.role='admin';
