# Slam Book 2026

A digital, mobile-friendly slam book built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (Postgres, Auth, RLS)**, and **Framer Motion**.

## Data Model

`replies` stores **one row per prompt answer**, grouped by `submission_id` (`uuid`).

- When a classmate submits only their name (all textareas blank), one row is inserted with `prompt_id = NULL` and `body = NULL`.
- All prompt textareas are optional and have no character limit (`text`).
- Anonymous reads happen exclusively through `public.public_replies`, which replaces `name` with `'Anonymous'` whenever `is_anonymous = true` and omits `ip_hash` and `user_agent`.
- `activity_logs` is append-only (enforced by a Postgres trigger blocking `UPDATE` and `DELETE`).
- Client IPs are hashed with SHA-256 + `IP_HASH_SALT` before storage; raw IPs are never stored.
- Submissions are rate-limited server-side to **5 per 10 minutes per IP hash**.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your values:
   ```bash
   cp .env.example .env.local
   ```
3. Run tests and dev server:
   ```bash
   npm test
   npm run dev
   ```
   Open http://localhost:3000.

## Testing the Reveal Gate Locally

`REVEAL_AT` is checked **on the server** (`app/book/page.tsx`) with `dynamic = "force-dynamic"`, so it cannot be bypassed from the browser.

- **Locked state (default production):**
  `REVEAL_AT=2027-01-01T00:00:00+05:30`
- **Open immediately for local/pre-deploy testing:**
  Set `REVEAL_AT` to a past ISO date in `.env.local` and restart the dev server:
  ```env
  REVEAL_AT=2026-01-01T00:00:00+05:30
  ```
- Signed-in admin (`ADMIN_EMAIL`) can always view `/book`, even before `REVEAL_AT`.

## Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Run the SQL migration [`supabase/migrations/20260101000000_init_slam_book.sql`](supabase/migrations/20260101000000_init_slam_book.sql) in the Supabase **SQL Editor** (or via Supabase CLI: `supabase db push`).
3. Create Keshin's admin account in **Authentication -> Users -> Add user** (email + password).
4. Add that exact email to `public.admin_users` so Postgres RLS grants admin read/write access:
   ```sql
   insert into public.admin_users (email) values ('keshin@example.com');
   ```
   (Use the same email as `ADMIN_EMAIL` in your env vars.)
5. Copy **Project URL**, **anon public key**, and **service_role key** from **Project Settings -> API** into `.env.local`. Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client.

## Vercel Deployment

1. Push the repository to GitHub/GitLab/Bitbucket and import it in [vercel.com](https://vercel.com).
2. In **Project Settings -> Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (keep secret — never prefix with `NEXT_PUBLIC_`)
   - `ADMIN_EMAIL` (exact match with the Supabase Auth user + `public.admin_users`)
   - `IP_HASH_SALT` (long random string, e.g. `openssl rand -hex 32`)
   - `REVEAL_AT` (`2027-01-01T00:00:00+05:30` for production; use a past date temporarily if you want to preview `/book` as a public reader before launch)
3. Deploy. To change `REVEAL_AT` later, update the env var in Vercel and redeploy.

## Pre-Share Checklist

- [ ] Submit a **named** reply with answers and confirm confetti + `"Thanks, your reply is in"` message.
- [ ] Submit an **anonymous** reply and verify the real name is hidden on `/book` (once revealed or in an incognito window).
- [ ] Submit a **name-only** reply (all textareas blank) and confirm it succeeds.
- [ ] Log into `/admin` with `ADMIN_EMAIL` and confirm:
  - Real names are shown for **anonymous** posts.
  - Non-admin accounts are rejected.
  - Filtering by prompt, anonymous/named, and search work.
- [ ] Visit `/book` in an incognito window with `REVEAL_AT` in the future and confirm it shows the **locked countdown** (no replies leaked).
- [ ] Download the **CSV export** (and JSON export) from `/admin` and confirm real names are included.
- [ ] Open `/admin/logs` and verify events are recorded for `reply_submitted`, `submit_failed`, `admin_login`, and `export` with timestamps, IP hash, and user agent.
