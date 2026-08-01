// Email-link landing route handlers. Apps re-export these:
//
//   src/app/auth/confirm/route.ts:   export { authConfirmGET as GET } from '@subtract/auth/routes'
//   src/app/auth/callback/route.ts:  export { authCallbackGET as GET } from '@subtract/auth/routes'
//
// /auth/confirm — token_hash flow. The emailed link carries a server-
// verifiable one-time token, so signing in works in ANY browser — Gmail's
// in-app view, a different device — unlike the PKCE ?code= exchange, which
// only works in the browser that requested the email (the code_verifier
// cookie lives there). Requires the Supabase email templates to link to
//   {{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email
// Until the templates are updated (or for stale emails), links arrive as
// ?code= instead — the PKCE fallback keeps those working.
//
// /auth/callback — plain PKCE ?code= landing for older links.

import { NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { getServerSupabase } from './server'

// Behind a CDN (Netlify, some Vercel setups) request.url carries the INTERNAL
// deploy host — a redirect there lands where the session cookie doesn't exist
// (a login loop). The forwarded headers carry the host the user actually hit.
function requestOrigin(request: Request): string {
  const host = request.headers.get('x-forwarded-host') ?? new URL(request.url).host
  const proto = request.headers.get('x-forwarded-proto') ?? 'https'
  return `${proto}://${host}`
}

// Same-origin paths only — `next` comes off the wire ("//evil.com" would
// otherwise resolve absolute in the redirect).
function safeNext(searchParams: URLSearchParams): string {
  const rawNext = searchParams.get('next') ?? '/'
  return rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/'
}

export async function authConfirmGET(request: Request) {
  const { searchParams } = new URL(request.url)
  const origin = requestOrigin(request)
  const tokenHash = searchParams.get('token_hash')
  const type = (searchParams.get('type') ?? 'email') as EmailOtpType
  const code = searchParams.get('code')
  const next = safeNext(searchParams)

  const supabase = await getServerSupabase()
  if (supabase) {
    if (tokenHash) {
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      if (!error) return NextResponse.redirect(`${origin}${next}`)
    } else if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return NextResponse.redirect(`${origin}${next}`)
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`)
}

export async function authCallbackGET(request: Request) {
  const { searchParams } = new URL(request.url)
  const origin = requestOrigin(request)
  const code = searchParams.get('code')
  const next = safeNext(searchParams)

  if (code) {
    const supabase = await getServerSupabase()
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return NextResponse.redirect(`${origin}${next}`)
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`)
}
