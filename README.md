# RAIDER EXCHANGE

**ARC Raiders Blueprint Tracker + Community Exchange** — a React/Vite website with Supabase authentication, shared cloud data, trade conversations, two-party completion, reviews, reporting and administrator moderation.

> Independent community project. Not affiliated with Embark Studios. The website does not connect to Embark/Steam accounts, inspect game inventory, or move items in-game. Follow the game’s rules for any in-game activity.

## What is included

### Player features
- Email/password sign-up, sign-in, sign-out and password-reset email through Supabase Auth.
- Public raider profiles with editable display name and bio.
- 91-item community blueprint checklist with categories, search, learned state and progress saved to the signed-in account (catalog is manually maintained).
- Community listings across **In-game giveaways**, **Real-world fan/community items** and **Squad** recruitment. In-game posts are free drops/giveaways only, not item-for-value trades.
- Create, edit and close your own listings; search and filter the public board.
- Request trades, accept/decline requests, lock the listing after acceptance, cancel and reopen a deal.
- Private trade conversation with Realtime updates.
- Two-party completion confirmation: the trade closes only after both sides confirm.
- One reputation review per participant per completed trade; public star averages and completed-trade counts.
- Safety reports sent to moderators.
- Dark/light theme and accent customization (stored in the current browser, not synced to the account).

### Administrator features
- Moderator-only report queue with review, resolve and dismiss actions.
- Remove and restore listings.
- Suspend and reinstate member accounts.
- Suspending a member cancels their active deals and removes their open listings from public view.
- Moderation audit records in the database.
- Admin access is assigned in the Supabase SQL Editor; users cannot make themselves administrators from the website.


## Important: why clicking `index.html` looked blank

This repository is a **React + Vite source project**, not a single-file HTML website. Opening `index.html` by double-clicking it (a `file://` address) does not run the JSX app. GitHub's file browser also displays `index.html` as source code; it does not host or execute the website. The root `index.html` now displays a clear startup guide instead of an empty screen when opened directly.

**To run locally:** install Node.js 22.12 or newer, then double-click `START-WINDOWS.bat` on Windows or run `./START-MAC.command` on Mac/Linux. The first run installs packages and starts the app at `http://localhost:5173`. You can also run `npm install` followed by `npm run dev` in a terminal.

**To get a public website from GitHub:** this project now includes `.github/workflows/deploy-pages.yml`. Push the project to the `main` branch, add repository Actions secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and set **GitHub → Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Then open the **Actions** tab and select the successful **Deploy GitHub Pages** run; its deployment summary shows the real website URL. GitHub Pages builds with relative asset paths for this repository's project-site URL.

If the two Supabase secrets are not configured yet, the live deployment intentionally displays the Supabase setup instructions. That is expected and is not a blank-page error. The accounts, listings, trades, messaging and moderation features need your own Supabase project to work across visitors.

## Required services

You need your own:
1. **Supabase project** for Auth, PostgreSQL, Row Level Security and Realtime.
2. **GitHub repository** to store the code.
3. **Vercel project** (or another static host) to publish the website.

The app will show a setup screen rather than a blank page when Supabase variables are missing. The public site becomes multi-user only after you configure your own Supabase project.

## First-time setup

### 1. Create the Supabase backend

1. Create a project at <https://supabase.com/dashboard> and save the database password securely.
2. In the project, open **SQL Editor → New query**.
3. Open `supabase/schema.sql` from this repository, copy the entire contents into the SQL Editor and run it.
4. Use a **new/empty Supabase project** for this schema. It creates the tables, triggers, indexes, RLS policies, trade RPC functions and Realtime publication entries. Do not run it again over a live database containing user data.
5. In **Project Settings → API**, copy the Project URL and the anon/public publishable key. The website never needs the `service_role` key.

### 2. Configure authentication

In Supabase, open **Authentication → URL Configuration**:
- Set **Site URL** to your production website URL, for example `https://your-site.vercel.app`.
- Add the production URL to **Redirect URLs**.
- For local development, also add `http://localhost:5173`.
- Choose whether email confirmation is required. If enabled, configure SMTP for dependable delivery and tell users to verify their email before signing in.
- Set conservative Supabase Auth rate limits and require email confirmation at first. This starter does not render an Auth CAPTCHA challenge; do not enable Supabase CAPTCHA until you add the matching front-end challenge integration.

The app supports email/password auth and the Supabase password-reset email flow. It does not implement Google, Discord, Steam or Embark sign-in.

### 3. Promote the first administrator

1. Register your own account on the deployed site and complete email confirmation if enabled.
2. In Supabase **SQL Editor**, open `supabase/promote-admin.sql`.
3. Replace the email placeholder with the exact email used for your account and run the query.
4. Sign out and sign back in. The Moderation page will appear for that account.

Do not allow public users to run this SQL or expose database credentials. Assign additional admins only through trusted database administration.

### 4. Run locally

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

Use Node.js 22.12 or later (or Node 20.19+). Then run:

```bash
npm run dev
```

Open <http://localhost:5173>.

Build and preview:

```bash
npm run build
npm run preview
```

### 5. Publish with GitHub Pages or Vercel

**GitHub Pages:** Follow the Important section above. Once GitHub Pages is set to GitHub Actions, the included workflow builds and publishes the site automatically on pushes to `main`. Add the deployed Pages URL to Supabase Auth Site URL and Redirect URLs.

**Vercel:**
1. Upload the **contents** of this folder to the root of your GitHub repository.
2. In Vercel, choose **Add New → Project** and import that repository. Set the project Node.js version to **22.x**.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. In Vercel **Project → Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon/public publishable key
5. Add the variables to Production and Preview as needed, save, then redeploy.
6. Add your deployed Vercel domain to Supabase Auth URL Configuration.

The app uses tab-based navigation on the root page, so no SPA catch-all rewrite is needed; the static policy pages in `public/` remain directly accessible.

## Database behavior and security

- Email/password authentication is handled by Supabase Auth; public profile rows do not store email addresses or passwords.
- Row Level Security is enabled for every application table.
- Blueprint progress is private to the account owner.
- Trade requests are created and moved between states only through database RPC functions. Accepting a request locks its listing inside a database transaction and declines competing pending requests.
- A listing is reopened when an accepted deal is cancelled. It is closed after both participants confirm completion.
- Trade messages are visible to the two participants, including after a request is closed; new messages are accepted only for pending/accepted requests. Realtime updates require `trade_messages` and `trade_requests` to be included in the `supabase_realtime` publication; the schema adds both.
- Reviews are accepted only for completed trades and are unique per trade/reviewer.
- Members cannot change their role, suspension flag or verified trade count through the client.
- Moderator functions check the administrator role in the database, not just in the interface.
- The browser receives only the Supabase anon/public key. **Never put the service-role key in Vercel frontend variables or source code.**

## Game-policy boundary (important)

The In-game listing category is limited to free drops/giveaways and co-op coordination. The database constraint limits In-game posts to **Offering**, **Free giveaway wanted** and **Looking for players**; the form does not offer generic value-seeking listings in this category. Do not use the website to arrange in-game item sales, swaps for goods/services, account sales or any exchange for something of value. Embark’s [Ban and Enforcement Policy](https://id.embark.games/arc-raiders/support/faq/161-ban-and-enforcement-policy) states that trading in-game items for anything of value, whether real money or otherwise, is prohibited. Real-world listings are only for lawful physical fan/community items and must not be used for game items or accounts.

## What this website does not do

- No official ARC Raiders / Embark / Steam account integration or game inventory sync.
- No automatic verification that a player owns an item or blueprint.
- No in-game item transfer, item delivery or game matchmaking API.
- No real-money checkout, payment processing, escrow, shipping labels or buyer protection. Real-world listings are community posts only; parties arrange lawful payment and delivery independently.
- No guarantee that another member will perform a trade. Use reports and reviews, avoid off-platform pressure and never share passwords, one-time codes or financial account data.

## Customizing the blueprint catalog

The 91-item starter catalog is maintained in `src/App.jsx` in the `BLUEPRINTS` array. It is a community-maintained list based on the [ARC Raiders Wiki blueprint category](https://arcraiders.wiki/wiki/Category:Blueprints), not an official feed and not guaranteed to remain complete after game updates. Verify names and additions before updating it. The app stores progress by blueprint name; changing an existing name will create a new progress key for that entry.

## Website policy pages

The site Settings page links to `./terms.html`, `./privacy.html` and `./community-rules.html`. These static pages are included in `public/`. The Terms and Privacy files deliberately contain `[BRACKETED PLACEHOLDERS]`; the operator must complete them to describe the real business, jurisdiction, contact details, privacy practices, providers and user-rights process. The app currently does not have self-service account deletion.

## Before opening to the public

- Run the SQL on the intended Supabase project and verify all setup instructions.
- Test sign-up, email confirmation, sign-in, password reset and sign-out.
- Test a trade with two separate user accounts and browsers: request → accept → messages → both completion confirmations → review.
- Test report creation, admin moderation, listing removal/restore and user suspend/reinstate.
- Set Auth rate limits, configure email delivery, and review your Supabase spend limits/backups. Add a frontend CAPTCHA challenge integration before enabling Supabase CAPTCHA.
- Add your organization’s real Privacy Policy and Terms of Use before public launch. The files in `docs/` are operational guidance, not legal advice.

## Troubleshooting

**Setup screen appears:** one or both Vercel variables are missing/incorrect. Add them and redeploy.

**Sign-up works but sign-in does not:** if email confirmation is enabled, confirm the address first. Check Supabase Auth logs and SMTP delivery.

**Moderation page is missing:** promote your own account using `supabase/promote-admin.sql`, then sign out and back in.

**Chat does not update live:** confirm that Realtime is enabled and both tables are included in the `supabase_realtime` publication. Refresh also reloads cloud data.

**Username already taken:** choose another public handle. Usernames are unique without case sensitivity.

**Database schema mismatch:** this setup is for a new Supabase project. The earlier starter ZIP used a different schema; use a fresh project rather than mixing the old schema with this one.
