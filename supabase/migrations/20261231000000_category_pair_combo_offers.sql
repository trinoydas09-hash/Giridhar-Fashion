-- Add distinct category-pair rules for fixed-price X + Y combo offers.
-- Additive only: existing offers remain unchanged.
alter table public.offers
  add column if not exists combo_category_x_id text null,
  add column if not exists combo_category_y_id text null;

alter table public.offers
  add constraint offers_combo_category_x_fk
    foreign key (combo_category_x_id) references public.categories(id) on delete restrict,
  add constraint offers_combo_category_y_fk
    foreign key (combo_category_y_id) references public.categories(id) on delete restrict;

alter table public.offers
  add constraint offers_combo_categories_must_differ
  check (
    (combo_category_x_id is null and combo_category_y_id is null)
    or (
      combo_category_x_id is not null
      and combo_category_y_id is not null
      and combo_category_x_id <> combo_category_y_id
    )
  );