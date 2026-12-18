# Proyek: Website Sekretariat STEI-R ITB Angkatan 2026

Baca `BRIEF.md` dulu. Semua keputusan desain dan teknis ada di sana, dan brief itu sumber kebenaran proyek ini.
Kalau ada keputusan baru yang tidak tercakup brief, tanyakan ke Deo secara singkat (1–3 pertanyaan), lalu catat jawabannya di bagian "Keputusan tambahan" di bawah.

## Tentang pemilik proyek
- Deo (I Dewa Putu Oka Dharmmadhyaksa), mahasiswa STEI-R ITB angkatan 2026. Ini website pertamanya.
- Pakai Bahasa Indonesia santai tapi jelas. Istilah teknis boleh dalam bahasa Inggris.
- Kode harus **sesederhana mungkin**, walaupun kurang efisien. Beri komentar bahasa Indonesia di tiap bagian.
- Saat menjelaskan kode ke Deo, jelaskan apa fungsi tiap baris.
- Kalau Deo mengetik "ss", artinya screenshot.

## Cara kerja (aturan dari Deo, berlaku untuk semua sesi)
- JANGAN minta izin untuk lanjut ke fase berikutnya. Selesai satu fase, langsung kerjakan fase berikutnya.
- Kalau terhambat (butuh akun, login, persetujuan, kunci, atau keputusan Deo), cari jalan lain dan
  kerjakan bagian lain dulu. Jangan berhenti menunggu.
- Kumpulkan SEMUA pertanyaan di file `PERTANYAAN-UNTUK-DEO.md` (bernomor, dengan opsi + saran ⭐).
  Deo menjawab sekaligus saat aktif. Hanya tanya langsung kalau benar-benar tidak ada pekerjaan lain.
- Mode kerja otomatis: kalau sedang berjalan /loop, ikuti `LOOP-KERJA.md` setiap iterasi. Rekap dan PR untuk Deo ada di bagian atas `PERTANYAAN-UNTUK-DEO.md`.
- Tetap minta konfirmasi untuk hal yang tidak bisa dibatalkan atau berisiko: menghapus data/file,
  memasukkan password, membuat/menghapus akun, mengubah pengaturan akun, atau mempublikasikan ke publik.

## Status SQL di Supabase
(Diperbarui oleh Claude chat setiap kali memasang SQL. Loop: JANGAN masukkan file yang sudah terpasang ke PR Deo, dan coret PR-nya dari rekap.)
- ✅ schema.sql, policies.sql, Edge Function reset-password: 11 Des
- ✅ modul-surat.sql, modul-anggota.sql, modul-absensi.sql, modul-tugas.sql: 12 Des pagi
- ✅ modul-notulen.sql: 12 Des 11:05
- ✅ modul-arsip.sql, modul-notifikasi.sql: 12 Des 12:40 (dipasang Claude chat; cek: tabel berkas, bucket arsip, trigger notifikasi aktif)
- ✅ migrasi-absensi-lokasi, migrasi-anggota-sensitif, migrasi-surat-nomor, migrasi-pengingat-email: 17 Des 13:30 (dipasang Claude chat; cek: 324 tgl lahir + 319 alamat pindah utuh, kolom lama hilang, nomor terakhir 023 → berikutnya 024)
- ✅ migrasi-testimoni.sql (17 Des 14:42) dan migrasi-absen-samaran.sql (terdeteksi terpasang 17 Des ±15.45: fungsi baru aktif, absen_gagal tertutup untuk guest)
- ✅ migrasi-ttd-sekali.sql + Edge Function ttd-sekali: 17 Des 19:45 (dipasang Claude chat; tes tanpa login → 401 "Harus login.")
- ✅ migrasi-isi-data-lagi.sql: 17 Des 21:00 (dipasang Claude chat; form #isi-data TERBUKA)
- ✅ migrasi-form.sql: 18 Des 09:55 (dipasang Claude chat; cek: tabel form + 2 bucket ada)
- ✅ perbaikan-nomor-uji.sql: 18 Des 09:56 (nomor uji 024–026 tanpa surat terkait dihapus; nomor terakhir 023 → berikutnya 024)
- ⏳ Edge Function pengingat-email: belum (butuh secret RESEND_API_KEY & EMAIL_PENGIRIM dari Deo)

## Stack (jangan diganti tanpa izin Deo)
- Tampilan: HTML + CSS + JavaScript biasa. Tanpa framework dan tanpa build step.
- Backend: Supabase (Postgres, Auth, Storage, Edge Functions). `supabase-js` dimuat dari CDN.
- Hosting: Vercel, terhubung ke repo GitHub. Setiap `git push` ke `main` otomatis tayang.

## Aturan keamanan (wajib)
- Kunci `service_role` Supabase **tidak boleh** ditulis di kode tampilan atau di-commit. Simpan hanya sebagai secret Edge Function.
- Kunci `anon` dan URL proyek boleh ada di `js/config.js`.
- Setiap tabel wajib memakai Row Level Security:
  - Guest (anon) hanya membaca tabel beranda.
  - Pengurus menulis.
  - Log, notulen, dan data anggota hanya untuk pengurus.
  - Kolom sensitif anggota hanya untuk admin.
- Jangan pernah meng-commit file data massa asli (`DATA MASSA*.xlsx/csv`) atau surat yang berisi nomor HP dan NIM. Tempatnya `referensi/pribadi/`, dan folder itu ada di `.gitignore`.

## Gaya visual (ringkas, detail di BRIEF.md bagian 6)
- Pixel art 16-bit orisinal. Tanpa aset atau font milik Nintendo, Undertale, atau Marvel.
- Palet resmi: #CF2D2C #972121 #FCE977 #2F8ACC #1F5985 #FBB310, ditambah hijau untuk EB.
- Mode Malam (default, dengan glow dan partikel petir) dan Siang (gaya "Asgard" keemasan, latar krem #FFF8E7).
- Font pixel untuk judul, angka, dan tombol; font sans untuk isi, minimal 15 px.
- Setiap animasi harus mati kalau pengguna mengaktifkan `prefers-reduced-motion`.

## Struktur folder
```
index.html            beranda
css/  js/             gaya dan logika
assets/               hasil paket desain (logo, karakter, ui, ikon, banner)
supabase/             schema.sql, policies.sql, functions/
.github/workflows/    keep-alive.yml (menyapa Supabase setiap 3 hari)
referensi/            logo asli, brosur makna logo, contoh surat (tanpa data pribadi)
```

## Status (11 Des 2026)
- Fase A (paket desain) SELESAI. Semua aset ada di `assets/` (454 file). Baca `assets/README-BACA-DULU.txt`
  dan `assets/guide/brand-guide.pdf` sebelum memakai aset.
- Fase B (kode website), Fase C (deploy), dan Fase D (modul fungsional) dikerjakan di Claude Code.
- 12 Des 2026: Fase B SELESAI. Fase C hampir selesai: repo GitHub public dwokaa/steir26-sekretariat,
  Supabase (ref rrhhtuvxtygpnwnkpqno, Singapore) + schema/policies + Edge Function reset-password,
  config.js tersambung, keep-alive jalan (secret terpasang). Sisa: deploy Vercel, akun admin pertama.
- 12 Des 2026: Fase D modul Surat dibuat (js/surat.js, css/surat.css, supabase/modul-surat.sql),
  SQL-nya sudah dijalankan Claude chat.
- 12 Des 2026: Panel admin (menu Admin) + halaman Log dibuat (js/admin.js).
- 12 Des 2026: Modul Anggota dibuat (js/anggota.js, css/anggota.css, supabase/modul-anggota.sql), SQL BELUM
  dijalankan di Supabase (sudah diuji di Postgres lokal). Form massa tanpa login di #isi-data. SQL-nya sudah terpasang.
- 12 Des 2026: Modul Absensi dibuat (js/absensi.js, css/absensi.css, supabase/modul-absensi.sql, BELUM dijalankan).
  Token QR = fungsi database md5(rahasia + jendela 30 detik), bukan Edge Function (⭐ B1). Halaman peserta: ?s=ID&t=TOKEN#absen.
- 12 Des 2026: Modul Tugas dibuat (js/tugas.js, css/tugas.css, supabase/modul-tugas.sql, BELUM dijalankan).
  Tugas = tabel tenggat (Quest Log) + kolom status/deskripsi/publik; trigger menyelaraskan status <-> selesai.
  Menu Kalender (WORLD MAP) ikut jadi (tenggat + agenda, publik). Berikutnya: Notulen.
- 12 Des 2026: Modul Notulen dibuat (js/notulen.js, css/notulen.css, supabase/modul-notulen.sql, sudah terpasang).
  Edge Function supabase/functions/draf-notulen (Claude Opus 5.5, structured output; BELUM di-deploy, butuh secret
  ANTHROPIC_API_KEY, tunggu ⭐ N1). Tanpa kunci: cara gratis SALIN PROMPT → claude.ai → tempel JSON. Berikutnya: Arsip.
- 12 Des 2026: modul-absensi.sql & modul-tugas.sql terdeteksi SUDAH terpasang di Supabase.
- 12 Des 2026: Modul Arsip dibuat (js/arsip.js, css/arsip.css, supabase/modul-arsip.sql; status pasang: lihat bagian Status SQL).
  Bucket privat "arsip" (maks 50 MB/file), tabel berkas, RPC pemakaian_storage() untuk bar kuota 1 GB.
  Kompres foto di browser (<img> + canvas, JPEG/WebP, batas waktu 15 detik). SEMUA 6 MODUL BRIEF SUDAH DIBUAT;
  berikutnya: perapian/polish & perbaikan dari jawaban Deo.
- 12 Des 2026 (V1 = A, dijawab Deo): angka 0-9 pakai Silkscreen lewat @font-face "Angka Pixel" + unicode-range
  (Pixelify Sans: 2 mirip 8, 5 mirip S). Font stack di CSS: "Angka Pixel", "Pixelify Sans", monospace.
- Tes SQL lokal: brew postgresql@16 + scratchpad/pg-mulai.sh (tiruan auth/storage Supabase).
- 12 Des 2026 sore: semua jawaban Deo diterapkan (absensi lokasi, anggota sensitif, surat .docx & nomor, pengingat email,
  profil NIM & email).
- 12 Des 2026: EDIT MODE (#kelola, js/kelola.js): pengurus mengelola pengumuman, agenda, Party Stats. Tab modul di HP
  sekarang wrap.
- 12 Des 2026: hotbar HP grid 5 kolom; keadaan kosong pakai karakter; fitur "nanti" BRIEF SELESAI: peringatan kehadiran
  rendah (absensi, ≥ 3 sesi), riwayat keaktifan (form anggota), halaman publik #tentang (js/tentang.js). Berikutnya: cari bug.
- 17 Des 2026: persiapan BETA: lencana BETA + pita beta (bisa ditutup), form masukan publik #masukan (js/masukan.js,
  css/masukan.css, supabase/migrasi-testimoni.sql), halaman #privasi, daftar masukan di Admin, meta Open Graph
  (assets/banners/og-image-night-1200x630.jpg), js/lokal.js (localStorage aman). Laporan: CEK-BETA.md. Paket: BETA-LAUNCH.md.
- 17 Des 2026: TTD SEKALI PAKAI di modul Surat (js/surat.js bagian 11b, supabase/migrasi-ttd-sekali.sql,
  supabase/functions/ttd-sekali). FINAL = bernomor & tanpa persetujuan, atau DISETUJUI. Satu TTD sekali pakai per surat.
- 18 Des 2026 dini hari: MODUL FORM selesai & tayang (js/form.js, css/form.css, supabase/migrasi-form.sql terpasang 18 Des 09:55).
  Route #form (pengurus) dan #form?id=N (layar isi-form, publik, tanpa PRESS START). Hotbar HP jadi 6 kolom.
- Hal yang butuh Deo selalu dikumpulkan di bagian atas PERTANYAAN-UNTUK-DEO.md.
- Data di website artifact lama kosong, jadi tidak perlu migrasi data.
- Urutan modul: Surat, Anggota, Absensi, Tugas, Notulen, Arsip.

## Keputusan tambahan
(Isi di sini setiap ada keputusan baru, dengan tanggal.)
- 18 Des 2026: Deo sudah mengetes PR beta no. 3, 4, 5 (Safari iPhone, absensi lokasi, UNDUH WORD + TTD sekali pakai). Coret dari rekap.
- 17 Des 2026 (BRIEF-FORM.md): MODUL FORM ala Google Form. Menu FORM di hotbar (pengurus & admin membuat).
  Massa mengisi tanpa login di `#form?id=N`: ketik NIM (dicek ke Anggota) → nama TERSAMAR + "Bukan saya?" (lapor ke
  admin) → isi per bagian. 10 NIM salah per perangkat per form = diblokir. Semua tipe pertanyaan + bagian & lompat
  bagian. 4 template, tanpa fitur duplikat. Mode "sekali (bisa diedit)" = token rahasia di HP pengisi; "berkali-kali".
  Kuota (tutup otomatis), jam buka–tutup, TUTUP manual. Data Anggota ikut: nama+NIM+jurusan (+ HP & ID LINE opsional).
  Unggahan: bucket privat form-unggahan (10 MB, pdf/jpg/png/docx), guest hanya bisa mengunggah ke path yang baru
  diizinkan izin_unggah_form (15 menit); pengurus membuka lewat signed URL 5 menit dan menghapus file dari browser
  (tanpa Edge Function). Poster header di bucket publik form-header. Jawaban dihapus hanya oleh pembuat form/admin.
  File: supabase/migrasi-form.sql, js/form.js, css/form.css.
- 17 Des 2026 ~20:55 (Claude chat, atas permintaan Deo): 3 NIM bertanda merah di sheet DATA MASSA dihapus dari website (13226035, 13226031, 18026024). Syady 'Aqil Fairuz Meji ditambahkan dengan NIM 16526104 (di form ia salah tulis 16526105, yang milik Vino). Total anggota sekarang 322. JANGAN impor ulang CSV/Google Form lama tanpa membetulkan NIM Syady dulu. Pada hari yang sama form #isi-data dibuka lagi (migrasi-isi-data-lagi terpasang) dan TTD sekali pakai terpasang.
- 17 Des 2026 (menggantikan A3): form isi data mandiri #isi-data DINYALAKAN LAGI untuk massa yang belum terdaftar.
  Sama seperti versi lama (NIM 8 angka, NIM ganda ditolak tanpa data pemilik, tanda BARU, rem 30 isian/10 menit),
  ditambah: data pribadi & kesehatan masuk anggota_sensitif, centang persetujuan + tautan Privasi, SALIN LINK di modul
  Anggota, dan tombol BUKA/TUTUP FORM khusus admin (tabel setelan). File: supabase/migrasi-isi-data-lagi.sql.
- 17 Des 2026: "privasi oke" dari Deo. Label DRAF dihapus; kontak hak data di halaman Privasi = LINE "Dwdeo.oka".
- 17 Des 2026 14:42: P1 = A (SUDAH DITERAPKAN & migrasinya terpasang). Di halaman absen, nama ditampilkan DISAMARKAN (mis. "Andi C*** P***") + batasi 10 percobaan NIM salah per perangkat per sesi. Buat file migrasi baru; Claude chat yang memasang.
- 12 Des 2026 (jawaban Deo 12:43–12:46, SUDAH DITERAPKAN; migrasi SQL baru di PR Deo):
  - Absensi B1: TANPA QR berganti. Sesi = jam dibuka/ditutup + titik lokasi + radius (bawaan 100 m). QR/link statis
    `?s=ID#absen`. Di luar radius / izin lokasi ditolak = tetap tercatat, kehadiran.valid=false (TIDAK VALID), pengurus
    bisa ubah. B2 gugur. B3: kolom profiles.nim, sesi pengurus direkap. B4: link izin tetap terbuka.
    (supabase/migrasi-absensi-lokasi.sql: fungsi absen_lokasi; absen_qr/token_absen/kode_jendela & kolom rahasia dihapus)
  - Anggota: A1 hanya admin menghapus. A2 tanggal_lahir & alamat_jatinangor pindah ke anggota_sensitif.
    A3 form #isi-data DIMATIKAN, fungsi isi_data_mandiri dihapus (migrasi-anggota-sensitif.sql) [DIGANTI 17 Des: form dinyalakan lagi]. A4 NIM wajib 8 angka.
    A5 foto cukup tautan.
  - Surat: S1 nomor lanjut dari arsip (terakhir 023 → berikutnya 024, dikonfirmasi). S2 bulan/tahun nomor = hari AMBIL
    NOMOR (WIB). S3 mail merge satu nomor. S4 yang menyetujui = admin. S5 alamat kop "Jl. Ganesa No. 10, Bandung 40132".
    S6 Word = .docx asli (pustaka docx dari CDN), TTD menempel. S7 menunggu arsip angkatan 25. S8 persetujuan tetap
    berlaku walau isi diubah. (migrasi-surat-nomor.sql)
  - Tugas: T1 Deo mengubah sendiri template checklist. T2 tugas baru default publik kecuali INTERNAL. T3 pengingat email
    lewat Resend + Edge Function pengingat-email + GitHub Actions harian; email asli di tabel email_pengingat (opsional,
    hanya pemilik yang bisa baca) (migrasi-pengingat-email.sql).
  - Notulen: N1 = cara gratis saja (SALIN PROMPT → claude.ai), JANGAN pasang API berbayar. N2 rekaman diubah ke teks dulu.
  - Arsip: R1 PDF tidak dikompres di website, beri petunjuk ilovepdf.com. R2 arsip warisan diunggah Deo sendiri.
  - U1 admin kedua: Than (username nathan_aria, Wakil Ketua Angkatan). V1 Silkscreen untuk semua angka.
- 12 Des 2026: WEBSITE LIVE di https://steir26-sekretariat.vercel.app (Vercel, auto-deploy dari branch main). Supabase ref rrhhtuvxtygpnwnkpqno. schema.sql, policies.sql, modul-surat.sql, dan Edge Function reset-password sudah terpasang (dikerjakan Claude chat). Admin pertama: username 'dwdeo.oka' (sudah role admin).
- 11 Des 2026 (Review 3): Website TIDAK boleh terpotong/berbentuk kotak sempit di tengah. Pakai lebar penuh
  layar (tanpa max-width 1240 yang menyisakan sisi kosong), tidak ada elemen yang terpotong di laptop maupun HP.
- 11 Des 2026 (Review 3): HAPUS pola/pemandangan latar (tile bintang/sirkuit di body). Latar polos:
  Malam #0A1124, Siang #FFF8E7. Partikel petir halus boleh tetap ada.
- 11 Des 2026 (Review 3): Di beranda, sprite karakter masuk BERGANTIAN: satu karakter berjalan masuk,
  menyapa (dialog sesuai karakter), lalu berjalan keluar, diganti karakter berikutnya (Ganesha, EP, ET, EL, EB, berulang).
- 12 Des 2026: Saran ⭐ disetujui Deo: repo PUBLIC "steir26-sekretariat"; penulis commit "Deo" +
  email noreply GitHub; admin pertama username "dwdeo.oka" (bukan "deo"); data awal beranda kosong; PIC tenggat boleh
  terlihat guest; bunyi ketik parade hanya di sapaan pertama; zip aset tetap disimpan (di-ignore);
  domain email semu steir26.local (ganti ke steir26.invalid hanya kalau Supabase menolak).
- 12 Des 2026: Light mode diberi "adegan" (matahari/awan/burung/tanah di hero), bukan pola wallpaper.
- 11 Des 2026: Latar mode Malam = biru malam #0A1124 (bukan hitam pekat).
- 11 Des 2026: Font judul = Pixelify Sans. Font isi = Plus Jakarta Sans.
- 11 Des 2026: Emblem Ganesha memakai versi "Pilar" (cincin 4 warna jurusan) -> assets/logo/emblem-ganesha-*.
- 11 Des 2026: Monogram 26: petir di tengah di belakang angka, tulisan STEI-R tebal di bawahnya.
- 11 Des 2026: Karakter TIDAK diberi nama. Sebut saja Ganesha, EP, ET, EL, EB.
- 11 Des 2026: Ganesha = gajah BIRU (bukan merah), zirah dan helm emas, jubah dan jambul merah,
  mengangkat petir dengan belalai, menghadap kanan.
- 11 Des 2026: Gajah jurusan = kulit biru muda, lebih kecil dari Ganesha, perlengkapan warna jurusan:
  EP merah (helm proyek, rompi), ET biru (headset antena), EL kuning (kacamata, celemek, solder),
  EB hijau (topi bedah, jas lab). Stetoskop EB dibiarkan apa adanya.
- 11 Des 2026: Frame sprite karakter (urutan di sprite sheet, lihat *-spritesheet.json):
  idle-1..3, happy-1..2, panic-1..2, sleep-1..2, wave-1..2, walk-1..4.
- 11 Des 2026: Logo utama memakai grid 146 x 68 pixel (bukan 96) supaya ikon jurusan terbaca.
