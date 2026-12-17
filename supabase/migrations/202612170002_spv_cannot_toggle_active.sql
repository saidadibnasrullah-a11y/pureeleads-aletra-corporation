-- Batasi agar SPV tidak dapat mengaktifkan/menonaktifkan akun siapa pun (hanya Admin)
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
