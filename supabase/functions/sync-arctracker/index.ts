import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return json({ error: "Sign in to Raider Exchange first." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!supabaseUrl || !supabaseKey) {
    return json({ error: "Supabase function environment is incomplete. Check SUPABASE_URL and the anon/publishable key." }, 503);
  }

  const sb = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await sb.auth.getUser();
  if (authError || !user) {
    return json({ error: "Your Raider Exchange sign-in has expired. Sign in again." }, 401);
  }

  let body: { userKey?: string; action?: string } = {};
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid sync request body." }, 400);
  }

  const appKey = (Deno.env.get("ARC_TRACKER_APP_KEY") || "").trim();

  // This route checks deployment, secret configuration and public API reachability
  // without exposing either key or calling a user's private endpoint.
  if (body.action === "health") {
    if (!appKey.startsWith("arc_k1_")) {
      return json({
        configured: false,
        error: "ARC_TRACKER_APP_KEY is missing or is not an ARC Tracker app key. Add the arc_k1_ key in Supabase Edge Function secrets.",
      });
    }
    try {
      const probe = await fetch("https://arctracker.io/api/items", {
        method: "GET",
        headers: { "Accept": "application/json" },
        signal: AbortSignal.timeout(10000),
      });
      return json({
        configured: true,
        upstreamReachable: probe.ok,
        upstreamStatus: probe.status,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      return json({
        configured: true,
        upstreamReachable: false,
        error: "The ARC Tracker API host could not be reached from Supabase.",
      });
    }
  }

  if (!appKey.startsWith("arc_k1_")) {
    return json({
      error: "The administrator has not configured ARC_TRACKER_APP_KEY with the Raider Exchange app key (arc_k1_…). Add it under Supabase Edge Function secrets.",
    }, 503);
  }

  const userKey = String(body.userKey || "")
    .trim()
    .replace(/^Bearer\\s+/i, "")
    .replace(/^["']|["']$/g, "")
    .replace(/[\\s\\u200B-\\u200D\\uFEFF]/g, "");

  if (!userKey.startsWith("arc_u1_") || /[^\\x21-\\x7E]/.test(userKey)) {
    return json({
      error: "Enter the full ARC Tracker personal key beginning with arc_u1_. The arc_k1_ key is the app key and belongs in Supabase secrets.",
    }, 400);
  }

  try {
    const upstream = await fetch(
      "https://arctracker.io/api/v2/user/blueprints?locale=en&filter=learned",
      {
        method: "GET",
        headers: {
          "X-App-Key": appKey,
          "Authorization": "Bearer " + userKey,
          "Accept": "application/json",
        },
        signal: AbortSignal.timeout(20000),
      },
    );

    const raw = await upstream.text();
    let result: any;
    try {
      result = JSON.parse(raw);
    } catch {
      result = { message: "ARC Tracker returned a non-JSON response." };
    }

    if (!upstream.ok) {
      const message =
        result?.error?.message ||
        result?.message ||
        "ARC Tracker rejected the sync request.";
      if (upstream.status === 404) {
        return json({
          error: message,
          code: result?.error?.code || "NO_BLUEPRINT_DATA",
          upstreamStatus: 404,
        }, 422);
      }
      const status = [400, 401, 403, 429].includes(upstream.status)
        ? upstream.status
        : upstream.status >= 500 ? 502 : 400;
      return json({
        error: message,
        code: result?.error?.code || null,
        upstreamStatus: upstream.status,
      }, status);
    }

    return json({
      source: "ARC Tracker",
      result: result?.data ?? result,
      meta: result?.meta ?? null,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return json({ error: "ARC Tracker took too long to respond. Wait a moment and try again." }, 504);
    }
    return json({ error: "Could not reach ARC Tracker. Please try again." }, 502);
  }
});
