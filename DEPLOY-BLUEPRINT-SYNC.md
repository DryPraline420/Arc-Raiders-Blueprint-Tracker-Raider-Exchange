# ARC Raiders Blueprint Sync Setup

Raider Exchange supports **on-demand blueprint sync** through ARC Tracker's documented personal blueprint API. It does not read the game process or silently monitor the PC. Each player must authorize access by creating an ARC Tracker personal API key with the `blueprints:read` scope.

## Why not Steam login?

Steam OpenID verifies a Steam identity and returns a SteamID. It does not expose ARC Raiders blueprint progression. This integration uses ARC Tracker's documented user-blueprints endpoint: https://arctracker.io/developers/docs

## Administrator setup

1. Register Raider Exchange as an app in the ARC Tracker Developer Dashboard and copy the app key (starts with `arc_k1_`).
2. Deploy the Supabase Edge Function from the repository:

```bash
supabase login
supabase link --project-ref kjqglhwrxndcrkpyjrek
supabase functions deploy sync-arctracker
supabase secrets set ARC_TRACKER_APP_KEY=arc_k1_YOUR_APP_KEY
```

The app key stays in Supabase Edge Function secrets, never in frontend code. The function checks the caller's Supabase session before making a request.

## Player setup

1. In ARC Tracker Settings → Developer Access, create a personal key with only the `blueprints:read` scope.
2. In Raider Exchange → Blueprints, enter that key (starts with `arc_u1_`) and press **Sync learned blueprints**.
3. The key is sent over HTTPS to the authenticated Supabase function for that request only. It is not stored in browser storage or the database.
4. Learned entries are merged into the account's cloud checklist; existing manual checkboxes are not cleared.

This is an on-demand sync. Click the button again when you want to refresh. Continuous background sync requires a provider push/webhook or companion integration; the documented endpoint is a read API, not a live game session feed.

## Artwork

Only matched ARC Raiders blueprint-card artwork files ending in `_blueprint.png` are shown. If a matching icon is unavailable, the card displays an initials fallback instead of a generic item icon. Data provided by ARC Tracker where applicable: https://arctracker.io/
