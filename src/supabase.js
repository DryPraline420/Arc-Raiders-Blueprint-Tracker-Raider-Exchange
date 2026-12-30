import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
const looksConfigured = Boolean(
  url && key &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) &&
  !url.includes('YOUR_PROJECT') &&
  !key.includes('YOUR_SUPABASE') &&
  !key.includes('YOUR_ANON')
)

export const isSupabaseConfigured = looksConfigured
export const supabase = looksConfigured ? createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null
