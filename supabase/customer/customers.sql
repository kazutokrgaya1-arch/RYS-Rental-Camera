CREATE TABLE public.customers (
  customer_id text PRIMARY KEY,
  name text NOT NULL,
  contact_number text NOT NULL,
  email text UNIQUE NOT NULL,
  address text,
  emergency_contact text,
  purpose_of_travel text,
  account_info jsonb DEFAULT '{}'::jsonb,
  id_type text,
  id_document_ref text,
  id_status text DEFAULT 'Submitted for Review',
  created_at timestamptz DEFAULT now()
);
