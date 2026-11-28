-- Row Level Security (RLS) & Private Storage Bucket Policies
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentals_and_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public upsert customers" ON public.customers;
CREATE POLICY "Public upsert customers" ON public.customers FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Public update customers" ON public.customers;
CREATE POLICY "Public update customers" ON public.customers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Admin all customers" ON public.customers;
CREATE POLICY "Admin all customers" ON public.customers FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read equipment" ON public.equipment;
CREATE POLICY "Public read equipment" ON public.equipment FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin all equipment" ON public.equipment;
CREATE POLICY "Admin all equipment" ON public.equipment FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can insert bookings" ON public.bookings;
CREATE POLICY "Public can insert bookings" ON public.bookings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Public can view bookings" ON public.bookings;
CREATE POLICY "Public can view bookings" ON public.bookings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin can update bookings" ON public.bookings;
CREATE POLICY "Admin can update bookings" ON public.bookings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Admin can delete bookings" ON public.bookings;
CREATE POLICY "Admin can delete bookings" ON public.bookings FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin all rentals" ON public.rentals_and_returns;
CREATE POLICY "Admin all rentals" ON public.rentals_and_returns FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow activity inserts" ON public.activities;
CREATE POLICY "Allow activity inserts" ON public.activities FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Allow activity reads" ON public.activities;
CREATE POLICY "Allow activity reads" ON public.activities FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public read settings" ON public.settings;
CREATE POLICY "Public read settings" ON public.settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin all settings" ON public.settings;
CREATE POLICY "Admin all settings" ON public.settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('id-uploads', 'id-uploads', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Public can upload IDs" ON storage.objects;
CREATE POLICY "Public can upload IDs" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'id-uploads');
DROP POLICY IF EXISTS "Admin can read IDs" ON storage.objects;
CREATE POLICY "Admin can read IDs" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'id-uploads');
