-- ============================================================
-- migrasi-testimoni.sql — Masukan & testimoni BETA
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor (tempel seluruh isi, Run).
-- Aman dijalankan ulang (memakai "if not exists" / "or replace").
-- Butuh: schema.sql + policies.sql (fungsi is_admin) dan
--        modul-notifikasi.sql (fungsi kirim_notifikasi_admin). Semuanya sudah terpasang.
--
-- Isi:
--   1. Tabel "masukan" (siapa saja boleh MENGIRIM, hanya admin yang MEMBACA)
--   2. RLS: tidak ada izin baca/tulis langsung untuk guest & pengurus
--   3. Fungsi kirim_masukan(): satu-satunya jalan guest mengirim masukan.
--      Fungsi ini memeriksa isian dan menahan spam:
--        - maks 5 kiriman per 10 menit per perangkat
--        - maks 60 kiriman per 10 menit untuk SEMUA perangkat (jaga-jaga kalau
--          ada yang memalsukan kode perangkat)
--        - batas panjang teks
--   4. Notifikasi lonceng ke semua admin setiap ada masukan baru
--
-- Sebelum file ini dipasang, website tetap jalan: form masukan menampilkan
-- "menunggu pemasangan database" dan isian tidak hilang.
-- ============================================================


-- ---------- 1. TABEL ----------
create table if not exists public.masukan (
  id             bigint generated always as identity primary key,
  dibuat         timestamptz not null default now(),
  nama           text check (char_length(nama) <= 80),          -- opsional
  angkatan       text check (char_length(angkatan) <= 40),      -- opsional, misalnya "2026"
  peran          text not null check (peran in ('massa', 'pengurus', 'lainnya')),
  rating         smallint not null check (rating between 1 and 5),
  suka           text check (char_length(suka) <= 1000),        -- apa yang disukai
  perbaiki       text check (char_length(perbaiki) <= 1000),    -- apa yang perlu diperbaiki
  boleh_dikutip  boolean not null default false,                -- boleh dikutip sebagai testimoni
  perangkat      text not null check (char_length(perangkat) between 8 and 64) -- kode acak per browser (untuk rem spam)
);

create index if not exists masukan_dibuat_idx on public.masukan (dibuat desc);
create index if not exists masukan_perangkat_idx on public.masukan (perangkat, dibuat desc);


-- ---------- 2. ROW LEVEL SECURITY ----------
alter table public.masukan enable row level security;

-- Guest dan pengurus TIDAK boleh membaca/menulis tabel ini secara langsung.
revoke all on public.masukan from anon, authenticated;
-- Admin boleh membaca & menghapus (misalnya menghapus spam). Aturan admin dijaga policy di bawah.
grant select, delete on public.masukan to authenticated;

drop policy if exists "admin membaca masukan" on public.masukan;
create policy "admin membaca masukan" on public.masukan
  for select to authenticated using (public.is_admin());

drop policy if exists "admin menghapus masukan" on public.masukan;
create policy "admin menghapus masukan" on public.masukan
  for delete to authenticated using (public.is_admin());


-- ---------- 3. FUNGSI KIRIM MASUKAN ----------
-- "security definer" = berjalan dengan hak pemilik tabel, jadi guest bisa menambah
-- satu baris lewat fungsi ini walaupun tidak punya izin insert langsung.
create or replace function public.kirim_masukan(
  p_nama          text,
  p_angkatan      text,
  p_peran         text,
  p_rating        int,
  p_suka          text,
  p_perbaiki      text,
  p_boleh_dikutip boolean,
  p_perangkat     text
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_nama     text := nullif(btrim(coalesce(p_nama, '')), '');
  v_angkatan text := nullif(btrim(coalesce(p_angkatan, '')), '');
  v_suka     text := nullif(btrim(coalesce(p_suka, '')), '');
  v_perbaiki text := nullif(btrim(coalesce(p_perbaiki, '')), '');
  v_perangkat text := btrim(coalesce(p_perangkat, ''));
begin
  -- Pemeriksaan isian (pesan diawali kode supaya website bisa menerjemahkan)
  if p_peran is null or p_peran not in ('massa', 'pengurus', 'lainnya') then
    raise exception 'MASUKAN_PERAN: peran tidak dikenal';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'MASUKAN_RATING: rating harus 1 sampai 5';
  end if;
  if v_suka is null and v_perbaiki is null then
    raise exception 'MASUKAN_KOSONG: isi minimal satu kolom cerita';
  end if;
  if char_length(coalesce(v_nama, '')) > 80 or char_length(coalesce(v_angkatan, '')) > 40
     or char_length(coalesce(v_suka, '')) > 1000 or char_length(coalesce(v_perbaiki, '')) > 1000 then
    raise exception 'MASUKAN_PANJANG: teks terlalu panjang';
  end if;
  if char_length(v_perangkat) not between 8 and 64 then
    raise exception 'MASUKAN_PERANGKAT: kode perangkat tidak sah';
  end if;

  -- Rem spam: per perangkat, lalu untuk semua perangkat
  if (select count(*) from public.masukan
        where perangkat = v_perangkat and dibuat > now() - interval '10 minutes') >= 5 then
    raise exception 'MASUKAN_SERING: terlalu sering mengirim';
  end if;
  if (select count(*) from public.masukan where dibuat > now() - interval '10 minutes') >= 60 then
    raise exception 'MASUKAN_SERING: server sedang sibuk';
  end if;

  insert into public.masukan (nama, angkatan, peran, rating, suka, perbaiki, boleh_dikutip, perangkat)
  values (v_nama, v_angkatan, p_peran, p_rating, v_suka, v_perbaiki, coalesce(p_boleh_dikutip, false), v_perangkat);

  -- Kabari semua admin lewat lonceng
  perform public.kirim_notifikasi_admin(
    'Masukan beta baru: ' || repeat('★', p_rating) || coalesce(' dari ' || v_nama, ''),
    '#admin'
  );
end;
$$;

-- Hanya fungsi ini yang boleh dipanggil guest & pengguna login
revoke execute on function public.kirim_masukan(text, text, text, int, text, text, boolean, text) from public;
grant  execute on function public.kirim_masukan(text, text, text, int, text, text, boolean, text) to anon, authenticated;
