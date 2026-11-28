CREATE VIEW public.equipment_conditions
WITH (security_invoker = true) AS
SELECT
  e.id AS equipment_id,
  e.name AS equipment,
  e.status AS current_status,
  b.reference AS booking_reference,
  CASE
    WHEN b.start_date IS NOT NULL AND b.end_date IS NOT NULL
      THEN b.start_date::text || ' – ' || b.end_date::text
    ELSE NULL
  END AS rental_period,
  e.condition
FROM public.equipment e
LEFT JOIN public.bookings b
  ON b.equipment_id = e.id
  AND b.status IN ('Approved', 'Ongoing')
ORDER BY e.name ASC;
