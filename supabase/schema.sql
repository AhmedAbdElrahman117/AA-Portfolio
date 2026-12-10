-- ============================================================================
-- Portfolio & Dashboard Supabase Schema (Dedicated Table Per Section)
-- Run this once in: https://supabase.com/dashboard/project/jjsrjotgxhuzzhwjrspc/sql/new
-- ============================================================================

-- Remove old single-table design if previously created
drop table if exists public.portfolio_sections;

-- ============================================================================
-- 1. SINGLETON PORTFOLIO SECTION TABLES
-- ============================================================================

-- Social links (Home section)
create table if not exists public.social_links (
  id integer primary key default 1 check (id = 1),
  linkedin text default '',
  github text default '',
  facebook text default '',
  email text default '',
  whatsapp text default '',
  instagram text default '',
  upwork text default '',
  updated_at timestamptz not null default now()
);

-- About profile + Home typewriter texts
create table if not exists public.about_profile (
  id integer primary key default 1 check (id = 1),
  full_name text default '',
  profile_image text default '',
  paragraphs text[] not null default '{}',
  typewriter_texts text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- CV / Resume configuration (Home section)
create table if not exists public.cv_settings (
  id integer primary key default 1 check (id = 1),
  path text default '',
  filename text default '',
  updated_at timestamptz not null default now()
);

-- Contact information
create table if not exists public.contact_info (
  id integer primary key default 1 check (id = 1),
  address text default '',
  phone text default '',
  email text default '',
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. ORDERED LIST PORTFOLIO SECTION TABLES
-- ============================================================================

-- Tech stack skills
create table if not exists public.tech_skills (
  id text primary key,
  name text not null default '',
  image text default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists idx_tech_skills_order on public.tech_skills (sort_order asc);

-- Soft skills
create table if not exists public.soft_skills (
  id text primary key,
  name text not null default '',
  percentage integer not null default 0,
  color text default '#2196F3',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists idx_soft_skills_order on public.soft_skills (sort_order asc);

-- Language skills
create table if not exists public.lang_skills (
  id text primary key,
  name text not null default '',
  level text default '',
  percentage integer not null default 0,
  color text default '#9C27B0',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists idx_lang_skills_order on public.lang_skills (sort_order asc);

-- Services
create table if not exists public.services (
  id text primary key,
  title text not null default '',
  description text default '',
  icon text default 'fas fa-star',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists idx_services_order on public.services (sort_order asc);

-- Projects
create table if not exists public.projects (
  id text primary key,
  title text not null default '',
  description text default '',
  details text default '',
  image text default '',
  technologies text[] not null default '{}',
  packages text[] not null default '{}',
  features text[] not null default '{}',
  screenshots text[] not null default '{}',
  github text default '',
  store text default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists idx_projects_order on public.projects (sort_order asc);

-- Certificates
create table if not exists public.certificates (
  id text primary key,
  title text not null default '',
  image text default '',
  url text default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists idx_certificates_order on public.certificates (sort_order asc);

-- ============================================================================
-- 3. ANALYTICS TABLES (REAL-TIME STREAMS)
-- ============================================================================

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
create index if not exists idx_visitors_timestamp_desc on public.visitors (timestamp desc);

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
create index if not exists idx_session_updates_visitor_id on public.session_updates (visitor_id);

-- ============================================================================
-- 4. ENABLE SUPABASE REALTIME FOR ANALYTICS STREAMS
-- ============================================================================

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

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) & DATA API GRANTS
--    - Portfolio tables: public SELECT, admin (@aa.com) INSERT/UPDATE/DELETE
--    - Analytics tables: public INSERT, admin (@aa.com) SELECT/DELETE
-- ============================================================================

do $$
declare
  tbl text;
  portfolio_tables text[] := array[
    'social_links',
    'about_profile',
    'cv_settings',
    'contact_info',
    'tech_skills',
    'soft_skills',
    'lang_skills',
    'services',
    'projects',
    'certificates'
  ];
begin
  foreach tbl in array portfolio_tables loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('grant select on public.%I to anon, authenticated;', tbl);
    execute format('grant insert, update, delete on public.%I to authenticated;', tbl);

    execute format('drop policy if exists "Public can read %s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Public can read %s" on public.%I for select to anon, authenticated using (true);',
      tbl, tbl
    );

    execute format('drop policy if exists "Admin can insert %s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Admin can insert %s" on public.%I for insert to authenticated with check ((select auth.jwt() ->> ''email'') like ''%%@aa.com'');',
      tbl, tbl
    );

    execute format('drop policy if exists "Admin can update %s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Admin can update %s" on public.%I for update to authenticated using ((select auth.jwt() ->> ''email'') like ''%%@aa.com'') with check ((select auth.jwt() ->> ''email'') like ''%%@aa.com'');',
      tbl, tbl
    );

    execute format('drop policy if exists "Admin can delete %s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Admin can delete %s" on public.%I for delete to authenticated using ((select auth.jwt() ->> ''email'') like ''%%@aa.com'');',
      tbl, tbl
    );
  end loop;
end $$;

-- Analytics RLS & Grants
alter table public.visitors enable row level security;
alter table public.session_updates enable row level security;

grant insert on public.visitors to anon, authenticated;
grant select, delete on public.visitors to authenticated;

grant insert on public.session_updates to anon, authenticated;
grant select, delete on public.session_updates to authenticated;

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
