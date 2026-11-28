CREATE TABLE public.rentals_and_returns (
  id text PRIMARY KEY,
  booking_reference text UNIQUE REFERENCES public.bookings(reference) ON DELETE CASCADE,
  equipment_id text,
  equipment_name text,
  customer_name text,
  release_condition text DEFAULT 'Good',
  return_condition text,
  released_accessories text,
  release_at timestamptz DEFAULT now(),
  expected_return date,
  return_at timestamptz,
  additional_charge numeric(10,2) DEFAULT 0,
  damage_record text DEFAULT '',
  return_status text DEFAULT 'Ongoing',
  remarks text DEFAULT ''
);
