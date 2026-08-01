// Refresh the Supabase auth session on every request (the @supabase/ssr
// pattern). No-op when auth isn't configured. Keeps the session cookie fresh
// so Server Components see an up-to-date user.
//
// Deliberately does NOT gate routes — gating happens per-page in Server
// Components (`if (!(await getServerUser())) redirect('/login')`), which keeps
// public/protected knowledge next to the page it protects.
//
// App wiring (src/middleware.ts):
//   export { updateSession as middleware, AUTH_MIDDLEWARE_CONFIG as config } from '@subtract/auth/middleware'

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() { return request.cookies.getAll() },
      setAll(toSet) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value))
        // Reassigning is the subtle-but-required part of the pattern: the
        // refreshed request cookies must be baked into a NEW response.
        response = NextResponse.next({ request })
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  // Touch the session so expired tokens refresh into the response cookies.
  await supabase.auth.getUser()
  return response
}

/** Skip static assets; run everywhere else. */
export const AUTH_MIDDLEWARE_CONFIG = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?|wasm)$).*)'],
}
