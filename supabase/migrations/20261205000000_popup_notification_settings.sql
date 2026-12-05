-- Popup notification settings. Server routes use the service-role client after admin authorization.
create table if not exists public.popup_notification_settings (
  id text primary key default 'default' check (id = 'default'),
  enabled boolean not null default false,
  show_promotional_activity boolean not null default false,
  show_real_purchases boolean not null default false,
  show_promotional_offer boolean not null default true,
  first_hundred_mode boolean not null default true,
  visible_seconds integer not null default 8 check (visible_seconds between 5 and 10),
  interval_seconds integer not null default 32 check (interval_seconds between 25 and 40),
  offer_one text not null default 'Buy 1 Hoodie — ৳699' check (char_length(offer_one) <= 120),
  offer_two text not null default 'Buy 2 Hoodies — ৳1,299' check (char_length(offer_two) <= 120),
  updated_at timestamptz not null default now()
);

alter table public.popup_notification_settings enable row level security;
revoke all on table public.popup_notification_settings from public, anon, authenticated;
grant select, insert, update, delete on table public.popup_notification_settings to service_role;

insert into public.popup_notification_settings (id)
values ('default')
on conflict (id) do nothing;

create index if not exists idx_order_records_popup_verified
  on public.order_records (created_at desc)
  where status in ('confirmed', 'dispatched', 'completed');
