-- ============================================================
-- policies.sql — Aturan akses (Row Level Security / RLS)
-- ------------------------------------------------------------
-- Jalankan SETELAH schema.sql (SQL Editor > New query > tempel > Run).
-- Aman dijalankan ulang: setiap policy dihapus dulu sebelum dibuat lagi.
--
-- Ringkasan aturan (BRIEF bagian 7 + CLAUDE.md):
--   Guest (anon)          : hanya MEMBACA tabel beranda (kartu, tenggat, agenda, pengumuman)
--   Menunggu              : sama dengan guest + membaca/mengubah profilnya sendiri
--   Pengurus & admin      : menulis tabel beranda, membaca semua profil dan log
--   Admin                 : mengubah role orang lain, menghapus profil
--   Log                   : hanya dibaca pengurus; diisi oleh trigger, tidak bisa diubah siapa pun
-- Tanpa policy = DITOLAK. Jadi yang tidak tertulis di sini otomatis terlarang.
-- ============================================================


-- ---------- 1. NYALAKAN RLS DI SEMUA TABEL ----------
alter table public.profiles   enable row level security;
alter table public.kartu      enable row level security;
alter table public.tenggat    enable row level security;
alter table public.agenda     enable row level security;
alter table public.pengumuman enable row level security;
alter table public.notifikasi enable row level security;
alter table public.log        enable row level security;


-- ---------- 2. TABEL BERANDA: semua boleh baca, pengurus menulis ----------
-- Supaya tidak menulis hal yang sama 4 kali, kita pakai perulangan kecil.
do $$
declare
  t text;
begin
  foreach t in array array['kartu', 'tenggat', 'agenda', 'pengumuman'] loop
    execute format('drop policy if exists "semua boleh baca" on public.%I', t);
    execute format('drop policy if exists "pengurus menambah" on public.%I', t);
    execute format('drop policy if exists "pengurus mengubah" on public.%I', t);
    execute format('drop policy if exists "pengurus menghapus" on public.%I', t);

    execute format('create policy "semua boleh baca" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "pengurus menambah" on public.%I for insert to authenticated with check (public.is_pengurus())', t);
    execute format('create policy "pengurus mengubah" on public.%I for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus())', t);
    execute format('create policy "pengurus menghapus" on public.%I for delete to authenticated using (public.is_pengurus())', t);
  end loop;
end;
$$;


-- ---------- 3. PROFILES ----------
drop policy if exists "baca profil" on public.profiles;
drop policy if exists "ubah profil" on public.profiles;
drop policy if exists "admin menghapus profil" on public.profiles;

-- Pengurus melihat semua profil; orang lain hanya profilnya sendiri. Guest: tidak sama sekali.
create policy "baca profil" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_pengurus());

-- Mengubah profil sendiri (nama, jabatan, avatar), atau admin mengubah siapa saja.
-- Perubahan role/username oleh non-admin diblokir oleh trigger jaga_profil di schema.sql.
create policy "ubah profil" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy "admin menghapus profil" on public.profiles
  for delete to authenticated
  using (public.is_admin());

-- Tidak ada policy INSERT: profil hanya dibuat oleh trigger saat register.


-- ---------- 4. NOTIFIKASI ----------
drop policy if exists "baca notifikasi sendiri" on public.notifikasi;
drop policy if exists "tandai dibaca" on public.notifikasi;
drop policy if exists "hapus notifikasi sendiri" on public.notifikasi;
drop policy if exists "pengurus mengirim notifikasi" on public.notifikasi;

create policy "baca notifikasi sendiri" on public.notifikasi
  for select to authenticated using (untuk_user = auth.uid());

create policy "tandai dibaca" on public.notifikasi
  for update to authenticated
  using (untuk_user = auth.uid()) with check (untuk_user = auth.uid());

create policy "hapus notifikasi sendiri" on public.notifikasi
  for delete to authenticated using (untuk_user = auth.uid());

create policy "pengurus mengirim notifikasi" on public.notifikasi
  for insert to authenticated with check (public.is_pengurus());


-- ---------- 5. LOG ----------
drop policy if exists "pengurus membaca log" on public.log;

create policy "pengurus membaca log" on public.log
  for select to authenticated using (public.is_pengurus());

-- Tidak ada policy INSERT/UPDATE/DELETE: log hanya ditulis trigger catat_log
-- (berjalan sebagai pemilik tabel), dan tidak bisa diubah atau dihapus dari website.


-- ---------- 6. FUNGSI PEMBANTU ----------
-- Guest tidak perlu memanggil fungsi peran secara langsung.
-- (Postgres memberi izin ke "public" secara bawaan, jadi dicabut dari public & anon,
--  lalu diberikan lagi hanya ke pengguna yang login.)
revoke execute on function public.peran_saya()  from public, anon;
revoke execute on function public.is_pengurus() from public, anon;
revoke execute on function public.is_admin()    from public, anon;
grant  execute on function public.peran_saya()  to authenticated;
grant  execute on function public.is_pengurus() to authenticated;
grant  execute on function public.is_admin()    to authenticated;
