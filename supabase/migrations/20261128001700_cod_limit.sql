-- =============================================================================
-- Stage 10a · Cash on Delivery limit (BLUEPRINT D43)
-- The most a buyer can pay in cash for one artist's part of an order.
-- Changeable by admins (Admin → Settings) without a code change.
-- =============================================================================

alter table public.platform_settings
  add column cod_max_pkr integer not null default 25000 check (cod_max_pkr between 0 and 10000000);
