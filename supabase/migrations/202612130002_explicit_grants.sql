-- Perbaikan hak akses eksplisit role authenticated (aman untuk dijalankan ulang)
GRANT USAGE ON SCHEMA public TO authenticated;

REVOKE ALL ON public.profiles, public.car_models, public.lead_sources, public.lost_reasons, public.leads, public.lead_stage_history, public.lead_transfers, public.monthly_targets FROM anon;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.car_models, public.lead_sources, public.lost_reasons TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.leads TO authenticated;
GRANT SELECT ON public.lead_stage_history, public.lead_transfers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.monthly_targets TO authenticated;
