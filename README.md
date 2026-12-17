# ALETRA PureEleads

Sistem pemantauan prospek (*leads*) dan kinerja Sales untuk dealer mobil listrik **Aletra Puri** berbasis **Next.js + Supabase + Vercel**.

---

## Ringkasan Fitur

- **Tiga Peran Terpisah:**
  - **Admin (Super Admin):** Akses penuh ke seluruh fitur cabang (dashboard, seluruh prospek, pemindahan prospek, rapor, target, laporan Excel/CSV, pengaturan master data) serta pengelolaan penuh akun **Admin, SPV, dan Sales** (buat akun, ubah nama & peran, reset sandi, aktif/nonaktif).
  - **SPV (Supervisor / Pimpinan Cabang):** Dashboard cabang & peringatan respon 1 hari, lihat & bagikan seluruh prospek, pindah prospek satuan/massal dengan riwayat, atur target bulanan, rapor perbandingan Sales, unduh laporan Excel/CSV, kelola akun **Sales**, dan pengaturan master data.
  - **Sales:** Halaman **Hari Ini** (urutan Terlambat merah > 1 hari, follow-up hari ini, follow-up terlewat) + tombol WhatsApp cepat, catat prospek baru dengan penolakan nomor HP ganda, update 8 tahap prospek, serta halaman **Target Saya**.
- **Keamanan & Aturan Bisnis:**
  - Login **Username + Kata Sandi** (tanpa pendaftaran mandiri).
  - Isolasi data Sales via **Row Level Security (RLS)** di PostgreSQL.
  - Normalisasi nomor HP otomatis (`08xx`, `+62`, `62`) dengan pengecekan duplikat di database.
  - Semua tampilan waktu memakai zona waktu **WIB (`Asia/Jakarta`)**.

---

## Menjalankan Secara Lokal

1. Pastikan **Node.js LTS** terpasang.
2. Salin `.env.example` menjadi `.env.local` dan isi semua nilainya.
3. Pasang dependensi dan jalankan:

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

---

## Panduan Deployment (Supabase + Vercel)

### 1. Siapkan Supabase (Database & Autentikasi)
1. Buat project baru di [supabase.com](https://supabase.com) (pilih region terdekat seperti **Singapore**).
2. Buka **SQL Editor** dan jalankan secara berurutan:
   - `supabase/migrations/202612130001_initial_schema.sql`
   - `supabase/migrations/202612130002_explicit_grants.sql`
   - `supabase/migrations/202612130003_service_role_grants.sql`
3. *(Opsional uji keamanan)* Jalankan `supabase/tests/rls_test.sql` di SQL Editor dan pastikan keluar `Success. No rows returned`.
4. Buka **Authentication → Sign In / Providers**:
   - Matikan **Allow new users to sign up** (agar publik tidak bisa mendaftar sendiri).
   - Buka **Email** → matikan **Confirm email**.

### 2. Buat Akun Admin Pertama
Di komputer lokal dengan `.env.local` terisi (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FIRST_ADMIN_USERNAME`, `FIRST_ADMIN_PASSWORD`, `FIRST_ADMIN_FULL_NAME`), jalankan sekali:

```bash
npm run seed:admin
```

> **Penting:** Setelah berhasil login pertama kali, segera buka menu **Profil → Ganti Kata Sandi** untuk mengganti sandi awal, dan hapus baris `FIRST_ADMIN_PASSWORD` dari `.env.local`.

### 3. Simpan Kode ke GitHub & Deploy ke Vercel
1. Buat repositori baru di GitHub (disarankan **Private**), lalu unggah folder proyek ini (`git init`, `git add .`, `git commit -m "ALETRA PureEleads v1"`, `git push`). Pastikan file `.env.local` **tidak** ikut ter-upload (sudah diblokir di `.gitignore`).
2. Masuk ke [vercel.com](https://vercel.com) → **Add New → Project** → pilih repositori GitHub Anda.
3. Pada bagian **Environment Variables**, masukkan 3 variabel wajib ini (untuk *Production* dan *Preview*):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(rahasia server, jangan pernah diberi prefix `NEXT_PUBLIC_`)*
4. Klik **Deploy** dan tunggu hingga URL `https://...vercel.app` aktif.
5. **Menambahkan domain sendiri (opsional):** Buka project di Vercel → **Settings → Domains** → ketik nama domain Anda (misalnya `leads.aletrapuri.id`), lalu ikuti panduan penyedia domain untuk mengarahkan record `CNAME` / `A`.

### 4. Cadangan (Backup) Database Supabase
1. Di dashboard Supabase, buka **Database → Backups**.
2. Pada paket **Pro**, **Daily Backups** aktif otomatis (dan Anda dapat mengaktifkan *Point-in-Time Recovery / PITR* untuk pemulihan per detik). Pada paket **Free**, lakukan ekspor berkala melalui **Laporan → Unduh Excel/CSV** atau `pg_dump` manual sebelum perubahan besar.
3. Untuk memulihkan cadangan di Supabase Pro: masuk ke **Database → Backups**, pilih tanggal cadangan yang diinginkan, lalu klik **Restore**.

---

## Daftar Periksa Uji Akhir Setelah Online

- [ ] **Login Admin:** Masuk sebagai Admin di URL Vercel → masuk ke `/dashboard`, lalu ganti sandi awal lewat menu **Profil**.
- [ ] **Buat SPV & Sales:** Di `/tim`, buat akun SPV dan 2 akun Sales → pastikan SPV hanya bisa mengelola akun Sales (tidak bisa mengubah Admin/SPV lain) dan Sales ditolak saat membuka `/dashboard` atau `/tim`.
- [ ] **Uji Nomor HP Ganda:** Sales A input `0812-3456-7890`, lalu Sales B mengetik `+62 812 3456 7890` → harus ditolak dan menampilkan nama pemegang + tahapnya.
- [ ] **Uji Peringatan 1 Hari:** Biarkan 1 prospek uji di tahap `New Lead` selama > 1 hari (24 jam) → pastikan muncul badge merah **Terlambat** di `/hari-ini` Sales dan panel peringatan SPV `/dashboard`, lalu hilang setelah ditekan **Sudah Dihubungi**.
- [ ] **Uji Ekspor Excel & CSV:** Di `/laporan`, unduh `.xlsx` dan `.csv`, buka di Microsoft Excel → pastikan nomor HP `08...` dan nomor SPK tetap utuh sebagai teks dan teks Bahasa Indonesia terbaca rapi.
- [ ] **Uji di HP (PWA):** Buka aplikasi di browser HP (Chrome/Safari) → periksa navigasi bawah, tombol WhatsApp (`wa.me/628...`), dan gunakan **Add to Home Screen / Tambahkan ke Layar Utama** untuk memasang ikon **PureEleads**.

---

© 2026 Said Adib — Aletra Puri
