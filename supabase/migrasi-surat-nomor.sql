-- ============================================================
-- migrasi-surat-nomor.sql — Jawaban Deo S1 & S2 (12 Des 2026)
-- ------------------------------------------------------------
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH modul-surat.sql. Aman dijalankan ulang.
--
--   S2: bulan & tahun di nomor diambil dari HARI tombol AMBIL NOMOR ditekan (WIB),
--       bukan dari tanggal yang ditulis di surat.
--   S1: nomor lanjut dari arsip angkatan. Nomor terakhir di arsip = 023 (dikonfirmasi Deo),
--       jadi surat berikutnya mendapat 024.
-- ============================================================


-- ---------- S2. NOMOR MEMAKAI TANGGAL HARI INI (WIB) ----------
create or replace function public.beri_nomor_surat(p_surat_id bigint)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_surat   public.surat%rowtype;
  v_urut    int;
  v_nomor   text;
  v_hari    date := (now() at time zone 'Asia/Jakarta')::date;   -- hari tombol AMBIL NOMOR ditekan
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
             || v_romawi[extract(month from v_hari)::int] || '/'
             || extract(year from v_hari)::int;

  insert into public.nomor_surat (urut, nomor, surat_id, dibuat_oleh)
  values (v_urut, v_nomor, p_surat_id, auth.uid());

  -- Tanda izin untuk penjaga nomor (hanya berlaku di transaksi ini)
  perform set_config('steir26.boleh_ubah_nomor', 'ya', true);
  update public.surat set nomor = v_nomor where id = p_surat_id;
  perform set_config('steir26.boleh_ubah_nomor', '', true);

  return v_nomor;
end;
$$;
revoke execute on function public.beri_nomor_surat(bigint) from public, anon;
grant  execute on function public.beri_nomor_surat(bigint) to authenticated;


-- ---------- S1. LANJUT DARI ARSIP: NOMOR BERIKUTNYA 024 (satu baris) ----------
-- Mencatat "023" sebagai nomor terakhir dari arsip. Tidak berpengaruh kalau sudah ada nomor 023 atau lebih.
insert into public.nomor_surat (urut, nomor) select 23, '023/STEI-R/ARSIP' where not exists (select 1 from public.nomor_surat where urut >= 23);
