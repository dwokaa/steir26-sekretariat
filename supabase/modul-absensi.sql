-- ============================================================
-- modul-absensi.sql — Modul Absensi ("CHECK-IN")
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH modul-anggota.sql
-- (absensi memakai NIM dari tabel anggota).
--
-- Cara kerja QR:
--   Setiap sesi punya "rahasia" acak. Kode QR = md5(rahasia + nomor jendela 30 detik),
--   jadi kodenya berganti tiap 30 detik dan hanya server yang bisa membuatnya.
--   Dibuat dengan fungsi database (bukan Edge Function) supaya cukup dipasang lewat SQL.
--
-- Isi:
--   1. Tabel sesi_absen & kehadiran (khusus pengurus)
--   2. Aturan akses (RLS)
--   3. Fungsi untuk pengurus : token_absen
--   4. Fungsi untuk peserta  : info_sesi, absen_qr, ajukan_izin (tanpa login)
--   5. Log otomatis
-- ============================================================


-- ---------- 1. TABEL ----------
create table public.sesi_absen (
  id              bigint generated always as identity primary key,
  judul           text not null,
  untuk           text not null default 'massa' check (untuk in ('massa', 'pengurus')),
  mulai           timestamptz not null,               -- QR mulai bisa dipakai
  batas_terlambat timestamptz not null,               -- lewat dari ini = Terlambat
  selesai         timestamptz not null,               -- QR & izin ditutup
  lokasi_nama     text,
  lat             double precision,                   -- kosong = tanpa cek lokasi
  lng             double precision,
  radius_m        int not null default 150 check (radius_m between 20 and 5000),
  rahasia         text not null default md5(random()::text || clock_timestamp()::text),
  dibuat_oleh     uuid references public.profiles (id) on delete set null default auth.uid(),
  dibuat          timestamptz not null default now(),
  check (mulai <= batas_terlambat and batas_terlambat <= selesai)
);

create table public.kehadiran (
  id          bigint generated always as identity primary key,
  sesi_id     bigint not null references public.sesi_absen (id) on delete cascade,
  nim         text not null,
  status      text not null check (status in ('hadir', 'terlambat', 'izin', 'alpa')),
  alasan      text,                                   -- alasan izin dari peserta
  waktu       timestamptz not null default now(),
  jarak_m     int,                                    -- jarak dari lokasi sesi saat scan
  lewat       text not null default 'manual' check (lewat in ('qr', 'izin', 'manual')),
  unique (sesi_id, nim)
);
create index kehadiran_nim on public.kehadiran (nim);


-- ---------- 2. ATURAN AKSES (RLS) ----------
alter table public.sesi_absen enable row level security;
alter table public.kehadiran  enable row level security;

create policy "sesi: pengurus baca"   on public.sesi_absen for select to authenticated using (public.is_pengurus());
create policy "sesi: pengurus tambah" on public.sesi_absen for insert to authenticated with check (public.is_pengurus());
create policy "sesi: pengurus ubah"   on public.sesi_absen for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus());
create policy "sesi: pengurus hapus"  on public.sesi_absen for delete to authenticated using (public.is_pengurus());

create policy "hadir: pengurus baca"   on public.kehadiran for select to authenticated using (public.is_pengurus());
create policy "hadir: pengurus tambah" on public.kehadiran for insert to authenticated with check (public.is_pengurus());
create policy "hadir: pengurus ubah"   on public.kehadiran for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus());
create policy "hadir: pengurus hapus"  on public.kehadiran for delete to authenticated using (public.is_pengurus());

-- Kolom "rahasia" tidak boleh terbaca lewat API sama sekali (token dibuat oleh fungsi di bawah).
-- Supabase memberi hak SELECT ke seluruh tabel, jadi dicabut dulu lalu diberi lagi per kolom (tanpa rahasia).
revoke select on public.sesi_absen from anon, authenticated;
grant select (id, judul, untuk, mulai, batas_terlambat, selesai, lokasi_nama, lat, lng, radius_m, dibuat_oleh, dibuat)
  on public.sesi_absen to authenticated;


-- ---------- 3. TOKEN QR (khusus pengurus) ----------
-- Kode untuk jendela 30 detik ke-n
create or replace function public.kode_jendela(p_rahasia text, p_jendela bigint)
returns text
language sql immutable set search_path = ''
as $$
  select left(md5(p_rahasia || ':' || p_jendela::text), 10);
$$;
revoke execute on function public.kode_jendela(text, bigint) from public, anon, authenticated;

-- Dipanggil layar QR pengurus setiap 30 detik. Mengembalikan kode + sisa detik.
create or replace function public.token_absen(p_sesi bigint)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_rahasia text;
  v_detik   double precision := extract(epoch from now());
begin
  if not public.is_pengurus() then raise exception 'Hanya pengurus'; end if;
  select rahasia into v_rahasia from public.sesi_absen where id = p_sesi;
  if v_rahasia is null then raise exception 'Sesi tidak ditemukan'; end if;
  return jsonb_build_object(
    'token', public.kode_jendela(v_rahasia, floor(v_detik / 30)::bigint),
    'sisa',  30 - floor(v_detik)::bigint % 30
  );
end;
$$;
revoke execute on function public.token_absen(bigint) from public, anon;
grant  execute on function public.token_absen(bigint) to authenticated;


-- ---------- 4. FUNGSI UNTUK PESERTA (tanpa login) ----------

-- Info singkat sesi untuk halaman absen peserta (tanpa rahasia)
create or replace function public.info_sesi(p_sesi bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'judul', judul, 'lokasi', lokasi_nama, 'cek_lokasi', lat is not null,
    'mulai', mulai, 'batas_terlambat', batas_terlambat, 'selesai', selesai,
    'buka', now() between mulai and selesai
  )
  from public.sesi_absen where id = p_sesi;
$$;

-- Jarak dua titik di bumi (meter), rumus haversine
create or replace function public.jarak_meter(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision
language sql immutable set search_path = ''
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

-- Absen lewat scan QR. Kode diterima untuk jendela 30 detik sekarang dan sebelumnya
-- (memberi waktu sampai ~60 detik untuk mengetik NIM).
create or replace function public.absen_qr(p_sesi bigint, p_token text, p_nim text, p_lat double precision default null, p_lng double precision default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s        public.sesi_absen;
  v_nim    text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_nama   text;
  v_jendela bigint := floor(extract(epoch from now()) / 30)::bigint;
  v_jarak  double precision;
  v_status text;
  v_lama   text;
begin
  select * into s from public.sesi_absen where id = p_sesi;
  if s.id is null then raise exception 'Sesi tidak ditemukan'; end if;
  if now() < s.mulai then raise exception 'Absensi belum dibuka'; end if;
  if now() > s.selesai then raise exception 'Absensi sudah ditutup'; end if;
  if p_token is distinct from public.kode_jendela(s.rahasia, v_jendela)
     and p_token is distinct from public.kode_jendela(s.rahasia, v_jendela - 1) then
    raise exception 'Kode QR sudah kedaluwarsa. Scan ulang QR yang sedang tampil.';
  end if;

  select nama into v_nama from public.anggota where nim = v_nim;
  if v_nama is null then raise exception 'NIM % tidak terdaftar. Hubungi sekretariat.', v_nim; end if;

  -- Cek lokasi (kalau sesi memakai lokasi)
  if s.lat is not null then
    if p_lat is null or p_lng is null then raise exception 'Izinkan akses lokasi untuk absen di sesi ini'; end if;
    v_jarak := public.jarak_meter(s.lat, s.lng, p_lat, p_lng);
    if v_jarak > s.radius_m then
      raise exception 'Kamu berada % m dari lokasi (batas % m)', round(v_jarak), s.radius_m;
    end if;
  end if;

  v_status := case when now() <= s.batas_terlambat then 'hadir' else 'terlambat' end;

  select status into v_lama from public.kehadiran where sesi_id = s.id and nim = v_nim;
  if v_lama in ('hadir', 'terlambat') then
    return jsonb_build_object('status', v_lama, 'nama', v_nama, 'sudah', true);
  end if;

  -- Peserta yang tadinya izin/alpa tapi ternyata datang: status diganti
  insert into public.kehadiran (sesi_id, nim, status, jarak_m, lewat)
  values (s.id, v_nim, v_status, round(v_jarak), 'qr')
  on conflict (sesi_id, nim) do update set status = excluded.status, waktu = now(), jarak_m = excluded.jarak_m, lewat = 'qr';

  return jsonb_build_object('status', v_status, 'nama', v_nama, 'sudah', false);
end;
$$;

-- Izin diisi peserta sendiri (sebelum sesi ditutup)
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

  select nama into v_nama from public.anggota where nim = v_nim;
  if v_nama is null then raise exception 'NIM % tidak terdaftar. Hubungi sekretariat.', v_nim; end if;

  select status into v_lama from public.kehadiran where sesi_id = s.id and nim = v_nim;
  if v_lama in ('hadir', 'terlambat') then raise exception 'Kamu sudah tercatat hadir di sesi ini'; end if;

  insert into public.kehadiran (sesi_id, nim, status, alasan, lewat)
  values (s.id, v_nim, 'izin', trim(p_alasan), 'izin')
  on conflict (sesi_id, nim) do update set status = 'izin', alasan = excluded.alasan, waktu = now(), lewat = 'izin';

  return jsonb_build_object('status', 'izin', 'nama', v_nama);
end;
$$;

revoke execute on function public.info_sesi(bigint)                                                   from public;
revoke execute on function public.absen_qr(bigint, text, text, double precision, double precision)    from public;
revoke execute on function public.ajukan_izin(bigint, text, text)                                     from public;
grant  execute on function public.info_sesi(bigint)                                                   to anon, authenticated;
grant  execute on function public.absen_qr(bigint, text, text, double precision, double precision)    to anon, authenticated;
grant  execute on function public.ajukan_izin(bigint, text, text)                                     to anon, authenticated;


-- ---------- 5. LOG OTOMATIS ----------
-- Hanya perubahan sesi yang dicatat (scan QR ratusan orang tidak membanjiri log)
create trigger log_sesi_absen after insert or update or delete on public.sesi_absen for each row execute function public.catat_log();
