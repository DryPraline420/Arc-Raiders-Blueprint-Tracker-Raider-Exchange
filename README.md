# Raider Exchange

ARC Raiders community project: blueprint tracking, giveaway/squad posts, trades, private trade chat, reviews and moderation.

## Deploy on Vercel
1. In Supabase SQL Editor, run `supabase/schema.sql`.
2. In Supabase Authentication → URL Configuration, set the Site URL to your Vercel domain and add that domain to Redirect URLs.
3. In Vercel → Settings → Environment Variables, set:
   - `VITE_SUPABASE_URL`: Project URL
   - `VITE_SUPABASE_ANON_KEY`: public anon/publishable key
4. Redeploy the latest GitHub commit. Framework Vite, build command `npm run build`, output folder `dist`, root directory `.`.
5. Register your account, edit the email placeholder in `supabase/promote-admin.sql`, and run it in Supabase SQL Editor to grant your own account administrator access.

## Local development
Copy `.env.example` to `.env.local`, fill in the two public Supabase values, then run `npm install`, `npm run dev`.

## Included
- Account sign up / sign in through Supabase Auth
- 91-entry blueprint tracker with cloud-saved progress
- Community exchange: free in-game giveaways, fan-item posts and squad recruitment
- Trade requests, accept / decline / cancel / complete and listing locks
- Participant-only trade messages
- Completed-trade reviews and reputation
- Reports and administrator moderation
- Profile settings

## Important boundaries
In-game posts are for free giveaways and co-op coordination only. Do not trade in-game items or accounts for money, goods, services or anything of value. Real-world posts are for legitimate fan items only; the site does not collect payments, provide escrow or arrange shipping. It does not connect to Steam/Embark, read inventory or transfer in-game items.

Review Terms and Privacy with your own legal adviser before operating a public service. The app is a community tool, not affiliated with Embark Studios.


## Blueprint catalogue
The tracker contains all 91 current ARC Raiders blueprints in eight groups: 19 weapons, 25 weapon mods, 8 augments, 4 gun parts, 20 grenades and traps, 3 medical items, 11 gadgets and 1 key. The production build verifies the total, uniqueness and each category count.
After deploying the 91-item catalogue, run `supabase/blueprints-91-migration.sql` once to preserve learned progress for older names corrected in the updated list.


## Blueprint sync
The Blueprints page has All, Missing and Learned views, a checkbox for every blueprint and optional player-authorized ARC Tracker sync. See [DEPLOY-BLUEPRINT-SYNC.md](DEPLOY-BLUEPRINT-SYNC.md) for setup.


## Blueprint cloud saving
Blueprint checkboxes are saved per signed-in user in `public.blueprint_progress`. The app reads progress on sign-in and upserts each checkbox change immediately, so progress persists after closing the browser and returns on another device after signing into the same account. If an existing Supabase project was provisioned before this table/policy was installed, run `supabase/blueprint-progress-cloud-save.sql` once in the SQL Editor.

## Theme workbench
The Settings tab follows the supplied Raider Blueprint Tracker reference. It provides nine presets, nine font choices, editable background/panel/border/accent/text colors, panel opacity, corner radius, 1–4 blueprint columns, three card sizes, game-art/custom image URL or upload backgrounds, glow control, and theme import/export. Appearance is saved locally in the current browser.

## Credits and community
The Credits tab lists `jwt-cxtxms` and `jimmywangtang`. The Discord banner uses the invite supplied by the project owner.
