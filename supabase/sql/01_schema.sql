-- Coral Academy Teacher Payroll Dashboard
-- Normalized schema: teachers -> classes -> payroll

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique,
  subject text not null,
  hourly_rate numeric(10, 2) not null check (hourly_rate > 0),
  rate_type text not null check (rate_type in ('per_hour', 'per_class')),
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers (id) on delete cascade,
  class_name text not null,
  class_date date not null,
  duration_hours numeric(4, 2) not null check (duration_hours > 0 and duration_hours <= 24),
  class_status text not null default 'completed'
    check (class_status in ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.payroll (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers (id) on delete cascade,
  payroll_period text not null check (payroll_period ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  total_classes integer not null default 0 check (total_classes >= 0),
  total_hours numeric(6, 2) not null default 0 check (total_hours >= 0),
  hourly_rate numeric(10, 2) not null check (hourly_rate > 0),
  total_amount numeric(10, 2) not null default 0 check (total_amount >= 0),
  payout_status text not null default 'pending' check (payout_status in ('pending', 'paid')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payroll_teacher_period_unique unique (teacher_id, payroll_period),
  constraint payroll_paid_at_consistency check (
    (payout_status = 'paid' and paid_at is not null)
    or (payout_status = 'pending' and paid_at is null)
  )
);

create index if not exists classes_teacher_id_idx on public.classes (teacher_id);
create index if not exists classes_class_date_idx on public.classes (class_date);
create index if not exists payroll_teacher_id_idx on public.payroll (teacher_id);
create index if not exists payroll_payroll_period_idx on public.payroll (payroll_period);
