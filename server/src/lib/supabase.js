import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  console.warn(
    '[supabase] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — admin panel and catalog reads/writes will fail until these are configured.',
  )
}

// Service-role client: bypasses RLS by design. Only ever used server-side —
// never expose this key to the frontend.
export const supabase = url && serviceKey ? createClient(url, serviceKey) : null

export function requireSupabase(res) {
  if (!supabase) {
    res.status(503).json({ error: 'Database not configured (missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)' })
    return null
  }
  return supabase
}
