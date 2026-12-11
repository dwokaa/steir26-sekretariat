-- ============================================================
-- schema.sql — Tabel, fungsi, dan trigger awal (fase website)
-- ------------------------------------------------------------
-- Cara pakai: buka Supabase > SQL Editor > New query,
-- tempel SELURUH isi file ini, klik Run. Setelah itu jalankan policies.sql.
-- Aman dijalankan ulang? TIDAK untuk tabel yang sudah berisi data
-- (create table akan gagal kalau tabel sudah ada). Jalankan sekali saja.
--
-- Sesuai BRIEF bagian 7 "Tabel awal". Tabel modul (surat, anggota, dst.)
-- dibuat nanti per modul di Fase D.
-- ============================================================


-- ---------- 1. PROFIL PENGGUNA ----------
-- Satu baris per akun. id sama dengan id di auth.users (sistem login Supabase).
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9_.]{3,30}$'), -- huruf kecil, angka, _ dan .
  display_name text not null,
  jabatan      text,
  avatar       text not null default 'ganesha' check (avatar in ('ganesha', 'ep', 'et', 'el', 'eb')),
  role         text not null default 'menunggu' check (role in ('admin', 'pengurus', 'menunggu')),
  dibuat       timestamptz not null default now()
);


-- ---------- 2. TABEL BERANDA ----------

-- Party Stats (kartu ringkasan). target boleh kosong (bar tidak muncul).
create table public.kartu (
  id      bigint generated always as identity primary key,
  label   text not null,
  nilai   numeric not null default 0,
  satuan  text,
  target  numeric,
  ket     text,
  warna   text not null default 'biru' check (warna in ('merah', 'biru', 'kuning', 'emas', 'hijau')),
  urut    int not null default 0
);

-- Quest Log (tenggat). prioritas 1–3 = jumlah petir.
create table public.tenggat (
  id         bigint generated always as identity primary key,
  judul      text not null,
  tanggal    date not null,
  kategori   text,
  pic        text,
  prioritas  smallint not null default 1 check (prioritas between 1 and 3),
  selesai    boolean not null default false,
  dibuat     timestamptz not null default now()
);

-- Event Schedule (agenda)
create table public.agenda (
  id       bigint generated always as identity primary key,
  nama     text not null,
  tanggal  date not null,
  mulai    time,
  selesai  time,
  lokasi   text,
  jenis    text
);

-- Pengumuman: tampil kalau hari ini di antara mulai_tampil dan selesai_tampil
create table public.pengumuman (
  id              bigint generated always as identity primary key,
  judul           text not null,
  isi             text not null,
  mulai_tampil    date not null default current_date,
  selesai_tampil  date not null default (current_date + 7),
  check (selesai_tampil >= mulai_tampil)
);


-- ---------- 3. NOTIFIKASI & LOG ----------

-- Notifikasi lonceng untuk satu pengguna
create table public.notifikasi (
  id          bigint generated always as identity primary key,
  untuk_user  uuid not null references public.profiles (id) on delete cascade,
  pesan       text not null,
  tautan      text,
  dibaca      boolean not null default false,
  dibuat      timestamptz not null default now()
);

-- Log aktivitas: diisi OTOMATIS oleh trigger (bagian 6), bukan oleh website
create table public.log (
  id         bigint generated always as identity primary key,
  waktu      timestamptz not null default now(),
  user_id    uuid references public.profiles (id) on delete set null,
  aksi       text not null,          -- tambah / ubah / hapus / selesai
  tabel      text not null,
  objek_id   text,
  ringkasan  text
);

-- Indeks kecil supaya pencarian umum tetap cepat
create index on public.tenggat (tanggal);
create index on public.agenda (tanggal);
create index on public.notifikasi (untuk_user, dibaca);
create index on public.log (waktu desc);


-- ---------- 4. FUNGSI PEMBANTU PERAN ----------
-- "security definer" = fungsi berjalan dengan hak pemilik tabel, supaya bisa
-- membaca profiles tanpa terhalang aturan RLS (menghindari putaran tak berujung).

-- Peran pengguna yang sedang login (null kalau guest)
create or replace function public.peran_saya()
returns text
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- true kalau pengguna adalah pengurus ATAU admin
create or replace function public.is_pengurus()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.peran_saya() in ('admin', 'pengurus'), false);
$$;

-- true kalau pengguna adalah admin
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.peran_saya() = 'admin', false);
$$;


-- ---------- 5. PROFIL OTOMATIS SAAT REGISTER ----------
-- Saat seseorang register (email semu username@steir26.local), buat barisnya
-- di profiles dengan role "menunggu" sampai disetujui admin.
create or replace function public.buat_profil_baru()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  uname text := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
begin
  insert into public.profiles (id, username, display_name, avatar)
  values (
    new.id,
    uname,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), uname),
    coalesce(nullif(new.raw_user_meta_data ->> 'avatar', ''), 'ganesha')
  );
  return new;
end;
$$;

create trigger saat_register
  after insert on auth.users
  for each row execute function public.buat_profil_baru();

-- Penjaga: hanya admin yang boleh mengubah role atau username.
-- (auth.uid() kosong = perintah dari SQL Editor / service_role, itu dipercaya.)
create or replace function public.jaga_profil()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Hanya admin yang boleh mengubah role.';
    end if;
    if new.username is distinct from old.username then
      raise exception 'Username tidak bisa diubah sendiri. Hubungi admin.';
    end if;
  end if;
  return new;
end;
$$;

create trigger jaga_profil
  before update on public.profiles
  for each row execute function public.jaga_profil();


-- ---------- 6. LOG OTOMATIS ----------
-- Dipasang di tabel yang diubah pengurus. Mencatat siapa, kapan, apa, tabel, id.
create or replace function public.catat_log()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  baris jsonb;
  aksi  text;
begin
  -- Ambil isi baris (yang baru, atau yang lama kalau dihapus)
  if tg_op = 'DELETE' then baris := to_jsonb(old); else baris := to_jsonb(new); end if;

  -- Terjemahkan jenis perubahan
  aksi := case tg_op when 'INSERT' then 'tambah' when 'UPDATE' then 'ubah' else 'hapus' end;
  -- Kasus khusus: tenggat ditandai selesai
  if tg_op = 'UPDATE' and (to_jsonb(new) ->> 'selesai') = 'true' and (to_jsonb(old) ->> 'selesai') = 'false' then
    aksi := 'selesai';
  end if;

  insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
  values (
    auth.uid(),
    aksi,
    tg_table_name,
    baris ->> 'id',
    -- Ringkasan: pakai kolom judul/nama/label yang ada di tabel itu
    coalesce(baris ->> 'judul', baris ->> 'nama', baris ->> 'label', baris ->> 'username', '')
  );

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

create trigger log_kartu      after insert or update or delete on public.kartu      for each row execute function public.catat_log();
create trigger log_tenggat    after insert or update or delete on public.tenggat    for each row execute function public.catat_log();
create trigger log_agenda     after insert or update or delete on public.agenda     for each row execute function public.catat_log();
create trigger log_pengumuman after insert or update or delete on public.pengumuman for each row execute function public.catat_log();
create trigger log_profiles   after update or delete on public.profiles             for each row execute function public.catat_log();
