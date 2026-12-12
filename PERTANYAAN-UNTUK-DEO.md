# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 12 Des 2026, iterasi loop 8

**Selesai sejak rekap terakhir** (bisa dicoba di website)
- **Profil & avatar** (fitur wajib BRIEF terakhir): setelah login, klik **avatar + namamu** di kanan atas → ganti nama tampilan, pilih avatar karakter (Ganesha/EP/ET/EL/EB), **ganti password sendiri**, atau KELUAR AKUN. Tombol KELUAR pindah ke dalam dialog ini.
- **Notifikasi lonceng 🔔** sekarang aktif penuh (SQL-nya sudah dipasang Claude chat): akun baru, akun disetujui, jadi PIC tugas, surat perlu/sudah disetujui, izin absensi.
- ~~Pasang modul-arsip.sql & modul-notifikasi.sql~~ ✅ sudah terpasang 12 Des 12:40.
- **Semua fitur wajib BRIEF sudah ada.** Berikutnya: perapian (mobile, aksesibilitas) & perbaikan dari jawabanmu.

**PR untuk Deo (urut)**
1. **Coba profil (±1 menit):** login → klik avatar di kanan atas → ganti avatar → SIMPAN. Kalau gagal, kirim ss.
2. **Impor data massa (±3 menit)** kalau belum: website → **Anggota** → tab **IMPOR** → pilih `DATA MASSA STEI-R 2026 - Form Responses 1.csv` → **IMPOR SEKARANG**. Absensi & "ambil peserta" butuh data ini.
3. **Coba absensi (±3 menit):** Absensi → + SESI BARU (jam sekarang) → scan QR pakai HP → ketik NIM-mu. Kalau gagal, kirim ss.
4. **Coba arsip (±2 menit):** Arsip → + UNGGAH BERKAS → pilih 1 PDF + 1 foto → UNGGAH → lalu UNDUH lagi. Kalau gagal, kirim ss.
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

## ✅ JAWABAN DEO (12 Des 2026, 12:43): TERAPKAN DI ITERASI BERIKUTNYA (prioritas tinggi)
Dicatat oleh Claude chat. Setelah diterapkan, pindahkan ke "Keputusan tambahan" di CLAUDE.md dan hapus pertanyaan yang sudah terjawab dari file ini.

**Notulen**
- N1 = A: cara gratis dulu (SALIN PROMPT → claude.ai → tempel jawaban). Jangan pasang API berbayar.

**Tugas**
- T1: Deo mengubah sendiri template checklist di tab TEMPLATE CHECKLIST. Claude tidak perlu mengubah alurnya.
- T2 = A: tugas baru default tampil di beranda, kecuali dicentang INTERNAL.
- T3 = B: siapkan pengingat lewat email. Catatan: akun login memakai email semu @steir26.local, jadi perlu kolom email asli (opsional) di profil, dan layanan kirim email (misalnya Resend, gratis) + Edge Function. Siapkan kodenya dulu. Pendaftaran akun Resend dan pemasangan secret masuk PR Deo.

**Absensi**
- B1 (diganti total oleh Deo): HAPUS mekanisme QR yang berganti tiap 30 detik. Gantinya:
  - Setiap sesi punya **waktu buka dan waktu tutup**. Di luar jam itu, absen ditolak.
  - Pengurus memilih **titik lokasi + radius (meter)**, misalnya dari lokasi HP saat membuat sesi atau dari peta.
  - Peserta absen lewat link/QR statis sesi itu. Lokasi peserta dicatat.
  - Di rekap, kehadiran ditandai **VALID** kalau di dalam radius dan **TIDAK VALID** kalau di luar radius atau lokasinya tidak diizinkan. Pengurus tetap bisa mengubah statusnya manual.
  - B2 tidak berlaku lagi. Fungsi token/kode_jendela boleh dihapus lewat file SQL migrasi baru (bukan mengedit file lama yang sudah terpasang).
- B3 = B: tambah kolom NIM di profil pengurus supaya sesi pengurus bisa direkap.
- B4 = A: link izin tetap terbuka seperti sekarang.

**Anggota**
- A1 = A: hanya admin yang boleh menghapus anggota.
- A2 = B: tanggal lahir dan alamat Jatinangor ikut dipindah ke data sensitif (khusus admin).
- A3 = B: MATIKAN form isi data mandiri (#isi-data). Data hanya lewat impor Google Form. Fungsi isi_data_mandiri dicabut aksesnya untuk anon lewat SQL migrasi baru.
- A4 = A: NIM tetap wajib 8 angka.
- A5 = A: foto cukup disimpan sebagai tautan.

**Surat**
- S1 = A: lanjut dari arsip. Deo belum menyebut angkanya. ASUMSI: nomor terakhir 023, jadi nomor berikutnya 024. Buat SQL satu baris untuk itu sebagai PR, dan minta Deo mengonfirmasi angkanya di rekap.
- S2 = B: bulan & tahun di nomor diambil dari hari ketika tombol AMBIL NOMOR ditekan.
- S3 = A: mail merge memakai satu nomor untuk semua penerima.
- S4 = A: yang menyetujui surat adalah admin.
- S5 = A: kop tetap seperti sekarang. Alamat kop belum dikonfirmasi, jadi tetap tanyakan di rekap.
- S6 = B: buat file `.docx` asli dengan gambar tanda tangan menempel di file (library dari CDN boleh).
- S7: menunggu arsip dari angkatan 25. Jangan tanya lagi sampai ada file baru di referensi/.
- S8 = A: persetujuan tetap berlaku walaupun isi surat diubah.

**Jawaban tambahan (12 Des 12:46)**
- U1: admin kedua adalah **Than** (username `nathan_aria`, Wakil Ketua Angkatan). Akunnya sudah berperan admin (dicek Claude chat). Tes RESET PW sekarang bisa dilakukan antar dua admin, jadi masukkan ke PR Deo sebagai tes singkat.
- V1 = A: Silkscreen untuk semua angka.
- N2 = A: rekaman cukup diubah ke teks dulu (transkrip Zoom/Meet). Tidak perlu unggah audio.
- R1 = A: PDF tidak dikompres di website. Beri petunjuk singkat ke ilovepdf.com saat file > 50 MB.
- R2 = A: arsip warisan diunggah Deo sendiri lewat menu Arsip.

- S5: alamat kop diganti ke kampus Ganesha: **Jl. Ganesa No. 10, Bandung 40132** (bukan alamat Jatinangor). Logo dan teks kop lainnya tetap.
- S1: DIKONFIRMASI. Nomor terakhir 023, jadi surat berikutnya 024. Buat SQL satu barisnya, dan Claude chat yang akan memasangnya.

**Semua pertanyaan sudah dijawab** (kecuali S7, yang menunggu arsip angkatan 25).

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
