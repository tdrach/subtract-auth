# @subtract/auth — Claude Rules

Shared Supabase magic-link auth for Subtract products. Read README.md for the
full architecture; rules for working in this repo:

- **Source-shipped package.** Consumers install `github:tdrach/subtract-auth`
  and transpile `src/*.ts` directly — there is no build step. Anything you
  export must compile under a consumer's Next.js (15+) with `transpilePackages`.
- **The prototype loop is:** edit here → commit + push → `npm update
  @subtract/auth` in the consumer → commit the consumer's lockfile bump. Never
  edit a consumer's `node_modules/@subtract/auth`.
- **Keep it product-agnostic.** No app names, routes beyond `/login` +
  `/auth/*`, or product copy in `src/`. Product-specific bits (login UI,
  gating policy, roles) belong in the consuming app.
- **Don't break the contracts:**
  - Email templates link as `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=…`
    — `/auth/confirm` depends on that shape.
  - `authConfirmGET`/`authCallbackGET` must keep the `x-forwarded-host` origin
    handling and the same-origin `next` guard (open-redirect protection).
  - The middleware's `response` reassignment inside `setAll` is required by
    `@supabase/ssr` — it looks redundant and is not.
  - Anon clients degrade to no-auth mode (`null` / `supabaseConfigured ===
    false`); only the admin client throws.
  - `NEXT_PUBLIC_AUTH_COOKIE_DOMAIN` (see src/cookie-options.ts) must stay
    optional and default to host-only cookies — products with isolated user
    pools (e.g. flatland) rely on NOT sharing their session across subdomains.
- `npm run typecheck` must pass before pushing.
