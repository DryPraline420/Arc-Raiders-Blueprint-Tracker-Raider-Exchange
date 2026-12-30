import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign in is required." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const appKey = Deno.env.get("ARC_TRACKER_APP_KEY");
  if (!supabaseUrl || !supabaseAnonKey || !appKey) {
    return json({ error: "Sync service is not configured. An administrator must set ARC_TRACKER_APP_KEY in Supabase Edge Function secrets." }, 503);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return json({ error: "Your session could not be verified. Sign in again." }, 401);

  let body: { userKey?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }

  const userKey = String(body.userKey || "").trim();
  if (!/^arc_u1_[A-Za-z0-9_-]+$/.test(userKey)) {
    return json({ error: "Enter a valid ARC Tracker personal key (arc_u1_…)."}, 400);
  }

  try {
    const upstream = await fetch("https://arctracker.io/api/v2/user/blueprints?locale=en", {
      method: "GET",
      headers: {
        "X-App-Key": appKey,
        "Authorization": `Bearer ${userKey}`,
        "Accept": "application/json",
      },
    });
    const raw = await upstream.text();
    let result: unknown;
    try { result = JSON.parse(raw); } catch { result = { message: "ARC Tracker returned a non-JSON response." }; }
    if (!upstream.ok) {
      const message = (result as { error?: { message?: string }; message?: string })?.error?.message
        || (result as { message?: string })?.message
        || "ARC Tracker rejected the sync request.";
      return json({ error: message, upstreamStatus: upstream.status }, upstream.status === 429 ? 429 : 502);
    }
    // API keys are never logged or persisted. Return only the authorized progress data.
    return json({ source: "ARC Tracker", result: (result as { data?: unknown })?.data ?? result });
  } catch {
    return json({ error: "Could not reach ARC Tracker. Please try again." }, 502);
  }
});
