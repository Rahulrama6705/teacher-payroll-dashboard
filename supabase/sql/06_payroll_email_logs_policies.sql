-- RLS for payroll_email_logs. Same trust model as the rest of the app:
-- authenticated admins have full access via the dashboard's "Resend Email" action.
-- The cron job itself uses the service_role key, which bypasses RLS entirely by
-- design — it does not need (or get) a policy here.

alter table public.payroll_email_logs enable row level security;

create policy "Authenticated users can read payroll email logs"
  on public.payroll_email_logs for select
  to authenticated
  using (true);

create policy "Authenticated users can insert payroll email logs"
  on public.payroll_email_logs for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update payroll email logs"
  on public.payroll_email_logs for update
  to authenticated
  using (true)
  with check (true);
