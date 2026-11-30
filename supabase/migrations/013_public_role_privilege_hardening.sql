-- Restrict public application roles to the privileges the storefront actually needs.
-- RLS does not protect TRUNCATE, so remove it from anon/authenticated roles.
-- No existing rows or business data are modified by this migration.

REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- Anonymous visitors only need to create order inquiries and newsletter subscriptions.
-- They must not update/delete existing rows or insert directly into internal tables.
REVOKE INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public FROM anon;
GRANT INSERT ON TABLE public.order_records, public.newsletter_subscribers TO anon;

-- Keep future tables created by either project table-owner role least-privileged by default.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM authenticated;

-- Public checkout may only create an unreviewed inquiry, never a confirmed/paid order.
DROP POLICY IF EXISTS "Anyone can create an order inquiry record" ON public.order_records;
CREATE POLICY "Anyone can create an order inquiry record"
  ON public.order_records
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pending_whatsapp'
    AND payment_status = 'unverified'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND affiliate_user_id IS NULL
    AND affiliate_commission IS NULL
  );
