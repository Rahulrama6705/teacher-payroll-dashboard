# Supabase SQL

Run these files **in order** in the Supabase SQL Editor (or via `supabase db push` /
`psql` against your project) to fully recreate the database:

1. `00_extensions.sql` — enables `pgcrypto` for `gen_random_uuid()`.
2. `01_schema.sql` — creates `teachers`, `classes`, `payroll` tables, constraints, and indexes.
3. `02_functions.sql` — creates the `calculate_payroll` and `mark_payroll_paid` RPC functions.
4. `03_policies.sql` — enables Row Level Security and grants authenticated admins full access.
5. `04_seed.sql` — inserts 5 demo teachers, ~3.5 months of classes, and payroll for 4 periods
   (2026-04 through 2026-07), with some periods marked paid and others pending.
6. `05_payroll_email_logs.sql` — creates the `payroll_email_logs` table (weekly payroll email
   feature) with a partial unique index enforcing "at most one successful send per teacher per
   week" at the database level.
7. `06_payroll_email_logs_policies.sql` — RLS for `payroll_email_logs` (same authenticated-admin
   model as the other tables).
8. `07_weekly_payroll_function.sql` — extracts the shared payroll amount formula into
   `compute_payroll_amount()` (used by both `calculate_payroll` and the new
   `calculate_weekly_payroll`), and adds `calculate_weekly_payroll(week_start, week_end)` for the
   automated email job.
9. `08_payroll_email_logs_seed.sql` — optional demo data: 3 weeks × 5 teachers with a realistic
   mix of sent/failed rows, for the admin dashboard's Email History section.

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
