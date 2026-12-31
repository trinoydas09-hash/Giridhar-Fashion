-- Add distinct category-pair rules for fixed-price X + Y combos.
alter table public.offers
  add column if not exists combo_category_x_id text null references public.categories(id) on delete set null,
  add column if not exists combo_category_y_id text null references public.categories(id) on delete set null;

alter table public.offers
  drop constraint if exists offers_combo_categories_must_differ;

alter table public.offers
  add constraint offers_combo_categories_must_differ
  check (
    (combo_category_x_id is null and combo_category_y_id is null)
    or (combo_category_x_id is not null and combo_category_y_id is not null and combo_category_x_id <> combo_category_y_id)
  );
