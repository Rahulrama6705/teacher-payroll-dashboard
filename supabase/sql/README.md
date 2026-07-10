# Supabase SQL

Run these files **in order** in the Supabase SQL Editor (or via `supabase db push` /
`psql` against your project) to fully recreate the database:

1. `00_extensions.sql` — enables `pgcrypto` for `gen_random_uuid()`.
2. `01_schema.sql` — creates `teachers`, `classes`, `payroll` tables, constraints, and indexes.
3. `02_functions.sql` — creates the `calculate_payroll` and `mark_payroll_paid` RPC functions.
4. `03_policies.sql` — enables Row Level Security and grants authenticated admins full access.
5. `04_seed.sql` — inserts 5 demo teachers, ~3.5 months of classes, and payroll for 4 periods
   (2026-04 through 2026-07), with some periods marked paid and others pending.

All files are idempotent-ish: teachers are upserted by email, classes are skipped if a row
for the same teacher/date already exists, and payroll periods are recomputed through the same
`calculate_payroll` RPC the application uses — so re-running the seed script is safe.

## Creating the administrator account

There is no signup page in this application by design. Create the single admin account
directly in Supabase (do **not** insert into `auth.users` via SQL — use one of these instead):

- **Dashboard**: Authentication -> Users -> Add User -> enter an email and password, and check
  "Auto Confirm User" so no verification email is required.
- **CLI/Management API**: `supabase auth admin create-user` or the equivalent Admin API call.

Use that email/password to sign in at `/login` once the app is running.
