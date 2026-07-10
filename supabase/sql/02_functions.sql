-- RPC functions. All payroll math happens here, in Postgres — the frontend
-- only ever calls these functions and renders the results.

-- calculate_payroll: (re)computes payroll for every teacher who has at least
-- one completed class in the given period ("YYYY-MM"), upserts the results
-- into public.payroll, and returns the full payroll list for that period
-- joined with teacher details. Rows that are already marked 'paid' are left
-- untouched (a paid payroll record is a historical record, not a live view).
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
    case t.rate_type
      when 'per_hour' then agg.total_hours * t.hourly_rate
      else agg.total_classes * t.hourly_rate
    end,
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

-- mark_payroll_paid: transitions one payroll record from pending to paid and
-- stamps paid_at. Returns the updated row; raises if the record does not
-- exist or is already paid, so the frontend never silently no-ops.
create or replace function public.mark_payroll_paid(p_payroll_id uuid)
returns public.payroll
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row public.payroll;
begin
  update public.payroll
  set payout_status = 'paid',
      paid_at = now()
  where id = p_payroll_id
    and payout_status = 'pending'
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Payroll record % was not found or is already paid.', p_payroll_id;
  end if;

  return v_row;
end;
$$;

grant execute on function public.mark_payroll_paid(uuid) to authenticated;
