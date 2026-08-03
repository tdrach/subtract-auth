'use client'

// Browser Supabase client (anon key + the user's session cookie). Used by
// components for auth and, where an app opts into the RLS model, for direct
// CRUD — Row-Level Security scopes every query to the signed-in user, so no
// service-role key ever reaches the browser.
//
// Auth is OPTIONAL: when the NEXT_PUBLIC_* vars aren't set the app runs in
// "no-auth" mode so local dev works before the Supabase project is wired up.
// getBrowserSupabase() returns null in that case.

import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { sharedCookieOptions } from './cookie-options'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
// New-style publishable key (sb_publishable_...) preferred; legacy anon JWT
// still accepted (Supabase deprecates it end of 2026).
const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** True when the public Supabase env vars are present (auth enabled). */
export const supabaseConfigured = Boolean(url && anon)

let client: SupabaseClient | null = null

export function getBrowserSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null
  if (!client) client = createBrowserClient(url!, anon!, sharedCookieOptions())
  return client
}
