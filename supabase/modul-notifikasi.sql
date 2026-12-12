-- ============================================================
-- modul-notifikasi.sql — Notifikasi lonceng OTOMATIS
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH modul-surat.sql,
-- modul-absensi.sql, dan modul-tugas.sql (semuanya sudah terpasang).
--
-- Tabel "notifikasi" sudah ada sejak schema.sql. File ini hanya menambah
-- trigger yang mengisinya otomatis saat:
--   1. Ada akun baru mendaftar           → semua admin
--   2. Akun disetujui admin              → pemilik akun
--   3. Seseorang dijadikan PIC tugas     → orang itu (nama/username cocok dengan kolom PIC)
--   4. Surat butuh persetujuan           → semua admin
--   5. Surat disetujui                   → pembuat surat
--   6. Peserta mengajukan izin absensi   → pembuat sesi absensi
-- Pelaku sendiri tidak diberi notifikasi (tidak perlu memberi tahu diri sendiri).
-- Notifikasi lebih dari 60 hari dihapus otomatis supaya tabel tidak membengkak.
-- ============================================================


-- ---------- 1. PEMBANTU ----------

-- Kirim satu notifikasi. Internal: hanya dipanggil trigger di bawah.
create or replace function public.kirim_notifikasi(p_untuk uuid, p_pesan text, p_tautan text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_untuk is null or p_untuk is not distinct from auth.uid() then
    return;                                          -- tidak ada penerima / pelaku sendiri
  end if;
  insert into public.notifikasi (untuk_user, pesan, tautan) values (p_untuk, left(p_pesan, 300), p_tautan);
  -- Bersih-bersih notifikasi lama milik penerima ini
  delete from public.notifikasi where untuk_user = p_untuk and dibuat < now() - interval '60 days';
end;
$$;

-- Kirim ke semua admin
create or replace function public.kirim_notifikasi_admin(p_pesan text, p_tautan text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  a record;
begin
  for a in select id from public.profiles where role = 'admin' loop
    perform public.kirim_notifikasi(a.id, p_pesan, p_tautan);
  end loop;
end;
$$;

-- Fungsi pembantu tidak boleh dipanggil langsung dari website (supaya tidak bisa dipakai spam)
revoke execute on function public.kirim_notifikasi(uuid, text, text)  from public, anon, authenticated;
revoke execute on function public.kirim_notifikasi_admin(text, text) from public, anon, authenticated;


-- ---------- 2. AKUN: daftar baru & disetujui ----------

create or replace function public.notif_profil()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.role = 'menunggu' then
    perform public.kirim_notifikasi_admin(
      format('Akun baru menunggu persetujuan: %s (@%s)', new.display_name, new.username), '#admin');
  elsif tg_op = 'UPDATE' and old.role = 'menunggu' and new.role in ('pengurus', 'admin') then
    perform public.kirim_notifikasi(new.id, 'Akunmu sudah disetujui Party Leader. Selamat bergabung!', '#beranda');
  end if;
  return new;
end;
$$;

drop trigger if exists notif_profil on public.profiles;
create trigger notif_profil after insert or update of role on public.profiles
  for each row execute function public.notif_profil();


-- ---------- 3. TUGAS: dijadikan PIC ----------
-- Kolom PIC berisi teks bebas. Penerima = akun yang display_name atau username-nya sama (huruf besar/kecil diabaikan).

create or replace function public.notif_pic_tugas()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  p record;
begin
  if coalesce(trim(new.pic), '') = '' or new.selesai then
    return new;
  end if;
  if tg_op = 'UPDATE' and lower(trim(new.pic)) is not distinct from lower(trim(coalesce(old.pic, ''))) then
    return new;                                      -- PIC tidak berubah
  end if;
  for p in
    select id from public.profiles
    where role <> 'menunggu'
      and (lower(display_name) = lower(trim(new.pic)) or lower(username) = lower(trim(new.pic)))
  loop
    perform public.kirim_notifikasi(p.id,
      format('Kamu jadi PIC tugas: %s (tenggat %s)', new.judul, to_char(new.tanggal, 'DD-MM-YYYY')), '#tugas');
  end loop;
  return new;
end;
$$;

drop trigger if exists notif_pic_tugas on public.tenggat;
create trigger notif_pic_tugas after insert or update of pic on public.tenggat
  for each row execute function public.notif_pic_tugas();


-- ---------- 4 & 5. SURAT: butuh persetujuan & disetujui ----------

create or replace function public.notif_surat()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Surat baru (atau diubah) jadi butuh persetujuan
  if new.perlu_persetujuan and new.disetujui_oleh is null
     and (tg_op = 'INSERT' or not old.perlu_persetujuan) then
    perform public.kirim_notifikasi_admin(format('Surat perlu persetujuan: %s', new.perihal), '#surat');
  end if;
  -- Surat baru saja disetujui
  if tg_op = 'UPDATE' and old.disetujui_oleh is null and new.disetujui_oleh is not null then
    perform public.kirim_notifikasi(new.dibuat_oleh,
      format('Suratmu disetujui: %s%s', new.perihal, coalesce(' (' || new.nomor || ')', '')), '#surat');
  end if;
  return new;
end;
$$;

drop trigger if exists notif_surat on public.surat;
create trigger notif_surat after insert or update of perlu_persetujuan, disetujui_oleh on public.surat
  for each row execute function public.notif_surat();


-- ---------- 6. ABSENSI: izin baru dari peserta ----------
-- Pesan berisi nama (kalau ada di data anggota), bukan nomor HP. Hanya pembuat sesi yang menerima.

create or replace function public.notif_izin()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  s record;
  nama text;
begin
  if new.status <> 'izin' or new.lewat <> 'izin' then
    return new;
  end if;
  select judul, dibuat_oleh into s from public.sesi_absen where id = new.sesi_id;
  select a.nama into nama from public.anggota a where a.nim = new.nim;
  perform public.kirim_notifikasi(s.dibuat_oleh,
    format('Izin baru di "%s": %s — %s', s.judul, coalesce(nama, new.nim), coalesce(new.alasan, '-')), '#absensi');
  return new;
end;
$$;

drop trigger if exists notif_izin on public.kehadiran;
create trigger notif_izin after insert on public.kehadiran
  for each row execute function public.notif_izin();
