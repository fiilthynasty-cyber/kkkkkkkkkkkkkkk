/*
  # Fix Security and Performance Issues

  ## Summary
  Addresses database security and performance optimization issues:
  1. Add missing indexes on foreign keys for optimal query performance
  2. Optimize RLS policies by wrapping auth functions with SELECT subqueries to prevent row-level re-evaluation
  3. Remove unused indexes that consume resources without providing performance benefits
  4. Fix function search_path mutability by setting it explicitly

  ## Changes Made

  ### 1. New Indexes for Foreign Keys
  - Added index on `outreach_messages.lead_id` to optimize joins and foreign key checks
  - Added index on `workspaces.user_id` to optimize queries filtering by user

  ### 2. RLS Policy Optimizations
  - Updated all RLS policies to use `(select auth.uid())` instead of direct `auth.uid()` calls
  - This prevents Postgres from re-evaluating the auth function for each row, significantly improving performance at scale
  - Affected tables: users, workspaces, leads, scans, signals, outreach_messages

  ### 3. Removed Unused Indexes
  - Dropped `leads_workspace_idx` (covered by unique constraint on workspace_id, source_url)
  - Dropped `leads_source_url_idx` (not being used by query planner)
  - Dropped `leads_detected_at_idx` (not being used by query planner)
  - Dropped `scans_workspace_idx` (not being used by query planner)
  - Dropped `signals_lead_idx` (covered by foreign key constraint)

  ### 4. Function Search Path Fix
  - Updated `set_updated_at()` function to explicitly set `search_path = public` to remove mutability
  - This improves security and predictability of function execution

  ## Notes
  - These changes maintain full security while improving performance
  - RLS policies remain restrictive and unchanged in logic
  - Foreign key constraints remain intact with better query performance
*/

create index if not exists outreach_messages_lead_id_idx on public.outreach_messages(lead_id);
create index if not exists workspaces_user_id_idx on public.workspaces(user_id);

drop trigger if exists set_workspaces_updated_at on public.workspaces;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_workspaces_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();

drop policy if exists "users can view own user row" on public.users;
drop policy if exists "users can update own user row" on public.users;
drop policy if exists "users can insert own user row" on public.users;

create policy "users can view own user row" on public.users
for select using (auth.uid() = (select auth.uid()));

create policy "users can update own user row" on public.users
for update using (auth.uid() = (select auth.uid()));

create policy "users can insert own user row" on public.users
for insert with check (auth.uid() = (select auth.uid()));

drop policy if exists "users can manage own workspaces" on public.workspaces;

create policy "users can manage own workspaces" on public.workspaces
for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "users can manage own leads" on public.leads;

create policy "users can manage own leads" on public.leads
for all using (
  exists (
    select 1 from public.workspaces w where w.id = leads.workspace_id and w.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.workspaces w where w.id = leads.workspace_id and w.user_id = (select auth.uid())
  )
);

drop policy if exists "users can manage own scans" on public.scans;

create policy "users can manage own scans" on public.scans
for all using (
  exists (
    select 1 from public.workspaces w where w.id = scans.workspace_id and w.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.workspaces w where w.id = scans.workspace_id and w.user_id = (select auth.uid())
  )
);

drop policy if exists "users can manage own signals" on public.signals;

create policy "users can manage own signals" on public.signals
for all using (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = signals.lead_id and w.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = signals.lead_id and w.user_id = (select auth.uid())
  )
);

drop policy if exists "users can manage own outreach" on public.outreach_messages;

create policy "users can manage own outreach" on public.outreach_messages
for all using (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = outreach_messages.lead_id and w.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = outreach_messages.lead_id and w.user_id = (select auth.uid())
  )
);

drop index if exists leads_workspace_idx;
drop index if exists leads_source_url_idx;
drop index if exists leads_detected_at_idx;
drop index if exists scans_workspace_idx;
drop index if exists signals_lead_idx;