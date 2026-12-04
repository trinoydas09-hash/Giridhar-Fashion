create table if not exists public.gf_visitor_sessions (
  session_id uuid primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_path text not null default '/',
  referrer_source text not null default 'Direct',
  device_type text not null default 'Unknown'
    check (device_type in ('Mobile', 'Desktop', 'Tablet', 'Unknown'))
);

create table if not exists public.gf_page_views (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.gf_visitor_sessions(session_id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now()
);

create index if not exists gf_visitor_sessions_last_seen_idx
  on public.gf_visitor_sessions (last_seen_at desc);
create index if not exists gf_visitor_sessions_first_seen_idx
  on public.gf_visitor_sessions (first_seen_at desc);
create index if not exists gf_page_views_created_at_idx
  on public.gf_page_views (created_at desc);
create index if not exists gf_page_views_path_created_idx
  on public.gf_page_views (path, created_at desc);

alter table public.gf_visitor_sessions enable row level security;
alter table public.gf_page_views enable row level security;

revoke all on public.gf_visitor_sessions from public, anon, authenticated;
revoke all on public.gf_page_views from public, anon, authenticated;
grant select, insert, update, delete on public.gf_visitor_sessions to service_role;
grant select, insert, update, delete on public.gf_page_views to service_role;
grant usage, select on sequence public.gf_page_views_id_seq to service_role;
