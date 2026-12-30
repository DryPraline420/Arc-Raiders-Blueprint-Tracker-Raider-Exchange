# ARC Raiders Blueprint Sync Setup

The tracker calls ARC Tracker's documented endpoint:
`GET https://arctracker.io/api/v2/user/blueprints?locale=en&filter=learned`.

Two different keys are required:
- Raider Exchange app key: `arc_k1_...`. Store only as the Supabase Edge Function secret `ARC_TRACKER_APP_KEY`.
- Each player's personal key: `arc_u1_...`. Create it in ARC Tracker Settings → Developer Access with `blueprints:read` scope.

Do not paste the app key into the player sync box.

## Administrator setup
1. Register Raider Exchange in the ARC Tracker Developer Dashboard and copy the app key starting with `arc_k1_`.
2. Deploy the function:
   ```bash
   supabase login
   supabase link --project-ref kjqglhwrxndcrkpyjrek
   supabase functions deploy sync-arctracker
   ```
3. Set the Supabase Edge Function secret:
   ```bash
   supabase secrets set ARC_TRACKER_APP_KEY=arc_k1_YOUR_REAL_APP_KEY
   ```

## Player setup
1. Open ARC Tracker Settings → Developer Access.
2. Create a personal API key with the `blueprints:read` scope.
3. Copy the full key beginning with `arc_u1_`.
4. Paste it into Raider Exchange → Blueprints → In-game progress sync and select **Sync learned blueprints**.
5. Learned entries merge into the signed-in player's cloud checklist. Manual marks are never cleared by sync.

The input accepts an optional `Bearer ` prefix and strips wrapping quotes and whitespace. Keys are sent over HTTPS for one sync request and are not stored in browser storage or database rows.

## Troubleshooting
- 404: deploy `sync-arctracker` to Supabase project `kjqglhwrxndcrkpyjrek`.
- 503: set `ARC_TRACKER_APP_KEY` to the Raider Exchange `arc_k1_` app key in Supabase Edge Function secrets.
- 401: use the player's `arc_u1_` key, not the app key.
- 403: recreate the personal key with `blueprints:read`.
- 429: wait for ARC Tracker's rate limit to reset.
- No matching entries: check the user's ARC Tracker account has learned blueprints and the key has the required scope.

Steam OpenID does not expose blueprint progress. See [ARC Tracker API documentation](https://arctracker.io/developers/docs).

## Cloud reload
Reload cloud progress reads only `public.blueprint_progress`, so marketplace and reputation table errors cannot block it. If that table is missing, run `supabase/blueprint-progress-cloud-save.sql` in the Supabase SQL Editor.
