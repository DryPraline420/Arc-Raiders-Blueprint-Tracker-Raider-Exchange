# Deploy ARC Raiders ExchangeVault

1. In `supabase/setup.sql`, replace `YOUR_OWNER_EMAIL@example.com` with the email for your owner account.
2. Run the entire `supabase/setup.sql` file once in Supabase → SQL Editor. This is the **only SQL file**; it creates and repairs the application schema, RLS policies, trade RPC functions, indexes and the 91-blueprint name migration.
3. In Supabase Authentication → URL Configuration, set the Site URL to your Vercel domain and add the production domain to Redirect URLs.
4. In Vercel → Settings → Environment Variables, add:
   - `VITE_SUPABASE_URL`: Supabase Project URL.
   - `VITE_SUPABASE_ANON_KEY`: public anon key, or `VITE_SUPABASE_PUBLISHABLE_KEY`: current publishable key.
5. Set the Vercel project to Vite, build command `npm run build`, output directory `dist`, root directory `.`.
6. Redeploy the latest GitHub commit.

Players use the same login on every device. Blueprints, posts, trades, messages, reviews and reputation load from their account. JSON is an optional blueprint-progress backup, not the primary data store.

Never expose the Supabase service-role or secret key to the browser.
