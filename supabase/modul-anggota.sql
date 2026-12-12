-- ============================================================
-- modul-anggota.sql — Modul Anggota ("PARTY ROSTER")
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH schema.sql,
-- policies.sql, dan modul-surat.sql.
--
-- Isi:
--   1. Tabel anggota           (data umum, khusus pengurus)
--   2. Tabel anggota_sensitif  (kesehatan, agama, kontak darurat: KHUSUS ADMIN)
--   3. Aturan akses (RLS)
--   4. Fungsi impor_anggota    (impor ratusan baris sekaligus, 1 catatan log)
--   5. Fungsi isi_data_mandiri (form untuk massa tanpa login, cek NIM ganda)
--   6. Log otomatis
-- ============================================================


-- ---------- 1. TABEL ANGGOTA (data umum) ----------
-- Kolom mengikuti Google Form "DATA MASSA STEI-R 2026".
-- Semua kolom isian berupa teks biasa supaya impor tidak gagal karena format.
create table public.anggota (
  id                bigint generated always as identity primary key,
  nim               text not null unique check (nim ~ '^[0-9]{8}$'),  -- 8 angka
  nama              text not null,
  email             text,
  jenis_kelamin     text,
  tanggal_lahir     text,
  jurusan           text check (jurusan in ('EP', 'ET', 'EL', 'EB')),  -- diisi setelah penjurusan
  jalur_masuk       text,
  asal_kota         text,
  asal_provinsi     text,
  asal_sekolah      text,
  alamat_jatinangor text,
  no_hp             text,
  id_line           text,
  instagram         text,
  mbti              text,
  foto              text,           -- tautan foto (Google Drive) dari form
  catatan           text,           -- catatan pengurus
  sumber            text not null default 'impor' check (sumber in ('impor', 'form', 'manual')),
  terverifikasi     boolean not null default true,  -- isian form mandiri = false sampai dicek pengurus
  dibuat            timestamptz not null default now(),
  diubah            timestamptz not null default now()
);


-- ---------- 2. TABEL DATA SENSITIF (khusus admin) ----------
-- Dipisah dari tabel anggota supaya aturan "hanya admin" mudah dan pasti.
create table public.anggota_sensitif (
  anggota_id      bigint primary key references public.anggota (id) on delete cascade,
  agama           text,
  golongan_darah  text,
  penyakit_bawaan text,
  alergi          text,           -- termasuk pantangan makanan
  kontak_darurat  text
);


-- ---------- 3. ATURAN AKSES (RLS) ----------
alter table public.anggota          enable row level security;
alter table public.anggota_sensitif enable row level security;

-- Data umum: pengurus membaca, menambah, mengubah. Menghapus: admin saja.
create policy "anggota: pengurus baca"   on public.anggota for select to authenticated using (public.is_pengurus());
create policy "anggota: pengurus tambah" on public.anggota for insert to authenticated with check (public.is_pengurus());
create policy "anggota: pengurus ubah"   on public.anggota for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus());
create policy "anggota: admin hapus"     on public.anggota for delete to authenticated using (public.is_admin());

-- Data sensitif: semua aksi khusus admin
create policy "sensitif: admin baca"   on public.anggota_sensitif for select to authenticated using (public.is_admin());
create policy "sensitif: admin tambah" on public.anggota_sensitif for insert to authenticated with check (public.is_admin());
create policy "sensitif: admin ubah"   on public.anggota_sensitif for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "sensitif: admin hapus"  on public.anggota_sensitif for delete to authenticated using (public.is_admin());

-- Catatan: guest (anon) tidak punya policy apa pun, jadi tidak bisa membaca tabel ini sama sekali.

-- Kolom "diubah" otomatis diperbarui setiap ada perubahan
create or replace function public.tandai_diubah()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.diubah := now();
  return new;
end;
$$;
create trigger anggota_diubah before update on public.anggota for each row execute function public.tandai_diubah();


-- ---------- 4. IMPOR MASSAL ----------
-- Menerima daftar baris (jsonb array) dari browser.
-- NIM sudah ada  -> kolom yang terisi di file menimpa data lama (kolom kosong tidak menghapus).
-- NIM belum ada  -> ditambahkan.
-- Kolom sensitif hanya disimpan kalau yang mengimpor adalah admin.
-- Hasil: {"baru": n, "diperbarui": m, "dilewati": k}
create or replace function public.impor_anggota(p_baris jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  b          jsonb;
  v_id       bigint;
  v_baru     boolean;
  n_baru     int := 0;
  n_ubah     int := 0;
  n_lewat    int := 0;
  v_admin    boolean := public.is_admin();
  v_nim      text;
begin
  if not public.is_pengurus() then
    raise exception 'Hanya pengurus yang boleh mengimpor data anggota';
  end if;

  -- Matikan log per baris; nanti diganti satu catatan ringkas
  perform set_config('steir26.tanpa_log', 'ya', true);

  for b in select * from jsonb_array_elements(p_baris) loop
    v_nim := regexp_replace(coalesce(b ->> 'nim', ''), '[^0-9]', '', 'g');
    if v_nim !~ '^[0-9]{8}$' or coalesce(trim(b ->> 'nama'), '') = '' then
      n_lewat := n_lewat + 1;
      continue;
    end if;

    insert into public.anggota as a (
      nim, nama, email, jenis_kelamin, tanggal_lahir, jurusan, jalur_masuk, asal_kota, asal_provinsi,
      asal_sekolah, alamat_jatinangor, no_hp, id_line, instagram, mbti, foto, sumber
    ) values (
      v_nim, trim(b ->> 'nama'), nullif(b ->> 'email', ''), nullif(b ->> 'jenis_kelamin', ''),
      nullif(b ->> 'tanggal_lahir', ''), nullif(upper(b ->> 'jurusan'), ''), nullif(b ->> 'jalur_masuk', ''),
      nullif(b ->> 'asal_kota', ''), nullif(b ->> 'asal_provinsi', ''), nullif(b ->> 'asal_sekolah', ''),
      nullif(b ->> 'alamat_jatinangor', ''), nullif(b ->> 'no_hp', ''), nullif(b ->> 'id_line', ''),
      nullif(b ->> 'instagram', ''), nullif(b ->> 'mbti', ''), nullif(b ->> 'foto', ''), 'impor'
    )
    on conflict (nim) do update set
      nama              = coalesce(excluded.nama, a.nama),
      email             = coalesce(excluded.email, a.email),
      jenis_kelamin     = coalesce(excluded.jenis_kelamin, a.jenis_kelamin),
      tanggal_lahir     = coalesce(excluded.tanggal_lahir, a.tanggal_lahir),
      jurusan           = coalesce(excluded.jurusan, a.jurusan),
      jalur_masuk       = coalesce(excluded.jalur_masuk, a.jalur_masuk),
      asal_kota         = coalesce(excluded.asal_kota, a.asal_kota),
      asal_provinsi     = coalesce(excluded.asal_provinsi, a.asal_provinsi),
      asal_sekolah      = coalesce(excluded.asal_sekolah, a.asal_sekolah),
      alamat_jatinangor = coalesce(excluded.alamat_jatinangor, a.alamat_jatinangor),
      no_hp             = coalesce(excluded.no_hp, a.no_hp),
      id_line           = coalesce(excluded.id_line, a.id_line),
      instagram         = coalesce(excluded.instagram, a.instagram),
      mbti              = coalesce(excluded.mbti, a.mbti),
      foto              = coalesce(excluded.foto, a.foto)
    returning a.id, (a.xmax = 0) into v_id, v_baru;   -- xmax = 0 artinya baris baru

    if v_baru then n_baru := n_baru + 1; else n_ubah := n_ubah + 1; end if;

    -- Data sensitif: hanya kalau admin
    if v_admin then
      insert into public.anggota_sensitif as s (anggota_id, agama, golongan_darah, penyakit_bawaan, alergi, kontak_darurat)
      values (v_id, nullif(b ->> 'agama', ''), nullif(b ->> 'golongan_darah', ''), nullif(b ->> 'penyakit_bawaan', ''),
              nullif(b ->> 'alergi', ''), nullif(b ->> 'kontak_darurat', ''))
      on conflict (anggota_id) do update set
        agama           = coalesce(excluded.agama, s.agama),
        golongan_darah  = coalesce(excluded.golongan_darah, s.golongan_darah),
        penyakit_bawaan = coalesce(excluded.penyakit_bawaan, s.penyakit_bawaan),
        alergi          = coalesce(excluded.alergi, s.alergi),
        kontak_darurat  = coalesce(excluded.kontak_darurat, s.kontak_darurat);
    end if;
  end loop;

  -- Satu catatan log untuk seluruh impor
  insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
  values (auth.uid(), 'impor', 'anggota', null,
          format('Impor: %s baru, %s diperbarui, %s dilewati', n_baru, n_ubah, n_lewat));

  return jsonb_build_object('baru', n_baru, 'diperbarui', n_ubah, 'dilewati', n_lewat);
end;
$$;


-- ---------- 5. FORM ISI DATA MANDIRI (untuk massa, tanpa login) ----------
-- Guest tidak bisa membaca tabel anggota. Fungsi ini hanya MENAMBAH satu baris
-- kalau NIM belum terdaftar, lalu menjawab "ok" atau pesan error.
-- Isian ditandai terverifikasi = false sampai dicek pengurus.
create or replace function public.isi_data_mandiri(p jsonb)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_nim  text := regexp_replace(coalesce(p ->> 'nim', ''), '[^0-9]', '', 'g');
  v_nama text := trim(coalesce(p ->> 'nama', ''));
  v_id   bigint;
begin
  if v_nim !~ '^[0-9]{8}$' then raise exception 'NIM harus 8 angka'; end if;
  if length(v_nama) < 3 or length(v_nama) > 100 then raise exception 'Nama lengkap wajib diisi'; end if;
  if (p ->> 'setuju') is distinct from 'true' then raise exception 'Centang persetujuan dulu'; end if;
  -- Batasi panjang isian supaya tidak disalahgunakan
  if length(p::text) > 4000 then raise exception 'Isian terlalu panjang'; end if;

  -- Rem sederhana anti-spam: maksimal 30 isian form per 10 menit untuk seluruh website
  if (select count(*) from public.anggota where sumber = 'form' and dibuat > now() - interval '10 minutes') >= 30 then
    raise exception 'Terlalu banyak isian dalam waktu singkat. Coba lagi 10 menit lagi.';
  end if;

  if exists (select 1 from public.anggota where nim = v_nim) then
    raise exception 'NIM % sudah terdaftar. Kalau ada data yang perlu diubah, hubungi sekretariat.', v_nim;
  end if;

  insert into public.anggota (
    nim, nama, email, jenis_kelamin, tanggal_lahir, jalur_masuk, asal_kota, asal_provinsi, asal_sekolah,
    alamat_jatinangor, no_hp, id_line, instagram, mbti, sumber, terverifikasi
  ) values (
    v_nim, v_nama, nullif(p ->> 'email', ''), nullif(p ->> 'jenis_kelamin', ''), nullif(p ->> 'tanggal_lahir', ''),
    nullif(p ->> 'jalur_masuk', ''), nullif(p ->> 'asal_kota', ''), nullif(p ->> 'asal_provinsi', ''),
    nullif(p ->> 'asal_sekolah', ''), nullif(p ->> 'alamat_jatinangor', ''), nullif(p ->> 'no_hp', ''),
    nullif(p ->> 'id_line', ''), nullif(p ->> 'instagram', ''), nullif(p ->> 'mbti', ''), 'form', false
  ) returning id into v_id;

  insert into public.anggota_sensitif (anggota_id, agama, golongan_darah, penyakit_bawaan, alergi, kontak_darurat)
  values (v_id, nullif(p ->> 'agama', ''), nullif(p ->> 'golongan_darah', ''), nullif(p ->> 'penyakit_bawaan', ''),
          nullif(p ->> 'alergi', ''), nullif(p ->> 'kontak_darurat', ''));

  return 'ok';
end;
$$;

-- Hak menjalankan fungsi
revoke execute on function public.impor_anggota(jsonb)   from public, anon;
grant  execute on function public.impor_anggota(jsonb)   to authenticated;
revoke execute on function public.isi_data_mandiri(jsonb) from public;
grant  execute on function public.isi_data_mandiri(jsonb) to anon, authenticated;


-- ---------- 6. LOG OTOMATIS ----------
-- catat_log diperbarui: bisa dimatikan sementara oleh impor_anggota (flag steir26.tanpa_log),
-- dan ringkasan anggota memakai "NIM nama".
create or replace function public.catat_log()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  baris jsonb;
  aksi  text;
begin
  if current_setting('steir26.tanpa_log', true) = 'ya' then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  if tg_op = 'DELETE' then baris := to_jsonb(old); else baris := to_jsonb(new); end if;

  aksi := case tg_op when 'INSERT' then 'tambah' when 'UPDATE' then 'ubah' else 'hapus' end;
  if tg_op = 'UPDATE' and (to_jsonb(new) ->> 'selesai') = 'true' and (to_jsonb(old) ->> 'selesai') = 'false' then
    aksi := 'selesai';
  end if;

  insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
  values (
    auth.uid(),
    aksi,
    tg_table_name,
    coalesce(baris ->> 'id', baris ->> 'anggota_id'),
    coalesce(
      baris ->> 'judul',
      baris ->> 'label',
      nullif(trim(coalesce(baris ->> 'nomor', '') || ' ' || coalesce(baris ->> 'perihal', '')), ''),
      nullif(trim(coalesce(baris ->> 'nim', '') || ' ' || coalesce(baris ->> 'nama', '')), ''),
      baris ->> 'username',
      ''
    )
  );

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

create trigger log_anggota after insert or update or delete on public.anggota for each row execute function public.catat_log();
-- Isi data sensitif sengaja TIDAK dicatat ringkasannya (hanya id), supaya log tidak membocorkannya
create trigger log_anggota_sensitif after insert or update or delete on public.anggota_sensitif for each row execute function public.catat_log();
