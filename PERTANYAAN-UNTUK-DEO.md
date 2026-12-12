# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 12 Des 2026

**Selesai sejak rekap terakhir** (bisa dicoba di website)
- Menu **Admin** (hanya untuk admin): setujui pendaftar, ubah peran/jabatan, reset password.
- Menu **Log**: siapa mengubah apa dan kapan, dengan filter + cari.
- Menu **Anggota** (Party Roster): daftar + statistik, impor Excel/CSV, cek belum isi, ekspor. Aktif setelah PR 1 di bawah.
- Halaman **#isi-data** untuk massa tanpa login (form data diri, NIM ganda ditolak).
- Catatan internal (CLAUDE.md, rekap ini, SQL) tidak lagi ikut tayang di website.

**PR untuk Deo (urut)**
1. **Pasang modul Anggota (±1 menit):** Supabase → SQL Editor → New query → tempel **seluruh** isi `supabase/modul-anggota.sql` → **Run** → harus "Success. No rows returned".
   Sudah diuji Claude di Postgres lokal: tanpa error, aturan akses benar.
2. **Impor data massa (±3 menit):** website → **Anggota** → tab **IMPOR** → pilih `DATA MASSA STEI-R 2026 - Form Responses 1.csv` dari laptop → cek pencocokan kolom → **IMPOR SEKARANG**.
   File hanya dibaca browser-mu lalu dikirim ke Supabase; tidak masuk GitHub. Di file itu ada 1 NIM 9 angka (akan dilewati, perbaiki manual lewat + TAMBAH) dan 1 NIM ganda.
3. **(Opsional)** Bagikan **https://steir26-sekretariat.vercel.app/#isi-data** ke massa yang belum mengisi data.
4. **Tes RESET PW:** tunggu sampai ada akun kedua (misalnya admin kedua mendaftar), lalu coba reset password akun itu dari menu Admin.
5. **Jawab pertanyaan** di bawah kapan saja. Yang paling penting: **S1** (nomor surat terakhir di arsip) dan siapa **admin kedua**.

**Catatan**
- ✅ Sudah selesai: Vercel live, akun admin `dwdeo.oka`, modul-surat.sql terpasang (5 template, bucket ttd, 37 policy).
- Password database Supabase tidak dipakai website. Bisa di-reset kapan saja di Project Settings → Database.
- `steir26-assets.zip` tetap disimpan sebagai cadangan (tidak ikut ke GitHub).

**Pertanyaan umum**
- **U1. Admin kedua:** siapa? Sebaiknya ada, supaya ada yang bisa mereset password admin lain.

---

## ❓ Pertanyaan modul Anggota

Sementara Claude memakai saran ⭐.

**A1. Siapa yang boleh menghapus anggota**
- A. Admin saja ⭐ (sekarang begini)  B. Semua pengurus

**A2. Data apa yang dianggap sensitif (hanya admin)**
Sekarang: kontak darurat, agama, golongan darah, penyakit bawaan, alergi/pantangan.
- A. Sudah pas ⭐  B. Tambah tanggal lahir / alamat Jatinangor  C. Agama dipindah ke data umum

**A3. Form isi data mandiri (#isi-data)**
Massa tanpa login bisa menambah datanya sendiri; NIM ganda ditolak, isian ditandai "BARU" sampai dicek pengurus. Rem anti-spam: maksimal 30 isian / 10 menit.
- A. Biarkan terbuka ⭐  B. Matikan, cukup impor dari Google Form

**A4. NIM**
Sekarang wajib tepat 8 angka (325 dari 326 data massa sudah begitu).
- A. Tetap 8 angka ⭐  B. Longgarkan

**A5. Foto dari Google Form**
Kolom foto disimpan sebagai tautan Drive saja (tidak diunggah ulang).
- A. Cukup tautan ⭐  B. Tampilkan foto di daftar (butuh izin akses Drive per file)

---

## ❓ Pertanyaan modul Surat

Sementara Claude memakai saran ⭐. Cukup jawab nomor + huruf, misalnya "S1 024, S3B".

**S1. Nomor surat pertama di website**
Di arsip ada nomor sampai 023/STEI-R/X/2026 (dan 023 terpakai dua kali). Nomor berjalan terus untuk seluruh angkatan.
- A. Lanjut dari arsip ⭐: sebutkan nomor **terakhir** yang sudah terpakai. Claude akan memberi SQL satu baris supaya nomor berikutnya otomatis +1.
- B. Mulai lagi dari 001 (sekarang begini)

**S2. Bulan & tahun di nomor (…/XII/2026) diambil dari**
- A. Tanggal surat ⭐ (sekarang begini)  B. Hari ketika tombol AMBIL NOMOR ditekan

**S3. Mail merge ke banyak penerima**
- A. Satu nomor untuk semua penerima ⭐ (sekarang begini, cocok untuk undangan massal)  B. Satu nomor per penerima

**S4. Siapa yang boleh menyetujui surat** (kalau "perlu persetujuan" dicentang)
- A. Admin ⭐ (sekarang begini)  B. Pengurus mana pun selain pembuatnya  C. Jabatan tertentu: ____

**S5. Kop surat**
- A. Logo STEI-R 26 versi Siang + "INSTITUT TEKNOLOGI BANDUNG" + alamat ITB Jatinangor ⭐ (sekarang begini)
- B. Pakai logo ITB juga (taruh file logonya di `referensi/`)
- Alamat di kop: *Jl. Let. Jen. Purn. Dr. (HC) Mashudi No. 1, Jatinangor, Sumedang 45363*. Benar? Kalau di arsip berbeda, kirim yang benar.

**S6. Format Word**
Sekarang tombol UNDUH WORD menghasilkan `.doc`, yang terbuka di Word dan Google Docs.
Kekurangannya: gambar tanda tangan di file Word diambil dari internet lewat tautan yang hanya berlaku 1 jam.
- A. Cukup begini dulu ⭐  B. Buat `.docx` asli (gambar menempel di file, butuh library tambahan dari CDN)

**S7. Template lain dari arsip**
Ada 5 template: Peminjaman Ruang, Undangan, Permohonan Dana/Sponsor, Izin Kegiatan, Surat Bebas.
Kalau di arsip ada jenis lain (surat tugas, peminjaman alat, keterangan aktif, dll.), taruh 1 contoh per jenis di `referensi/` **setelah nomor HP & NIM dihapus**, atau tambahkan sendiri di tab TEMPLATE.

**S8. Surat yang sudah disetujui lalu diubah isinya**
- A. Persetujuan tetap berlaku ⭐ (sekarang begini)  B. Persetujuan batal otomatis dan perlu disetujui ulang
