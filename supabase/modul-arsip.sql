-- ============================================================
-- modul-arsip.sql — Modul Arsip ("INVENTORY")
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, setelah schema.sql & policies.sql.
-- Tidak bergantung pada modul lain.
--
-- Isi:
--   1. Tabel berkas (data tiap file: nama, kategori, angkatan, ukuran, ...)
--   2. Storage bucket privat "arsip" (file aslinya), maks 50 MB per file
--   3. Aturan akses: HANYA pengurus (guest & akun menunggu tidak bisa apa-apa)
--   4. Fungsi kuota: total pemakaian storage semua bucket (paket gratis = 1 GB)
--   5. Log otomatis
-- ============================================================


-- ---------- 1. TABEL BERKAS ----------
create table public.berkas (
  id            bigint generated always as identity primary key,
  nama          text not null,                   -- nama tampilan, contoh "LPJ Makrab 2025.pdf"
  kategori      text not null check (kategori in (
                  'Surat keluar', 'Surat masuk', 'Proposal', 'LPJ', 'RAB', 'Notulen',
                  'Juknis/SOP', 'Data massa', 'Desain/logo', 'Dokumentasi')),
  angkatan      text not null default '2026',    -- "2025" dst. untuk arsip warisan angkatan sebelumnya
  keterangan    text,
  path          text not null unique,            -- lokasi file di bucket "arsip"
  tipe          text,                            -- jenis file (MIME), contoh "application/pdf"
  ukuran        bigint not null default 0,       -- byte setelah kompresi
  ukuran_asli   bigint,                          -- byte sebelum kompresi (untuk info hemat)
  diunggah_oleh uuid references public.profiles (id) on delete set null default auth.uid(),
  dibuat        timestamptz not null default now()
);
create index berkas_kategori on public.berkas (kategori);

alter table public.berkas enable row level security;
create policy "pengurus baca"   on public.berkas for select to authenticated using (public.is_pengurus());
create policy "pengurus tambah" on public.berkas for insert to authenticated with check (public.is_pengurus());
create policy "pengurus ubah"   on public.berkas for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus());
create policy "pengurus hapus"  on public.berkas for delete to authenticated using (public.is_pengurus());


-- ---------- 2 & 3. STORAGE BUCKET "arsip" ----------
-- 52428800 byte = 50 MB (batas maksimal per file di paket gratis Supabase)
insert into storage.buckets (id, name, public, file_size_limit)
values ('arsip', 'arsip', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "pengurus membaca arsip" on storage.objects;
drop policy if exists "pengurus mengunggah arsip" on storage.objects;
drop policy if exists "pengurus menghapus arsip" on storage.objects;

create policy "pengurus membaca arsip" on storage.objects
  for select to authenticated using (bucket_id = 'arsip' and public.is_pengurus());
create policy "pengurus mengunggah arsip" on storage.objects
  for insert to authenticated with check (bucket_id = 'arsip' and public.is_pengurus());
create policy "pengurus menghapus arsip" on storage.objects
  for delete to authenticated using (bucket_id = 'arsip' and public.is_pengurus());


-- ---------- 4. KUOTA ----------
-- Total ukuran SEMUA file di storage (arsip + tanda tangan, dll), dalam byte.
-- security definer: boleh membaca storage.objects semua bucket, tapi hanya untuk pengurus.
create or replace function public.pemakaian_storage()
returns bigint
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_pengurus() then
    raise exception 'Khusus pengurus';
  end if;
  return coalesce((select sum((o.metadata ->> 'size')::bigint) from storage.objects o), 0);
end;
$$;
revoke execute on function public.pemakaian_storage() from public, anon;
grant execute on function public.pemakaian_storage() to authenticated;


-- ---------- 5. LOG ----------
-- catat_log memakai kolom "nama" sebagai ringkasan.
create trigger log_berkas after insert or update or delete on public.berkas
  for each row execute function public.catat_log();
