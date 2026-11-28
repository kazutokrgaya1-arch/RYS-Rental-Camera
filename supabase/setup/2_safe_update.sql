-- Safe Foreign Key & Default Settings Migration
ALTER TABLE public.bookings ALTER COLUMN equipment_id DROP NOT NULL;
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_equipment_id_fkey;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_equipment_id_fkey
  FOREIGN KEY (equipment_id) REFERENCES public.equipment(id)
  ON UPDATE CASCADE ON DELETE SET NULL;

INSERT INTO public.settings (id, business_name, late_fee_per_day, damage_fee)
SELECT 1, 'RYS Camera Rental', 150, 500
WHERE NOT EXISTS (SELECT 1 FROM public.settings WHERE id = 1);
