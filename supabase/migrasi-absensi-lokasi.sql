-- ============================================================
-- migrasi-absensi-lokasi.sql — Absensi versi baru (jawaban Deo B1 & B3, 12 Des 2026)
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH modul-absensi.sql.
-- Aman dijalankan ulang (pakai "if exists" / "if not exists").
--
-- Yang berubah:
--   1. QR yang berganti tiap 30 detik DIHAPUS. Sekarang QR/link sesi statis;
--      absen hanya diterima di antara waktu buka dan waktu tutup sesi.
--   2. Lokasi peserta dicatat. Absen TETAP diterima walaupun di luar radius,
--      tapi ditandai TIDAK VALID (kolom kehadiran.valid). Pengurus bisa mengubahnya manual.
--        valid = true  → di dalam radius
--        valid = false → di luar radius, atau peserta menolak izin lokasi
--        valid = null  → sesi tanpa cek lokasi
--   3. Radius bawaan 100 m (GPS di dalam gedung bisa meleset 20–50 m).
--   4. Kolom NIM di profil pengurus (B3), supaya sesi "Pengurus" bisa direkap.
-- ============================================================


-- ---------- 1. KOLOM BARU ----------
alter table public.kehadiran
  add column if not exists lat     double precision,   -- lokasi peserta saat absen
  add column if not exists lng     double precision,
  add column if not exists akurasi int,                -- akurasi GPS (meter) menurut HP peserta
  add column if not exists valid   boolean;            -- lihat penjelasan di atas

-- Cara absen "link" (QR/link statis) ditambahkan; "qr" dibiarkan untuk data lama
alter table public.kehadiran drop constraint if exists kehadiran_lewat_check;
alter table public.kehadiran add constraint kehadiran_lewat_check check (lewat in ('qr', 'link', 'izin', 'manual'));

alter table public.sesi_absen alter column radius_m set default 100;

-- NIM pengurus (boleh kosong; diisi sendiri lewat dialog PROFIL)
alter table public.profiles add column if not exists nim text;
alter table public.profiles drop constraint if exists profiles_nim_8_angka;
alter table public.profiles add constraint profiles_nim_8_angka check (nim is null or nim ~ '^[0-9]{8}$');
create unique index if not exists profiles_nim_unik on public.profiles (nim) where nim is not null;


-- ---------- 2. HAPUS MEKANISME QR BERGANTI ----------
drop function if exists public.absen_qr(bigint, text, text, double precision, double precision);
drop function if exists public.token_absen(bigint);
drop function if exists public.kode_jendela(text, bigint);
alter table public.sesi_absen drop column if exists rahasia;
-- Kolom rahasia sudah tidak ada, jadi hak baca bisa kembali ke seluruh tabel (tetap dijaga RLS: hanya pengurus)
grant select on public.sesi_absen to authenticated;


-- ---------- 3. PEMBANTU: NAMA DARI NIM ----------
-- Cari di data anggota dulu, lalu di profil pengurus (untuk sesi pengurus)
create or replace function public.nama_dari_nim(p_nim text)
returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select nama from public.anggota where nim = p_nim),
    (select display_name from public.profiles where nim = p_nim)
  );
$$;
revoke execute on function public.nama_dari_nim(text) from public, anon, authenticated;


-- ---------- 4. ABSEN LEWAT LINK/QR STATIS (tanpa login) ----------
create or replace function public.absen_lokasi(
  p_sesi bigint, p_nim text,
  p_lat double precision default null, p_lng double precision default null, p_akurasi int default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s        public.sesi_absen;
  v_nim    text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_nama   text;
  v_jarak  double precision;
  v_valid  boolean;
  v_status text;
  lama     public.kehadiran;
begin
  select * into s from public.sesi_absen where id = p_sesi;
  if s.id is null then raise exception 'Sesi tidak ditemukan'; end if;
  if now() < s.mulai then raise exception 'Absensi belum dibuka (buka % WIB)', to_char(s.mulai at time zone 'Asia/Jakarta', 'HH24:MI'); end if;
  if now() > s.selesai then raise exception 'Absensi sudah ditutup'; end if;

  v_nama := public.nama_dari_nim(v_nim);
  if v_nama is null then raise exception 'NIM % tidak terdaftar. Hubungi sekretariat.', v_nim; end if;

  -- Tandai valid / tidak valid (absen tetap dicatat)
  if s.lat is null then
    v_valid := null;                                  -- sesi tanpa cek lokasi
  elsif p_lat is null or p_lng is null then
    v_valid := false;                                 -- izin lokasi ditolak
  else
    v_jarak := public.jarak_meter(s.lat, s.lng, p_lat, p_lng);
    v_valid := v_jarak <= s.radius_m;
  end if;

  v_status := case when now() <= s.batas_terlambat then 'hadir' else 'terlambat' end;

  -- Sudah hadir sebelumnya: jangan diubah, KECUALI dulu tidak valid dan sekarang valid (coba ulang di lokasi)
  select * into lama from public.kehadiran where sesi_id = s.id and nim = v_nim;
  if lama.status in ('hadir', 'terlambat') and not (lama.valid is false and v_valid is true) then
    return jsonb_build_object('status', lama.status, 'nama', v_nama, 'sudah', true,
      'valid', lama.valid, 'jarak', lama.jarak_m, 'radius', s.radius_m);
  end if;
  if lama.status in ('hadir', 'terlambat') then v_status := lama.status; end if; -- jam hadir pertama yang dipakai

  insert into public.kehadiran (sesi_id, nim, status, jarak_m, lat, lng, akurasi, valid, lewat)
  values (s.id, v_nim, v_status, round(v_jarak), p_lat, p_lng, p_akurasi, v_valid, 'link')
  on conflict (sesi_id, nim) do update set
    status = excluded.status, waktu = now(), jarak_m = excluded.jarak_m, lat = excluded.lat, lng = excluded.lng,
    akurasi = excluded.akurasi, valid = excluded.valid, lewat = 'link';

  return jsonb_build_object('status', v_status, 'nama', v_nama, 'sudah', false,
    'valid', v_valid, 'jarak', round(v_jarak), 'radius', s.radius_m);
end;
$$;
revoke execute on function public.absen_lokasi(bigint, text, double precision, double precision, int) from public;
grant  execute on function public.absen_lokasi(bigint, text, double precision, double precision, int) to anon, authenticated;


-- ---------- 5. IZIN: NIM PENGURUS JUGA DIKENALI ----------
create or replace function public.ajukan_izin(p_sesi bigint, p_nim text, p_alasan text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s      public.sesi_absen;
  v_nim  text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_nama text;
  v_lama text;
begin
  select * into s from public.sesi_absen where id = p_sesi;
  if s.id is null then raise exception 'Sesi tidak ditemukan'; end if;
  if now() > s.selesai then raise exception 'Sesi sudah ditutup'; end if;
  if length(trim(coalesce(p_alasan, ''))) < 5 then raise exception 'Tulis alasan izin (minimal 5 huruf)'; end if;
  if length(p_alasan) > 500 then raise exception 'Alasan terlalu panjang (maksimal 500 huruf)'; end if;

  v_nama := public.nama_dari_nim(v_nim);
  if v_nama is null then raise exception 'NIM % tidak terdaftar. Hubungi sekretariat.', v_nim; end if;

  select status into v_lama from public.kehadiran where sesi_id = s.id and nim = v_nim;
  if v_lama in ('hadir', 'terlambat') then raise exception 'Kamu sudah tercatat hadir di sesi ini'; end if;

  insert into public.kehadiran (sesi_id, nim, status, alasan, lewat)
  values (s.id, v_nim, 'izin', trim(p_alasan), 'izin')
  on conflict (sesi_id, nim) do update set status = 'izin', alasan = excluded.alasan, waktu = now(), lewat = 'izin', valid = null;

  return jsonb_build_object('status', 'izin', 'nama', v_nama);
end;
$$;


-- ---------- 6. NOTIFIKASI IZIN: nama pengurus juga ----------
create or replace function public.notif_izin()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  s record;
begin
  if new.status <> 'izin' or new.lewat <> 'izin' then
    return new;
  end if;
  select judul, dibuat_oleh into s from public.sesi_absen where id = new.sesi_id;
  perform public.kirim_notifikasi(s.dibuat_oleh,
    format('Izin baru di "%s": %s — %s', s.judul, coalesce(public.nama_dari_nim(new.nim), new.nim), coalesce(new.alasan, '-')), '#absensi');
  return new;
end;
$$;
