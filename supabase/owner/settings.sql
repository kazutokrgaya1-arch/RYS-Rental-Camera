CREATE TABLE public.settings (
  id integer PRIMARY KEY DEFAULT 1,
  business_name text DEFAULT 'RYS Camera Rental',
  late_fee_per_day numeric(10,2) DEFAULT 150,
  damage_fee numeric(10,2) DEFAULT 500
);
