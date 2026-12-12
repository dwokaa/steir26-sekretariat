-- ============================================================
-- modul-surat.sql — Tabel, aturan akses, dan fungsi modul Surat
-- ------------------------------------------------------------
-- Cara pakai: Supabase > SQL Editor > New query > tempel SELURUH isi file > Run.
-- Jalankan SEKALI, setelah schema.sql dan policies.sql.
--
-- Isi:
--   1. template_surat   template dari arsip (peminjaman ruang, undangan, dst.)
--   2. surat            surat keluar & masuk (buku agenda)
--   3. nomor_surat      buku besar nomor yang sudah diberikan (anti-bentrok)
--   4. tanda_tangan     tanda tangan scan (hanya dengan izin pemiliknya)
--   5. Fungsi beri_nomor_surat() dan setujui_surat()
--   6. Penjaga: nomor & persetujuan tidak bisa diubah sembarangan
--   7. Aturan akses (RLS) + storage bucket "ttd"
--   8. Log otomatis
--   9. Template awal
-- Semua data modul ini HANYA untuk pengurus (guest tidak bisa membaca).
-- ============================================================


-- ---------- 1. TEMPLATE SURAT ----------
create table public.template_surat (
  id             bigint generated always as identity primary key,
  nama           text not null,              -- nama template, misal "Peminjaman Ruang"
  perihal        text not null default '',   -- isi awal kolom "Hal"
  pembuka        text not null default 'Dengan hormat,',
  isi            text not null default '',   -- paragraf utama; boleh memakai {{acara}}, {{kepada}}, {{kolom_csv}}
  penutup        text not null default '',
  pakai_rincian  boolean not null default true, -- tampilkan blok Hari/Tanggal, Waktu, Tempat, Peserta
  lampiran       text not null default '',
  urut           int not null default 0
);


-- ---------- 2. SURAT (keluar & masuk) ----------
create table public.surat (
  id                  bigint generated always as identity primary key,
  arah                text not null default 'keluar' check (arah in ('keluar', 'masuk')),
  nomor               text,                  -- keluar: diisi fungsi beri_nomor_surat; masuk: nomor dari pengirim
  tanggal             date not null default current_date,
  perihal             text not null,
  kepada              text,                  -- untuk surat keluar
  dari                text,                  -- untuk surat masuk
  template_id         bigint references public.template_surat (id) on delete set null,
  isi                 jsonb not null default '{}'::jsonb, -- seluruh isi surat (kop, paragraf, rincian, ttd, ...)
  keterangan          text,
  perlu_persetujuan   boolean not null default false,
  disetujui_oleh      uuid references public.profiles (id) on delete set null,
  disetujui_pada      timestamptz,
  dibuat_oleh         uuid default auth.uid() references public.profiles (id) on delete set null,
  dibuat              timestamptz not null default now()
);

-- Nomor surat KELUAR tidak boleh dobel (lapisan pengaman kedua)
create unique index surat_nomor_keluar_unik on public.surat (nomor) where arah = 'keluar' and nomor is not null;
create index on public.surat (tanggal desc);


-- ---------- 3. BUKU NOMOR SURAT ----------
-- Setiap nomor yang pernah diberikan dicatat di sini, walaupun suratnya nanti dihapus,
-- supaya nomor tidak pernah dipakai dua kali.
create table public.nomor_surat (
  id           bigint generated always as identity primary key,
  urut         int not null unique,          -- 1, 2, 3, ... berjalan terus untuk seluruh angkatan
  nomor        text not null unique,         -- 001/STEI-R/XII/2026
  surat_id     bigint references public.surat (id) on delete set null,
  dibuat_oleh  uuid references public.profiles (id) on delete set null,
  dibuat       timestamptz not null default now()
);


-- ---------- 4. TANDA TANGAN ----------
-- Gambar disimpan di storage bucket "ttd" (privat). Wajib ada izin pemilik.
create table public.tanda_tangan (
  id            bigint generated always as identity primary key,
  nama          text not null,
  jabatan       text not null default '',
  berkas        text not null,               -- nama berkas di bucket "ttd", misal "3f2a...png"
  izin_pemilik  boolean not null check (izin_pemilik), -- harus true
  dibuat_oleh   uuid default auth.uid() references public.profiles (id) on delete set null,
  dibuat        timestamptz not null default now()
);


-- ---------- 5. FUNGSI ----------

-- Beri nomor ke surat keluar. Aman dari bentrok:
-- tabel nomor_surat dikunci sebentar, jadi dua orang yang menekan tombol
-- bersamaan akan antre dan mendapat nomor berbeda.
-- Format: NNN/STEI-R/<bulan romawi>/<tahun>, bulan & tahun dari tanggal surat.
create or replace function public.beri_nomor_surat(p_surat_id bigint)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_surat   public.surat%rowtype;
  v_urut    int;
  v_nomor   text;
  v_romawi  text[] := array['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
begin
  if not public.is_pengurus() then
    raise exception 'Khusus pengurus.';
  end if;

  select * into v_surat from public.surat where id = p_surat_id for update;
  if not found then raise exception 'Surat tidak ditemukan.'; end if;
  if v_surat.arah <> 'keluar' then raise exception 'Hanya surat keluar yang diberi nomor otomatis.'; end if;
  if v_surat.nomor is not null then return v_surat.nomor; end if;  -- sudah bernomor, kembalikan saja

  lock table public.nomor_surat in exclusive mode;                  -- antre satu per satu
  select coalesce(max(urut), 0) + 1 into v_urut from public.nomor_surat;
  v_nomor := lpad(v_urut::text, 3, '0') || '/STEI-R/'
             || v_romawi[extract(month from v_surat.tanggal)::int] || '/'
             || extract(year from v_surat.tanggal)::int;

  insert into public.nomor_surat (urut, nomor, surat_id, dibuat_oleh)
  values (v_urut, v_nomor, p_surat_id, auth.uid());

  -- Tanda izin untuk penjaga di bagian 6 (hanya berlaku di transaksi ini)
  perform set_config('steir26.boleh_ubah_nomor', 'ya', true);
  update public.surat set nomor = v_nomor where id = p_surat_id;
  perform set_config('steir26.boleh_ubah_nomor', '', true);

  return v_nomor;
end;
$$;

-- Setujui surat (khusus admin)
create or replace function public.setujui_surat(p_surat_id bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh menyetujui surat.';
  end if;
  perform set_config('steir26.boleh_setujui', 'ya', true);
  update public.surat
     set disetujui_oleh = auth.uid(), disetujui_pada = now()
   where id = p_surat_id;
  perform set_config('steir26.boleh_setujui', '', true);
end;
$$;

revoke execute on function public.beri_nomor_surat(bigint) from public, anon;
revoke execute on function public.setujui_surat(bigint)    from public, anon;
grant  execute on function public.beri_nomor_surat(bigint) to authenticated;
grant  execute on function public.setujui_surat(bigint)    to authenticated;


-- ---------- 6. PENJAGA ----------
-- Dari website, nomor surat keluar hanya bisa diisi lewat beri_nomor_surat(),
-- dan persetujuan hanya lewat setujui_surat().
-- (auth.uid() kosong = SQL Editor / service_role, itu dipercaya.)
create or replace function public.jaga_surat()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return new; end if;

  if new.arah = 'keluar'
     and new.nomor is distinct from (case when tg_op = 'UPDATE' then old.nomor else null end)
     and coalesce(current_setting('steir26.boleh_ubah_nomor', true), '') <> 'ya' then
    raise exception 'Nomor surat keluar hanya bisa diberikan lewat tombol AMBIL NOMOR.';
  end if;

  if (new.disetujui_oleh is distinct from (case when tg_op = 'UPDATE' then old.disetujui_oleh else null end)
      or new.disetujui_pada is distinct from (case when tg_op = 'UPDATE' then old.disetujui_pada else null end))
     and coalesce(current_setting('steir26.boleh_setujui', true), '') <> 'ya' then
    raise exception 'Persetujuan surat hanya bisa diberikan admin lewat tombol SETUJUI.';
  end if;

  -- Surat keluar yang sudah bernomor tidak bisa dipindah jadi surat masuk
  if tg_op = 'UPDATE' and old.arah <> new.arah then
    raise exception 'Jenis surat (keluar/masuk) tidak bisa diubah.';
  end if;

  return new;
end;
$$;

create trigger jaga_surat
  before insert or update on public.surat
  for each row execute function public.jaga_surat();


-- ---------- 7. ATURAN AKSES (RLS) ----------
alter table public.template_surat enable row level security;
alter table public.surat          enable row level security;
alter table public.nomor_surat    enable row level security;
alter table public.tanda_tangan   enable row level security;

-- template_surat, surat, tanda_tangan: pengurus baca & tulis. Guest/menunggu: tidak sama sekali.
do $$
declare
  t text;
begin
  foreach t in array array['template_surat', 'surat', 'tanda_tangan'] loop
    execute format('drop policy if exists "pengurus membaca" on public.%I', t);
    execute format('drop policy if exists "pengurus menambah" on public.%I', t);
    execute format('drop policy if exists "pengurus mengubah" on public.%I', t);
    execute format('drop policy if exists "pengurus menghapus" on public.%I', t);

    execute format('create policy "pengurus membaca" on public.%I for select to authenticated using (public.is_pengurus())', t);
    execute format('create policy "pengurus menambah" on public.%I for insert to authenticated with check (public.is_pengurus())', t);
    execute format('create policy "pengurus mengubah" on public.%I for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus())', t);
    execute format('create policy "pengurus menghapus" on public.%I for delete to authenticated using (public.is_pengurus())', t);
  end loop;
end;
$$;

-- nomor_surat: pengurus hanya MEMBACA. Ditulis oleh fungsi beri_nomor_surat saja.
drop policy if exists "pengurus membaca" on public.nomor_surat;
create policy "pengurus membaca" on public.nomor_surat
  for select to authenticated using (public.is_pengurus());

-- Storage bucket privat untuk gambar tanda tangan
insert into storage.buckets (id, name, public)
values ('ttd', 'ttd', false)
on conflict (id) do nothing;

drop policy if exists "pengurus membaca ttd" on storage.objects;
drop policy if exists "pengurus mengunggah ttd" on storage.objects;
drop policy if exists "pengurus menghapus ttd" on storage.objects;

create policy "pengurus membaca ttd" on storage.objects
  for select to authenticated using (bucket_id = 'ttd' and public.is_pengurus());
create policy "pengurus mengunggah ttd" on storage.objects
  for insert to authenticated with check (bucket_id = 'ttd' and public.is_pengurus());
create policy "pengurus menghapus ttd" on storage.objects
  for delete to authenticated using (bucket_id = 'ttd' and public.is_pengurus());


-- ---------- 8. LOG OTOMATIS ----------
-- Perbarui catat_log supaya ringkasan surat memakai nomor + perihal
create or replace function public.catat_log()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  baris jsonb;
  aksi  text;
begin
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
    baris ->> 'id',
    coalesce(
      baris ->> 'judul',
      baris ->> 'label',
      nullif(trim(coalesce(baris ->> 'nomor', '') || ' ' || coalesce(baris ->> 'perihal', '')), ''),
      baris ->> 'nama',
      baris ->> 'username',
      ''
    )
  );

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

create trigger log_surat          after insert or update or delete on public.surat          for each row execute function public.catat_log();
create trigger log_template_surat after insert or update or delete on public.template_surat for each row execute function public.catat_log();
create trigger log_tanda_tangan   after insert or update or delete on public.tanda_tangan   for each row execute function public.catat_log();


-- ---------- 9. TEMPLATE AWAL ----------
-- Disusun dari struktur arsip surat (BRIEF bagian 7). Bisa diubah dari tab TEMPLATE.
insert into public.template_surat (nama, perihal, pembuka, isi, penutup, pakai_rincian, lampiran, urut) values
(
  'Peminjaman Ruang', 'Permohonan Peminjaman Ruang', 'Dengan hormat,',
  'Sehubungan dengan akan dilaksanakannya {{acara}} oleh Angkatan STEI-R 2026, kami bermaksud untuk meminjam ruangan yang akan digunakan pada:',
  'Demikian surat permohonan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.',
  true, '', 1
),
(
  'Undangan', 'Undangan', 'Dengan hormat,',
  'Sehubungan dengan akan dilaksanakannya {{acara}}, kami bermaksud mengundang {{kepada}} untuk hadir pada:',
  'Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.',
  true, '', 2
),
(
  'Permohonan Dana / Sponsor', 'Permohonan Dukungan Dana', 'Dengan hormat,',
  'Dalam rangka mendukung terselenggaranya {{acara}}, kami bermaksud mengajukan permohonan dukungan dana/sponsorship kepada {{kepada}}. Kegiatan tersebut akan dilaksanakan pada:',
  'Besar harapan kami agar permohonan ini dapat dipertimbangkan. Atas perhatian dan dukungan Bapak/Ibu, kami ucapkan terima kasih.',
  true, '1 (satu) berkas proposal kegiatan', 3
),
(
  'Izin Kegiatan', 'Permohonan Izin Kegiatan', 'Dengan hormat,',
  'Sehubungan dengan rencana pelaksanaan {{acara}} oleh Angkatan STEI-R 2026, kami memohon izin untuk menyelenggarakan kegiatan tersebut pada:',
  'Demikian surat permohonan izin ini kami sampaikan. Atas perhatian dan izin yang diberikan, kami ucapkan terima kasih.',
  true, '', 4
),
(
  'Surat Bebas', '', 'Dengan hormat,', '', 'Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.', false, '', 9
);
