-- ALETRA PureEleads — Migrasi Skema Awal (Tahap 1)
-- Semua waktu disimpan sebagai timestamptz (UTC); tampilan dikonversi ke Asia/Jakarta (WIB).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Enum
CREATE TYPE public.user_role AS ENUM ('admin', 'spv', 'sales');

CREATE TYPE public.lead_stage AS ENUM (
  'new_lead',
  'contacted',
  'prospect',
  'test_drive',
  'hot_prospect',
  'spk',
  'do',
  'lost'
);

-- 2. Tabel Master & Pengguna
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) >= 2),
  username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9._-]{3,32}$'),
  role public.user_role NOT NULL DEFAULT 'sales',
  job_title text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.car_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(btrim(name)) >= 2),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.lead_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(btrim(name)) >= 2),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.lost_reasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(btrim(name)) >= 2),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Tabel Prospek & Riwayat
CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL CHECK (char_length(btrim(customer_name)) >= 2),
  phone_raw text NOT NULL,
  phone_normalized text NOT NULL UNIQUE,
  source_id uuid NOT NULL REFERENCES public.lead_sources(id),
  car_model_id uuid NOT NULL REFERENCES public.car_models(id),
  owner_id uuid NOT NULL REFERENCES public.profiles(id),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  notes text,
  stage public.lead_stage NOT NULL DEFAULT 'new_lead',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  first_contacted_at timestamptz,
  next_followup_date date,
  test_drive_date date,
  spk_number text,
  spk_date date,
  do_date date,
  lost_reason_id uuid REFERENCES public.lost_reasons(id),
  lost_note text,
  is_archived boolean NOT NULL DEFAULT false,
  CONSTRAINT leads_test_drive_required CHECK (
    stage <> 'test_drive' OR test_drive_date IS NOT NULL
  ),
  CONSTRAINT leads_spk_required CHECK (
    stage <> 'spk' OR (spk_number IS NOT NULL AND btrim(spk_number) <> '' AND spk_date IS NOT NULL)
  ),
  CONSTRAINT leads_do_required CHECK (
    stage <> 'do' OR do_date IS NOT NULL
  ),
  CONSTRAINT leads_lost_required CHECK (
    stage <> 'lost' OR lost_reason_id IS NOT NULL
  )
);

CREATE INDEX idx_leads_owner_id ON public.leads(owner_id);
CREATE INDEX idx_leads_stage ON public.leads(stage);
CREATE INDEX idx_leads_created_at ON public.leads(created_at DESC);
CREATE INDEX idx_leads_next_followup_date ON public.leads(next_followup_date);
CREATE INDEX idx_leads_is_archived ON public.leads(is_archived);

CREATE TABLE public.lead_stage_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  from_stage public.lead_stage,
  to_stage public.lead_stage NOT NULL,
  changed_by uuid REFERENCES public.profiles(id),
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_stage_history_lead_id ON public.lead_stage_history(lead_id, changed_at DESC);

CREATE TABLE public.lead_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  from_owner_id uuid NOT NULL REFERENCES public.profiles(id),
  to_owner_id uuid NOT NULL REFERENCES public.profiles(id),
  transferred_by uuid REFERENCES public.profiles(id),
  transferred_at timestamptz NOT NULL DEFAULT now(),
  reason text
);

CREATE INDEX idx_lead_transfers_lead_id ON public.lead_transfers(lead_id, transferred_at DESC);

CREATE TABLE public.monthly_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  month date NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  target_do integer NOT NULL DEFAULT 0 CHECK (target_do >= 0),
  target_spk integer NOT NULL DEFAULT 0 CHECK (target_spk >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sales_id, month)
);

-- 4. Fungsi Bantu Keamanan & Normalisasi
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_spv()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'spv'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_spv()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'spv')
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.current_profile_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_profile_active()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT is_active FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.normalize_phone(phone_input text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  cleaned text;
BEGIN
  IF phone_input IS NULL OR btrim(phone_input) = '' THEN
    RAISE EXCEPTION 'Nomor telepon wajib diisi.';
  END IF;

  IF phone_input ~ '[A-Za-z]' THEN
    RAISE EXCEPTION 'Nomor telepon tidak valid: tidak boleh mengandung huruf.';
  END IF;

  cleaned := regexp_replace(btrim(phone_input), '[\s\-\(\)\.]+', '', 'g');

  IF NOT (cleaned ~ '^\+?[0-9]+$') THEN
    RAISE EXCEPTION 'Nomor telepon tidak valid: gunakan hanya angka dan awalan +62.';
  END IF;

  IF cleaned LIKE '+62%' THEN
    cleaned := '0' || substr(cleaned, 4);
  ELSIF cleaned LIKE '62%' THEN
    cleaned := '0' || substr(cleaned, 3);
  END IF;

  IF NOT (cleaned ~ '^0[0-9]{8,14}$') THEN
    RAISE EXCEPTION 'Nomor telepon tidak valid: panjang harus 9–15 digit diawali 0 atau 62.';
  END IF;

  RETURN cleaned;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_phone_duplicate(phone text)
RETURNS TABLE (
  is_duplicate boolean,
  owner_name text,
  stage public.lead_stage
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  norm text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Akses ditolak: pengguna tidak aktif atau belum masuk.';
  END IF;

  BEGIN
    norm := public.normalize_phone(phone);
  EXCEPTION WHEN OTHERS THEN
    RETURN QUERY SELECT false, NULL::text, NULL::public.lead_stage;
    RETURN;
  END;

  RETURN QUERY
  SELECT
    true AS is_duplicate,
    p.full_name AS owner_name,
    l.stage
  FROM public.leads l
  JOIN public.profiles p ON p.id = l.owner_id
  WHERE l.phone_normalized = norm
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::text, NULL::public.lead_stage;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.check_phone_duplicate(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_phone_duplicate(text) TO authenticated;

-- 5. Trigger Functions
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.username := lower(btrim(NEW.username));
  NEW.full_name := btrim(NEW.full_name);
  NEW.job_title := NULLIF(btrim(COALESCE(NEW.job_title, '')), '');

  IF auth.uid() IS NOT NULL THEN
    IF public.is_admin() THEN
      IF OLD.id = auth.uid() AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active = false) THEN
        RAISE EXCEPTION 'Admin tidak dapat mengubah peran atau menonaktifkan akun sendiri.';
      END IF;
    ELSIF public.is_spv() THEN
      IF OLD.id = auth.uid() THEN
        IF NEW.role IS DISTINCT FROM OLD.role
          OR NEW.is_active IS DISTINCT FROM OLD.is_active
          OR NEW.job_title IS DISTINCT FROM OLD.job_title THEN
          RAISE EXCEPTION 'Hanya Admin yang dapat mengubah peran, jabatan, atau status aktif akun ini.';
        END IF;
      ELSE
        IF OLD.role <> 'sales' THEN
          RAISE EXCEPTION 'SPV tidak dapat mengubah akun Admin atau SPV lain.';
        END IF;
        IF NEW.role IS DISTINCT FROM OLD.role THEN
          RAISE EXCEPTION 'Hanya Admin yang dapat mengubah peran akun.';
        END IF;
        IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
          RAISE EXCEPTION 'Hanya Admin yang dapat mengaktifkan atau menonaktifkan akun.';
        END IF;
      END IF;
    ELSE
      IF NEW.role IS DISTINCT FROM OLD.role
        OR NEW.is_active IS DISTINCT FROM OLD.is_active
        OR NEW.job_title IS DISTINCT FROM OLD.job_title THEN
        RAISE EXCEPTION 'Hanya Admin yang dapat mengubah peran, jabatan, atau status aktif akun.';
      END IF;
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_lead_before_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.customer_name := btrim(NEW.customer_name);
  NEW.phone_raw := btrim(NEW.phone_raw);
  NEW.phone_normalized := public.normalize_phone(NEW.phone_raw);

  IF TG_OP = 'INSERT' THEN
    IF NEW.stage <> 'new_lead' AND NEW.first_contacted_at IS NULL THEN
      NEW.first_contacted_at := COALESCE(NEW.created_at, now());
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE guards
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_spv() THEN
    IF OLD.stage = 'do' THEN
      RAISE EXCEPTION 'Prospek yang sudah berstatus DO hanya dapat dikoreksi oleh Admin atau SPV.';
    END IF;

    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'Hanya Admin atau SPV yang dapat memindahkan prospek ke Sales lain.';
    END IF;
  END IF;

  -- Isi first_contacted_at hanya sekali saat pertama keluar dari new_lead
  IF OLD.first_contacted_at IS NOT NULL THEN
    NEW.first_contacted_at := OLD.first_contacted_at;
  ELSIF OLD.stage = 'new_lead' AND NEW.stage <> 'new_lead' AND NEW.first_contacted_at IS NULL THEN
    NEW.first_contacted_at := now();
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_lead_after_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.lead_stage_history (
    lead_id,
    from_stage,
    to_stage,
    changed_by,
    changed_at
  )
  VALUES (
    NEW.id,
    NULL,
    NEW.stage,
    COALESCE(auth.uid(), NEW.created_by),
    COALESCE(NEW.created_at, now())
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_lead_after_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.stage IS DISTINCT FROM NEW.stage THEN
    INSERT INTO public.lead_stage_history (
      lead_id,
      from_stage,
      to_stage,
      changed_by,
      changed_at
    )
    VALUES (
      NEW.id,
      OLD.stage,
      NEW.stage,
      COALESCE(auth.uid(), NEW.owner_id),
      now()
    );
  END IF;

  IF OLD.owner_id IS DISTINCT FROM NEW.owner_id THEN
    INSERT INTO public.lead_transfers (
      lead_id,
      from_owner_id,
      to_owner_id,
      transferred_by,
      transferred_at,
      reason
    )
    VALUES (
      NEW.id,
      OLD.owner_id,
      NEW.owner_id,
      COALESCE(auth.uid(), NEW.owner_id),
      now(),
      NULLIF(current_setting('app.transfer_reason', true), '')
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Pasang Triggers
CREATE TRIGGER trg_profiles_before_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_columns();

CREATE TRIGGER trg_car_models_updated_at
  BEFORE UPDATE ON public.car_models
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_lead_sources_updated_at
  BEFORE UPDATE ON public.lead_sources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_lost_reasons_updated_at
  BEFORE UPDATE ON public.lost_reasons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_monthly_targets_updated_at
  BEFORE UPDATE ON public.monthly_targets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_leads_before_write
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.handle_lead_before_write();

CREATE TRIGGER trg_leads_after_insert
  AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.handle_lead_after_insert();

CREATE TRIGGER trg_leads_after_update
  AFTER UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.handle_lead_after_update();

-- 6. Fungsi Bantu Transfer Massal (untuk Admin & SPV)
CREATE OR REPLACE FUNCTION public.transfer_leads_bulk(
  p_lead_ids uuid[],
  p_to_owner_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected_count integer;
BEGIN
  IF NOT public.is_admin_or_spv() THEN
    RAISE EXCEPTION 'Hanya Admin atau SPV yang dapat memindahkan prospek.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = p_to_owner_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Sales tujuan tidak ditemukan atau sedang nonaktif.';
  END IF;

  PERFORM set_config('app.transfer_reason', COALESCE(btrim(p_reason), ''), true);

  UPDATE public.leads
  SET owner_id = p_to_owner_id
  WHERE id = ANY(p_lead_ids)
    AND owner_id IS DISTINCT FROM p_to_owner_id;

  GET DIAGNOSTICS affected_count = ROW_COUNT;
  RETURN affected_count;
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_leads_bulk(uuid[], uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transfer_leads_bulk(uuid[], uuid, text) TO authenticated;

-- 7. Row Level Security (RLS) pada SEMUA tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.car_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_reasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_stage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_targets ENABLE ROW LEVEL SECURITY;

-- Cabut hak anon dan atur hak eksplisit untuk role authenticated (tanpa DELETE pada prospek & riwayat)
GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
REVOKE ALL ON public.profiles, public.car_models, public.lead_sources, public.lost_reasons, public.leads, public.lead_stage_history, public.lead_transfers, public.monthly_targets FROM anon;
REVOKE DELETE ON public.profiles, public.car_models, public.lead_sources, public.lost_reasons, public.leads, public.lead_stage_history, public.lead_transfers FROM authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.car_models, public.lead_sources, public.lost_reasons TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.leads TO authenticated;
GRANT SELECT ON public.lead_stage_history, public.lead_transfers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.monthly_targets TO authenticated;

-- Policies: profiles
CREATE POLICY profiles_select_own_or_active
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_active_user());

CREATE POLICY profiles_update_self
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() AND public.is_active_user())
  WITH CHECK (
    id = auth.uid()
    AND role = public.current_profile_role()
    AND is_active = public.current_profile_active()
  );

CREATE POLICY profiles_update_admin
  ON public.profiles FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY profiles_update_spv_sales
  ON public.profiles FOR UPDATE TO authenticated
  USING (public.is_spv() AND role = 'sales')
  WITH CHECK (public.is_spv() AND role = 'sales');

-- Policies: car_models
CREATE POLICY car_models_select_active_user
  ON public.car_models FOR SELECT TO authenticated
  USING (public.is_active_user());

CREATE POLICY car_models_insert_manager
  ON public.car_models FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_spv());

CREATE POLICY car_models_update_manager
  ON public.car_models FOR UPDATE TO authenticated
  USING (public.is_admin_or_spv())
  WITH CHECK (public.is_admin_or_spv());

-- Policies: lead_sources
CREATE POLICY lead_sources_select_active_user
  ON public.lead_sources FOR SELECT TO authenticated
  USING (public.is_active_user());

CREATE POLICY lead_sources_insert_manager
  ON public.lead_sources FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_spv());

CREATE POLICY lead_sources_update_manager
  ON public.lead_sources FOR UPDATE TO authenticated
  USING (public.is_admin_or_spv())
  WITH CHECK (public.is_admin_or_spv());

-- Policies: lost_reasons
CREATE POLICY lost_reasons_select_active_user
  ON public.lost_reasons FOR SELECT TO authenticated
  USING (public.is_active_user());

CREATE POLICY lost_reasons_insert_manager
  ON public.lost_reasons FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_spv());

CREATE POLICY lost_reasons_update_manager
  ON public.lost_reasons FOR UPDATE TO authenticated
  USING (public.is_admin_or_spv())
  WITH CHECK (public.is_admin_or_spv());

-- Policies: leads
CREATE POLICY leads_select_manager_or_owner
  ON public.leads FOR SELECT TO authenticated
  USING (
    public.is_active_user()
    AND (public.is_admin_or_spv() OR owner_id = auth.uid())
  );

CREATE POLICY leads_insert_manager_or_self
  ON public.leads FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_user()
    AND (
      public.is_admin_or_spv()
      OR (owner_id = auth.uid() AND created_by = auth.uid())
    )
  );

CREATE POLICY leads_update_manager
  ON public.leads FOR UPDATE TO authenticated
  USING (public.is_admin_or_spv())
  WITH CHECK (public.is_admin_or_spv());

CREATE POLICY leads_update_sales_own
  ON public.leads FOR UPDATE TO authenticated
  USING (public.is_active_user() AND owner_id = auth.uid())
  WITH CHECK (public.is_active_user() AND owner_id = auth.uid());

-- Policies: lead_stage_history (read-only untuk klien; tulis hanya lewat trigger)
CREATE POLICY stage_history_select_following_lead
  ON public.lead_stage_history FOR SELECT TO authenticated
  USING (
    public.is_active_user()
    AND (
      public.is_admin_or_spv()
      OR EXISTS (
        SELECT 1 FROM public.leads l
        WHERE l.id = lead_id AND l.owner_id = auth.uid()
      )
    )
  );

-- Policies: lead_transfers (read-only untuk klien; tulis hanya lewat trigger)
CREATE POLICY transfers_select_following_lead
  ON public.lead_transfers FOR SELECT TO authenticated
  USING (
    public.is_active_user()
    AND (
      public.is_admin_or_spv()
      OR EXISTS (
        SELECT 1 FROM public.leads l
        WHERE l.id = lead_id AND l.owner_id = auth.uid()
      )
    )
  );

-- Policies: monthly_targets
CREATE POLICY monthly_targets_select_manager_or_own
  ON public.monthly_targets FOR SELECT TO authenticated
  USING (
    public.is_active_user()
    AND (public.is_admin_or_spv() OR sales_id = auth.uid())
  );

CREATE POLICY monthly_targets_insert_manager
  ON public.monthly_targets FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_spv());

CREATE POLICY monthly_targets_update_manager
  ON public.monthly_targets FOR UPDATE TO authenticated
  USING (public.is_admin_or_spv())
  WITH CHECK (public.is_admin_or_spv());

CREATE POLICY monthly_targets_delete_manager
  ON public.monthly_targets FOR DELETE TO authenticated
  USING (public.is_admin_or_spv());

-- 8. Seed Data Awal
INSERT INTO public.car_models (name, sort_order) VALUES
  ('Aletra L8 EV', 1),
  ('Aletra L7 EV', 2)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.lead_sources (name, sort_order) VALUES
  ('Walk-in Showroom', 1),
  ('Pameran / Movex', 2),
  ('TikTok Live', 3),
  ('Marketplace (Mobil123/OLX)', 4),
  ('Media Sosial (IG/FB/TikTok)', 5),
  ('Iklan Digital', 6),
  ('Referensi / Repeat Order', 7),
  ('Canvassing', 8),
  ('Database', 9)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.lost_reasons (name, sort_order) VALUES
  ('Harga terlalu mahal', 1),
  ('Kredit ditolak', 2),
  ('Beli merek lain', 3),
  ('Tidak bisa dihubungi', 4),
  ('Menunda pembelian', 5),
  ('Lainnya', 6)
ON CONFLICT (name) DO NOTHING;
