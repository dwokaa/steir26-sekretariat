-- ============================================================
-- migrasi-ttd-sekali.sql — TANDA TANGAN SEKALI PAKAI (17 Des 2026)
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH modul-surat.sql. Aman dijalankan ulang.
-- Pasangannya: Edge Function supabase/functions/ttd-sekali (deploy terpisah, tanpa kunci baru).
--
-- Ide:
--   * Gambar TTD sekali pakai disimpan di bucket privat "ttd", folder ttd-sekali/<surat_id>/<acak>.png.
--   * TIDAK dicatat di tabel tanda_tangan (pustaka), jadi tidak muncul di pilihan TTD mana pun.
--   * Website TIDAK bisa membaca / list / mengunggah / menghapus folder itu langsung.
--     Semua lewat Edge Function ttd-sekali, yang memeriksa pengurus lalu memberi link berumur 5 menit.
--   * Kolom baru di tabel surat mencatat path, sisi (kiri/kanan), nama, jabatan, siapa & kapan memasang.
--   * Kolom itu hanya bisa diubah lewat fungsi pasang_ttd_sekali / lepas_ttd_sekali (penjaga di bagian 3).
--   * Surat yang sudah FINAL (bernomor & tidak perlu persetujuan) atau DISETUJUI: TTD-nya terkunci.
--   * Setiap pasang / ganti / lepas / ikut terhapus dicatat di tabel log (tanpa gambar).
-- ============================================================


-- ---------- 1. KOLOM BARU DI TABEL SURAT ----------
alter table public.surat add column if not exists ttd_sekali_path    text;        -- ttd-sekali/<surat_id>/<acak>.png
alter table public.surat add column if not exists ttd_sekali_sisi    text;        -- 'kiri' atau 'kanan'
alter table public.surat add column if not exists ttd_sekali_nama    text;
alter table public.surat add column if not exists ttd_sekali_jabatan text;
alter table public.surat add column if not exists ttd_sekali_oleh    uuid references public.profiles (id) on delete set null;
alter table public.surat add column if not exists ttd_sekali_pada    timestamptz;

alter table public.surat drop constraint if exists surat_ttd_sekali_sisi_cek;
alter table public.surat add constraint surat_ttd_sekali_sisi_cek
  check (ttd_sekali_sisi is null or ttd_sekali_sisi in ('kiri', 'kanan'));


-- ---------- 2. FUNGSI ----------

-- Apakah TTD sekali pakai surat ini sudah terkunci?
-- FINAL = sudah bernomor dan tidak butuh persetujuan; DISETUJUI = sudah disetujui admin.
create or replace function public.ttd_sekali_terkunci(p_surat public.surat)
returns boolean
language sql stable set search_path = ''
as $$
  select p_surat.disetujui_oleh is not null
      or (p_surat.nomor is not null and not p_surat.perlu_persetujuan);
$$;

-- Catat satu baris log (dipakai fungsi-fungsi di bawah). Tanpa gambar, hanya keterangan.
create or replace function public.catat_log_ttd_sekali(p_surat public.surat, p_aksi text, p_ket text)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
  values (auth.uid(), p_aksi, 'surat', p_surat.id::text,
          'TTD sekali pakai ' || p_ket || ' · ' || coalesce(p_surat.nomor, 'draf') || ' ' || p_surat.perihal);
$$;
revoke execute on function public.catat_log_ttd_sekali(public.surat, text, text) from public, anon, authenticated;

-- PASANG / GANTI. Dipanggil Edge Function ttd-sekali (atas nama pengurus yang login)
-- SETELAH gambarnya diunggah. Mengembalikan path lama (kalau ada) supaya filenya dihapus.
create or replace function public.pasang_ttd_sekali(
  p_surat_id bigint, p_path text, p_sisi text, p_nama text, p_jabatan text, p_setuju boolean
)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_surat public.surat%rowtype;
  v_lama  text;
begin
  if not public.is_pengurus() then raise exception 'Khusus pengurus.'; end if;
  if p_setuju is not true then raise exception 'Centang persetujuan penanda tangan dulu.'; end if;
  if p_sisi not in ('kiri', 'kanan') then raise exception 'Pilih kolom kiri atau kanan.'; end if;
  if coalesce(trim(p_nama), '') = '' then raise exception 'Nama penanda tangan wajib diisi.'; end if;
  if length(p_nama) > 120 or length(coalesce(p_jabatan, '')) > 120 then raise exception 'Nama/jabatan terlalu panjang.'; end if;
  -- Path wajib di folder milik surat ini sendiri (tidak bisa meminjam gambar surat lain)
  if p_path !~ ('^ttd-sekali/' || p_surat_id || '/[0-9a-f-]{36}\.png$') then raise exception 'Path TTD tidak sah.'; end if;

  select * into v_surat from public.surat where id = p_surat_id for update;
  if not found then raise exception 'Surat tidak ditemukan.'; end if;
  if v_surat.arah <> 'keluar' then raise exception 'TTD sekali pakai hanya untuk surat keluar.'; end if;
  if public.ttd_sekali_terkunci(v_surat) then
    raise exception 'Surat sudah FINAL/DISETUJUI: TTD sekali pakai tidak bisa dipasang atau diganti.';
  end if;

  v_lama := v_surat.ttd_sekali_path;
  perform set_config('steir26.boleh_ttd_sekali', 'ya', true);
  update public.surat
     set ttd_sekali_path = p_path, ttd_sekali_sisi = p_sisi,
         ttd_sekali_nama = trim(p_nama), ttd_sekali_jabatan = trim(coalesce(p_jabatan, '')),
         ttd_sekali_oleh = auth.uid(), ttd_sekali_pada = now()
   where id = p_surat_id
   returning * into v_surat;
  perform set_config('steir26.boleh_ttd_sekali', '', true);

  perform public.catat_log_ttd_sekali(v_surat, case when v_lama is null then 'tambah' else 'ubah' end,
    case when v_lama is null then 'dipasang' else 'diganti' end || ' (' || p_sisi || ', ' || trim(p_nama) || ')');
  return v_lama;
end;
$$;

-- LEPAS (hapus TTD dari surat yang belum terkunci). Mengembalikan path yang harus dihapus dari storage.
create or replace function public.lepas_ttd_sekali(p_surat_id bigint)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_surat public.surat%rowtype;
  v_lama  text;
begin
  if not public.is_pengurus() then raise exception 'Khusus pengurus.'; end if;
  select * into v_surat from public.surat where id = p_surat_id for update;
  if not found then raise exception 'Surat tidak ditemukan.'; end if;
  if v_surat.ttd_sekali_path is null then return null; end if;
  if public.ttd_sekali_terkunci(v_surat) then
    raise exception 'Surat sudah FINAL/DISETUJUI: TTD sekali pakai tidak bisa dilepas.';
  end if;

  v_lama := v_surat.ttd_sekali_path;
  perform set_config('steir26.boleh_ttd_sekali', 'ya', true);
  update public.surat
     set ttd_sekali_path = null, ttd_sekali_sisi = null, ttd_sekali_nama = null,
         ttd_sekali_jabatan = null, ttd_sekali_oleh = null, ttd_sekali_pada = null
   where id = p_surat_id;
  perform set_config('steir26.boleh_ttd_sekali', '', true);

  perform public.catat_log_ttd_sekali(v_surat, 'hapus', 'dilepas');
  return v_lama;
end;
$$;

revoke execute on function public.pasang_ttd_sekali(bigint, text, text, text, text, boolean) from public, anon;
revoke execute on function public.lepas_ttd_sekali(bigint) from public, anon;
grant  execute on function public.pasang_ttd_sekali(bigint, text, text, text, text, boolean) to authenticated;
grant  execute on function public.lepas_ttd_sekali(bigint) to authenticated;


-- ---------- 3. PENJAGA KOLOM ----------
-- Dari website, kolom ttd_sekali_* hanya bisa berubah lewat fungsi di atas.
-- (auth.uid() kosong = SQL Editor / service_role, dipercaya.)
create or replace function public.jaga_ttd_sekali()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return new; end if;

  -- Surat ber-TTD sekali pakai yang sudah terkunci tidak bisa "dibuka" lagi
  -- (misalnya dengan mencentang "perlu persetujuan" setelah bernomor) supaya TTD-nya bisa diganti.
  if tg_op = 'UPDATE' and old.ttd_sekali_path is not null
     and public.ttd_sekali_terkunci(old) and not public.ttd_sekali_terkunci(new) then
    raise exception 'Surat ini sudah FINAL dengan TTD sekali pakai, jadi tidak bisa dibuka lagi.';
  end if;

  if coalesce(current_setting('steir26.boleh_ttd_sekali', true), '') = 'ya' then return new; end if;

  if tg_op = 'INSERT' then
    if new.ttd_sekali_path is not null or new.ttd_sekali_sisi is not null or new.ttd_sekali_nama is not null
       or new.ttd_sekali_jabatan is not null or new.ttd_sekali_oleh is not null or new.ttd_sekali_pada is not null then
      raise exception 'TTD sekali pakai hanya bisa dipasang lewat tombol INSERT TANDA TANGAN (SEKALI PAKAI).';
    end if;
  elsif (new.ttd_sekali_path, new.ttd_sekali_sisi, new.ttd_sekali_nama, new.ttd_sekali_jabatan, new.ttd_sekali_oleh, new.ttd_sekali_pada)
        is distinct from
        (old.ttd_sekali_path, old.ttd_sekali_sisi, old.ttd_sekali_nama, old.ttd_sekali_jabatan, old.ttd_sekali_oleh, old.ttd_sekali_pada) then
    raise exception 'TTD sekali pakai hanya bisa diubah lewat tombol INSERT TANDA TANGAN (SEKALI PAKAI).';
  end if;
  return new;
end;
$$;

drop trigger if exists jaga_ttd_sekali on public.surat;
create trigger jaga_ttd_sekali
  before insert or update on public.surat
  for each row execute function public.jaga_ttd_sekali();

-- Surat dihapus -> catat bahwa TTD sekali pakainya ikut dihapus.
-- (File-nya dihapus Edge Function ttd-sekali "bersihkan", karena Supabase melarang
--  menghapus file storage langsung dari SQL.)
create or replace function public.log_hapus_ttd_sekali()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.ttd_sekali_path is not null then
    perform public.catat_log_ttd_sekali(old, 'hapus', 'ikut terhapus bersama suratnya');
  end if;
  return old;
end;
$$;

drop trigger if exists log_hapus_ttd_sekali on public.surat;
create trigger log_hapus_ttd_sekali
  after delete on public.surat
  for each row execute function public.log_hapus_ttd_sekali();


-- ---------- 4. ATURAN STORAGE ----------
-- Aturan lama bucket "ttd" (modul-surat.sql) membolehkan pengurus membaca SEMUA isi bucket.
-- Diganti: sama seperti dulu, KECUALI folder ttd-sekali/. Folder itu tidak punya aturan sama sekali
-- untuk website (anon / authenticated), jadi tidak bisa dibaca, di-list, diunggah, atau dihapus langsung.
-- Hanya Edge Function ttd-sekali (service_role) yang menyentuhnya.
drop policy if exists "pengurus membaca ttd" on storage.objects;
drop policy if exists "pengurus mengunggah ttd" on storage.objects;
drop policy if exists "pengurus menghapus ttd" on storage.objects;

create policy "pengurus membaca ttd" on storage.objects
  for select to authenticated
  using (bucket_id = 'ttd' and name not like 'ttd-sekali/%' and public.is_pengurus());
create policy "pengurus mengunggah ttd" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'ttd' and name not like 'ttd-sekali/%' and public.is_pengurus());
create policy "pengurus menghapus ttd" on storage.objects
  for delete to authenticated
  using (bucket_id = 'ttd' and name not like 'ttd-sekali/%' and public.is_pengurus());
