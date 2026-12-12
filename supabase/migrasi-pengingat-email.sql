-- ============================================================
-- migrasi-pengingat-email.sql — Pengingat tenggat lewat email (jawaban Deo T3, 12 Des 2026)
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH modul-tugas.sql. Aman dijalankan ulang.
--
-- Cara kerja:
--   1. Pengurus mengisi email ASLI-nya (opsional) di dialog PROFIL website.
--      (Akun login memakai email semu @steir26.local, jadi email asli disimpan terpisah.)
--   2. Setiap pagi GitHub Actions (.github/workflows/pengingat-email.yml) memanggil
--      Edge Function "pengingat-email".
--   3. Edge Function membaca antrian_pengingat() lalu mengirim email lewat Resend:
--      H-3, H-1, dan hari-H untuk tugas yang belum selesai, ke PIC-nya.
--   4. Setiap email yang terkirim dicatat, jadi tidak pernah terkirim dua kali.
-- ============================================================


-- ---------- 1. EMAIL ASLI (hanya pemiliknya yang bisa membaca & mengubah) ----------
create table if not exists public.email_pengingat (
  user_id  uuid primary key references public.profiles (id) on delete cascade default auth.uid(),
  email    text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  aktif    boolean not null default true,
  diubah   timestamptz not null default now()
);
alter table public.email_pengingat enable row level security;

drop policy if exists "email: baca milik sendiri"  on public.email_pengingat;
drop policy if exists "email: tambah milik sendiri" on public.email_pengingat;
drop policy if exists "email: ubah milik sendiri"  on public.email_pengingat;
drop policy if exists "email: hapus milik sendiri" on public.email_pengingat;
create policy "email: baca milik sendiri"   on public.email_pengingat for select to authenticated using (user_id = auth.uid());
create policy "email: tambah milik sendiri" on public.email_pengingat for insert to authenticated with check (user_id = auth.uid() and public.is_pengurus());
create policy "email: ubah milik sendiri"   on public.email_pengingat for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "email: hapus milik sendiri"  on public.email_pengingat for delete to authenticated using (user_id = auth.uid());
revoke all on public.email_pengingat from anon;


-- ---------- 2. CATATAN EMAIL TERKIRIM (anti dobel) ----------
create table if not exists public.pengingat_terkirim (
  tenggat_id  bigint not null references public.tenggat (id) on delete cascade,
  user_id     uuid   not null references public.profiles (id) on delete cascade,
  jenis       text   not null check (jenis in ('H-3', 'H-1', 'H-0')),
  dikirim     timestamptz not null default now(),
  primary key (tenggat_id, user_id, jenis)
);
alter table public.pengingat_terkirim enable row level security;   -- tanpa policy = hanya service_role
revoke all on public.pengingat_terkirim from anon, authenticated;


-- ---------- 3. ANTRIAN: siapa yang perlu diingatkan hari ini ----------
-- PIC dicocokkan dengan nama tampilan atau username (sama seperti notifikasi lonceng).
-- Hanya bisa dipanggil Edge Function (service_role), tidak dari website.
create or replace function public.antrian_pengingat()
returns table (tenggat_id bigint, user_id uuid, email text, nama text, judul text, tanggal date, jenis text)
language sql stable security definer set search_path = ''
as $$
  with hari_ini as (select (now() at time zone 'Asia/Jakarta')::date as d)
  select t.id, p.id, e.email, p.display_name, t.judul, t.tanggal,
         case t.tanggal - h.d when 3 then 'H-3' when 1 then 'H-1' else 'H-0' end
  from public.tenggat t
  cross join hari_ini h
  join public.profiles p
    on p.role <> 'menunggu'
   and (lower(p.display_name) = lower(trim(t.pic)) or lower(p.username) = lower(trim(t.pic)))
  join public.email_pengingat e on e.user_id = p.id and e.aktif
  where not t.selesai
    and t.tanggal - h.d in (0, 1, 3)
    and not exists (
      select 1 from public.pengingat_terkirim k
      where k.tenggat_id = t.id and k.user_id = p.id
        and k.jenis = case t.tanggal - h.d when 3 then 'H-3' when 1 then 'H-1' else 'H-0' end
    );
$$;
revoke execute on function public.antrian_pengingat() from public, anon, authenticated;
-- Edge Function memakai peran service_role (ada di Supabase; dilewati kalau tidak ada)
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.antrian_pengingat() to service_role;
  end if;
end $$;
