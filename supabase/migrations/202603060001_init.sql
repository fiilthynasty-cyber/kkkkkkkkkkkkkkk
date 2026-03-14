create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  website text not null,
  company_name text,
  product_summary text,
  target_buyer text,
  industry text,
  keywords jsonb not null default '[]'::jsonb,
  pain_points jsonb not null default '[]'::jsonb,
  competitors jsonb not null default '[]'::jsonb,
  buyer_roles jsonb not null default '[]'::jsonb,
  search_phrases jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  buyer_name text,
  buyer_company text,
  buyer_role text,
  company_domain text,
  lead_score integer not null default 0,
  signal_type text not null,
  signal_summary text,
  reason text,
  source_url text not null,
  source_title text,
  source_platform text,
  detected_at timestamptz not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists public.signals (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  type text not null,
  evidence text,
  confidence numeric not null,
  raw_text_excerpt text,
  source_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.outreach_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  subject text,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  scanner_name text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  records_found integer not null default 0,
  records_kept integer not null default 0,
  duration_ms integer,
  status text not null default 'running',
  error text
);

create unique index if not exists leads_workspace_source_unique on public.leads(workspace_id, source_url);
create index if not exists leads_workspace_idx on public.leads(workspace_id);
create index if not exists leads_source_url_idx on public.leads(source_url);
create index if not exists leads_detected_at_idx on public.leads(detected_at desc);
create index if not exists scans_workspace_idx on public.scans(workspace_id);
create index if not exists signals_lead_idx on public.signals(lead_id);

alter table public.users enable row level security;
alter table public.workspaces enable row level security;
alter table public.leads enable row level security;
alter table public.signals enable row level security;
alter table public.outreach_messages enable row level security;
alter table public.scans enable row level security;

create policy "users can view own user row" on public.users
for select using (auth.uid() = id);

create policy "users can update own user row" on public.users
for update using (auth.uid() = id);

create policy "users can insert own user row" on public.users
for insert with check (auth.uid() = id);

create policy "users can manage own workspaces" on public.workspaces
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users can manage own leads" on public.leads
for all using (
  exists (
    select 1 from public.workspaces w where w.id = leads.workspace_id and w.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.workspaces w where w.id = leads.workspace_id and w.user_id = auth.uid()
  )
);

create policy "users can manage own scans" on public.scans
for all using (
  exists (
    select 1 from public.workspaces w where w.id = scans.workspace_id and w.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.workspaces w where w.id = scans.workspace_id and w.user_id = auth.uid()
  )
);

create policy "users can manage own signals" on public.signals
for all using (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = signals.lead_id and w.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = signals.lead_id and w.user_id = auth.uid()
  )
);

create policy "users can manage own outreach" on public.outreach_messages
for all using (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = outreach_messages.lead_id and w.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.leads l
    join public.workspaces w on w.id = l.workspace_id
    where l.id = outreach_messages.lead_id and w.user_id = auth.uid()
  )
);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users(id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_workspaces_updated_at on public.workspaces;
create trigger set_workspaces_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();
