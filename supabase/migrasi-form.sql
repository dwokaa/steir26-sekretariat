-- ============================================================
-- migrasi-form.sql — Modul FORM (pembuat form ala Google Form), 17 Des 2026. Sumber: BRIEF-FORM.md
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH semua file lain (butuh samarkan_nama dari
-- migrasi-absen-samaran.sql dan kirim_notifikasi dari modul-notifikasi.sql). Aman dijalankan ulang.
--
-- Isi:
--   1. Tabel form, form_bagian, form_pertanyaan, form_jawaban, form_unggahan, form_nim_gagal, form_laporan
--   2. Aturan akses (RLS): baca/tulis khusus pengurus; guest TIDAK bisa membaca tabel apa pun
--   3. Bucket storage: "form-unggahan" (privat, 10 MB, pdf/jpg/png/docx) dan "form-header" (publik, poster)
--   4. Fungsi untuk pengurus: simpan_form (simpan seluruh struktur form sekaligus)
--   5. Fungsi untuk guest (security definer): info_form, cek_nim_form, izin_unggah_form,
--      kirim_jawaban, ambil_jawaban_saya, ubah_jawaban, lapor_bukan_saya
--   6. Log & notifikasi lonceng (kuota hampir penuh / form ditutup)
--
-- Jawaban disimpan per "kunci" pertanyaan (teks tetap seperti q_ab12), jadi mengubah susunan form
-- tidak memutus jawaban yang sudah masuk.
-- ============================================================

begin;

-- ---------- 1. TABEL ----------

create table if not exists public.form (
  id                  bigint generated always as identity primary key,
  judul               text not null check (length(judul) between 1 and 150),
  deskripsi           text not null default '' check (length(deskripsi) <= 3000),
  header_path         text,                       -- poster di bucket publik form-header (boleh kosong)
  buka_mulai          timestamptz,                -- kosong = langsung buka
  buka_sampai         timestamptz,                -- kosong = tanpa batas waktu
  kuota               int check (kuota is null or kuota > 0),
  ditutup             boolean not null default false,   -- tombol TUTUP manual
  mode                text not null default 'sekali' check (mode in ('sekali', 'berkali')),
  data_anggota        text not null default 'dasar' check (data_anggota in ('dasar', 'kontak')),
  pesan_terima_kasih  text not null default 'Terima kasih! Jawabanmu sudah tersimpan.' check (length(pesan_terima_kasih) <= 1000),
  notif_hampir_penuh  boolean not null default false,   -- notifikasi "kuota hampir penuh" sudah dikirim?
  dibuat_oleh         uuid default auth.uid() references public.profiles (id) on delete set null,
  dibuat              timestamptz not null default now(),
  diubah              timestamptz not null default now()
);

create table if not exists public.form_bagian (
  id         bigint generated always as identity primary key,
  form_id    bigint not null references public.form (id) on delete cascade,
  kunci      text not null,                       -- misal "b_x1y2"
  urut       int not null default 0,
  judul      text not null default '',
  deskripsi  text not null default '',
  lanjut     text,                                -- setelah bagian ini: null = bagian berikutnya, 'kirim' = selesai, atau kunci bagian
  unique (form_id, kunci)
);

create table if not exists public.form_pertanyaan (
  id           bigint generated always as identity primary key,
  form_id      bigint not null references public.form (id) on delete cascade,
  bagian_kunci text not null,
  kunci        text not null,                     -- misal "q_ab12"
  urut         int not null default 0,
  tipe         text not null check (tipe in ('singkat', 'paragraf', 'pilihan_ganda', 'kotak_centang', 'dropdown',
                                             'tanggal', 'jam', 'skala', 'angka', 'unggah')),
  judul        text not null,
  keterangan   text not null default '',
  wajib        boolean not null default false,
  pilihan      jsonb not null default '[]'::jsonb, -- daftar pilihan (teks)
  lompat       jsonb not null default '{}'::jsonb, -- { "pilihan": "kunci bagian" | "kirim" } (pilihan ganda / dropdown)
  pengaturan   jsonb not null default '{}'::jsonb, -- angka: {min, max}
  unique (form_id, kunci)
);

create table if not exists public.form_jawaban (
  id          bigint generated always as identity primary key,
  form_id     bigint not null references public.form (id) on delete cascade,
  nim         text not null,
  nama        text,                               -- salinan dari Anggota saat mengisi
  jurusan     text,
  no_hp       text,                               -- hanya kalau form memilih data "kontak"
  id_line     text,
  isi         jsonb not null default '{}'::jsonb, -- { kunci pertanyaan: jawaban }
  perangkat   text,
  token_edit  text,                               -- md5 dari token rahasia di HP pengisi (untuk EDIT JAWABAN)
  dikirim     timestamptz not null default now(),
  diubah      timestamptz
);
create index if not exists form_jawaban_form_nim on public.form_jawaban (form_id, nim);

create table if not exists public.form_unggahan (
  id                bigint generated always as identity primary key,
  form_id           bigint not null references public.form (id) on delete cascade,
  jawaban_id        bigint references public.form_jawaban (id) on delete cascade, -- kosong = belum dipakai
  pertanyaan_kunci  text not null,
  nim               text not null,
  perangkat         text,
  path              text not null unique,         -- jawaban/<form_id>/<acak>/<nama file>
  nama_file         text not null,
  ukuran            bigint not null,
  tipe              text not null,
  dibuat            timestamptz not null default now()
);

create table if not exists public.form_nim_gagal (
  id         bigint generated always as identity primary key,
  form_id    bigint not null references public.form (id) on delete cascade,
  perangkat  text not null,
  waktu      timestamptz not null default now()
);

create table if not exists public.form_laporan (
  id         bigint generated always as identity primary key,
  form_id    bigint not null references public.form (id) on delete cascade,
  nim        text not null,
  pesan      text not null default '',
  perangkat  text,
  dibuat     timestamptz not null default now()
);


-- ---------- 2. ATURAN AKSES (RLS) ----------
alter table public.form            enable row level security;
alter table public.form_bagian     enable row level security;
alter table public.form_pertanyaan enable row level security;
alter table public.form_jawaban    enable row level security;
alter table public.form_unggahan   enable row level security;
alter table public.form_nim_gagal  enable row level security;
alter table public.form_laporan    enable row level security;

-- Guest tidak menyentuh tabel apa pun secara langsung (semua lewat fungsi di bagian 5)
revoke all on public.form, public.form_bagian, public.form_pertanyaan, public.form_jawaban,
              public.form_unggahan, public.form_nim_gagal, public.form_laporan from anon;

-- Pembantu: apakah saya pembuat form ini (atau admin)?
create or replace function public.pemilik_form(p_form_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or exists (select 1 from public.form where id = p_form_id and dibuat_oleh = auth.uid());
$$;
revoke execute on function public.pemilik_form(bigint) from public, anon;
grant  execute on function public.pemilik_form(bigint) to authenticated;

do $$
declare t text;
begin
  -- form, bagian, pertanyaan: pengurus baca & tulis
  foreach t in array array['form', 'form_bagian', 'form_pertanyaan'] loop
    execute format('drop policy if exists "pengurus baca" on public.%I', t);
    execute format('drop policy if exists "pengurus tambah" on public.%I', t);
    execute format('drop policy if exists "pengurus ubah" on public.%I', t);
    execute format('create policy "pengurus baca" on public.%I for select to authenticated using (public.is_pengurus())', t);
    execute format('create policy "pengurus tambah" on public.%I for insert to authenticated with check (public.is_pengurus())', t);
    execute format('create policy "pengurus ubah" on public.%I for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus())', t);
  end loop;
end $$;

-- Menghapus form: pembuat atau admin. Bagian & pertanyaan ikut simpan_form (pengurus).
drop policy if exists "pemilik hapus" on public.form;
create policy "pemilik hapus" on public.form for delete to authenticated using (public.is_pengurus() and public.pemilik_form(id));
drop policy if exists "pengurus hapus" on public.form_bagian;
create policy "pengurus hapus" on public.form_bagian for delete to authenticated using (public.is_pengurus());
drop policy if exists "pengurus hapus" on public.form_pertanyaan;
create policy "pengurus hapus" on public.form_pertanyaan for delete to authenticated using (public.is_pengurus());

-- Jawaban: semua pengurus MEMBACA; hanya pembuat form / admin yang MENGHAPUS. Menambah/mengubah lewat fungsi.
drop policy if exists "pengurus baca" on public.form_jawaban;
drop policy if exists "pemilik hapus" on public.form_jawaban;
create policy "pengurus baca" on public.form_jawaban for select to authenticated using (public.is_pengurus());
create policy "pemilik hapus" on public.form_jawaban for delete to authenticated using (public.is_pengurus() and public.pemilik_form(form_id));

-- Catatan unggahan: semua pengurus membaca; yang membersihkan (hapus) hanya pembuat form / admin
drop policy if exists "pengurus baca" on public.form_unggahan;
drop policy if exists "pengurus hapus" on public.form_unggahan;
drop policy if exists "pemilik hapus" on public.form_unggahan;
create policy "pengurus baca" on public.form_unggahan for select to authenticated using (public.is_pengurus());
create policy "pemilik hapus" on public.form_unggahan for delete to authenticated using (public.is_pengurus() and public.pemilik_form(form_id));

-- Laporan "Bukan saya?": khusus admin
drop policy if exists "admin baca" on public.form_laporan;
create policy "admin baca" on public.form_laporan for select to authenticated using (public.is_admin());
-- form_nim_gagal: tanpa policy = tidak bisa dibaca siapa pun dari website


-- ---------- 3. STORAGE ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('form-unggahan', 'form-unggahan', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('form-header', 'form-header', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

-- Guest hanya boleh mengunggah ke path yang BARU SAJA diizinkan izin_unggah_form (15 menit, belum dipakai)
create or replace function public.unggahan_diizinkan(p_nama text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.form_unggahan
                  where path = p_nama and jawaban_id is null and dibuat > now() - interval '15 minutes');
$$;
revoke execute on function public.unggahan_diizinkan(text) from public;
grant  execute on function public.unggahan_diizinkan(text) to anon, authenticated;

drop policy if exists "form-unggahan: unggah berizin" on storage.objects;
drop policy if exists "form-unggahan: lihat berizin" on storage.objects;
drop policy if exists "form-unggahan: pengurus baca" on storage.objects;
drop policy if exists "form-unggahan: pengurus hapus" on storage.objects;
create policy "form-unggahan: unggah berizin" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'form-unggahan' and public.unggahan_diizinkan(name));
-- (dibutuhkan Storage saat menyimpan file baru; hanya file berizin miliknya sendiri, 15 menit)
create policy "form-unggahan: lihat berizin" on storage.objects for select to anon, authenticated
  using (bucket_id = 'form-unggahan' and public.unggahan_diizinkan(name));
create policy "form-unggahan: pengurus baca" on storage.objects for select to authenticated
  using (bucket_id = 'form-unggahan' and public.is_pengurus());
-- Hapus file: hanya pembuat form / admin, ATAU file sisa dari form yang sudah dihapus
-- (website menghapus form di database dulu, baru file-nya). Path = jawaban/<id form>/<acak>/<nama file>
create or replace function public.boleh_hapus_file_form(p_nama text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_pengurus() and split_part(p_nama, '/', 2) ~ '^[0-9]{1,18}$' and (
    public.pemilik_form(split_part(p_nama, '/', 2)::bigint)
    or not exists (select 1 from public.form where id = split_part(p_nama, '/', 2)::bigint)
  );
$$;
revoke execute on function public.boleh_hapus_file_form(text) from public, anon;
grant  execute on function public.boleh_hapus_file_form(text) to authenticated;
create policy "form-unggahan: pengurus hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'form-unggahan' and public.boleh_hapus_file_form(name));

-- Poster: publik dibaca lewat URL publik; pengurus mengunggah / menghapus
drop policy if exists "form-header: pengurus baca" on storage.objects;
drop policy if exists "form-header: pengurus unggah" on storage.objects;
drop policy if exists "form-header: pengurus hapus" on storage.objects;
create policy "form-header: pengurus baca" on storage.objects for select to authenticated
  using (bucket_id = 'form-header' and public.is_pengurus());
create policy "form-header: pengurus unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'form-header' and public.is_pengurus());
create policy "form-header: pengurus hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'form-header' and public.is_pengurus());


-- ---------- 4. SIMPAN FORM (pengurus) ----------
-- p_form       : { id (kosong = baru), judul, deskripsi, header_path, buka_mulai, buka_sampai, kuota,
--                  ditutup, mode, data_anggota, pesan_terima_kasih }
-- p_bagian     : [ { kunci, judul, deskripsi, lanjut } ]                 (urutan = urutan array)
-- p_pertanyaan : [ { kunci, bagian_kunci, tipe, judul, keterangan, wajib, pilihan, lompat, pengaturan } ]
create or replace function public.simpan_form(p_form jsonb, p_bagian jsonb, p_pertanyaan jsonb)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_id    bigint := nullif(p_form ->> 'id', '')::bigint;
  b       jsonb;
  q       jsonb;
  v_kunci text[] := '{}';
  v_tipe  text;
  t       text;
  i       int := 0;
begin
  if not public.is_pengurus() then raise exception 'Khusus pengurus.'; end if;
  if coalesce(jsonb_typeof(p_bagian), '') <> 'array' or jsonb_array_length(p_bagian) = 0 then raise exception 'Form butuh minimal satu bagian.'; end if;
  if jsonb_array_length(p_bagian) > 30 then raise exception 'Maksimal 30 bagian.'; end if;
  if coalesce(jsonb_typeof(p_pertanyaan), '') <> 'array' or jsonb_array_length(p_pertanyaan) > 200 then raise exception 'Maksimal 200 pertanyaan.'; end if;
  if length(p_form::text) + length(p_bagian::text) + length(p_pertanyaan::text) > 200000 then raise exception 'Form terlalu besar.'; end if;

  -- Kunci bagian: unik & bentuknya aman
  for b in select * from jsonb_array_elements(p_bagian) loop
    if coalesce(b ->> 'kunci', '') !~ '^[a-z0-9_]{1,30}$' then raise exception 'Kunci bagian tidak sah.'; end if;
    if (b ->> 'kunci') = any (v_kunci) then raise exception 'Kunci bagian ganda.'; end if;
    v_kunci := v_kunci || (b ->> 'kunci');
  end loop;
  -- Tujuan "lanjut" harus bagian yang ada atau 'kirim'
  for b in select * from jsonb_array_elements(p_bagian) loop
    if nullif(b ->> 'lanjut', '') is not null and (b ->> 'lanjut') <> 'kirim' and not ((b ->> 'lanjut') = any (v_kunci)) then
      raise exception 'Tujuan lompat bagian tidak sah.';
    end if;
  end loop;

  -- Pertanyaan
  for q in select * from jsonb_array_elements(p_pertanyaan) loop
    v_tipe := q ->> 'tipe';
    if coalesce(q ->> 'kunci', '') !~ '^[a-z0-9_]{1,30}$' then raise exception 'Kunci pertanyaan tidak sah.'; end if;
    if not ((q ->> 'bagian_kunci') = any (v_kunci)) then raise exception 'Pertanyaan di bagian yang tidak ada.'; end if;
    if coalesce(trim(q ->> 'judul'), '') = '' then raise exception 'Setiap pertanyaan wajib punya judul.'; end if;
    if length(q ->> 'judul') > 300 or length(coalesce(q ->> 'keterangan', '')) > 1000 then raise exception 'Judul/keterangan pertanyaan terlalu panjang.'; end if;
    if v_tipe in ('pilihan_ganda', 'kotak_centang', 'dropdown') then
      if coalesce(jsonb_typeof(q -> 'pilihan'), '') <> 'array' or jsonb_array_length(q -> 'pilihan') = 0 then
        raise exception 'Pertanyaan "%" butuh minimal satu pilihan.', q ->> 'judul';
      end if;
      if jsonb_array_length(q -> 'pilihan') > 50 then raise exception 'Maksimal 50 pilihan per pertanyaan.'; end if;
      for t in select * from jsonb_array_elements_text(q -> 'pilihan') loop
        if length(t) > 200 or trim(t) = '' then raise exception 'Pilihan kosong atau terlalu panjang.'; end if;
      end loop;
    end if;
    -- Tujuan lompat per jawaban: bagian yang ada atau 'kirim'
    if jsonb_typeof(coalesce(q -> 'lompat', '{}')) = 'object' then
      for t in select value from jsonb_each_text(coalesce(q -> 'lompat', '{}')) loop
        if t <> '' and t <> 'kirim' and not (t = any (v_kunci)) then raise exception 'Tujuan lompat tidak sah.'; end if;
      end loop;
    end if;
  end loop;

  -- Simpan baris form
  if v_id is null then
    insert into public.form (judul, deskripsi) values (trim(p_form ->> 'judul'), coalesce(p_form ->> 'deskripsi', ''))
    returning id into v_id;
  elsif not exists (select 1 from public.form where id = v_id) then
    raise exception 'Form tidak ditemukan.';
  end if;

  update public.form set
    judul              = trim(p_form ->> 'judul'),
    deskripsi          = coalesce(p_form ->> 'deskripsi', ''),
    header_path        = nullif(p_form ->> 'header_path', ''),
    buka_mulai         = nullif(p_form ->> 'buka_mulai', '')::timestamptz,
    buka_sampai        = nullif(p_form ->> 'buka_sampai', '')::timestamptz,
    kuota              = nullif(p_form ->> 'kuota', '')::int,
    ditutup            = coalesce((p_form ->> 'ditutup')::boolean, false),
    mode               = coalesce(nullif(p_form ->> 'mode', ''), 'sekali'),
    data_anggota       = coalesce(nullif(p_form ->> 'data_anggota', ''), 'dasar'),
    pesan_terima_kasih = coalesce(nullif(trim(p_form ->> 'pesan_terima_kasih'), ''), 'Terima kasih! Jawabanmu sudah tersimpan.'),
    -- Kuota diubah: notifikasi "hampir penuh" boleh dikirim lagi
    notif_hampir_penuh = case when kuota is distinct from nullif(p_form ->> 'kuota', '')::int then false else notif_hampir_penuh end,
    diubah             = now()
  where id = v_id;

  -- Ganti seluruh susunan bagian & pertanyaan (jawaban tetap aman karena memakai kunci)
  delete from public.form_pertanyaan where form_id = v_id;
  delete from public.form_bagian where form_id = v_id;
  i := 0;
  for b in select * from jsonb_array_elements(p_bagian) loop
    i := i + 1;
    insert into public.form_bagian (form_id, kunci, urut, judul, deskripsi, lanjut)
    values (v_id, b ->> 'kunci', i, left(coalesce(b ->> 'judul', ''), 200), left(coalesce(b ->> 'deskripsi', ''), 2000),
            nullif(b ->> 'lanjut', ''));
  end loop;
  i := 0;
  for q in select * from jsonb_array_elements(p_pertanyaan) loop
    i := i + 1;
    insert into public.form_pertanyaan (form_id, bagian_kunci, kunci, urut, tipe, judul, keterangan, wajib, pilihan, lompat, pengaturan)
    values (v_id, q ->> 'bagian_kunci', q ->> 'kunci', i, q ->> 'tipe', trim(q ->> 'judul'), coalesce(q ->> 'keterangan', ''),
            coalesce((q ->> 'wajib')::boolean, false), coalesce(q -> 'pilihan', '[]'), coalesce(q -> 'lompat', '{}'),
            coalesce(q -> 'pengaturan', '{}'));
  end loop;
  return v_id;
end;
$$;
revoke execute on function public.simpan_form(jsonb, jsonb, jsonb) from public, anon;
grant  execute on function public.simpan_form(jsonb, jsonb, jsonb) to authenticated;


-- ---------- 5. FUNGSI UNTUK PENGISI (guest) ----------

-- Status form saat ini: 'buka', 'belum' (belum jam buka), 'tutup' (manual / lewat jam), 'penuh' (kuota)
create or replace function public.status_form(p_form public.form)
returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when p_form.ditutup then 'tutup'
    when p_form.buka_mulai is not null and now() < p_form.buka_mulai then 'belum'
    when p_form.buka_sampai is not null and now() > p_form.buka_sampai then 'tutup'
    when p_form.kuota is not null
         and (select count(*) from public.form_jawaban where form_id = p_form.id) >= p_form.kuota then 'penuh'
    else 'buka'
  end;
$$;
revoke execute on function public.status_form(public.form) from public, anon, authenticated;

-- Info form untuk halaman isi. Susunan pertanyaan hanya dikirim kalau form bisa diisi / diedit.
create or replace function public.info_form(p_form_id bigint)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  f        public.form%rowtype;
  v_status text;
  v_jumlah int;
begin
  select * into f from public.form where id = p_form_id;
  if not found then return jsonb_build_object('ada', false); end if;
  v_status := public.status_form(f);
  select count(*) into v_jumlah from public.form_jawaban where form_id = f.id;
  return jsonb_build_object(
    'ada', true, 'id', f.id, 'judul', f.judul, 'deskripsi', f.deskripsi, 'header_path', f.header_path,
    'status', v_status, 'buka_mulai', f.buka_mulai, 'buka_sampai', f.buka_sampai, 'mode', f.mode,
    'sisa_kuota', case when f.kuota is null then null else greatest(f.kuota - v_jumlah, 0) end,
    'pesan_terima_kasih', f.pesan_terima_kasih,
    'bagian', case when v_status in ('buka', 'penuh') then coalesce((
        select jsonb_agg(jsonb_build_object('kunci', kunci, 'judul', judul, 'deskripsi', deskripsi, 'lanjut', lanjut) order by urut)
          from public.form_bagian where form_id = f.id), '[]') else '[]' end,
    'pertanyaan', case when v_status in ('buka', 'penuh') then coalesce((
        select jsonb_agg(jsonb_build_object('kunci', kunci, 'bagian_kunci', bagian_kunci, 'tipe', tipe, 'judul', judul,
                 'keterangan', keterangan, 'wajib', wajib, 'pilihan', pilihan, 'lompat', lompat, 'pengaturan', pengaturan) order by urut)
          from public.form_pertanyaan where form_id = f.id), '[]') else '[]' end
  );
end;
$$;

-- Pembantu: perangkat ini sudah terlalu banyak salah NIM di form ini?
create or replace function public.form_terblokir(p_form_id bigint, p_perangkat text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select (select count(*) from public.form_nim_gagal where form_id = p_form_id and perangkat = p_perangkat) >= 10;
$$;
revoke execute on function public.form_terblokir(bigint, text) from public, anon, authenticated;

-- Ketik NIM -> nama tersamar. NIM tak terdaftar dicatat; 10 kali salah = perangkat ditolak di form ini.
create or replace function public.cek_nim_form(p_form_id bigint, p_nim text, p_perangkat text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_nim  text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_kode text := left(coalesce(nullif(p_perangkat, ''), 'tanpa-kode'), 64);
  v_nama text;
  f      public.form%rowtype;
begin
  select * into f from public.form where id = p_form_id;
  if not found then return jsonb_build_object('gagal', true, 'pesan', 'Form tidak ditemukan.'); end if;
  if public.form_terblokir(f.id, v_kode) then
    return jsonb_build_object('gagal', true, 'pesan', 'Terlalu banyak NIM salah dari perangkat ini. Hubungi pembuat form.');
  end if;
  select nama into v_nama from public.anggota where nim = v_nim;
  if v_nama is null then
    insert into public.form_nim_gagal (form_id, perangkat) values (f.id, v_kode);
    delete from public.form_nim_gagal where waktu < now() - interval '3 days';
    return jsonb_build_object('gagal', true, 'pesan', 'NIM ' || v_nim || ' tidak terdaftar di data angkatan. Periksa lagi, atau isi data diri dulu di #isi-data.');
  end if;
  return jsonb_build_object(
    'ok', true, 'nim', v_nim, 'nama', public.samarkan_nama(v_nama),
    'sudah', exists (select 1 from public.form_jawaban where form_id = f.id and nim = v_nim)
  );
end;
$$;

-- Izin unggah satu file. Mengembalikan path; file lalu diunggah ke bucket form-unggahan di path itu.
create or replace function public.izin_unggah_form(p_form_id bigint, p_nim text, p_perangkat text, p_kunci text,
                                                   p_nama_file text, p_ukuran bigint, p_tipe text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_nim   text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_kode  text := left(coalesce(nullif(p_perangkat, ''), 'tanpa-kode'), 64);
  f       public.form%rowtype;
  v_aman  text;
  v_path  text;
  v_id    bigint;
  v_pakai bigint;
begin
  select * into f from public.form where id = p_form_id;
  if not found then raise exception 'Form tidak ditemukan.'; end if;
  if public.status_form(f) not in ('buka', 'penuh') then raise exception 'Form sudah ditutup.'; end if;
  if public.form_terblokir(f.id, v_kode) then raise exception 'Perangkat ini diblokir di form ini.'; end if;
  if not exists (select 1 from public.anggota where nim = v_nim) then raise exception 'NIM tidak terdaftar.'; end if;
  if not exists (select 1 from public.form_pertanyaan where form_id = f.id and kunci = p_kunci and tipe = 'unggah') then
    raise exception 'Pertanyaan unggah tidak ditemukan.';
  end if;
  if p_ukuran is null or p_ukuran <= 0 or p_ukuran > 10485760 then raise exception 'File terlalu besar (maksimal 10 MB).'; end if;
  if p_tipe not in ('application/pdf', 'image/jpeg', 'image/png',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document') then
    raise exception 'Tipe file tidak diizinkan. Pakai PDF, JPG, PNG, atau DOCX.';
  end if;
  -- Rem: 20 file / 10 menit per perangkat per form, 300 / 10 menit per form
  if (select count(*) from public.form_unggahan where form_id = f.id and perangkat = v_kode and dibuat > now() - interval '10 minutes') >= 20
     or (select count(*) from public.form_unggahan where form_id = f.id and dibuat > now() - interval '10 minutes') >= 300 then
    raise exception 'Terlalu banyak unggahan. Coba lagi beberapa menit lagi.';
  end if;
  -- Jaga kuota storage gratis (1 GB untuk seluruh website): tolak kalau sudah lebih dari 900 MB
  select coalesce(sum((metadata ->> 'size')::bigint), 0) into v_pakai from storage.objects;
  if v_pakai + p_ukuran > 900 * 1024 * 1024 then raise exception 'Penyimpanan website hampir penuh. Hubungi pembuat form.'; end if;

  -- Nama file aman: hanya huruf, angka, titik, minus, garis bawah
  v_aman := left(regexp_replace(coalesce(p_nama_file, 'file'), '[^A-Za-z0-9._-]', '_', 'g'), 80);
  v_path := 'jawaban/' || f.id || '/' || gen_random_uuid() || '/' || v_aman;
  insert into public.form_unggahan (form_id, pertanyaan_kunci, nim, perangkat, path, nama_file, ukuran, tipe)
  values (f.id, p_kunci, v_nim, v_kode, v_path, left(coalesce(p_nama_file, 'file'), 120), p_ukuran, p_tipe)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'path', v_path);
end;
$$;

-- Pembantu: periksa & bersihkan jawaban mengikuti alur bagian (branching).
-- Hanya pertanyaan di bagian yang benar-benar dilewati yang disimpan & dicek wajibnya.
-- Hasil: { isi: {...}, unggahan: [id, ...] }
create or replace function public.periksa_isi_form(p_form_id bigint, p_isi jsonb, p_nim text, p_jawaban_id bigint)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_bagian  text;
  v_dilewati text[] := '{}';
  v_hasil   jsonb := '{}';
  v_file    bigint[] := '{}';
  b         public.form_bagian%rowtype;
  q         public.form_pertanyaan%rowtype;
  v         jsonb;
  v_teks    text;
  v_angka   numeric;
  v_lompat  text;
  v_elemen  text;
  v_daftar  jsonb;
  v_id      bigint;
begin
  if jsonb_typeof(coalesce(p_isi, '{}')) <> 'object' then raise exception 'Format jawaban salah.'; end if;
  if length(coalesce(p_isi, '{}')::text) > 60000 then raise exception 'Jawaban terlalu panjang.'; end if;

  select kunci into v_bagian from public.form_bagian where form_id = p_form_id order by urut limit 1;
  while v_bagian is not null and v_bagian <> 'kirim' loop
    exit when v_bagian = any (v_dilewati);          -- pengaman: jangan berputar-putar
    v_dilewati := v_dilewati || v_bagian;
    select * into b from public.form_bagian where form_id = p_form_id and kunci = v_bagian;
    exit when not found;
    v_lompat := null;

    for q in select * from public.form_pertanyaan where form_id = p_form_id and bagian_kunci = v_bagian order by urut loop
      v := p_isi -> q.kunci;
      -- Kosong?
      if v is null or jsonb_typeof(v) = 'null'
         or (jsonb_typeof(v) = 'string' and trim(v #>> '{}') = '')
         or (jsonb_typeof(v) = 'array' and jsonb_array_length(v) = 0) then
        if q.wajib then raise exception 'Pertanyaan "%" wajib diisi.', q.judul; end if;
        continue;
      end if;

      if q.tipe in ('singkat', 'paragraf') then
        v_teks := trim(v #>> '{}');
        if length(v_teks) > (case when q.tipe = 'singkat' then 300 else 3000 end) then
          raise exception 'Jawaban "%" terlalu panjang.', q.judul;
        end if;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_teks);

      elsif q.tipe in ('pilihan_ganda', 'dropdown') then
        v_teks := v #>> '{}';
        if jsonb_typeof(v) <> 'string' or not (q.pilihan ? v_teks) then raise exception 'Pilihan "%" tidak sah.', q.judul; end if;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_teks);
        if nullif(q.lompat ->> v_teks, '') is not null then v_lompat := q.lompat ->> v_teks; end if;

      elsif q.tipe = 'kotak_centang' then
        if jsonb_typeof(v) <> 'array' then raise exception 'Jawaban "%" tidak sah.', q.judul; end if;
        v_daftar := '[]';
        for v_elemen in select distinct value from jsonb_array_elements_text(v) loop
          if not (q.pilihan ? v_elemen) then raise exception 'Pilihan "%" tidak sah.', q.judul; end if;
          v_daftar := v_daftar || to_jsonb(v_elemen);
        end loop;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_daftar);

      elsif q.tipe = 'tanggal' then
        v_teks := v #>> '{}';
        if v_teks !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Tanggal "%" tidak sah.', q.judul; end if;
        begin
          perform v_teks::date;
        exception when others then raise exception 'Tanggal "%" tidak sah.', q.judul;
        end;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_teks);

      elsif q.tipe = 'jam' then
        v_teks := v #>> '{}';
        if v_teks !~ '^([01]\d|2[0-3]):[0-5]\d$' then raise exception 'Jam "%" tidak sah.', q.judul; end if;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_teks);

      elsif q.tipe = 'skala' then
        v_teks := v #>> '{}';
        if v_teks !~ '^[1-5]$' then raise exception 'Skala "%" harus 1 sampai 5.', q.judul; end if;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_teks::int);

      elsif q.tipe = 'angka' then
        v_teks := replace(v #>> '{}', ',', '.');
        if v_teks !~ '^-?\d{1,12}(\.\d{1,6})?$' then raise exception 'Jawaban "%" harus berupa angka.', q.judul; end if;
        v_angka := v_teks::numeric;
        if nullif(q.pengaturan ->> 'min', '') is not null and v_angka < (q.pengaturan ->> 'min')::numeric then
          raise exception 'Jawaban "%" minimal %.', q.judul, q.pengaturan ->> 'min';
        end if;
        if nullif(q.pengaturan ->> 'max', '') is not null and v_angka > (q.pengaturan ->> 'max')::numeric then
          raise exception 'Jawaban "%" maksimal %.', q.judul, q.pengaturan ->> 'max';
        end if;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_angka);

      elsif q.tipe = 'unggah' then
        -- Daftar id unggahan berizin milik NIM ini, untuk pertanyaan ini, belum dipakai jawaban lain
        if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 5 then raise exception 'Unggahan "%" tidak sah.', q.judul; end if;
        v_daftar := '[]';
        for v_elemen in select value from jsonb_array_elements_text(v) loop
          if v_elemen !~ '^\d{1,18}$' then raise exception 'Unggahan "%" tidak sah.', q.judul; end if;
          v_id := null;
          select id into v_id from public.form_unggahan
           where id = v_elemen::bigint and form_id = p_form_id and pertanyaan_kunci = q.kunci and nim = p_nim
             and (jawaban_id is null or jawaban_id is not distinct from p_jawaban_id);
          if v_id is null then raise exception 'File untuk "%" tidak ditemukan. Unggah ulang.', q.judul; end if;
          v_file := v_file || v_id;
          v_daftar := v_daftar || to_jsonb(v_id);
        end loop;
        v_hasil := v_hasil || jsonb_build_object(q.kunci, v_daftar);
      end if;
    end loop;

    -- Bagian berikutnya: lompat dari jawaban > "lanjut" bagian > bagian sesudahnya
    v_bagian := coalesce(v_lompat, b.lanjut,
      (select kunci from public.form_bagian where form_id = p_form_id and urut > b.urut order by urut limit 1), 'kirim');
  end loop;

  return jsonb_build_object('isi', v_hasil, 'unggahan', to_jsonb(v_file));
end;
$$;
revoke execute on function public.periksa_isi_form(bigint, jsonb, text, bigint) from public, anon, authenticated;

-- KIRIM jawaban baru. Hasil: { ok, id, token } (token rahasia disimpan di HP untuk EDIT JAWABAN)
create or replace function public.kirim_jawaban(p_form_id bigint, p_nim text, p_perangkat text, p_isi jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_nim    text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_kode   text := left(coalesce(nullif(p_perangkat, ''), 'tanpa-kode'), 64);
  f        public.form%rowtype;
  a        public.anggota%rowtype;
  v_cek    jsonb;
  v_id     bigint;
  v_token  text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_jumlah int;
begin
  -- Kunci baris form supaya kuota tidak terlewati saat banyak orang mengirim bersamaan
  select * into f from public.form where id = p_form_id for update;
  if not found then raise exception 'Form tidak ditemukan.'; end if;
  case public.status_form(f)
    when 'belum' then raise exception 'Form belum dibuka.';
    when 'tutup' then raise exception 'Form sudah ditutup.';
    when 'penuh' then raise exception 'Kuota form sudah penuh.';
    else null;
  end case;
  if public.form_terblokir(f.id, v_kode) then raise exception 'Terlalu banyak NIM salah dari perangkat ini.'; end if;
  select * into a from public.anggota where nim = v_nim;
  if not found then raise exception 'NIM tidak terdaftar di data angkatan.'; end if;

  -- Rem anti-spam: 10 kiriman / 10 menit per perangkat per form, 300 / 10 menit per form
  if (select count(*) from public.form_jawaban where form_id = f.id and perangkat = v_kode and dikirim > now() - interval '10 minutes') >= 10
     or (select count(*) from public.form_jawaban where form_id = f.id and dikirim > now() - interval '10 minutes') >= 300 then
    raise exception 'Terlalu banyak kiriman dalam waktu singkat. Coba lagi beberapa menit lagi.';
  end if;
  if f.mode = 'sekali' and exists (select 1 from public.form_jawaban where form_id = f.id and nim = v_nim) then
    raise exception 'NIM ini sudah mengisi form ini. Pakai EDIT JAWABAN dari HP yang dipakai mengisi.';
  end if;

  v_cek := public.periksa_isi_form(f.id, p_isi, v_nim, null);

  insert into public.form_jawaban (form_id, nim, nama, jurusan, no_hp, id_line, isi, perangkat, token_edit)
  values (f.id, v_nim, a.nama, a.jurusan,
          case when f.data_anggota = 'kontak' then a.no_hp end,
          case when f.data_anggota = 'kontak' then a.id_line end,
          v_cek -> 'isi', v_kode, md5(v_token))
  returning id into v_id;
  update public.form_unggahan set jawaban_id = v_id
   where id in (select value::bigint from jsonb_array_elements_text(v_cek -> 'unggahan'));

  -- Notifikasi lonceng ke pembuat: kuota penuh / hampir penuh (90%)
  if f.kuota is not null then
    select count(*) into v_jumlah from public.form_jawaban where form_id = f.id;
    if v_jumlah >= f.kuota then
      perform public.kirim_notifikasi(f.dibuat_oleh, 'Form "' || f.judul || '" ditutup otomatis: kuota ' || f.kuota || ' penuh.', '#form');
    elsif v_jumlah >= ceil(f.kuota * 0.9) and not f.notif_hampir_penuh then
      perform public.kirim_notifikasi(f.dibuat_oleh, 'Form "' || f.judul || '" hampir penuh: ' || v_jumlah || ' dari ' || f.kuota || '.', '#form');
      update public.form set notif_hampir_penuh = true where id = f.id;  -- tidak masuk Log (lihat bagian 6)
    end if;
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'token', case when f.mode = 'sekali' then v_token end);
end;
$$;

-- Ambil jawaban sendiri untuk diedit (butuh token dari HP yang dipakai mengisi)
create or replace function public.ambil_jawaban_saya(p_form_id bigint, p_nim text, p_token text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  j public.form_jawaban%rowtype;
begin
  select * into j from public.form_jawaban
   where form_id = p_form_id and nim = regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g')
     and token_edit = md5(coalesce(p_token, '')) limit 1;
  if not found then return jsonb_build_object('gagal', true, 'pesan', 'Jawaban tidak ditemukan di perangkat ini.'); end if;
  return jsonb_build_object('ok', true, 'isi', j.isi, 'unggahan', coalesce((
    select jsonb_agg(jsonb_build_object('id', id, 'kunci', pertanyaan_kunci, 'nama_file', nama_file))
      from public.form_unggahan where jawaban_id = j.id), '[]'));
end;
$$;

-- UBAH jawaban (mode "sekali, bisa diedit"), selama form belum ditutup / lewat jam (kuota penuh tetap boleh edit)
create or replace function public.ubah_jawaban(p_form_id bigint, p_nim text, p_token text, p_isi jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_nim  text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  f      public.form%rowtype;
  j      public.form_jawaban%rowtype;
  v_cek  jsonb;
begin
  select * into f from public.form where id = p_form_id;
  if not found then raise exception 'Form tidak ditemukan.'; end if;
  if f.mode <> 'sekali' then raise exception 'Form ini tidak mengizinkan edit jawaban.'; end if;
  if public.status_form(f) not in ('buka', 'penuh') then raise exception 'Form sudah ditutup, jawaban tidak bisa diubah lagi.'; end if;
  select * into j from public.form_jawaban where form_id = f.id and nim = v_nim and token_edit = md5(coalesce(p_token, '')) for update;
  if not found then raise exception 'Jawaban tidak ditemukan di perangkat ini.'; end if;

  v_cek := public.periksa_isi_form(f.id, p_isi, v_nim, j.id);
  update public.form_jawaban set isi = v_cek -> 'isi', diubah = now() where id = j.id;
  -- File lama yang tidak dipakai lagi dilepas (nanti dibersihkan pengurus), file baru ditautkan
  update public.form_unggahan set jawaban_id = null
   where jawaban_id = j.id and id not in (select value::bigint from jsonb_array_elements_text(v_cek -> 'unggahan'));
  update public.form_unggahan set jawaban_id = j.id
   where id in (select value::bigint from jsonb_array_elements_text(v_cek -> 'unggahan'));
  return jsonb_build_object('ok', true, 'id', j.id);
end;
$$;

-- "Bukan saya?": lapor ke admin kalau nama yang muncul bukan dirinya. Maks 3 laporan / hari / perangkat.
create or replace function public.lapor_bukan_saya(p_form_id bigint, p_nim text, p_perangkat text, p_pesan text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_nim  text := regexp_replace(coalesce(p_nim, ''), '[^0-9]', '', 'g');
  v_kode text := left(coalesce(nullif(p_perangkat, ''), 'tanpa-kode'), 64);
  f      public.form%rowtype;
begin
  select * into f from public.form where id = p_form_id;
  if not found then raise exception 'Form tidak ditemukan.'; end if;
  if v_nim !~ '^[0-9]{8}$' then raise exception 'NIM harus 8 angka.'; end if;
  if length(coalesce(p_pesan, '')) > 500 then raise exception 'Pesan terlalu panjang (maks 500 huruf).'; end if;
  if (select count(*) from public.form_laporan where perangkat = v_kode and dibuat > now() - interval '1 day') >= 3
     or (select count(*) from public.form_laporan where dibuat > now() - interval '1 hour') >= 30 then
    raise exception 'Laporan sudah terkirim. Tunggu admin menghubungimu.';
  end if;
  insert into public.form_laporan (form_id, nim, pesan, perangkat) values (f.id, v_nim, coalesce(p_pesan, ''), v_kode);
  perform public.kirim_notifikasi_admin(
    'Laporan "Bukan saya?" di form "' || f.judul || '": NIM ' || v_nim || ' menampilkan nama orang lain. '
      || coalesce(nullif(trim(p_pesan), ''), '(tanpa pesan)'), '#form');
  return jsonb_build_object('ok', true);
end;
$$;

-- Hak menjalankan: semua fungsi pengisi boleh dipanggil guest
revoke execute on function public.info_form(bigint) from public;
revoke execute on function public.cek_nim_form(bigint, text, text) from public;
revoke execute on function public.izin_unggah_form(bigint, text, text, text, text, bigint, text) from public;
revoke execute on function public.kirim_jawaban(bigint, text, text, jsonb) from public;
revoke execute on function public.ambil_jawaban_saya(bigint, text, text) from public;
revoke execute on function public.ubah_jawaban(bigint, text, text, jsonb) from public;
revoke execute on function public.lapor_bukan_saya(bigint, text, text, text) from public;
grant execute on function public.info_form(bigint) to anon, authenticated;
grant execute on function public.cek_nim_form(bigint, text, text) to anon, authenticated;
grant execute on function public.izin_unggah_form(bigint, text, text, text, text, bigint, text) to anon, authenticated;
grant execute on function public.kirim_jawaban(bigint, text, text, jsonb) to anon, authenticated;
grant execute on function public.ambil_jawaban_saya(bigint, text, text) to anon, authenticated;
grant execute on function public.ubah_jawaban(bigint, text, text, jsonb) to anon, authenticated;
grant execute on function public.lapor_bukan_saya(bigint, text, text, text) to anon, authenticated;


-- ---------- 6. LOG & NOTIFIKASI ----------
-- Log: form dibuat/diubah/dihapus, dan jawaban yang dihapus (kiriman guest tidak dicatat satu per satu)
-- Ubahan dicatat hanya kalau pengurus menyimpan (kolom diubah berganti) atau menutup/membuka form,
-- supaya tanda kecil dari kiriman guest (notif_hampir_penuh) tidak membanjiri Log.
drop trigger if exists log_form on public.form;
drop trigger if exists log_form_ubah on public.form;
create trigger log_form after insert or delete on public.form for each row execute function public.catat_log();
create trigger log_form_ubah after update on public.form for each row
  when (new.diubah is distinct from old.diubah or new.ditutup is distinct from old.ditutup)
  execute function public.catat_log();
-- Jawaban yang ikut terhapus karena FORM-nya dihapus tidak dicatat satu per satu (cukup "hapus form")
create or replace function public.catat_log_jawaban()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.form where id = old.form_id) then
    insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
    values (auth.uid(), 'hapus', 'form_jawaban', old.id::text,
            'Jawaban ' || old.nim || ' di form ' || (select judul from public.form where id = old.form_id));
  end if;
  return old;
end;
$$;
drop trigger if exists log_form_jawaban on public.form_jawaban;
create trigger log_form_jawaban after delete on public.form_jawaban for each row execute function public.catat_log_jawaban();

-- Form ditutup manual -> beri tahu pembuatnya (kalau yang menutup orang lain)
create or replace function public.notif_form_ditutup()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.ditutup and not old.ditutup then
    perform public.kirim_notifikasi(new.dibuat_oleh, 'Form "' || new.judul || '" ditutup.', '#form');
  end if;
  return new;
end;
$$;
drop trigger if exists notif_form_ditutup on public.form;
create trigger notif_form_ditutup after update on public.form for each row execute function public.notif_form_ditutup();

commit;
