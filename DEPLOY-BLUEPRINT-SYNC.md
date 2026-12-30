# ARC Raiders Blueprint Sync Setup

Raider Exchange reads learned blueprint progress from ARC Tracker's authenticated API:
`GET https://arctracker.io/api/v2/user/blueprints?locale=en&filter=learned`.

There are three separate pieces in this process:

1. **ARC Tracker Link** connects your Steam/Epic/Xbox game account to your ARC Tracker account and imports blueprints from the game. Install it from https://arctracker.io/app, link the game account and run Sync now.
2. **Player personal API key** starts with `arc_u1_`. Create it in ARC Tracker Settings → Developer Access with the `blueprints:read` scope. This lets Raider Exchange read that player's ARC Tracker progress.
3. **Raider Exchange app key** starts with `arc_k1_`. It identifies this website and must be configured only as the Supabase Edge Function secret `ARC_TRACKER_APP_KEY`. It is never entered in the player field.

## Administrator setup

1. Register Raider Exchange in the ARC Tracker Developer Dashboard and copy the app key beginning with `arc_k1_`.
2. From the project repository, deploy the Supabase function:
   ```bash
   supabase login
   supabase link --project-ref kjqglhwrxndcrkpyjrek
   supabase functions deploy sync-arctracker
   ```
3. Add the app key to Supabase Edge Function secrets:
   ```bash
   supabase secrets set ARC_TRACKER_APP_KEY=arc_k1_YOUR_REAL_APP_KEY
   ```
4. On Raider Exchange → Blueprints, use **Test sync service**. It verifies that the function is deployed, the app-key secret exists and ARC Tracker's public API is reachable.

## Player setup

1. Install ARC Tracker Link and link the store account used for ARC Raiders.
2. Wait for ARC Tracker Link to import your game blueprint progress to your ARC Tracker account.
3. In ARC Tracker Settings → Developer Access, create a personal key with `blueprints:read`.
4. Paste the full `arc_u1_` key into Raider Exchange → Blueprints and select **Sync learned blueprints**.

The form accepts an optional `Bearer ` prefix and strips wrapping quotes and spaces. The personal key is sent over HTTPS for one request and is not saved in browser storage, database rows or logs. Imported learned blueprints are merged into the player's Raider Exchange cloud progress.

## Troubleshooting

- **Test says function missing / 404:** deploy `sync-arctracker` to Supabase project `kjqglhwrxndcrkpyjrek`.
- **Test says app key missing / 503:** configure `ARC_TRACKER_APP_KEY` as a Supabase Edge Function secret.
- **401:** verify both app key and personal user key.
- **403:** ensure the personal API key has `blueprints:read`.
- **No blueprint data / 422:** first use ARC Tracker Link to sync your game account, then try again.
- **429:** ARC Tracker rate limit exceeded; wait for its reset time.
- **No names match:** confirm ARC Tracker Link has imported your learned blueprints and the personal key is reading that account.

Steam sign-in by itself does not give Raider Exchange blueprint progress. ARC Tracker Link is the component that imports game progress into ARC Tracker. See https://arctracker.io/developers/docs.

## Cloud checklist

Manual learned/missing marks save to `public.blueprint_progress`. If the table is missing, run `supabase/blueprint-progress-cloud-save.sql` in Supabase SQL Editor.
