# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 12 Des 2026, iterasi loop 1

**Selesai sejak rekap terakhir** (bisa dicoba di website)
- Menu **Absensi** (CHECK-IN): buat sesi → QR yang berganti tiap 30 detik (+ LAYAR PENUH untuk proyektor) → peserta scan, ketik NIM, selesai. Aktif setelah PR 1.
- Cek lokasi opsional (tombol "PAKAI LOKASI SAYA SEKARANG" saat membuat sesi), status Hadir/Terlambat otomatis dari jam.
- Peserta bisa **ajukan izin** sendiri; pengurus bisa ubah status manual, **cetak daftar hadir** (PDF lewat print), dan **unduh Excel**.
- Tab **REKAP**: persentase kehadiran tiap anggota, yang di bawah 75% disorot.
- ✅ modul-anggota.sql sudah terpasang (terdeteksi dari website).

**PR untuk Deo (urut)**
1. **Pasang modul Absensi (±1 menit):** Supabase → SQL Editor → New query → tempel **seluruh** isi `supabase/modul-absensi.sql` → **Run** → harus "Success. No rows returned".
   Sudah diuji Claude di Postgres lokal (token salah ditolak, cek lokasi, izin, kolom rahasia tidak terbaca).
2. **Impor data massa (±3 menit)** kalau belum: website → **Anggota** → tab **IMPOR** → pilih `DATA MASSA STEI-R 2026 - Form Responses 1.csv` → **IMPOR SEKARANG**. Absensi butuh data ini (NIM dicocokkan dengan tabel anggota).
3. **Coba absensi (±3 menit):** Absensi → + SESI BARU (jam sekarang) → scan QR pakai HP → ketik NIM-mu. Kalau gagal, kirim ss.
4. **(Opsional)** Bagikan **https://steir26-sekretariat.vercel.app/#isi-data** ke massa yang belum mengisi data.
5. **Tes RESET PW:** tunggu ada akun kedua, lalu reset password akun itu dari menu Admin.
6. **Jawab pertanyaan** di bawah kapan saja. Paling penting: **S1** (nomor surat terakhir) dan **U1** (admin kedua).

**Catatan**
- ✅ Sudah selesai: Vercel live, akun admin `dwdeo.oka`, modul-surat.sql terpasang (5 template, bucket ttd, 37 policy).
- Password database Supabase tidak dipakai website. Bisa di-reset kapan saja di Project Settings → Database.
- `steir26-assets.zip` tetap disimpan sebagai cadangan (tidak ikut ke GitHub).

**Pertanyaan umum**
- **U1. Admin kedua:** siapa? Sebaiknya ada, supaya ada yang bisa mereset password admin lain.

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
