-- ============================================================================
-- Portfolio & Dashboard Supabase Schema + Realtime + Row Level Security (RLS)
-- Run this once in: https://supabase.com/dashboard/project/jjsrjotgxhuzzhwjrspc/sql/new
-- ============================================================================

-- 1. Portfolio CMS sections (replaces Firestore `portfolio/*`)
create table if not exists public.portfolio_sections (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Visitor analytics (replaces Firestore `visitors`)
create table if not exists public.visitors (
  id uuid primary key default gen_random_uuid(),
  timestamp timestamptz not null default now(),
  ip text default 'Unknown',
  country text default 'Unknown',
  city text default 'Unknown',
  region text default 'Unknown',
  isp text default 'Unknown',
  org text default 'Unknown',
  browser text default 'Unknown',
  device_type text default 'Desktop',
  user_agent text,
  referrer text default 'Direct',
  duration integer not null default 0
);

create index if not exists idx_visitors_timestamp_desc
  on public.visitors (timestamp desc);

-- 3. Session duration updates (replaces Firestore `session_updates`)
create table if not exists public.session_updates (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid references public.visitors(id) on delete cascade,
  session_id text,
  duration integer not null default 0,
  visibility_changes integer not null default 0,
  device_type text,
  source text default 'public_portfolio',
  timestamp timestamptz not null default now()
);

create index if not exists idx_session_updates_visitor_id
  on public.session_updates (visitor_id);

-- 4. Enable Supabase Realtime streams for AnalyticsManager
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'visitors'
  ) then
    alter publication supabase_realtime add table public.visitors;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'session_updates'
  ) then
    alter publication supabase_realtime add table public.session_updates;
  end if;
end $$;

-- 5. Enable Row Level Security (RLS) on all tables
alter table public.portfolio_sections enable row level security;
alter table public.visitors enable row level security;
alter table public.session_updates enable row level security;

-- 6. Explicit Data API table privileges (RLS enforces row-level rules)
grant select on public.portfolio_sections to anon, authenticated;
grant insert, update, delete on public.portfolio_sections to authenticated;

grant insert on public.visitors to anon, authenticated;
grant select, delete on public.visitors to authenticated;

grant insert on public.session_updates to anon, authenticated;
grant select, delete on public.session_updates to authenticated;

-- 7. RLS Policies (Admin authorized by '@aa.com' email in JWT)

-- portfolio_sections: public read, admin write
drop policy if exists "Public can read portfolio sections" on public.portfolio_sections;
create policy "Public can read portfolio sections"
  on public.portfolio_sections for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can insert portfolio sections" on public.portfolio_sections;
create policy "Admin can insert portfolio sections"
  on public.portfolio_sections for insert
  to authenticated
  with check ((select auth.jwt() ->> 'email') like '%@aa.com');

drop policy if exists "Admin can update portfolio sections" on public.portfolio_sections;
create policy "Admin can update portfolio sections"
  on public.portfolio_sections for update
  to authenticated
  using ((select auth.jwt() ->> 'email') like '%@aa.com')
  with check ((select auth.jwt() ->> 'email') like '%@aa.com');

drop policy if exists "Admin can delete portfolio sections" on public.portfolio_sections;
create policy "Admin can delete portfolio sections"
  on public.portfolio_sections for delete
  to authenticated
  using ((select auth.jwt() ->> 'email') like '%@aa.com');

-- visitors: public can insert visit logs, admin can read/stream/delete
drop policy if exists "Public can insert visitor log" on public.visitors;
create policy "Public can insert visitor log"
  on public.visitors for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admin can read visitors" on public.visitors;
create policy "Admin can read visitors"
  on public.visitors for select
  to authenticated
  using ((select auth.jwt() ->> 'email') like '%@aa.com');

drop policy if exists "Admin can delete visitors" on public.visitors;
create policy "Admin can delete visitors"
  on public.visitors for delete
  to authenticated
  using ((select auth.jwt() ->> 'email') like '%@aa.com');

-- session_updates: public can insert session duration updates, admin can read/stream/delete
drop policy if exists "Public can insert session updates" on public.session_updates;
create policy "Public can insert session updates"
  on public.session_updates for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admin can read session updates" on public.session_updates;
create policy "Admin can read session updates"
  on public.session_updates for select
  to authenticated
  using ((select auth.jwt() ->> 'email') like '%@aa.com');

drop policy if exists "Admin can delete session updates" on public.session_updates;
create policy "Admin can delete session updates"
  on public.session_updates for delete
  to authenticated
  using ((select auth.jwt() ->> 'email') like '%@aa.com');
