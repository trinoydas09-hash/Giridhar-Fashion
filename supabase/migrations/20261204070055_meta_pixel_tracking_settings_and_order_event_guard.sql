create table if not exists public.meta_pixel_settings (
  id text primary key default 'default' check (id = 'default'),
  is_enabled boolean not null default false,
  pixel_id text not null default '',
  track_page_view boolean not null default true,
  track_view_content boolean not null default true,
  track_add_to_cart boolean not null default true,
  track_initiate_checkout boolean not null default true,
  track_purchase boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint meta_pixel_id_format check (pixel_id = '' or pixel_id ~ '^[0-9]{6,20}$')
);

alter table public.meta_pixel_settings enable row level security;
revoke all on table public.meta_pixel_settings from anon, authenticated;
grant select, insert, update, delete on table public.meta_pixel_settings to service_role;

insert into public.meta_pixel_settings (id)
values ('default')
on conflict (id) do nothing;

alter table public.order_records
  add column if not exists meta_purchase_event_sent_at timestamptz,
  add column if not exists meta_purchase_event_id text;

create unique index if not exists order_records_meta_purchase_event_id_uidx
  on public.order_records (meta_purchase_event_id)
  where meta_purchase_event_id is not null;
