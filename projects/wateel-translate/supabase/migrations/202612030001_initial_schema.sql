-- Wateel Translate owns this schema in its own Supabase project.
-- Apply with: supabase db push (from this directory after linking the Wateel project).
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  plan text not null default 'free' check (plan in ('free', 'starter', 'pro', 'enterprise')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'developer', 'member', 'billing')),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (organization_id, user_id)
);

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 100),
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default array['translations:text']::text[],
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint api_keys_scopes_nonempty check (cardinality(scopes) > 0)
);

create index if not exists api_keys_org_active_idx
  on public.api_keys (organization_id, created_at desc) where revoked_at is null;

create table if not exists public.translation_usage (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  api_key_id uuid references public.api_keys(id) on delete set null,
  request_id text not null unique,
  provider text not null,
  source_language text,
  target_language text not null,
  character_count integer not null check (character_count between 0 and 10000),
  status text not null check (status in ('completed', 'failed', 'rejected')),
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  estimated_cost_microunits bigint check (estimated_cost_microunits is null or estimated_cost_microunits >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists translation_usage_org_created_idx
  on public.translation_usage (organization_id, created_at desc);
create index if not exists translation_usage_org_status_created_idx
  on public.translation_usage (organization_id, status, created_at desc);

create table if not exists public.translation_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  job_type text not null check (job_type in ('text', 'image', 'document', 'audio')),
  status text not null default 'queued' check (status in ('queued', 'processing', 'completed', 'failed', 'cancelled')),
  source_language text,
  target_language text not null,
  input_object_path text,
  output_object_path text,
  error_code text,
  created_at timestamptz not null default timezone('utc', now()),
  started_at timestamptz,
  completed_at timestamptz,
  expires_at timestamptz,
  constraint translation_jobs_paths_not_equal check (
    input_object_path is null or output_object_path is null or input_object_path <> output_object_path
  )
);

create index if not exists translation_jobs_org_created_idx
  on public.translation_jobs (organization_id, created_at desc);
create index if not exists translation_jobs_queue_idx
  on public.translation_jobs (status, created_at) where status in ('queued', 'processing');

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at before update on public.organizations
for each row execute function public.set_updated_at();

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.api_keys enable row level security;
alter table public.translation_usage enable row level security;
alter table public.translation_jobs enable row level security;

-- A signed-in user can see organizations to which they belong.
drop policy if exists "members can read their organizations" on public.organizations;
create policy "members can read their organizations"
on public.organizations for select to authenticated
using (exists (
  select 1 from public.organization_members m
  where m.organization_id = organizations.id and m.user_id = (select auth.uid())
));

drop policy if exists "members can read their membership" on public.organization_members;
create policy "members can read their membership"
on public.organization_members for select to authenticated
using (user_id = (select auth.uid()) or exists (
  select 1 from public.organization_members m
  where m.organization_id = organization_members.organization_id
    and m.user_id = (select auth.uid())
));

drop policy if exists "members can read usage for their organizations" on public.translation_usage;
create policy "members can read usage for their organizations"
on public.translation_usage for select to authenticated
using (exists (
  select 1 from public.organization_members m
  where m.organization_id = translation_usage.organization_id and m.user_id = (select auth.uid())
));

drop policy if exists "members can read jobs for their organizations" on public.translation_jobs;
create policy "members can read jobs for their organizations"
on public.translation_jobs for select to authenticated
using (exists (
  select 1 from public.organization_members m
  where m.organization_id = translation_jobs.organization_id and m.user_id = (select auth.uid())
));

-- API key hashes and writes are server-only. No client-facing RLS policy is
-- intentionally created for api_keys, usage inserts, or job mutations.
revoke all on public.api_keys from anon, authenticated;
revoke insert, update, delete on public.translation_usage from anon, authenticated;
revoke insert, update, delete on public.translation_jobs from anon, authenticated;
