-- Protect internal AI assistant configuration from public Data API reads.
-- The storefront and chat routes use the server-side service-role client for this
-- configuration; authenticated admin access remains governed by the existing
-- "Admins can manage AI assistant settings" RLS policy.
DROP POLICY IF EXISTS "Public can read AI assistant settings"
  ON public.ai_assistant_settings;

REVOKE SELECT ON TABLE public.ai_assistant_settings FROM anon, PUBLIC;
