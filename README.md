# Coral Academy — Teacher Payroll Dashboard

A production-quality admin dashboard for managing teacher payroll at Coral Academy: track
classes, compute payroll, and manage payouts — end to end.

This is a demo/prototype built with realistic seed data, but architected the way a real
production system would be: typed database access, server-side payroll math via a Postgres
RPC, Row Level Security, and a modular Next.js App Router structure.

## Table of contents

- [Project overview](#project-overview)
- [Technology stack](#technology-stack)
- [Folder structure](#folder-structure)
- [Database schema](#database-schema)
- [Setting up Supabase](#setting-up-supabase)
- [Seeding the database](#seeding-the-database)
- [Environment variables](#environment-variables)
- [Running locally](#running-locally)
- [Weekly payroll emails (automated)](#weekly-payroll-emails-automated)
- [Deploying to Vercel](#deploying-to-vercel)
- [Pushing this project to GitHub](#pushing-this-project-to-github)

## Project overview

Coral Academy runs live online classes for kids aged 8–13. Teachers are paid per class they
teach, either at an hourly rate or a flat per-class rate. This app replaces manual payroll
tracking with a single dashboard that shows:

- How many classes each teacher has taught, and when
- How much each teacher is owed, computed by a Postgres function — never in the frontend
- Which payouts are pending vs. already paid, with a one-click "Mark as Paid" action
- Dashboard-level summaries and charts across all teachers and months

Access is restricted to authenticated administrators. There is no public signup — admin
accounts are created manually in Supabase.

## Technology stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Server Components + Server Actions) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL (via Supabase) |
| Auth | Supabase Auth (email + password, cookie-based sessions via `@supabase/ssr`) |
| Forms & validation | `react-hook-form` + `zod` |
| Charts | `recharts` |
| Icons | `lucide-react` |
| Deployment target | Vercel |

## Folder structure

```
app/
  (auth)/
    login/            Login page
    actions.ts         signIn / signOut server actions
  (dashboard)/          Route group behind auth — sidebar/topbar shell
    page.tsx            Dashboard: summary cards + charts
    teachers/            Teacher management (list, add, edit)
    classes/             Class records (search / sort / filter)
    payroll/              Payroll table, period filter, Mark as Paid, CSV export, Email History
  api/cron/payroll-emails/  Cron endpoint that triggers the weekly payroll email run
  layout.tsx            Root layout (fonts, metadata)
  globals.css            Tailwind entrypoint + theme tokens
components/
  ui/                    Reusable primitives (Button, Card, Table, Dialog, Badge, Input...)
  layout/                Sidebar, topbar, nav links, logout button
  features/              Feature-scoped components (auth, teachers, classes, payroll, dashboard)
hooks/                   Reserved for shared client hooks as the app grows
lib/
  supabase/              Browser / server / proxy(middleware) / service-role Supabase client factories
  validations/            Zod schemas
  env.ts                  Typed, validated CLIENT-safe environment variable access
  env-server.ts            Typed, validated SERVER-ONLY environment variable access
  payroll-week.ts          Timezone-aware Monday-Friday week boundaries + schedule gate
  cron-auth.ts              Verifies the cron endpoint's shared secret
services/                 Server-side data access layer (one file per domain: teachers,
                           classes, payroll, dashboard, email) — the only place that talks to Supabase
  email/                   Resend client, email log queries, send+log orchestration, resend action
templates/
  payroll-email.ts          Mobile-responsive HTML for the weekly payroll summary email
types/
  database.ts             Hand-maintained types mirroring the Postgres schema
utils/                    Formatting, CSS class merging, CSV export, chart color tokens
supabase/sql/              All SQL — schema, RPC functions, RLS policies, seed data
vercel.json                 Vercel Cron schedule
public/                    Static assets
```

**Why a `services/` layer?** Every Supabase read/write goes through `services/*.ts`. Pages and
Server Actions call these functions rather than talking to Supabase directly — this keeps data
access in one place, makes it easy to add caching or swap data sources later, and keeps numeric
normalization (Postgres `numeric` columns arrive as strings over PostgREST) in a single spot.

## Database schema

Three normalized tables, defined in `supabase/sql/01_schema.sql`:

**`teachers`** — `id`, `full_name`, `email` (unique), `subject`, `hourly_rate`, `rate_type`
(`per_hour` | `per_class`), `created_at`.

**`classes`** — `id`, `teacher_id` (FK → teachers), `class_name`, `class_date`,
`duration_hours`, `class_status` (`scheduled` | `completed` | `cancelled`), `created_at`.

**`payroll`** — `id`, `teacher_id` (FK → teachers), `payroll_period` (`"YYYY-MM"`),
`total_classes`, `total_hours`, `hourly_rate`, `total_amount`, `payout_status`
(`pending` | `paid`), `paid_at`, `created_at`. Unique on `(teacher_id, payroll_period)`.

### Payroll calculation is server-side only

The frontend never computes payroll — it calls a Postgres RPC and renders the result.

- **`calculate_payroll(p_period text)`** (`supabase/sql/02_functions.sql`) — for every teacher
  with at least one `completed` class in the given period, computes `total_hours × hourly_rate`
  (per-hour teachers) or `total_classes × hourly_rate` (per-class teachers), upserts the result
  into `payroll`, and returns the full payroll list for that period. Rows already marked `paid`
  are left untouched — a paid record is a historical fact, not a live view.
- **`mark_payroll_paid(p_payroll_id uuid)`** — transitions a payroll row from `pending` to
  `paid` and stamps `paid_at`. Raises an error if the row doesn't exist or is already paid.

### Row Level Security

RLS is enabled on all three tables. Since this is an internal admin tool with no public signup,
any authenticated user (i.e. an admin account you create manually) has full read/write access —
see `supabase/sql/03_policies.sql`.

## Setting up Supabase

1. Create a new project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Open the **SQL Editor** and run the files in `supabase/sql/` **in order**:
   1. `00_extensions.sql`
   2. `01_schema.sql`
   3. `02_functions.sql`
   4. `03_policies.sql`
   5. `04_seed.sql` (optional but recommended — see below)
   6. `05_payroll_email_logs.sql`
   7. `06_payroll_email_logs_policies.sql`
   8. `07_weekly_payroll_function.sql`
   9. `08_payroll_email_logs_seed.sql` (optional — demo data for the Email History section)
3. Create the administrator account: **Authentication → Users → Add User**, enter an email and
   password, and check **Auto Confirm User**. There is no in-app signup by design; create any
   additional admins the same way.
4. Grab your API credentials from **Project Settings → API**: the **Project URL** and the
   **anon public** key. You'll need these for the environment variables below.

Full details, including why the admin account must be created via the dashboard/API rather than
raw SQL, are in `supabase/sql/README.md`.

## Seeding the database

`supabase/sql/04_seed.sql` populates:

- 5 teachers (John Smith, Sarah Johnson, Emily Davis, Michael Brown, David Wilson) with mixed
  `per_hour`/`per_class` rates
- ~170 classes staggered across April–July 2026, with a realistic mix of `completed`,
  `scheduled`, and `cancelled` statuses
- Payroll generated via the same `calculate_payroll` RPC the app uses — April and May fully
  paid, June partially paid, July (the "current" partial month) fully pending

It's safe to re-run: teachers are upserted by email, classes skip duplicates by
teacher+date, and payroll periods are recomputed idempotently.

## Environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=       # Project Settings -> API -> Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=  # Project Settings -> API -> anon public key
```

Both are safe to expose client-side — access is governed by Row Level Security, not by keeping
the anon key secret. Never commit `.env.local` (it's already gitignored).

The weekly payroll email feature needs seven more (all **server-only** — see the next section
for what each one does and why):

```
SUPABASE_SERVICE_ROLE_KEY=   # Project Settings -> API -> service_role secret. Bypasses RLS.
RESEND_API_KEY=               # https://resend.com API key
EMAIL_FROM_ADDRESS=onboarding@resend.dev
PAYROLL_DAY=FRI
PAYROLL_HOUR=19
PAYROLL_TIMEZONE=America/New_York
CRON_SECRET=                  # random string; also set in Vercel so Cron can authenticate
```

## Running locally

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`. Sign in
with the admin account you created in Supabase.

Other scripts:

```bash
npm run build   # production build
npm run start   # run the production build locally
npm run lint    # ESLint
```

## Weekly payroll emails (automated)

Every Friday, an automated job calculates each teacher's payroll for that Monday–Friday and
emails them an individual summary — no manual button click, no browser involved. Actual money
transfer is explicitly out of scope; this only calculates, emails, and logs.

### How it authenticates without a logged-in admin

Two different trust mechanisms are involved, and it's worth understanding why:

- **Database access**: the cron job runs on a timer with no browser, no cookies, no admin
  session — so it can't satisfy the `authenticated`-only RLS policies the rest of the app uses.
  It uses the Supabase **service role key** instead, which bypasses RLS entirely. This client
  (`lib/supabase/service-role.ts`) is used *only* inside the cron job and its email service —
  everything else in the app keeps using the normal authenticated, RLS-respecting client.
- **Endpoint access**: the route itself (`/api/cron/payroll-emails`) requires a
  `Authorization: Bearer <CRON_SECRET>` header on every request, checked in
  `lib/cron-auth.ts`. Vercel automatically sends this header when invoking a scheduled
  function, as long as a `CRON_SECRET` env var is configured on the project. No browser code
  ever calls this endpoint, and it always requires the secret — including for manual testing.

### Why the calculation isn't duplicated

The existing `calculate_payroll` RPC is scoped to a calendar month (`payroll_period`, e.g.
`"2026-07"`) and persists into the `payroll` table. A payroll *week* (Monday–Friday) is a
different granularity, so it can't reuse that function's signature directly. Instead, the
actual amount formula — `hours × rate` for per-hour teachers, `classes × rate` for per-class —
was factored out into `compute_payroll_amount()`, a small SQL function that **both**
`calculate_payroll` (monthly) and the new `calculate_weekly_payroll` (weekly) call. The formula
itself exists in exactly one place. `calculate_weekly_payroll` is a pure read — it does not
write to the `payroll` table, since that table's schema and constraints are month-only. Weekly
amounts are persisted in `payroll_email_logs` instead, which is this feature's own historical
record.

Because weekly payroll isn't tied to the existing monthly payout workflow, these emails always
report **Payroll Status: Pending** with no payment date — there's no "mark weekly payroll as
paid" action, consistent with money transfer being out of scope. The monthly Payroll Dashboard
remains the only place payout status is tracked.

### How the Vercel Cron schedule actually works

`vercel.json` schedules the job for `0 23 * * 5` — Friday at 23:00 UTC — because **Vercel Cron
schedules are static and cannot read environment variables**; there's no templating in
`vercel.json`. To make the schedule genuinely configurable via `PAYROLL_DAY`/`PAYROLL_HOUR`/
`PAYROLL_TIMEZONE` without redeploying, the endpoint itself re-checks those env vars on every
invocation (`lib/payroll-week.ts`) and only actually runs the job if "now" (converted to
`PAYROLL_TIMEZONE`) matches the configured day/hour — otherwise it responds
`{ "skipped": true }`. `vercel.json` controls *when Vercel calls the endpoint*; the env vars
control *whether the endpoint does anything* and *which week it calculates*.

**Note on the fixed UTC time**: `23:00 UTC` corresponds to 7:00 PM US Eastern during Daylight
Time (EDT, UTC-4). During Standard Time (EST, UTC-5, roughly early Nov–early Mar), it fires at
6:00 PM Eastern instead — a one-hour drift twice a year from DST transitions, since a static
cron string can't self-adjust. If you need precision through DST changes, either accept the
`shouldRunPayrollJobNow` gate blocking the mismatched hour (delaying that one run) or adjust the
`vercel.json` hour twice a year. Duplicate protection means an extra or delayed firing is always
safe — it can never cause a second email.

### Duplicate protection

Before sending, the job checks `payroll_email_logs` for an existing **`sent`** row for that
exact teacher + `week_start` + `week_end` — if found, it skips (no new row, no new email). This
is also enforced at the database level with a partial unique index, so it holds even under
concurrent runs.

### Failure handling

Each teacher is processed independently, wrapped in its own try/catch. A missing API key, an
invalid email, a Resend API error, a network timeout, or any unexpected error is caught, logged
to `payroll_email_logs` with `status = 'failed'` and the full error message, and the loop
continues to the next teacher — one failure never stops the run.

### Admin UI

The Payroll page (`/payroll`) has an **Email History** section below the existing payroll
table: every send attempt, filterable by teacher/week/status, showing amount, status, sent
time, Resend message ID, and error message. Failed rows get a **Resend Email** button, which
re-runs the same send-and-log logic under the admin's own authenticated session (not the
service role key).

### Testing locally, without waiting for Friday

The endpoint accepts a `force=true` query param (still requires `CRON_SECRET`) and optional
`week_start`/`week_end` overrides:

```bash
# Unauthorized requests are rejected:
curl http://localhost:3000/api/cron/payroll-emails
# -> 401 {"error":"Unauthorized"}

# Authorized, but outside the configured day/hour — skips without sending:
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/payroll-emails
# -> {"skipped":true,...}

# Force a run for a specific week (use a week that has real seeded classes,
# e.g. 2026-04-06 to 2026-04-10, or 2026-06-01 to 2026-06-05):
curl -H "Authorization: Bearer $CRON_SECRET" \
  "http://localhost:3000/api/cron/payroll-emails?force=true&week_start=2026-04-06&week_end=2026-04-10"
```

`$CRON_SECRET` is whatever you set in `.env.local`. **Note on Resend's sandbox mode**: without a
verified sending domain, `onboarding@resend.dev` can only deliver to the email address on your
own Resend account — sends to the seeded `@coralacademy.com` addresses will fail with a clear
"sandbox mode" error from Resend, which is expected and actually a good way to see the
failure-logging path work. To see a real successful send, temporarily point one teacher's email
at your own address, run the command above, then change it back.

## Deploying to Vercel

1. Push this repository to GitHub (see below).
2. In [Vercel](https://vercel.com/new), import the `teacher-payroll-dashboard` repository.
   Framework preset (Next.js) is auto-detected — no build configuration changes needed.
3. Add **all nine** environment variables from `.env.example` in
   **Project Settings → Environment Variables**: the two Supabase client vars, plus
   `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `PAYROLL_DAY`,
   `PAYROLL_HOUR`, `PAYROLL_TIMEZONE`, and `CRON_SECRET`. The Vercel Cron schedule in
   `vercel.json` is picked up automatically on deploy — no separate setup needed.
4. Deploy. Every subsequent push to the connected branch redeploys automatically.
5. To change the schedule later: update `PAYROLL_DAY`/`PAYROLL_HOUR`/`PAYROLL_TIMEZONE` in
   Vercel's environment variables (redeploy to pick them up), **and** update the cron string in
   `vercel.json` if you want Vercel to actually *invoke* the endpoint at a different time (the
   env vars alone only change which day the job decides to run once invoked — see above).

No additional configuration (rewrites, custom server, etc.) is required — this is a standard
Next.js App Router project.

## Pushing this project to GitHub

Run these from the project root, in order:

```bash
# 1. Initialize git (skip if already a repo — this project already has one)
git init

# 2. Stage all files
git add .

# 3. Commit
git commit -m "Initial commit: Teacher Payroll Dashboard"

# 4. Connect to your existing GitHub repository
git remote add origin https://github.com/<your-username>/teacher-payroll-dashboard.git

# 5. Push
git branch -M main
git push -u origin main

# 6. Verify
git remote -v
git log --oneline -5
```

If `origin` is already configured with a different URL, use `git remote set-url origin <url>`
instead of `git remote add`.
