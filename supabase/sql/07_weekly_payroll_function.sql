-- Weekly payroll calculation for the automated email job.
--
-- The existing calculate_payroll() RPC is month-scoped (payroll_period is
-- constrained to "YYYY-MM") and upserts into the payroll table — it can't be
-- reused as-is for an arbitrary Monday-Friday date range without either
-- weakening that constraint or duplicating the amount formula.
--
-- Instead, the actual payroll math (the one thing that must not be duplicated)
-- is factored into compute_payroll_amount(), and BOTH calculate_payroll() and
-- the new calculate_weekly_payroll() call it. calculate_weekly_payroll() is a
-- pure read — it does not touch the payroll table, since that table's schema
-- is monthly-only. Weekly amounts are persisted in payroll_email_logs instead,
-- which is this feature's own historical record.

create or replace function public.compute_payroll_amount(
  p_rate_type text,
  p_hourly_rate numeric,
  p_total_classes integer,
  p_total_hours numeric
)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case p_rate_type
    when 'per_hour' then p_total_hours * p_hourly_rate
    else p_total_classes * p_hourly_rate
  end;
$$;

grant execute on function public.compute_payroll_amount(text, numeric, integer, numeric)
  to authenticated, service_role;

-- Re-implement calculate_payroll's amount calculation on top of the shared
-- helper, without changing its signature, behavior, or persisted side effects.
create or replace function public.calculate_payroll(p_period text)
returns table (
  payroll_id uuid,
  teacher_id uuid,
  teacher_name text,
  subject text,
  rate_type text,
  payroll_period text,
  total_classes integer,
  total_hours numeric,
  hourly_rate numeric,
  total_amount numeric,
  payout_status text,
  paid_at timestamptz
)
language plpgsql
security invoker
set search_path = public
as $$
#variable_conflict use_column
begin
  if p_period !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    raise exception 'Invalid payroll period "%". Expected format YYYY-MM.', p_period;
  end if;

  insert into public.payroll (
    teacher_id, payroll_period, total_classes, total_hours, hourly_rate, total_amount, payout_status
  )
  select
    t.id,
    p_period,
    agg.total_classes,
    agg.total_hours,
    t.hourly_rate,
    public.compute_payroll_amount(t.rate_type, t.hourly_rate, agg.total_classes, agg.total_hours),
    'pending'
  from public.teachers t
  join (
    select
      c.teacher_id,
      count(*)::int as total_classes,
      sum(c.duration_hours) as total_hours
    from public.classes c
    where c.class_status = 'completed'
      and to_char(c.class_date, 'YYYY-MM') = p_period
    group by c.teacher_id
  ) agg on agg.teacher_id = t.id
  on conflict (teacher_id, payroll_period) do update
  set total_classes = excluded.total_classes,
      total_hours = excluded.total_hours,
      hourly_rate = excluded.hourly_rate,
      total_amount = excluded.total_amount
  where public.payroll.payout_status = 'pending';

  return query
  select
    pr.id,
    t.id,
    t.full_name,
    t.subject,
    t.rate_type,
    pr.payroll_period,
    pr.total_classes,
    pr.total_hours,
    pr.hourly_rate,
    pr.total_amount,
    pr.payout_status,
    pr.paid_at
  from public.payroll pr
  join public.teachers t on t.id = pr.teacher_id
  where pr.payroll_period = p_period
  order by t.full_name;
end;
$$;

grant execute on function public.calculate_payroll(text) to authenticated;

-- New: weekly payroll for the Monday-Friday range [p_week_start, p_week_end].
-- Mirrors calculate_payroll's join pattern (only teachers with at least one
-- completed class in range) but is a pure SELECT — no persistence, no upsert.
create or replace function public.calculate_weekly_payroll(p_week_start date, p_week_end date)
returns table (
  teacher_id uuid,
  teacher_name text,
  teacher_email text,
  subject text,
  rate_type text,
  hourly_rate numeric,
  total_classes integer,
  total_hours numeric,
  total_amount numeric
)
language sql
security invoker
set search_path = public
stable
as $$
  select
    t.id,
    t.full_name,
    t.email,
    t.subject,
    t.rate_type,
    t.hourly_rate,
    agg.total_classes,
    agg.total_hours,
    public.compute_payroll_amount(t.rate_type, t.hourly_rate, agg.total_classes, agg.total_hours)
  from public.teachers t
  join (
    select
      c.teacher_id,
      count(*)::int as total_classes,
      sum(c.duration_hours) as total_hours
    from public.classes c
    where c.class_status = 'completed'
      and c.class_date >= p_week_start
      and c.class_date <= p_week_end
    group by c.teacher_id
  ) agg on agg.teacher_id = t.id
  order by t.full_name;
$$;

grant execute on function public.calculate_weekly_payroll(date, date) to authenticated, service_role;
