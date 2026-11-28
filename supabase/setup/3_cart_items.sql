alter table public.equipment
  add column if not exists quantity integer not null default 1;

alter table public.bookings
  add column if not exists items_json jsonb not null default '[]'::jsonb;
