-- Row Level Security. This is an internal admin tool: any authenticated user
-- (i.e. an admin account created manually in Supabase Auth) has full access.
-- There is no public signup, so "authenticated" is an acceptable trust boundary.

alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.payroll enable row level security;

create policy "Authenticated users can read teachers"
  on public.teachers for select
  to authenticated
  using (true);

create policy "Authenticated users can insert teachers"
  on public.teachers for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update teachers"
  on public.teachers for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete teachers"
  on public.teachers for delete
  to authenticated
  using (true);

create policy "Authenticated users can read classes"
  on public.classes for select
  to authenticated
  using (true);

create policy "Authenticated users can insert classes"
  on public.classes for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update classes"
  on public.classes for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete classes"
  on public.classes for delete
  to authenticated
  using (true);

create policy "Authenticated users can read payroll"
  on public.payroll for select
  to authenticated
  using (true);

create policy "Authenticated users can insert payroll"
  on public.payroll for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update payroll"
  on public.payroll for update
  to authenticated
  using (true)
  with check (true);
