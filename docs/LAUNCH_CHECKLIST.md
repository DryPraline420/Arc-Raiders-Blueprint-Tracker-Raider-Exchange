# Launch checklist

## Backend
- [ ] New Supabase project created.
- [ ] `supabase/schema.sql` executed successfully.
- [ ] Project URL and anon/public publishable key copied; service-role key kept private.
- [ ] Supabase Auth Site URL and Redirect URLs configured.
- [ ] Email confirmation and SMTP behavior tested.
- [ ] Auth rate limits and email delivery configured. Add a front-end CAPTCHA challenge before enabling Supabase CAPTCHA.
- [ ] Realtime enabled for `trade_messages` and `trade_requests`.
- [ ] Owner account promoted with `supabase/promote-admin.sql`.

## Hosting
- [ ] Code pushed to GitHub.
- [ ] Vercel project imports the correct repository.
- [ ] Build command is `npm run build` and output directory is `dist`.
- [ ] Both Vite Supabase variables configured for the correct environments.
- [ ] Production deployment completes successfully.
- [ ] Production domain is added to Supabase Auth Redirect URLs.

## Two-account acceptance test
- [ ] User A and User B can register, confirm email and sign in in separate browsers.
- [ ] User A can create and edit an open listing.
- [ ] User B can see the listing and request a trade.
- [ ] User A can accept it and the listing becomes locked to that deal.
- [ ] Both users can message in the private trade thread.
- [ ] One confirmation alone does not complete the deal.
- [ ] The second confirmation completes the trade and closes the listing.
- [ ] Both users can review the other participant once.
- [ ] A user can submit a safety report.
- [ ] Admin can review/dismiss a report, remove/restore a listing and suspend/reinstate a member.
- [ ] Suspended users cannot create listings or message, and their public listings disappear.
- [ ] In-game listing posts are clearly marked free-only; database limits in-game listing types to `Offering`, `Free giveaway wanted` and `Looking for players`.

## Public launch
- [ ] Replace sample wording/catalog as needed.
- [ ] Replace placeholders in `public/privacy.html` and `public/terms.html`, review with qualified counsel and publish final policies. Do not launch with template placeholders.
- [ ] Confirm the operator support/privacy contacts and account deletion request process are real and monitored.
- [ ] Review local consumer, privacy and marketplace rules with qualified counsel.
- [ ] Establish a contact address and moderation response process.
- [ ] Set database backups, spend alerts and abuse monitoring.
