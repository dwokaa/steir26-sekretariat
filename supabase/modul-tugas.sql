-- ============================================================
-- modul-tugas.sql — Modul Tugas ("QUEST BOARD")
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, setelah schema.sql & policies.sql.
--
-- Tugas memakai tabel "tenggat" yang sudah ada (Quest Log di beranda),
-- jadi tugas yang ditandai "tampil di beranda" otomatis muncul di Quest Log.
--
-- Isi:
--   1. Kolom baru di tenggat: status (belum/proses/selesai), deskripsi, publik
--   2. Penyelaras status <-> kolom lama "selesai"
--   3. Aturan baca baru: guest hanya melihat tugas publik
--   4. Tabel checklist (langkah per tugas) & template_checklist (alur birokrasi)
--   5. Log & template awal
-- ============================================================


-- ---------- 1. KOLOM BARU ----------
alter table public.tenggat
  add column status    text not null default 'belum' check (status in ('belum', 'proses', 'selesai')),
  add column deskripsi text,
  add column publik    boolean not null default true,   -- true = tampil di beranda untuk guest
  add column diubah    timestamptz not null default now();

update public.tenggat set status = 'selesai' where selesai;


-- ---------- 2. PENYELARAS STATUS ----------
-- Beranda masih memakai kolom "selesai" (centang Quest Log), modul Tugas memakai "status".
-- Trigger ini menjaga keduanya selalu cocok.
create or replace function public.selaraskan_status_tenggat()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.selesai and new.status = 'belum' then new.status := 'selesai'; end if;
  elsif new.status is distinct from old.status then
    null;                                            -- status diubah: kolom selesai mengikuti (di bawah)
  elsif new.selesai is distinct from old.selesai then
    new.status := case when new.selesai then 'selesai' else 'belum' end;  -- centang dari beranda
  end if;
  new.selesai := (new.status = 'selesai');
  new.diubah := now();
  return new;
end;
$$;

create trigger tenggat_selaras before insert or update on public.tenggat
  for each row execute function public.selaraskan_status_tenggat();


-- ---------- 3. ATURAN BACA BARU ----------
-- Sebelumnya semua orang membaca semua tenggat. Sekarang guest hanya membaca yang publik;
-- pengurus membaca semuanya (termasuk tugas internal).
-- (Dua policy terpisah karena fungsi is_pengurus tidak boleh dipanggil oleh guest.)
drop policy if exists "semua boleh baca" on public.tenggat;
create policy "guest baca tugas publik" on public.tenggat for select to anon using (publik);
create policy "login baca tugas"        on public.tenggat for select to authenticated using (publik or public.is_pengurus());


-- ---------- 4. CHECKLIST ----------
create table public.checklist (
  id         bigint generated always as identity primary key,
  tenggat_id bigint not null references public.tenggat (id) on delete cascade,
  teks       text not null,
  selesai    boolean not null default false,
  urut       int not null default 0
);
create index checklist_tenggat on public.checklist (tenggat_id);

create table public.template_checklist (
  id      bigint generated always as identity primary key,
  nama    text not null,
  langkah jsonb not null default '[]',   -- daftar teks langkah, contoh: ["Cek jadwal", "Buat surat"]
  urut    int not null default 0
);

alter table public.checklist          enable row level security;
alter table public.template_checklist enable row level security;

-- Checklist ikut aturan tugasnya: pengurus saja (guest tidak melihat langkah internal)
do $$
declare
  t text;
begin
  foreach t in array array['checklist', 'template_checklist'] loop
    execute format('create policy "pengurus baca" on public.%I for select to authenticated using (public.is_pengurus())', t);
    execute format('create policy "pengurus tambah" on public.%I for insert to authenticated with check (public.is_pengurus())', t);
    execute format('create policy "pengurus ubah" on public.%I for update to authenticated using (public.is_pengurus()) with check (public.is_pengurus())', t);
    execute format('create policy "pengurus hapus" on public.%I for delete to authenticated using (public.is_pengurus())', t);
  end loop;
end;
$$;


-- ---------- 5. LOG & TEMPLATE AWAL ----------
-- Checklist tidak dicatat per centang (supaya log tidak banjir); perubahan template dicatat.
create trigger log_template_checklist after insert or update or delete on public.template_checklist
  for each row execute function public.catat_log();

-- Alur umum; sesuaikan dengan alur asli kampus lewat tab TEMPLATE di modul Tugas.
insert into public.template_checklist (nama, langkah, urut) values
('Peminjaman Ruang', '[
  "Cek ketersediaan ruang dan tanggal",
  "Buat surat peminjaman (modul Surat, template Peminjaman Ruang)",
  "Minta tanda tangan Ketua Angkatan",
  "Ajukan surat ke pengelola ruang / Sarana Prasarana",
  "Konfirmasi peminjaman disetujui",
  "Bagikan info ruang ke panitia",
  "Kembalikan ruang dalam keadaan bersih"
]', 1),
('Izin Kegiatan', '[
  "Susun rundown dan daftar panitia",
  "Buat surat izin kegiatan (modul Surat)",
  "Minta tanda tangan Ketua Angkatan",
  "Ajukan ke Kemahasiswaan / pihak berwenang",
  "Simpan surat izin yang sudah disetujui ke Arsip"
]', 2),
('Proposal Dana / Sponsor', '[
  "Susun RAB",
  "Tulis proposal",
  "Buat surat permohonan dana (modul Surat)",
  "Kirim ke calon sponsor / pemberi dana",
  "Tindak lanjuti (follow up) setelah 1 minggu",
  "Catat dana masuk dan buat LPJ"
]', 3),
('Rapat Angkatan', '[
  "Tentukan agenda dan waktu",
  "Pesan tempat / buat link rapat",
  "Umumkan ke massa (Pengumuman di beranda)",
  "Siapkan sesi absensi (modul Absensi)",
  "Tulis notulen",
  "Bagikan notulen dan action item"
]', 4);
