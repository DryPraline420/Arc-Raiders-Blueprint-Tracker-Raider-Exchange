# ARC Raiders ExchangeVault

ARC Raiders ExchangeVault is an independent community platform for blueprint tracking, free in-game giveaways/co-op, squad posts, real-world fan-item listings, trade requests, private trade chat, reviews, reputation and moderation.

## One-time Supabase setup — one SQL file only

1. Open `supabase/setup.sql` in GitHub.
2. Replace `YOUR_OWNER_EMAIL@example.com` in the owner-email setting near the top with the email address you will use for the ExchangeVault owner account.
3. Open Supabase → SQL Editor, paste the complete file and run it once. It creates or repairs all required tables, account policies, trade-locking functions and indexes, preserves existing records, and migrates corrected blueprint names.
4. The script promotes the matching existing owner account to admin. If that email registers later, the signup trigger grants the admin role automatically. No second SQL file is needed.

## Connect Vercel

In Vercel → Project Settings → Environment Variables, set these for Production (and Preview if needed):
- `VITE_SUPABASE_URL`: Supabase Project URL.
- `VITE_SUPABASE_ANON_KEY`: public anon key, or use `VITE_SUPABASE_PUBLISHABLE_KEY` for a current publishable key.

Never put the Supabase service-role or secret key in a `VITE_` variable. Redeploy after changing environment variables. Use Vite, build command `npm run build`, output directory `dist`.

In Supabase Authentication → URL Configuration, set the Site URL to your Vercel domain and add the production domain to Redirect URLs.

## How saved data follows the player

Supabase is the shared source of truth, keyed to each signed-in account:
- Blueprints: `blueprint_progress.user_id`.
- Listings: `listings.user_id`.
- Trades: `trades.owner_id` and `trades.requester_id`.
- Messages: linked to trade IDs and the signed-in sender.
- Reviews and reputation: linked to participant account IDs.
- Reports and profiles: linked to the same auth account.

Public registration is open to every visitor; there is no invitation list or owner approval step. Anyone can reach the website and create an account using the sign-up form. Supabase email confirmation may still be required if enabled in Authentication settings. Signing in is required for saved progression and community features.

Players sign in with the same account on another browser or device and ExchangeVault restores their profile, blueprints, workbench levels and materials, quest/objective progress, listings, trades, messages, reviews and reputation. Use **Refresh data** to reload all workspace sections.

Blueprint progress also has **Save progress (.json)** and **Load progress (.json)** as an optional portable checklist backup. JSON is a manual backup/restore option; cloud account saving remains automatic. There is no ARC Tracker key or sync option.

## Included

- 91-entry blueprint catalogue with reversible learned highlights, Missing/Learned views, categories, search, sort and bulk actions.
- Automatic account-backed progress saving and JSON backup/restore.
- ExchangeVault community board for in-game free giveaways/co-op, legitimate real-world fan items and squad recruitment.
- Trade requests, accept/decline/cancel/complete workflows, listing locks and private trade messages.
- Completed-trade reviews, one-time +1 reputation, reports and admin moderation.
- Nine theme presets, font options, custom backgrounds and appearance controls.
- Discord community: https://discord.gg/cnEuFMJDqW

## Local development

Copy `.env.example` to `.env.local`, add your public Supabase URL and anon/publishable key, then run `npm install` and `npm run dev`.

## Safety boundaries

In-game posts are only for free giveaways and co-op; never exchange in-game items or accounts for money, goods, services or anything of value. Real-world posts are for legitimate fan items only. ExchangeVault does not process payments, provide escrow or arrange shipping. This independent fan project is not affiliated with Embark Studios.
