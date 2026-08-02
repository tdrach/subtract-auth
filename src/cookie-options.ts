// Shared-session ("sign in with Subtract") cookie scope.
//
// When NEXT_PUBLIC_AUTH_COOKIE_DOMAIN is set to a parent domain (e.g.
// ".subtract.design"), the session cookie is shared by every app on that
// domain's subdomains — sign in once anywhere, signed in everywhere. All apps
// must point at the SAME Supabase project for this to mean anything.
//
// Leave it UNSET:
//   - in local dev (secure cookies + a domain don't work on http://localhost)
//   - for products that should keep their sessions isolated (host-only
//     cookies) even while sharing this code — e.g. a product with its own
//     Supabase project and user pool.
//
// Security note: a parent-domain cookie is readable by every subdomain, so
// only use it on domains that host exclusively first-party apps.

export function sharedCookieOptions() {
  const domain = process.env.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN
  if (!domain) return undefined
  return {
    cookieOptions: {
      domain,
      path: '/',
      sameSite: 'lax' as const,
      secure: true,
    },
  }
}
