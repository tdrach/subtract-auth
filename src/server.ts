// Server Supabase client (anon key + auth cookie) for Server Components and
// Route Handlers. Reads the session from cookies via @supabase/ssr. Returns
// null when auth isn't configured (see client.ts) so callers can no-auth.

import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { sharedCookieOptions } from './cookie-options'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
// Publishable key preferred; legacy anon JWT accepted (see client.ts).
const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && anon)

export async function getServerSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return null
  const cookieStore = await cookies()
  return createServerClient(url!, anon!, {
    ...sharedCookieOptions(),
    cookies: {
      getAll() { return cookieStore.getAll() },
      setAll(toSet) {
        // Writing cookies from a Server Component throws — the middleware owns
        // session refresh, so ignore failures here.
        try { toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } catch { /* read-only context */ }
      },
    },
  })
}

/** The signed-in user (or null), for server-side gating. */
export async function getServerUser() {
  const sb = await getServerSupabase()
  if (!sb) return null
  const { data } = await sb.auth.getUser()
  return data.user
}
