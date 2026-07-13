-- Weekly payroll email feature: one row per email attempt (success or failure).
-- Additive only — does not modify teachers/classes/payroll.

create table if not exists public.payroll_email_logs (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers (id) on delete cascade,
  teacher_name text not null,
  teacher_email text not null,
  week_start date not null,
  week_end date not null,
  amount numeric(10, 2) not null default 0,
  status text not null check (status in ('sent', 'failed')),
  resend_message_id text,
  sent_at timestamptz,
  error_message text,
  cron_run_id uuid not null,
  created_at timestamptz not null default now()
);

create index if not exists payroll_email_logs_teacher_week_idx
  on public.payroll_email_logs (teacher_id, week_start, week_end);
create index if not exists payroll_email_logs_status_idx on public.payroll_email_logs (status);
create index if not exists payroll_email_logs_cron_run_idx on public.payroll_email_logs (cron_run_id);

-- Duplicate protection enforced at the database level, not just in application code:
-- at most one *successful* send per teacher per week.
create unique index if not exists payroll_email_logs_unique_sent
  on public.payroll_email_logs (teacher_id, week_start, week_end)
  where status = 'sent';
