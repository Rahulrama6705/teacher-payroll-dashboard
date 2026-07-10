-- Realistic demo data for Coral Academy. Safe to re-run: teachers are
-- upserted by email, and classes/payroll are only (re)generated if the
-- teachers table was just seeded for the first time in this session.
-- Run this AFTER 01_schema.sql, 02_functions.sql, and 03_policies.sql.

-- 1. Teachers -----------------------------------------------------------
insert into public.teachers (full_name, email, subject, hourly_rate, rate_type)
values
  ('John Smith', 'john.smith@coralacademy.com', 'Mathematics', 35.00, 'per_hour'),
  ('Sarah Johnson', 'sarah.johnson@coralacademy.com', 'English Language Arts', 40.00, 'per_hour'),
  ('Emily Davis', 'emily.davis@coralacademy.com', 'Science', 50.00, 'per_class'),
  ('Michael Brown', 'michael.brown@coralacademy.com', 'Art & Design', 30.00, 'per_hour'),
  ('David Wilson', 'david.wilson@coralacademy.com', 'Music', 45.00, 'per_class')
on conflict (email) do nothing;

-- 2. Classes --------------------------------------------------------------
-- Each teacher gets a class roughly every 3 days (staggered so not every
-- teacher teaches on the same day) from 2026-04-01 through 2026-07-17,
-- spanning past, current, and a few upcoming scheduled classes. A small
-- fraction are marked cancelled for realism.
with teacher_offsets as (
  select
    id,
    subject,
    rate_type,
    (row_number() over (order by full_name) - 1) as offset_days
  from public.teachers
),
class_dates as (
  select
    t.id as teacher_id,
    t.subject,
    t.rate_type,
    d.class_date::date as class_date,
    mod(extract(day from d.class_date)::int + t.offset_days, 5) as topic_idx,
    mod(extract(day from d.class_date)::int + t.offset_days, 6) as grade_idx,
    mod(extract(day from d.class_date)::int + t.offset_days, 17) as cancel_check
  from teacher_offsets t
  cross join lateral generate_series(
    date '2026-04-01' + (t.offset_days || ' days')::interval,
    date '2026-07-17',
    interval '3 days'
  ) as d(class_date)
)
insert into public.classes (teacher_id, class_name, class_date, duration_hours, class_status)
select
  cd.teacher_id,
  (case cd.subject
    when 'Mathematics' then
      (array['Algebra Basics', 'Fractions & Decimals', 'Geometry Intro', 'Word Problems', 'Multiplication Mastery'])[cd.topic_idx + 1]
    when 'English Language Arts' then
      (array['Grammar Workshop', 'Creative Writing', 'Reading Comprehension', 'Vocabulary Builder', 'Poetry Basics'])[cd.topic_idx + 1]
    when 'Science' then
      (array['States of Matter', 'Solar System Exploration', 'Simple Machines', 'Plant Biology', 'Weather Patterns'])[cd.topic_idx + 1]
    when 'Art & Design' then
      (array['Watercolor Painting', 'Sketching Fundamentals', 'Color Theory', 'Collage Making', 'Digital Art Intro'])[cd.topic_idx + 1]
    when 'Music' then
      (array['Piano Basics', 'Rhythm & Beats', 'Music Theory', 'Singing Techniques', 'Instrument Exploration'])[cd.topic_idx + 1]
  end) || ' (Grade ' || (3 + cd.grade_idx) || ')',
  cd.class_date,
  case
    when cd.rate_type = 'per_hour' then (array[0.5, 1.0, 1.0, 1.5, 2.0])[cd.topic_idx + 1]
    else 1.0
  end,
  case
    when cd.cancel_check = 0 then 'cancelled'
    when cd.class_date > date '2026-07-10' then 'scheduled'
    else 'completed'
  end
from class_dates cd
where not exists (
  select 1 from public.classes existing
  where existing.teacher_id = cd.teacher_id and existing.class_date = cd.class_date
);

-- 3. Payroll ----------------------------------------------------------------
-- Generate payroll via the same RPC the app uses, for four consecutive
-- periods, so the calculation logic is identical between seed data and
-- live usage.
select public.calculate_payroll('2026-04');
select public.calculate_payroll('2026-05');
select public.calculate_payroll('2026-06');
select public.calculate_payroll('2026-07');

-- Mark older periods as paid to demonstrate both payout states.
update public.payroll
set payout_status = 'paid', paid_at = timestamptz '2026-05-03 10:00:00+00'
where payroll_period = '2026-04' and payout_status = 'pending';

update public.payroll
set payout_status = 'paid', paid_at = timestamptz '2026-06-02 09:30:00+00'
where payroll_period = '2026-05' and payout_status = 'pending';

-- June is partially paid; July (the current period) stays fully pending.
update public.payroll p
set payout_status = 'paid', paid_at = timestamptz '2026-07-05 11:00:00+00'
from public.teachers t
where p.teacher_id = t.id
  and p.payroll_period = '2026-06'
  and p.payout_status = 'pending'
  and t.full_name in ('John Smith', 'Emily Davis');
