create or replace function public.gf_visitor_analytics_summary()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_today_start timestamptz := date_trunc('day', timezone('Asia/Dhaka', v_now)) at time zone 'Asia/Dhaka';
  v_week_start timestamptz := date_trunc('week', timezone('Asia/Dhaka', v_now)) at time zone 'Asia/Dhaka';
  v_month_start timestamptz := date_trunc('month', timezone('Asia/Dhaka', v_now)) at time zone 'Asia/Dhaka';
  v_30d_start timestamptz := v_now - interval '30 days';
  v_live_cutoff timestamptz := v_now - interval '90 seconds';
  v_result jsonb;
begin
  select jsonb_build_object(
    'liveVisitors', (select count(*) from public.gf_visitor_sessions where last_seen_at >= v_live_cutoff),
    'todayVisitors', (select count(distinct session_id) from public.gf_page_views where created_at >= v_today_start),
    'weekVisitors', (select count(distinct session_id) from public.gf_page_views where created_at >= v_week_start),
    'monthVisitors', (select count(distinct session_id) from public.gf_page_views where created_at >= v_month_start),
    'totalVisitors', (select count(*) from public.gf_visitor_sessions),
    'todayPageViews', (select count(*) from public.gf_page_views where created_at >= v_today_start),
    'weekPageViews', (select count(*) from public.gf_page_views where created_at >= v_week_start),
    'monthPageViews', (select count(*) from public.gf_page_views where created_at >= v_month_start),
    'totalPageViews', (select count(*) from public.gf_page_views),
    'dailyTrend', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', to_char(day_value, 'YYYY-MM-DD'),
        'visitors', (select count(distinct p.session_id) from public.gf_page_views p
          where p.created_at >= (day_value at time zone 'Asia/Dhaka')
            and p.created_at < ((day_value + interval '1 day') at time zone 'Asia/Dhaka')),
        'pageViews', (select count(*) from public.gf_page_views p
          where p.created_at >= (day_value at time zone 'Asia/Dhaka')
            and p.created_at < ((day_value + interval '1 day') at time zone 'Asia/Dhaka'))
      ) order by day_value)
      from generate_series(
        date_trunc('day', timezone('Asia/Dhaka', v_now)) - interval '6 days',
        date_trunc('day', timezone('Asia/Dhaka', v_now)),
        interval '1 day'
      ) as day_value
    ), '[]'::jsonb),
    'topPages', coalesce((
      select jsonb_agg(jsonb_build_object('path', path, 'views', views) order by views desc)
      from (
        select path, count(*) as views
        from public.gf_page_views
        where created_at >= v_30d_start
        group by path
        order by views desc
        limit 8
      ) page_stats
    ), '[]'::jsonb),
    'trafficSources', coalesce((
      select jsonb_agg(jsonb_build_object('source', source, 'visitors', visitors) order by visitors desc)
      from (
        select s.referrer_source as source, count(distinct p.session_id) as visitors
        from public.gf_page_views p
        join public.gf_visitor_sessions s on s.session_id = p.session_id
        where p.created_at >= v_30d_start
        group by s.referrer_source
        order by visitors desc
        limit 8
      ) source_stats
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(jsonb_build_object('device', device, 'visitors', visitors) order by visitors desc)
      from (
        select s.device_type as device, count(distinct p.session_id) as visitors
        from public.gf_page_views p
        join public.gf_visitor_sessions s on s.session_id = p.session_id
        where p.created_at >= v_30d_start
        group by s.device_type
      ) device_stats
    ), '[]'::jsonb),
    'liveSessions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'lastPath', last_path,
        'device', device_type,
        'source', referrer_source,
        'lastSeenAt', last_seen_at
      ) order by last_seen_at desc)
      from (
        select last_path, device_type, referrer_source, last_seen_at
        from public.gf_visitor_sessions
        where last_seen_at >= v_live_cutoff
        order by last_seen_at desc
        limit 25
      ) live_rows
    ), '[]'::jsonb),
    'updatedAt', v_now
  ) into v_result;
  return v_result;
end;
$$;

revoke all on function public.gf_visitor_analytics_summary() from public, anon, authenticated;
grant execute on function public.gf_visitor_analytics_summary() to service_role;
