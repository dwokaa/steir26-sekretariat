-- ============================================================
-- perbaikan-nomor-uji.sql — KEMBALIKAN NOMOR SURAT KE 024 (permintaan Deo, 17 Des 2026)
-- ------------------------------------------------------------
-- Deo menguji tombol AMBIL NOMOR 3 kali, jadi nomor 024, 025, 026 terpakai untuk surat uji.
-- File ini menghapus 3 nomor uji itu dari buku nomor (nomor_surat) dan mengosongkan nomor
-- di surat ujinya (suratnya TIDAK dihapus, hanya kembali jadi DRAF; hapus sendiri di website kalau mau).
-- Setelah ini, surat berikutnya mendapat nomor 024 lagi.
--
-- PENGAMAN: kalau jumlah nomor setelah 023 BUKAN tepat 3 (misalnya sudah ada surat asli bernomor 027),
-- file ini BERHENTI dengan pesan error dan TIDAK mengubah apa pun.
--
-- Cara pakai (Claude chat / SQL Editor):
--   1. Jalankan dulu SELECT di langkah 1 saja, cek bahwa ketiganya memang surat uji.
--   2. Kalau benar, jalankan seluruh file. Sekali jalan saja (jalan kedua akan berhenti di pengaman).
-- ============================================================

-- ---------- LANGKAH 1: LIHAT DULU (tidak mengubah apa-apa) ----------
select n.urut, n.nomor, n.dibuat, s.id as surat_id, s.perihal, s.kepada
  from public.nomor_surat n
  left join public.surat s on s.id = n.surat_id
 where n.urut >= 24
 order by n.urut;


-- ---------- LANGKAH 2: KEMBALIKAN (satu transaksi) ----------
begin;

do $$
declare
  v_jumlah int;
  v_nomor  text[];
begin
  select count(*), array_agg(nomor order by urut) into v_jumlah, v_nomor
    from public.nomor_surat where urut >= 24;

  if v_jumlah <> 3 then
    raise exception 'Dibatalkan: ada % nomor setelah 023 (bukan 3). Cek dulu hasil langkah 1, tidak ada yang diubah.', v_jumlah;
  end if;

  -- Surat uji: nomornya dikosongkan (kembali DRAF). Dari SQL Editor penjaga nomor mengizinkan.
  update public.surat set nomor = null where arah = 'keluar' and nomor = any (v_nomor);

  -- Hapus 3 nomor uji dari buku nomor
  delete from public.nomor_surat where urut >= 24;

  -- Catat di Log
  insert into public.log (user_id, aksi, tabel, objek_id, ringkasan)
  values (null, 'hapus', 'nomor_surat', null,
          'Nomor uji dikembalikan (' || array_to_string(v_nomor, ', ') || '). Nomor berikutnya 024.');
end $$;

commit;

-- Cek akhir: nomor terakhir harus 23 (→ berikutnya 024)
select max(urut) as urut_terakhir from public.nomor_surat;
