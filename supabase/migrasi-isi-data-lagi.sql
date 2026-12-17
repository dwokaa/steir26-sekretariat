-- ============================================================
-- migrasi-isi-data-lagi.sql — Form isi data mandiri DINYALAKAN LAGI (keputusan Deo 17 Des 2026,
-- menggantikan A3). Jalankan SEKALI di Supabase > SQL Editor, SETELAH migrasi-anggota-sensitif.sql.
-- Aman dijalankan ulang. Semuanya satu transaksi.
--
--   1. Tabel setelan       : saklar BUKA/TUTUP form (baris 'isi_data_buka'), diubah admin saja
--   2. status_isi_data()   : guest boleh bertanya "form sedang buka?" (jawaban true/false saja)
--   3. atur_isi_data(bool) : admin membuka / menutup form (tercatat di Log)
--   4. isi_data_mandiri()  : versi baru. Data umum -> tabel anggota (ditandai BARU / terverifikasi=false),
--                            tanggal lahir, alamat Jatinangor, kesehatan, kontak darurat -> anggota_sensitif (khusus admin).
--                            NIM ganda ditolak TANPA menampilkan data pemiliknya. Rem: 30 isian / 10 menit.
-- ============================================================

begin;

-- ---------- 1. TABEL SETELAN ----------
create table if not exists public.setelan (
  kunci        text primary key,
  nilai        text not null,
  diubah       timestamptz not null default now(),
  diubah_oleh  uuid references public.profiles (id) on delete set null
);
alter table public.setelan enable row level security;

-- Pengurus boleh MEMBACA setelan. Menulis hanya lewat fungsi atur_isi_data (tidak ada policy tulis).
drop policy if exists "setelan: pengurus baca" on public.setelan;
create policy "setelan: pengurus baca" on public.setelan for select to authenticated using (public.is_pengurus());
revoke all on public.setelan from anon;

-- Form langsung DIBUKA saat migrasi dipasang (Deo ingin membagikannya). Kalau sudah ada, tidak diubah.
insert into public.setelan (kunci, nilai) values ('isi_data_buka', 'ya') on conflict (kunci) do nothing;


-- ---------- 2. STATUS FORM (boleh dipanggil guest) ----------
create or replace function public.status_isi_data()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select nilai = 'ya' from public.setelan where kunci = 'isi_data_buka'), false);
$$;
revoke execute on function public.status_isi_data() from public;
grant  execute on function public.status_isi_data() to anon, authenticated;


-- ---------- 3. BUKA / TUTUP FORM (khusus admin) ----------
create or replace function public.atur_isi_data(p_buka boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Hanya admin yang boleh membuka/menutup form isi data.'; end if;
  insert into public.setelan (kunci, nilai, diubah, diubah_oleh)
  values ('isi_data_buka', case when p_buka then 'ya' else 'tidak' end, now(), auth.uid())
  on conflict (kunci) do update set nilai = excluded.nilai, diubah = now(), diubah_oleh = auth.uid();

  insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
  values (auth.uid(), 'ubah', 'setelan', 'isi_data_buka',
          case when p_buka then 'Form isi data mandiri DIBUKA' else 'Form isi data mandiri DITUTUP' end);
  return p_buka;
end;
$$;
revoke execute on function public.atur_isi_data(boolean) from public, anon;
grant  execute on function public.atur_isi_data(boolean) to authenticated;


-- ---------- 4. FORM ISI DATA MANDIRI (versi baru) ----------
-- Guest tidak bisa membaca tabel anggota. Fungsi ini hanya MENAMBAH satu anggota baru
-- kalau form sedang dibuka dan NIM belum terdaftar, lalu menjawab 'ok' atau pesan error.
drop function if exists public.isi_data_mandiri(jsonb);
create function public.isi_data_mandiri(p jsonb)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_nim  text := regexp_replace(coalesce(p ->> 'nim', ''), '[^0-9]', '', 'g');
  v_nama text := trim(coalesce(p ->> 'nama', ''));
  v_id   bigint;
begin
  if not public.status_isi_data() then
    raise exception 'Form isi data sedang ditutup. Hubungi sekretariat angkatan.';
  end if;
  if v_nim !~ '^[0-9]{8}$' then raise exception 'NIM harus 8 angka.'; end if;
  if length(v_nama) < 3 or length(v_nama) > 100 then raise exception 'Nama lengkap wajib diisi.'; end if;
  if (p ->> 'setuju') is distinct from 'true' then raise exception 'Centang persetujuan dulu.'; end if;
  -- Batasi panjang isian supaya tidak disalahgunakan
  if length(p::text) > 4000 then raise exception 'Isian terlalu panjang.'; end if;

  -- Rem sederhana anti-spam: maksimal 30 isian form per 10 menit untuk seluruh website
  if (select count(*) from public.anggota where sumber = 'form' and dibuat > now() - interval '10 minutes') >= 30 then
    raise exception 'Terlalu banyak isian dalam waktu singkat. Coba lagi 10 menit lagi.';
  end if;

  -- NIM ganda: tolak TANPA menyebut nama/data pemilik NIM itu
  if exists (select 1 from public.anggota where nim = v_nim) then
    raise exception 'NIM % sudah terdaftar. Kalau ada data yang perlu diubah, hubungi sekretariat.', v_nim;
  end if;

  -- Data umum (pengurus bisa melihat). terverifikasi = false -> tampil "BARU" sampai dicek pengurus.
  insert into public.anggota (
    nim, nama, email, jenis_kelamin, jalur_masuk, asal_kota, asal_provinsi, asal_sekolah,
    no_hp, id_line, instagram, mbti, sumber, terverifikasi
  ) values (
    v_nim, v_nama, nullif(trim(p ->> 'email'), ''), nullif(p ->> 'jenis_kelamin', ''),
    nullif(trim(p ->> 'jalur_masuk'), ''), nullif(trim(p ->> 'asal_kota'), ''), nullif(trim(p ->> 'asal_provinsi'), ''),
    nullif(trim(p ->> 'asal_sekolah'), ''), nullif(trim(p ->> 'no_hp'), ''), nullif(trim(p ->> 'id_line'), ''),
    nullif(trim(p ->> 'instagram'), ''), nullif(trim(p ->> 'mbti'), ''), 'form', false
  ) returning id into v_id;

  -- Data pribadi & kesehatan (KHUSUS ADMIN)
  insert into public.anggota_sensitif (anggota_id, tanggal_lahir, alamat_jatinangor, agama, golongan_darah,
                                       penyakit_bawaan, alergi, kontak_darurat)
  values (v_id, nullif(trim(p ->> 'tanggal_lahir'), ''), nullif(trim(p ->> 'alamat_jatinangor'), ''),
          nullif(trim(p ->> 'agama'), ''), nullif(trim(p ->> 'golongan_darah'), ''),
          nullif(trim(p ->> 'penyakit_bawaan'), ''), nullif(trim(p ->> 'alergi'), ''),
          nullif(trim(p ->> 'kontak_darurat'), ''));

  return 'ok';
end;
$$;
revoke execute on function public.isi_data_mandiri(jsonb) from public;
grant  execute on function public.isi_data_mandiri(jsonb) to anon, authenticated;

commit;
