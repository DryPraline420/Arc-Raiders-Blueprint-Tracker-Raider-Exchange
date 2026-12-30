import { createClient } from '@supabase/supabase-js'

// The project URL is public and was provided for this deployment.
// Vercel can override it, but the known project URL is the safe default.
const url = (
  import.meta.env.VITE_SUPABASE_URL ||
  'https://kjqglhwrxndcrkpyjrek.supabase.co'
).trim()

// Supabase's current dashboard uses publishable keys; older projects use anon JWT keys.
// Accept either variable name so an otherwise-correct Vercel setup is not silently ignored.
const key = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLIC_KEY ||
  ''
).trim()

const looksLikePublicKey = key.startsWith('sb_publishable_') || key.startsWith('eyJ')
export const configured = Boolean(
  url.startsWith('https://') &&
  url.includes('.supabase.co') &&
  looksLikePublicKey
)
export const supabase = configured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null
