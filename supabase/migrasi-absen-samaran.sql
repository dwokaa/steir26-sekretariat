-- ============================================================
-- migrasi-absen-samaran.sql — Absen lewat link: nama DISAMARKAN + rem NIM salah
-- ------------------------------------------------------------
-- Jawaban Deo P1 = A (17 Des 2026). Jalankan SEKALI di Supabase > SQL Editor
-- (tempel seluruh isi, Run). Aman dijalankan ulang.
-- Butuh: migrasi-absensi-lokasi.sql (sudah terpasang).
--
-- Masalah sebelumnya: selama sesi dibuka, siapa pun yang punya link absen bisa
-- mengetik NIM berurutan dan melihat NAMA LENGKAP pemiliknya.
--
-- Perubahan:
--   1. Nama yang dikirim balik ke peserta disamarkan:
--      "Andi Contoh Pratama" -> "Andi C*** P***" (kata pertama utuh, sisanya huruf depan saja).
--   2. NIM yang tidak terdaftar dicatat per perangkat per sesi (tabel absen_gagal).
--      Setelah 10 NIM salah dari satu perangkat di satu sesi, perangkat itu tidak bisa
--      absen/izin lagi di sesi tersebut (peserta asli minta pengurus mencatat manual).
--   3. absen_lokasi() dan ajukan_izin() mendapat parameter baru p_perangkat
--      (kode acak dari browser, sama seperti form masukan). NIM tidak terdaftar sekarang
--      dijawab sebagai hasil {gagal: true, pesan: ...}, BUKAN error, karena error akan
--      membatalkan catatan percobaan gagal.
--
-- Website versi terbaru sudah siap SEBELUM file ini dipasang: kalau fungsi baru belum ada,
-- website otomatis memanggil versi lama.
-- Catatan jujur: kode perangkat ada di browser, jadi orang yang paham teknis bisa
-- menggantinya. Rem ini menghentikan iseng biasa, bukan penyerang yang niat.
-- ============================================================


-- ---------- 1. SAMARKAN NAMA ----------
create or replace function public.samarkan_nama(p_nama text)
returns text
language sql immutable set search_path = ''
as $$
  select string_agg(
           case when urutan = 1 then kata else left(kata, 1) || '***' end,
           ' ' order by urutan)
  from unnest(regexp_split_to_array(btrim(coalesce(p_nama, '')), '\s+')) with ordinality as k(kata, urutan)
  where kata <> '';
$$;


-- ---------- 2. CATATAN NIM SALAH ----------
create table if not exists public.absen_gagal (
  id         bigint generated always as identity primary key,
  sesi_id    bigint not null references public.sesi_absen (id) on delete cascade,
  perangkat  text   not null,
  waktu      timestamptz not null default now()
);
create index if not exists absen_gagal_cari on public.absen_gagal (sesi_id, perangkat);

-- Tidak ada yang boleh membaca/menulis langsung (hanya lewat fungsi di bawah)
alter table public.absen_gagal enable row level security;
revoke all on public.absen_gagal from anon, authenticated;

-- Pembantu: apakah perangkat ini sudah 10x salah di sesi ini?
create or replace function public.absen_terblokir(p_sesi bigint, p_perangkat text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select count(*) >= 10 from public.absen_gagal where sesi_id = p_sesi and perangkat = p_perangkat;
$$;
revoke execute on function public.absen_terblokir(bigint, text) from public, anon, authenticated;

-- Pembantu: catat satu NIM salah, lalu kembalikan jawaban "gagal" untuk website
create or replace function public.catat_absen_gagal(p_sesi bigint, p_perangkat text, p_nim text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.absen_gagal (sesi_id, perangkat) values (p_sesi, p_perangkat);
  delete from public.absen_gagal where waktu < now() - interval '3 days';   -- bersih-bersih
  return jsonb_build_object('gagal', true,
    'pesan', 'NIM ' || p_nim || ' tidak terdaftar. Periksa lagi, atau hubungi sekretariat.');
end;
$$;
revoke execute on function public.catat_absen_gagal(bigint, text, text) from public, anon, authenticated;

-- Jawaban kalau perangkat sudah diblokir di sesi ini
create or replace function public.jawaban_terblokir()
returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('gagal', true,
    'pesan', 'Terlalu banyak NIM salah dari perangkat ini. Minta pengurus mencatat kehadiranmu secara manual.');
$$;
revoke execute on function public.jawaban_terblokir() from public, anon, authenticated;


-- ---------- 3. ABSEN LEWAT LINK (versi baru) ----------
-- Versi lama (5 parameter) dihapus supaya panggilan tidak bingung memilih versi.
drop function if exists public.absen_lokasi(bigint, text, double precision, double precision, int);

create or replace function public.absen_lokasi(
  p_sesi bigint, p_nim text,
  p_lat double precision default null, p_lng double precision default null, p_akurasi int default null,
  p_perangkat text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s           public.sesi_absen;
  v_nim       text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_perangkat text := left(coalesce(nullif(btrim(p_perangkat), ''), 'tanpa-kode'), 64);
  v_nama      text;
  v_jarak     double precision;
  v_valid     boolean;
  v_status    text;
  lama        public.kehadiran;
begin
  select * into s from public.sesi_absen where id = p_sesi;
  if s.id is null then raise exception 'Sesi tidak ditemukan'; end if;
  if now() < s.mulai then raise exception 'Absensi belum dibuka (buka % WIB)', to_char(s.mulai at time zone 'Asia/Jakarta', 'HH24:MI'); end if;
  if now() > s.selesai then raise exception 'Absensi sudah ditutup'; end if;

  -- Rem NIM salah
  if public.absen_terblokir(s.id, v_perangkat) then return public.jawaban_terblokir(); end if;
  v_nama := public.nama_dari_nim(v_nim);
  if v_nama is null then return public.catat_absen_gagal(s.id, v_perangkat, v_nim); end if;
  v_nama := public.samarkan_nama(v_nama);

  -- Tandai valid / tidak valid (absen tetap dicatat) — sama seperti versi sebelumnya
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
revoke execute on function public.absen_lokasi(bigint, text, double precision, double precision, int, text) from public;
grant  execute on function public.absen_lokasi(bigint, text, double precision, double precision, int, text) to anon, authenticated;


-- ---------- 4. IZIN (versi baru) ----------
drop function if exists public.ajukan_izin(bigint, text, text);

create or replace function public.ajukan_izin(p_sesi bigint, p_nim text, p_alasan text, p_perangkat text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s           public.sesi_absen;
  v_nim       text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_perangkat text := left(coalesce(nullif(btrim(p_perangkat), ''), 'tanpa-kode'), 64);
  v_nama      text;
  v_lama      text;
begin
  select * into s from public.sesi_absen where id = p_sesi;
  if s.id is null then raise exception 'Sesi tidak ditemukan'; end if;
  if now() > s.selesai then raise exception 'Sesi sudah ditutup'; end if;
  if length(trim(coalesce(p_alasan, ''))) < 5 then raise exception 'Tulis alasan izin (minimal 5 huruf)'; end if;
  if length(p_alasan) > 500 then raise exception 'Alasan terlalu panjang (maksimal 500 huruf)'; end if;

  if public.absen_terblokir(s.id, v_perangkat) then return public.jawaban_terblokir(); end if;
  v_nama := public.nama_dari_nim(v_nim);
  if v_nama is null then return public.catat_absen_gagal(s.id, v_perangkat, v_nim); end if;

  select status into v_lama from public.kehadiran where sesi_id = s.id and nim = v_nim;
  if v_lama in ('hadir', 'terlambat') then raise exception 'Kamu sudah tercatat hadir di sesi ini'; end if;

  insert into public.kehadiran (sesi_id, nim, status, alasan, lewat)
  values (s.id, v_nim, 'izin', trim(p_alasan), 'izin')
  on conflict (sesi_id, nim) do update set status = 'izin', alasan = excluded.alasan, waktu = now(), lewat = 'izin', valid = null;

  return jsonb_build_object('status', 'izin', 'nama', public.samarkan_nama(v_nama));
end;
$$;
revoke execute on function public.ajukan_izin(bigint, text, text, text) from public;
grant  execute on function public.ajukan_izin(bigint, text, text, text) to anon, authenticated;
