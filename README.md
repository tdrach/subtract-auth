# @subtract/auth

Supabase magic-link authentication shared across Subtract products (extracted
from Flatland's auth layer). No passwords, no third-party auth provider: users
enter an email, click a one-time link, and land signed in. Sessions live in
cookies via `@supabase/ssr`; server components gate pages per-route.

**Shared code; shared accounts are opt-in.** Each product points this package
at a Supabase project via env vars. Products that share one project share one
account pool ("a Subtract account"); products with their own project keep an
isolated user base. Both consume the identical package.

**Shared session across subdomains ("sign in with Subtract"):** products that
share a Supabase project *and* live under one parent domain can also share the
session cookie — sign in once on any of them, signed in on all. Set:

```bash
NEXT_PUBLIC_AUTH_COOKIE_DOMAIN=.subtract.design
```

Rules: set it only in production (secure cookies + a domain don't work on
http://localhost), only on apps pointing at the shared project, and never on a
product that should keep its sessions isolated (leave it unset → host-only
cookie). A parent-domain cookie is readable by every subdomain, so the domain
must host exclusively first-party apps.

Like `@subtract/ds`, this package ships TypeScript **source** and is installed
straight from GitHub. Consumers transpile it.

---

## Install

```bash
npm install github:tdrach/subtract-auth
```

`next.config.ts`:

```ts
transpilePackages: ['@subtract/auth'],
```

`.env.local` (the anon pair and the admin pair are deliberately separate — see
`src/admin.ts`):

```bash
# Public — safe to expose; absent = the app runs in no-auth mode.
# New-style publishable key (sb_publishable_...); legacy NEXT_PUBLIC_SUPABASE_ANON_KEY also accepted.
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

# Server-only — bypasses RLS. Only if the app uses the admin client.
# New-style secret key (sb_secret_...); legacy SUPABASE_SERVICE_ROLE_KEY also accepted.
SUPABASE_URL=
SUPABASE_SECRET_KEY=
```

## Wire into an app

Three files, all thin re-exports:

```ts
// src/middleware.ts — refreshes the session cookie; does NOT gate routes.
// The `config` must be defined inline: Next.js statically parses it and
// can't follow a re-export.
export { updateSession as middleware } from '@subtract/auth/middleware'

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?|wasm)$).*)'],
}
```

```ts
// src/app/auth/confirm/route.ts — token_hash landing (works in any browser)
export { authConfirmGET as GET } from '@subtract/auth/routes'
```

```ts
// src/app/auth/callback/route.ts — PKCE ?code= landing for stale links
export { authCallbackGET as GET } from '@subtract/auth/routes'
```

The login page stays in the app (it's product UI). The pattern, using
`@subtract/ds`:

```tsx
'use client'
import { getBrowserSupabase, supabaseConfigured } from '@subtract/auth/client'

const supabase = getBrowserSupabase()
await supabase.auth.signInWithOtp({
  email,
  options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
})
```

Handle `/login?error=auth` (a bounced link redirects there) with a human
message, and show a "check your inbox" state after send. Flatland's
`src/app/login/page.tsx` is the reference implementation.

## Gate pages

```ts
import { getServerUser, supabaseConfigured } from '@subtract/auth/server'

// in a Server Component
if (supabaseConfigured && !(await getServerUser())) redirect('/login')
```

Server-side data with the user's own credentials (RLS applies):

```ts
import { getServerSupabase } from '@subtract/auth/server'
```

Service-role access (API routes only, bypasses RLS, throws if unconfigured):

```ts
import { getAdminSupabase } from '@subtract/auth/admin'
```

Sign out, from a client component:

```ts
getBrowserSupabase()?.auth.signOut()
```

## Supabase project setup (per product)

1. Create the project; enable **Email** auth (magic link) in Auth → Providers.
2. Auth → URL Configuration: set Site URL to production, and add redirect URLs
   for `https://<prod>/auth/confirm`, `https://<prod>/auth/callback`, and the
   `http://localhost:3000` equivalents.
3. Auth → Email Templates: paste `supabase/templates/*.html` (Magic Link,
   Confirm signup, Reset Password), find-and-replacing `APP_NAME` first. The
   link shape inside them — `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=…`
   — is a contract with `/auth/confirm`; don't change it.
4. Copy the four env vars into the app's `.env.local` and the host's env UI.

## Design notes

- **No-auth mode:** the browser/server clients return `null` (and
  `supabaseConfigured` is `false`) when the `NEXT_PUBLIC_*` vars are unset, so
  local dev works before a Supabase project exists. Only the admin client
  throws.
- **Why token_hash and not just PKCE:** the `?code=` exchange only works in
  the browser that requested the email (the `code_verifier` cookie lives
  there). `token_hash` is verified server-side, so the link works from Gmail's
  in-app browser or a different device. `/auth/callback` exists as a fallback
  for old-style links.
- **Forwarded-host handling:** behind a CDN, `request.url` can carry the
  internal deploy host; redirecting there loses the session cookie (a login
  loop). The route handlers honor `x-forwarded-host` / `x-forwarded-proto`.
- **Middleware doesn't gate.** It only refreshes cookies. Gating lives
  per-page in server components, next to the page it protects.

## Developing

Same loop as `@subtract/ds`: edit here → commit + push → `npm update
@subtract/auth` in the consuming app → commit the app's lockfile bump (hosts
build the lockfile-pinned commit). Never edit `node_modules/@subtract/auth`
inside a consumer.

```bash
npm install && npm run typecheck
```

## Consumers

- `subtract` (subtract.design)
- `flatland` — still on its original in-repo copy of this layer; adopt when convenient
