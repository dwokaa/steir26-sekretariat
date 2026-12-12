-- ============================================================
-- migrasi-anggota-sensitif.sql — Jawaban Deo A2 & A3 (12 Des 2026)
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH modul-anggota.sql.
-- Aman dijalankan ulang. Semuanya dalam satu transaksi: kalau ada yang gagal, tidak ada yang berubah.
--
--   A2: tanggal lahir & alamat Jatinangor dipindah ke data sensitif (KHUSUS ADMIN).
--       Isinya DISALIN dulu ke anggota_sensitif, baru kolom lamanya dihapus dari tabel anggota.
--   A3: form isi data mandiri (#isi-data) dimatikan. Fungsi isi_data_mandiri dihapus,
--       jadi guest (anon) tidak bisa menambah data anggota sama sekali.
-- ============================================================

begin;

-- ---------- A2. PINDAHKAN DUA KOLOM KE DATA SENSITIF ----------
alter table public.anggota_sensitif
  add column if not exists tanggal_lahir     text,
  add column if not exists alamat_jatinangor text;

-- Salin isi lama (hanya kalau kolom lamanya masih ada, supaya aman dijalankan ulang)
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'anggota' and column_name = 'tanggal_lahir') then
    insert into public.anggota_sensitif as s (anggota_id, tanggal_lahir, alamat_jatinangor)
    select id, tanggal_lahir, alamat_jatinangor from public.anggota
    where tanggal_lahir is not null or alamat_jatinangor is not null
    on conflict (anggota_id) do update set
      tanggal_lahir     = coalesce(s.tanggal_lahir, excluded.tanggal_lahir),
      alamat_jatinangor = coalesce(s.alamat_jatinangor, excluded.alamat_jatinangor);
  end if;
end $$;

-- Fungsi lama yang memakai kolom lama dihapus dulu (A3), baru kolomnya
drop function if exists public.isi_data_mandiri(jsonb);

alter table public.anggota drop column if exists tanggal_lahir;
alter table public.anggota drop column if exists alamat_jatinangor;


-- ---------- IMPOR: dua kolom tadi ikut ke data sensitif (hanya kalau admin) ----------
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
      nim, nama, email, jenis_kelamin, jurusan, jalur_masuk, asal_kota, asal_provinsi,
      asal_sekolah, no_hp, id_line, instagram, mbti, foto, sumber
    ) values (
      v_nim, trim(b ->> 'nama'), nullif(b ->> 'email', ''), nullif(b ->> 'jenis_kelamin', ''),
      nullif(upper(b ->> 'jurusan'), ''), nullif(b ->> 'jalur_masuk', ''),
      nullif(b ->> 'asal_kota', ''), nullif(b ->> 'asal_provinsi', ''), nullif(b ->> 'asal_sekolah', ''),
      nullif(b ->> 'no_hp', ''), nullif(b ->> 'id_line', ''),
      nullif(b ->> 'instagram', ''), nullif(b ->> 'mbti', ''), nullif(b ->> 'foto', ''), 'impor'
    )
    on conflict (nim) do update set
      nama              = coalesce(excluded.nama, a.nama),
      email             = coalesce(excluded.email, a.email),
      jenis_kelamin     = coalesce(excluded.jenis_kelamin, a.jenis_kelamin),
      jurusan           = coalesce(excluded.jurusan, a.jurusan),
      jalur_masuk       = coalesce(excluded.jalur_masuk, a.jalur_masuk),
      asal_kota         = coalesce(excluded.asal_kota, a.asal_kota),
      asal_provinsi     = coalesce(excluded.asal_provinsi, a.asal_provinsi),
      asal_sekolah      = coalesce(excluded.asal_sekolah, a.asal_sekolah),
      no_hp             = coalesce(excluded.no_hp, a.no_hp),
      id_line           = coalesce(excluded.id_line, a.id_line),
      instagram         = coalesce(excluded.instagram, a.instagram),
      mbti              = coalesce(excluded.mbti, a.mbti),
      foto              = coalesce(excluded.foto, a.foto)
    returning a.id, (a.xmax = 0) into v_id, v_baru;   -- xmax = 0 artinya baris baru

    if v_baru then n_baru := n_baru + 1; else n_ubah := n_ubah + 1; end if;

    -- Data sensitif: hanya kalau admin
    if v_admin then
      insert into public.anggota_sensitif as s (anggota_id, agama, golongan_darah, penyakit_bawaan, alergi, kontak_darurat,
                                                tanggal_lahir, alamat_jatinangor)
      values (v_id, nullif(b ->> 'agama', ''), nullif(b ->> 'golongan_darah', ''), nullif(b ->> 'penyakit_bawaan', ''),
              nullif(b ->> 'alergi', ''), nullif(b ->> 'kontak_darurat', ''),
              nullif(b ->> 'tanggal_lahir', ''), nullif(b ->> 'alamat_jatinangor', ''))
      on conflict (anggota_id) do update set
        agama             = coalesce(excluded.agama, s.agama),
        golongan_darah    = coalesce(excluded.golongan_darah, s.golongan_darah),
        penyakit_bawaan   = coalesce(excluded.penyakit_bawaan, s.penyakit_bawaan),
        alergi            = coalesce(excluded.alergi, s.alergi),
        kontak_darurat    = coalesce(excluded.kontak_darurat, s.kontak_darurat),
        tanggal_lahir     = coalesce(excluded.tanggal_lahir, s.tanggal_lahir),
        alamat_jatinangor = coalesce(excluded.alamat_jatinangor, s.alamat_jatinangor);
    end if;
  end loop;

  -- Satu catatan log untuk seluruh impor
  insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
  values (auth.uid(), 'impor', 'anggota', null,
          format('Impor: %s baru, %s diperbarui, %s dilewati', n_baru, n_ubah, n_lewat));

  return jsonb_build_object('baru', n_baru, 'diperbarui', n_ubah, 'dilewati', n_lewat);
end;
$$;
revoke execute on function public.impor_anggota(jsonb) from public, anon;
grant  execute on function public.impor_anggota(jsonb) to authenticated;

commit;
