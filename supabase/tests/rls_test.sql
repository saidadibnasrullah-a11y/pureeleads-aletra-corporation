-- Skrip Uji RLS & Fungsi Database ALETRA PureEleads
-- Jalankan di Supabase SQL Editor setelah migrasi 0001, 0002, dan 0003.
-- Menggunakan transaksi BEGIN ... ROLLBACK agar tidak mengotori data produksi.

BEGIN;

DO $$
DECLARE
  v_admin_id uuid := '00000000-0000-0000-0000-000000000001';
  v_spv_id uuid := '11111111-1111-1111-1111-111111111111';
  v_spv_b_id uuid := '44444444-4444-4444-4444-444444444444';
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
    (v_admin_id, 'test_admin@aletra.internal', '{}', '{}', 'authenticated', 'authenticated'),
    (v_spv_id, 'test_spv@aletra.internal', '{}', '{}', 'authenticated', 'authenticated'),
    (v_spv_b_id, 'test_spv_b@aletra.internal', '{}', '{}', 'authenticated', 'authenticated'),
    (v_sales_a_id, 'test_sales_a@aletra.internal', '{}', '{}', 'authenticated', 'authenticated'),
    (v_sales_b_id, 'test_sales_b@aletra.internal', '{}', '{}', 'authenticated', 'authenticated');

  INSERT INTO public.profiles (id, full_name, username, role, is_active)
  VALUES
    (v_admin_id, 'Uji Admin', 'test_admin', 'admin', true),
    (v_spv_id, 'Uji SPV', 'test_spv', 'spv', true),
    (v_spv_b_id, 'Uji SPV B', 'test_spv_b', 'spv', true),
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

  -- UJI 3a: Sales A TIDAK bisa menaikkan perannya menjadi SPV
  v_blocked := false;
  BEGIN
    UPDATE public.profiles SET role = 'spv' WHERE id = v_sales_a_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 3a: Sales A berhasil menaikkan role menjadi spv!';
  END IF;

  -- UJI 3b: Sales A TIDAK bisa menaikkan perannya menjadi Admin
  v_blocked := false;
  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = v_sales_a_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 3b: Sales A berhasil menaikkan role menjadi admin!';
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

  -- Beralih menjadi SPV (role authenticated)
  PERFORM set_config('request.jwt.claim.sub', v_spv_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_spv_id, 'role', 'authenticated')::text, true);

  -- UJI 6a: SPV TIDAK bisa menonaktifkan akun Admin
  UPDATE public.profiles SET is_active = false WHERE id = v_admin_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'GAGAL UJI 6a: SPV berhasil menonaktifkan akun Admin!';
  END IF;

  -- UJI 6b: SPV TIDAK bisa menonaktifkan akun SPV lain
  UPDATE public.profiles SET is_active = false WHERE id = v_spv_b_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'GAGAL UJI 6b: SPV berhasil menonaktifkan akun SPV lain!';
  END IF;

  -- UJI 6c: SPV TIDAK bisa menaikkan peran Sales menjadi Admin atau SPV
  v_blocked := false;
  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = v_sales_a_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 6c: SPV berhasil menaikkan Sales menjadi admin!';
  END IF;

  -- UJI 6d: SPV TIDAK bisa menonaktifkan akun Sales
  v_blocked := false;
  BEGIN
    UPDATE public.profiles SET is_active = false WHERE id = v_sales_a_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 6d: SPV berhasil menonaktifkan akun Sales!';
  END IF;

  -- UJI 6e: SPV BISA mengubah nama akun Sales
  UPDATE public.profiles SET full_name = 'Uji Sales A Diubah SPV' WHERE id = v_sales_a_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'GAGAL UJI 6e: SPV gagal memperbarui nama akun Sales!';
  END IF;

  -- Beralih menjadi Admin (role authenticated)
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);

  -- UJI 7a: Admin BISA melihat seluruh prospek dan memindahkannya
  SELECT count(*) INTO v_count FROM public.leads WHERE id = v_lead_b_id;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'GAGAL UJI 7a: Admin tidak bisa melihat prospek Sales B!';
  END IF;

  SELECT public.transfer_leads_bulk(ARRAY[v_lead_b_id], v_sales_a_id, 'Uji transfer oleh Admin') INTO v_count;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'GAGAL UJI 7a: Admin gagal memindahkan prospek!';
  END IF;

  -- UJI 7b: Admin BISA mengubah status & peran akun SPV lain
  UPDATE public.profiles SET is_active = false WHERE id = v_spv_b_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'GAGAL UJI 7b: Admin gagal menonaktifkan akun SPV!';
  END IF;

  -- UJI 7c: Admin TIDAK bisa menurunkan perannya sendiri atau menonaktifkan akun sendiri
  v_blocked := false;
  BEGIN
    UPDATE public.profiles SET role = 'spv' WHERE id = v_admin_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 7c: Admin berhasil menurunkan perannya sendiri!';
  END IF;

  v_blocked := false;
  BEGIN
    UPDATE public.profiles SET is_active = false WHERE id = v_admin_id;
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'GAGAL UJI 7d: Admin berhasil menonaktifkan akunnya sendiri!';
  END IF;

  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'SEMUA UJI RLS & KEAMANAN DATABASE BERHASIL!';
END $$;

ROLLBACK;
