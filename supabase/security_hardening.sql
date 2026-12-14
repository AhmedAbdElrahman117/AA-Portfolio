-- ============================================================================
-- AA Portfolio & Dashboard — Comprehensive Security Hardening Migration
-- Run once in: https://supabase.com/dashboard/project/jjsrjotgxhuzzhwjrspc/sql/new
-- ============================================================================
-- IMPORTANT BEFORE RUNNING:
-- 1. Rotate your Postgres database password in Supabase Dashboard -> Settings -> Database.
-- 2. Disable public signups in Supabase Dashboard -> Authentication -> Providers -> Email
--    (Toggle OFF "Allow new users to sign up").
-- ============================================================================

-- ============================================================================
-- 1. STAMP IMMUTABLE ADMIN ROLE IN raw_app_meta_data (NOT user_metadata)
--    Promotes existing @aa.com admin user(s) to app_metadata.role = 'admin'.
--    Because signups are disabled and raw_app_meta_data cannot be edited by
--    end users, this eliminates the @aa.com domain-wildcard bypass.
-- ============================================================================
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where email ilike '%@aa.com';

-- Central RLS helper (SECURITY INVOKER — never bypasses RLS)
create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin';
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to authenticated;

-- ============================================================================
-- 2. REPLACE ALL RLS POLICIES WITH STRICT app_metadata.role = 'admin' CHECKS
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

    execute format('drop policy if exists "Admin can insert %s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Admin can insert %s" on public.%I for insert to authenticated with check (public.is_portfolio_admin());',
      tbl, tbl
    );

    execute format('drop policy if exists "Admin can update %s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Admin can update %s" on public.%I for update to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());',
      tbl, tbl
    );

    execute format('drop policy if exists "Admin can delete %s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Admin can delete %s" on public.%I for delete to authenticated using (public.is_portfolio_admin());',
      tbl, tbl
    );
  end loop;
end $$;

-- Analytics RLS hardening
drop policy if exists "Admin can read visitors" on public.visitors;
create policy "Admin can read visitors"
  on public.visitors for select
  to authenticated
  using (public.is_portfolio_admin());

drop policy if exists "Admin can delete visitors" on public.visitors;
create policy "Admin can delete visitors"
  on public.visitors for delete
  to authenticated
  using (public.is_portfolio_admin());

drop policy if exists "Admin can read session updates" on public.session_updates;
create policy "Admin can read session updates"
  on public.session_updates for select
  to authenticated
  using (public.is_portfolio_admin());

drop policy if exists "Admin can delete session updates" on public.session_updates;
create policy "Admin can delete session updates"
  on public.session_updates for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ============================================================================
-- 3. DATABASE-LEVEL PAYLOAD SIZE & RANGE CONSTRAINTS (ANTI-DoS)
-- ============================================================================
alter table public.visitors
  drop constraint if exists chk_visitors_ip_len,
  drop constraint if exists chk_visitors_country_len,
  drop constraint if exists chk_visitors_city_len,
  drop constraint if exists chk_visitors_region_len,
  drop constraint if exists chk_visitors_isp_len,
  drop constraint if exists chk_visitors_org_len,
  drop constraint if exists chk_visitors_browser_len,
  drop constraint if exists chk_visitors_device_type,
  drop constraint if exists chk_visitors_ua_len,
  drop constraint if exists chk_visitors_referrer_len,
  drop constraint if exists chk_visitors_duration;

alter table public.visitors
  add constraint chk_visitors_ip_len check (char_length(coalesce(ip, '')) <= 64),
  add constraint chk_visitors_country_len check (char_length(coalesce(country, '')) <= 100),
  add constraint chk_visitors_city_len check (char_length(coalesce(city, '')) <= 100),
  add constraint chk_visitors_region_len check (char_length(coalesce(region, '')) <= 100),
  add constraint chk_visitors_isp_len check (char_length(coalesce(isp, '')) <= 160),
  add constraint chk_visitors_org_len check (char_length(coalesce(org, '')) <= 160),
  add constraint chk_visitors_browser_len check (char_length(coalesce(browser, '')) <= 40),
  add constraint chk_visitors_device_type check (device_type in ('Desktop', 'Mobile', 'Tablet')),
  add constraint chk_visitors_ua_len check (char_length(coalesce(user_agent, '')) <= 512),
  add constraint chk_visitors_referrer_len check (char_length(coalesce(referrer, '')) <= 512),
  add constraint chk_visitors_duration check (duration >= 0 and duration <= 86400);

alter table public.session_updates
  drop constraint if exists chk_session_updates_session_id_len,
  drop constraint if exists chk_session_updates_duration,
  drop constraint if exists chk_session_updates_visibility,
  drop constraint if exists chk_session_updates_device_type,
  drop constraint if exists chk_session_updates_source;

alter table public.session_updates
  add constraint chk_session_updates_session_id_len check (char_length(coalesce(session_id, '')) <= 80),
  add constraint chk_session_updates_duration check (duration >= 0 and duration <= 86400),
  add constraint chk_session_updates_visibility check (visibility_changes >= 0 and visibility_changes <= 5000),
  add constraint chk_session_updates_device_type check (device_type is null or device_type in ('Desktop', 'Mobile', 'Tablet')),
  add constraint chk_session_updates_source check (source = 'public_portfolio');

-- ============================================================================
-- 4. VISITOR IP PRIVACY MASKING + FLOOD-GUARD RATE-LIMIT TRIGGERS
-- ============================================================================
create or replace function public.mask_ip_address(raw_ip text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  cleaned text;
  parts text[];
begin
  cleaned := trim(coalesce(raw_ip, ''));
  if cleaned = '' or cleaned = 'Unknown' then
    return 'Unknown';
  end if;

  -- IPv4: mask last octet (e.g. 197.55.12.xxx)
  if cleaned ~ '^\d{1,3}(\.\d{1,3}){3}$' then
    parts := string_to_array(cleaned, '.');
    return parts[1] || '.' || parts[2] || '.' || parts[3] || '.xxx';
  end if;

  -- IPv6: keep first 3 hextets only
  if position(':' in cleaned) > 0 then
    parts := string_to_array(cleaned, ':');
    return coalesce(parts[1], '') || ':' || coalesce(parts[2], '') || ':' || coalesce(parts[3], '') || '::xxxx';
  end if;

  return left(cleaned, 45);
end;
$$;

create or replace function public.guard_visitors_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_global integer;
  recent_ip integer;
begin
  -- Always mask IP for visitor privacy
  new.ip := public.mask_ip_address(new.ip);
  new.timestamp := now();

  -- Global burst limit: max 60 new visits/minute
  select count(*) into recent_global
  from public.visitors
  where timestamp > now() - interval '1 minute';

  if recent_global >= 60 then
    raise exception 'Rate limit exceeded for visitor logging' using errcode = 'P0001';
  end if;

  -- Per-masked-IP burst limit: max 5 new visits/minute
  if new.ip <> 'Unknown' then
    select count(*) into recent_ip
    from public.visitors
    where ip = new.ip and timestamp > now() - interval '1 minute';

    if recent_ip >= 5 then
      raise exception 'Per-source rate limit exceeded' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_visitors_insert() from public;

drop trigger if exists trg_guard_visitors_insert on public.visitors;
create trigger trg_guard_visitors_insert
  before insert on public.visitors
  for each row
  execute function public.guard_visitors_insert();

create or replace function public.guard_session_updates_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_for_visitor integer;
begin
  new.timestamp := now();

  -- Max 12 session heartbeats per visitor per minute
  select count(*) into recent_for_visitor
  from public.session_updates
  where visitor_id = new.visitor_id
    and timestamp > now() - interval '1 minute';

  if recent_for_visitor >= 12 then
    raise exception 'Session update rate limit exceeded' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_session_updates_insert() from public;

drop trigger if exists trg_guard_session_updates_insert on public.session_updates;
create trigger trg_guard_session_updates_insert
  before insert on public.session_updates
  for each row
  execute function public.guard_session_updates_insert();

-- Anonymize any existing historical raw IP addresses in visitors
update public.visitors
set ip = public.mask_ip_address(ip)
where ip is not null and ip <> 'Unknown' and ip not like '%.xxx' and ip not like '%::xxxx';

-- ============================================================================
-- 5. IMMUTABLE ADMIN AUDIT LOG TABLE & TRIGGERS
-- ============================================================================
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  table_name text not null,
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  record_id text,
  changed_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_changed_at
  on public.admin_audit_logs (changed_at desc);

alter table public.admin_audit_logs enable row level security;

revoke all on public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;

drop policy if exists "Admin can read audit logs" on public.admin_audit_logs;
create policy "Admin can read audit logs"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_portfolio_admin());

create or replace function public.log_portfolio_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec_id text;
begin
  if (tg_op = 'DELETE') then
    rec_id := coalesce(to_jsonb(old) ->> 'id', 'unknown');
  else
    rec_id := coalesce(to_jsonb(new) ->> 'id', 'unknown');
  end if;

  insert into public.admin_audit_logs (actor_id, actor_email, table_name, operation, record_id)
  values (
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', 'system'),
    tg_table_name,
    tg_op,
    rec_id
  );

  return coalesce(new, old);
end;
$$;

revoke all on function public.log_portfolio_mutation() from public;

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
    execute format('drop trigger if exists trg_audit_%s on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_audit_%s after insert or update or delete on public.%I for each row execute function public.log_portfolio_mutation();',
      tbl, tbl
    );
  end loop;
end $$;

-- ============================================================================
-- 6. ANALYTICS RETENTION HELPER (90-DAY PRUNING)
-- ============================================================================
create or replace function public.prune_old_analytics(retention_days integer default 90)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  deleted_count integer;
begin
  if not public.is_portfolio_admin() then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  delete from public.visitors
  where timestamp < now() - make_interval(days => greatest(7, retention_days));

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.prune_old_analytics(integer) from public;
grant execute on function public.prune_old_analytics(integer) to authenticated;
