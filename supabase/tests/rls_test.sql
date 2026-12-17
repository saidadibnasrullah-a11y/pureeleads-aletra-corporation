-- Skrip Uji RLS & Fungsi Database ALETRA PureEleads
-- Jalankan di Supabase SQL Editor setelah migrasi 0001 dan 0002.
-- Menggunakan transaksi BEGIN ... ROLLBACK agar tidak mengotori data produksi.

BEGIN;

DO $$
DECLARE
  v_spv_id uuid := '11111111-1111-1111-1111-111111111111';
  v_sales_a_id uuid := '22222222-2222-2222-2222-222222222222';
  v_sales_b_id uuid := '33333333-3333-3333-3333-333333333333';
  v_source_id uuid;
  v_car_id uuid;
  v_lead_b_id uuid;
  v_count integer;
  v_blocked boolean;
  v_dup record;
BEGIN
  SELECT id INTO v_source_id FROM public.lead_sources LIMIT 1;
  SELECT id INTO v_car_id FROM public.car_models LIMIT 1;

  -- Siapkan user uji di auth.users & profiles
  INSERT INTO auth.users (id, email, raw_app_meta_data, raw_user_meta_data, aud, role)
  VALUES
    (v_spv_id, 'test_spv@aletra.internal', '{}', '{}', 'authenticated', 'authenticated'),
    (v_sales_a_id, 'test_sales_a@aletra.internal', '{}', '{}', 'authenticated', 'authenticated'),
    (v_sales_b_id, 'test_sales_b@aletra.internal', '{}', '{}', 'authenticated', 'authenticated');

  INSERT INTO public.profiles (id, full_name, username, role, is_active)
  VALUES
    (v_spv_id, 'Uji SPV', 'test_spv', 'spv', true),
    (v_sales_a_id, 'Uji Sales A', 'test_sales_a', 'sales', true),
    (v_sales_b_id, 'Uji Sales B', 'test_sales_b', 'sales', true);

  -- Buat prospek milik Sales B (pakai format +62)
  INSERT INTO public.leads (
    customer_name, phone_raw, phone_normalized, source_id, car_model_id, owner_id, created_by
  ) VALUES (
    'Budi Milik B', '+62 812-9999-0001', 'placeholder', v_source_id, v_car_id, v_sales_b_id, v_sales_b_id
  )
  RETURNING id INTO v_lead_b_id;

  -- Beralih menjadi Sales A (role authenticated)
  PERFORM set_config('request.jwt.claim.sub', v_sales_a_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_sales_a_id, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  -- UJI 1: Sales A TIDAK bisa membaca prospek Sales B
  SELECT count(*) INTO v_count FROM public.leads WHERE id = v_lead_b_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'GAGAL UJI 1: Sales A masih bisa melihat prospek Sales B!';
  END IF;

  -- UJI 2a: Sales A TIDAK bisa mengambil prospek Sales B
  UPDATE public.leads SET owner_id = v_sales_a_id WHERE id = v_lead_b_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'GAGAL UJI 2a: Sales A berhasil mengambil prospek Sales B!';
  END IF;

  -- Buat prospek milik Sales A lalu coba pindah owner_id ke Sales B (harus ditolak)
  INSERT INTO public.leads (
    customer_name, phone_raw, phone_normalized, source_id, car_model_id, owner_id, created_by
  ) VALUES (
    'Siti Milik A', '0813-8888-0002', 'placeholder', v_source_id, v_car_id, v_sales_a_id, v_sales_a_id
  );

  v_blocked := false;
  BEGIN
    UPDATE public.leads SET owner_id = v_sales_b_id WHERE owner_id = v_sales_a_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 2b: Sales A berhasil memindahkan owner_id ke Sales B!';
  END IF;

  -- UJI 3: Sales A TIDAK bisa menaikkan perannya menjadi SPV
  v_blocked := false;
  BEGIN
    UPDATE public.profiles SET role = 'spv' WHERE id = v_sales_a_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 3: Sales A berhasil menaikkan role menjadi spv!';
  END IF;

  -- UJI 4: check_phone_duplicate mengembalikan nama pemegang meski RLS menyembunyikan prospek
  SELECT * INTO v_dup FROM public.check_phone_duplicate('081299990001');
  IF NOT COALESCE(v_dup.is_duplicate, false) OR v_dup.owner_name <> 'Uji Sales B' THEN
    RAISE EXCEPTION 'GAGAL UJI 4: check_phone_duplicate tidak mengembalikan pemilik yang benar!';
  END IF;

  -- UJI 5: Nomor ganda dalam format berbeda (6281299990001) ditolak oleh UNIQUE constraint
  v_blocked := false;
  BEGIN
    INSERT INTO public.leads (
      customer_name, phone_raw, phone_normalized, source_id, car_model_id, owner_id, created_by
    ) VALUES (
      'Duplikat Budi', '6281299990001', 'placeholder', v_source_id, v_car_id, v_sales_a_id, v_sales_a_id
    );
  EXCEPTION WHEN unique_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 5: Nomor ganda tidak ditolak!';
  END IF;

  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'SEMUA UJI RLS & KEAMANAN DATABASE BERHASIL!';
END $$;

ROLLBACK;
