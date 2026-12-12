# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 12 Des 2026, iterasi loop 6

**Selesai sejak rekap terakhir** (bisa dicoba di website)
- **Pencarian global** (fitur wajib BRIEF): tombol 🔍 di bar atas, atau tekan **Ctrl+K** / **/**. Satu kotak mencari di tugas, agenda, pengumuman, dan (untuk pengurus) surat, anggota, notulen, arsip. Klik hasil → langsung ke modulnya (surat/anggota/arsip tersaring, notulen & tugas langsung terbuka).
- 🐞 **Bug diperbaiki:** kotak cari di Arsip tidak berfungsi dan malah mengganggu kotak cari Anggota (id elemen dobel). Sekarang aman.
- Bar atas di HP dirapikan supaya ikon baru 🔍 tidak mendorong tombol MASUK ke baris kedua.
- **Notifikasi lonceng (bagian database) siap:** `supabase/modul-notifikasi.sql` otomatis memberi notifikasi untuk akun baru, akun disetujui, jadi PIC tugas, surat perlu/sudah disetujui, dan izin absensi. Tampilan lonceng di website menyusul iterasi berikutnya.

**PR untuk Deo (urut)**
1. **Pasang modul Arsip (±1 menit):** Supabase → SQL Editor → New query → tempel **seluruh** isi `supabase/modul-arsip.sql` → **Run** → harus "Success. No rows returned". Sudah diuji Claude di Postgres lokal. (File ini sekarang sudah ada di GitHub.)
2. **Pasang notifikasi (±1 menit):** sama seperti PR 1, file `supabase/modul-notifikasi.sql` (sudah diuji Claude di Postgres lokal).
3. **Impor data massa (±3 menit)** kalau belum: website → **Anggota** → tab **IMPOR** → pilih `DATA MASSA STEI-R 2026 - Form Responses 1.csv` → **IMPOR SEKARANG**. Absensi & "ambil peserta" butuh data ini.
3. **Coba absensi (±3 menit):** Absensi → + SESI BARU (jam sekarang) → scan QR pakai HP → ketik NIM-mu. Kalau gagal, kirim ss.
4. **Coba arsip (±2 menit, setelah PR 1):** Arsip → + UNGGAH BERKAS → pilih 1 PDF + 1 foto → UNGGAH → lalu UNDUH lagi. Kalau gagal, kirim ss.
5. **(Opsional, hanya kalau N1 = B)** Pasang draf AI otomatis: lihat README bagian "Modul Notulen". Kunci API diketik sendiri di Terminal, **jangan** ditempel ke chat.
6. **Tes RESET PW:** tunggu ada akun kedua, lalu reset password akun itu dari menu Admin.
7. **Jawab pertanyaan** di bawah kapan saja. Paling penting: **V1** (font angka), **N1** (AI berbayar/gratis), **S1** (nomor surat terakhir), **U1** (admin kedua), **R2** (arsip warisan).

**Catatan**
- ✅ Sudah selesai: Vercel live, akun admin `dwdeo.oka`, modul-surat.sql terpasang (5 template, bucket ttd, 37 policy).
- Password database Supabase tidak dipakai website. Bisa di-reset kapan saja di Project Settings → Database.
- `steir26-assets.zip` tetap disimpan sebagai cadangan (tidak ikut ke GitHub).

**Pertanyaan umum**
- **U1. Admin kedua:** siapa? Sebaiknya ada, supaya ada yang bisa mereset password admin lain.
- **V1. Font angka.** Di Pixelify Sans ukuran kecil, angka 2 mirip 8 dan 5 mirip S (tanggal & NIM salah baca). Sekarang angka 0–9 di seluruh website pakai Silkscreen (font pixel lain, lebih jelas tapi lebih lebar).
  - A. Pakai Silkscreen untuk semua angka ⭐ (sekarang begini)  B. Silkscreen hanya untuk angka kecil; angka besar Party Stats tetap Pixelify  C. Kembali ke Pixelify semua

---

## ❓ Pertanyaan modul Arsip

**R1. Kompres PDF.** Kompres PDF di browser tidak bisa dibuat dengan andal tanpa pustaka besar. Sekarang PDF diunggah apa adanya (maks 50 MB per file).
- A. Biarkan; PDF besar dikompres dulu di ilovepdf.com / Smallpdf sebelum diunggah ⭐  B. Coba buat kompres PDF di website (hasil kecil untuk PDF hasil scan)

**R2. Arsip warisan angkatan sebelumnya** (BRIEF). Di mana filenya (Google Drive siapa / folder apa)? Mau diunggah sendiri lewat menu Arsip (isi kolom Angkatan, misalnya "2025"), atau Claude bantu memilah dulu dari folder di laptop?
- A. Deo unggah sendiri lewat website ⭐  B. Claude pilah dulu dari folder lokal (Deo sebutkan foldernya; file berisi NIM/HP tetap tidak di-commit)

---

## ❓ Pertanyaan modul Notulen

**N1. Draf AI otomatis (berbayar) atau cara gratis saja?**
Draf otomatis memakai API Claude (model Claude Opus 5.5). Perkiraan biaya: ±Rp1.000–2.000 per rapat 1 jam (bayar per pemakaian di console.anthropic.com, isi saldo minimal sekitar $5). Anggaran BRIEF saat ini Rp0.
- A. Cara gratis saja dulu (SALIN PROMPT → claude.ai → tempel jawaban) ⭐ (sekarang otomatis begini selama kunci belum dipasang)
- B. Pasang yang otomatis (pakai uang kas), atau pakai model lebih murah (Claude Haiku 5.5, ±50x lebih murah, hasil sedikit kurang rapi)

**N2. Rekaman suara.** Claude membaca teks, bukan audio. Untuk rekaman, ubah dulu ke teks (fitur transkrip Zoom/Google Meet, atau aplikasi perekam HP yang punya transkrip).
- A. Cukup begitu ⭐  B. Perlu fitur unggah audio di website (butuh layanan transkripsi berbayar)

---

## ❓ Pertanyaan modul Tugas

**T1. Alur birokrasi asli**
4 template checklist sekarang berisi alur umum yang Claude susun (bukan alur resmi kampus). Kalau kamu tahu alur aslinya (misalnya peminjaman ruang di Jatinangor: ke siapa, berapa hari sebelumnya), tulis di sini atau langsung ubah di tab TEMPLATE CHECKLIST.

**T2. Tugas baru default tampil di beranda (bisa dilihat guest)?**
- A. Ya, kecuali dicentang INTERNAL ⭐ (sekarang begini)  B. Default internal

**T3. Pengingat lewat email** (BRIEF: "nanti")
Sekarang pengingat hanya di website (lencana + dialog). Email butuh layanan kirim email (misalnya Resend) dan Edge Function.
- A. Website saja dulu ⭐  B. Siapkan email

---

## ❓ Pertanyaan modul Absensi

**B1. Token QR dibuat fungsi database, bukan Edge Function** (BRIEF menyebut Edge Function)
Hasilnya sama (kode berganti tiap 30 detik, hanya server yang bisa membuat), tapi cukup dipasang lewat SQL Editor tanpa deploy.
- A. Pakai fungsi database ⭐ (sekarang begini)  B. Pindah ke Edge Function

**B2. Kode QR lama masih diterima sampai ~60 detik** (supaya peserta sempat mengetik NIM)
- A. 60 detik ⭐  B. Hanya 30 detik (lebih ketat)

**B3. Sesi "Pengurus"**
Profil pengurus belum punya NIM, jadi sesi pengurus hanya menampilkan yang sudah absen (tidak ada hitungan "Tanpa Keterangan"), dan rekap hanya menghitung sesi massa.
- A. Cukup begini dulu ⭐  B. Tambah kolom NIM di profil pengurus supaya bisa direkap juga

**B4. Izin**
Siapa pun yang punya link izin bisa mengisi izin atas NIM mana pun (tidak ada login). Pengurus bisa mengubahnya manual.
- A. Cukup begini ⭐  B. Izin hanya lewat pengurus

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
