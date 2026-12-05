# Anti-Cheat Detection Tool

TanStack Start (React 19, JavaScript) deployed as a Cloudflare Worker. Supabase provides authentication and PostgreSQL storage; Resend delivers authentication email through Supabase SMTP.

## Local setup

1. Create a Supabase project and run [`supabase/migrations/20261205000000_initial_schema.sql`](./supabase/migrations/20261205000000_initial_schema.sql) in its SQL Editor.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the Supabase project settings. The anon/publishable key is intended for browser use; never put a service-role key in the app.
3. Configure Supabase Auth:
   - Enable email confirmations and set the confirmation email template to include `{{ .Token }}` for the six-digit code.
   - Add local and deployed app URLs to the allowed redirect URLs.
   - Verify a sending domain with Resend, then configure its SMTP credentials under Auth email settings. The built-in Supabase SMTP is for testing only.
   - Configure Google OAuth credentials and the Supabase callback URL if Google sign-in is needed.
4. Run `npm ci`, then `npm run dev`.

## Deploy to Cloudflare Workers

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build environment variables in Cloudflare. Configure the scheduled health check credentials as Worker secrets:

```powershell
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_ANON_KEY
npx wrangler deploy
```

`wrangler.jsonc` schedules one small Supabase RPC health check per day. This is best-effort activity, not an uptime guarantee: Supabase may still pause a free project. Resume a paused project from the Supabase dashboard. The RPC only returns `true` and uses the public anon key; it does not use or expose the service-role key.

## Migration notes

- Database access uses Supabase Row Level Security; each user's games, saved accounts, and hypotheses are scoped to their authenticated account.
- Email/password sign-in, email verification, password reset, Google OAuth, and TOTP authenticator MFA are supported. SMS MFA, enterprise SSO, and the previous invite-approval flow are not included in this free-plan setup.
- Existing accounts and records are not automatically copied. Export the old data and import it into the matching Supabase tables; users may need to reset their passwords.
- The legacy AI-gateway adapter and MCP consent component were not connected to active routes or features and have been removed.

## Build

```bash
npm run lint
npm run build
```

The HTML document is rendered from `src/routes/__root.jsx`; there is no `index.html`. Cloudflare's Vite plugin builds the app for Workers.
