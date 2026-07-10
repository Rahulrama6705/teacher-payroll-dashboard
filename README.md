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
    payroll/              Payroll table, period filter, Mark as Paid, CSV export
  layout.tsx            Root layout (fonts, metadata)
  globals.css            Tailwind entrypoint + theme tokens
components/
  ui/                    Reusable primitives (Button, Card, Table, Dialog, Badge, Input...)
  layout/                Sidebar, topbar, nav links, logout button
  features/              Feature-scoped components (auth, teachers, classes, payroll, dashboard)
hooks/                   Reserved for shared client hooks as the app grows
lib/
  supabase/              Browser / server / proxy(middleware) Supabase client factories
  validations/            Zod schemas
  env.ts                  Typed, validated environment variable access
services/                 Server-side data access layer (one file per domain: teachers,
                           classes, payroll, dashboard) — the only place that talks to Supabase
types/
  database.ts             Hand-maintained types mirroring the Postgres schema
utils/                    Formatting, CSS class merging, CSV export, chart color tokens
supabase/sql/              All SQL — schema, RPC functions, RLS policies, seed data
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

## Deploying to Vercel

1. Push this repository to GitHub (see below).
2. In [Vercel](https://vercel.com/new), import the `teacher-payroll-dashboard` repository.
   Framework preset (Next.js) is auto-detected — no build configuration changes needed.
3. Add the two environment variables from `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in **Project Settings → Environment Variables**, using the
   same Supabase project you set up above.
4. Deploy. Every subsequent push to the connected branch redeploys automatically.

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
