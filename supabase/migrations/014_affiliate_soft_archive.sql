-- Soft archive affiliate accounts without deleting financial or referral history.
alter table public.affiliate_accounts
  add column if not exists deleted_at timestamptz,
  add column if not exists archived_status text;

create index if not exists affiliate_accounts_archived_idx
  on public.affiliate_accounts (deleted_at)
  where deleted_at is not null;

comment on column public.affiliate_accounts.deleted_at is
  'When set, the affiliate is hidden from the active admin list; related records are retained.';
comment on column public.affiliate_accounts.archived_status is
  'Affiliate status before archiving, restored when the account is unarchived.';
