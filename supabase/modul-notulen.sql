-- ============================================================
-- modul-notulen.sql — Modul Notulen ("SAVE FILE")
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, setelah schema.sql & policies.sql.
-- Tidak bergantung pada modul lain (boleh dijalankan sebelum/sesudah Absensi & Tugas).
--
-- Isi:
--   1. Tabel notulen (template lengkap: info rapat, peserta, agenda,
--      pembahasan, keputusan, action item)
--   2. Aturan akses: HANYA pengurus (guest & akun menunggu tidak bisa membaca)
--   3. Log otomatis
-- ============================================================


-- ---------- 1. TABEL ----------
create table public.notulen (
  id           bigint generated always as identity primary key,
  judul        text not null,                    -- contoh: "Rapat Pleno Angkatan #3"
  tanggal      date not null default current_date,
  mulai        time,
  selesai      time,
  tempat       text,
  pimpinan     text,                             -- pemimpin rapat
  notulis      text,
  sesi_id      bigint,                           -- sesi absensi asal peserta (boleh kosong)
  peserta      text,                             -- satu nama per baris
  tidak_hadir  text,                             -- satu nama per baris (+ alasan)
  agenda       text,                             -- satu agenda per baris
  pembahasan   text,
  keputusan    text,                             -- satu keputusan per baris
  action_items jsonb not null default '[]',      -- [{ "teks", "pic", "tenggat", "tenggat_id" }]
  catatan      text,
  dibuat_oleh  uuid references public.profiles (id) on delete set null default auth.uid(),
  dibuat       timestamptz not null default now(),
  diubah       timestamptz not null default now()
);
create index notulen_tanggal on public.notulen (tanggal desc);

-- Kolom "diubah" otomatis diperbarui setiap kali notulen disimpan ulang
create or replace function public.catat_waktu_ubah_notulen()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.diubah := now();
  return new;
end;
$$;
create trigger waktu_ubah_notulen before update on public.notulen
  for each row execute function public.catat_waktu_ubah_notulen();


-- ---------- 2. ATURAN AKSES (RLS) ----------
-- Notulen hanya untuk pengurus (BRIEF: "Log, notulen, dan data anggota hanya untuk pengurus").
-- Tidak ada policy untuk anon, jadi guest selalu mendapat daftar kosong.
alter table public.notulen enable row level security;

create policy "pengurus baca"  on public.notulen for select to authenticated using (public.is_pengurus());
create policy "pengurus tambah" on public.notulen for insert to authenticated with check (public.is_pengurus());
create policy "pengurus ubah"  on public.notulen for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus());
create policy "pengurus hapus" on public.notulen for delete to authenticated using (public.is_pengurus());


-- ---------- 3. LOG ----------
-- catat_log (dari policies.sql) memakai kolom "judul" sebagai ringkasan.
create trigger log_notulen after insert or update or delete on public.notulen
  for each row execute function public.catat_log();
