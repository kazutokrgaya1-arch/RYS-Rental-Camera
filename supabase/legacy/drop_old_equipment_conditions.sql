-- Legacy Patch: Replaced static equipment_conditions table with live SQL view
DROP TABLE IF EXISTS public.equipment_conditions CASCADE;
