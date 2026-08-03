import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Server-side Supabase client using the service-role key. Bypasses RLS.
 * Only ever import this in API routes / server code — never in client
 * components. Unlike the anon clients this THROWS when unconfigured: code
 * that reaches for the admin client has no meaningful no-auth mode.
 *
 * Prefers the unprefixed SUPABASE_URL (vs NEXT_PUBLIC_SUPABASE_URL for the
 * anon clients) so the public pair can be absent without breaking the admin
 * path — but falls back to the public URL, which is the same non-secret value.
 */
export function getAdminSupabase(): SupabaseClient {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  // New-style secret key (sb_secret_...) preferred; legacy service_role JWT
  // still accepted (Supabase deprecates it end of 2026).
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !key) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SECRET_KEY environment variables. ' +
      'Copy .env.example to .env.local and fill in your Supabase credentials.',
    )
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  })
}
