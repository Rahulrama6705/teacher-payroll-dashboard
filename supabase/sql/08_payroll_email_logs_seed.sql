-- Demo data for the weekly payroll email feature: 3 Mon-Fri weeks, a mix of
-- successful and failed sends across the 5 seeded teachers, illustrating the
-- range of failure categories the job handles gracefully. Safe to re-run —
-- skips rows that already exist for the same teacher/week/status combo.

with teacher_ids as (
  select id, full_name, email from public.teachers
  where email in (
    'john.smith@coralacademy.com',
    'sarah.johnson@coralacademy.com',
    'emily.davis@coralacademy.com',
    'michael.brown@coralacademy.com',
    'david.wilson@coralacademy.com'
  )
),
seed_rows (teacher_email, week_start, week_end, amount, status, resend_message_id, sent_at, error_message, cron_run_id) as (
  values
    -- Week of June 1-5: all succeed except Michael Brown.
    ('john.smith@coralacademy.com', date '2026-06-01', date '2026-06-05', 175.00, 'sent', 'msg_2f8a1c3e-mock', timestamptz '2026-06-05 19:00:12+00', null, 'a1a1a1a1-0001-4000-8000-000000000001'),
    ('sarah.johnson@coralacademy.com', date '2026-06-01', date '2026-06-05', 160.00, 'sent', 'msg_7b2d9f41-mock', timestamptz '2026-06-05 19:00:14+00', null, 'a1a1a1a1-0001-4000-8000-000000000001'),
    ('emily.davis@coralacademy.com', date '2026-06-01', date '2026-06-05', 150.00, 'sent', 'msg_c19e0a77-mock', timestamptz '2026-06-05 19:00:16+00', null, 'a1a1a1a1-0001-4000-8000-000000000001'),
    ('michael.brown@coralacademy.com', date '2026-06-01', date '2026-06-05', 120.00, 'failed', null, null, 'Resend API error: sandbox mode only allows sending to the account''s verified email address.', 'a1a1a1a1-0001-4000-8000-000000000001'),
    ('david.wilson@coralacademy.com', date '2026-06-01', date '2026-06-05', 90.00, 'sent', 'msg_44f1b8d2-mock', timestamptz '2026-06-05 19:00:18+00', null, 'a1a1a1a1-0001-4000-8000-000000000001'),

    -- Week of June 8-12: Sarah's send times out; everyone else succeeds.
    ('john.smith@coralacademy.com', date '2026-06-08', date '2026-06-12', 210.00, 'sent', 'msg_9a3c7e15-mock', timestamptz '2026-06-12 19:00:11+00', null, 'a1a1a1a1-0002-4000-8000-000000000002'),
    ('sarah.johnson@coralacademy.com', date '2026-06-08', date '2026-06-12', 200.00, 'failed', null, null, 'Network timeout while contacting the Resend API. Please retry.', 'a1a1a1a1-0002-4000-8000-000000000002'),
    ('emily.davis@coralacademy.com', date '2026-06-08', date '2026-06-12', 200.00, 'sent', 'msg_e6f2a809-mock', timestamptz '2026-06-12 19:00:15+00', null, 'a1a1a1a1-0002-4000-8000-000000000002'),
    ('michael.brown@coralacademy.com', date '2026-06-08', date '2026-06-12', 150.00, 'sent', 'msg_1d8b3f6a-mock', timestamptz '2026-06-12 19:00:17+00', null, 'a1a1a1a1-0002-4000-8000-000000000002'),
    ('david.wilson@coralacademy.com', date '2026-06-08', date '2026-06-12', 135.00, 'sent', 'msg_5c0e9d24-mock', timestamptz '2026-06-12 19:00:19+00', null, 'a1a1a1a1-0002-4000-8000-000000000002'),

    -- Week of June 15-19: one invalid-email failure, rest succeed.
    ('john.smith@coralacademy.com', date '2026-06-15', date '2026-06-19', 192.50, 'sent', 'msg_0b7a4e33-mock', timestamptz '2026-06-19 19:00:10+00', null, 'a1a1a1a1-0003-4000-8000-000000000003'),
    ('sarah.johnson@coralacademy.com', date '2026-06-15', date '2026-06-19', 180.00, 'sent', 'msg_8f2c1d56-mock', timestamptz '2026-06-19 19:00:13+00', null, 'a1a1a1a1-0003-4000-8000-000000000003'),
    ('emily.davis@coralacademy.com', date '2026-06-15', date '2026-06-19', 100.00, 'failed', null, null, 'Invalid or missing email address for Emily Davis.', 'a1a1a1a1-0003-4000-8000-000000000003'),
    ('michael.brown@coralacademy.com', date '2026-06-15', date '2026-06-19', 90.00, 'sent', 'msg_3e9f7a12-mock', timestamptz '2026-06-19 19:00:18+00', null, 'a1a1a1a1-0003-4000-8000-000000000003'),
    ('david.wilson@coralacademy.com', date '2026-06-15', date '2026-06-19', 180.00, 'sent', 'msg_a4d8c605-mock', timestamptz '2026-06-19 19:00:20+00', null, 'a1a1a1a1-0003-4000-8000-000000000003')
)
insert into public.payroll_email_logs (
  teacher_id, teacher_name, teacher_email, week_start, week_end, amount,
  status, resend_message_id, sent_at, error_message, cron_run_id
)
select
  t.id, t.full_name, t.email, s.week_start, s.week_end, s.amount,
  s.status, s.resend_message_id, s.sent_at, s.error_message, s.cron_run_id::uuid
from seed_rows s
join teacher_ids t on t.email = s.teacher_email
where not exists (
  select 1 from public.payroll_email_logs existing
  where existing.teacher_id = t.id
    and existing.week_start = s.week_start
    and existing.week_end = s.week_end
    and existing.status = s.status
);
