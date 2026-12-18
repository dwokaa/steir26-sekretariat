# CEK-BETA.md — Pemeriksaan sebelum peluncuran BETA

**Tanggal:** 17 Des 2026, **diperbarui 18 Des 2026** (modul Form, TTD sekali pakai, form isi data) · **Diperiksa oleh:** Claude Code · **Website:** https://steir26-sekretariat.vercel.app

> Semua uji memakai **data contoh** (mode pratinjau lokal) atau **Postgres lokal** berisi data palsu.
> Database live (322 massa) **tidak** dibaca, disalin, atau di-ss. Uji live dengan kunci anon hanya meminta **jumlah baris** (tanpa isi).

## Ringkasan

| # | Pemeriksaan | Hasil | Catatan |
|---|---|---|---|
| 1 | Keamanan (RLS, rahasia, file internal) | ✅ LULUS | Temuan sedang T1 (absen: NIM→nama) sudah diperbaiki, lihat 1d. |
| 2 | Fungsi 14 jalur utama | ✅ 14/14 LULUS | Di pratinjau. Uji dengan akun asli = PR untukmu. |
| 3 | Tampilan 248 kombinasi layar (+ 88 langkah Form) | ✅ 0 error, 0 meluber | Safari iOS diemulasikan (bukan HP asli). |
| 4 | Lighthouse beranda (HP) | ✅ Perf 89–95, A11y 100 | Target ≥ 80 / ≥ 90 tercapai. CLS 0,216 → 0,001. |
| 5 | Ketahanan | ✅ LULUS | 9 pesan error teknis diganti kalimat ramah. |
| 6 | Batas paket gratis | ✅ aman untuk ±350 orang | Risiko utama: unduhan file Arsip besar & kuota 1 GB. |
| 7 | Panduan cadangan | ✅ ditulis | Lihat bagian 7. Jalankan sendiri, jangan di-commit. |

---

## 1. Keamanan

### 1a. Row Level Security: siapa boleh apa (diuji di Postgres lokal)
Cara uji: semua file SQL proyek dipasang berurutan di Postgres lokal + tiruan `auth`/`storage` Supabase
(termasuk hak bawaan Supabase: setiap tabel baru otomatis bisa diakses `anon` & `authenticated`, jadi RLS-lah satu-satunya penjaga).
Satu baris palsu diisi di setiap tabel, lalu setiap peran mencoba **R**ead (baca), **C**reate (tambah), **U**pdate (ubah), **D**elete (hapus).
Setiap percobaan dibatalkan lagi (rollback). `-` = ditolak/tidak terlihat.

| Tabel | Guest (anon) | Menunggu | Pengurus | Admin |
|---|---|---|---|---|
| agenda, kartu, pengumuman | R | R | RCUD | RCUD |
| tenggat | R (hanya publik) | R (hanya publik) | RCUD | RCUD |
| anggota | – | – | RCU (tanpa hapus) | RCUD |
| **anggota_sensitif** | – | – | **–** | RCUD |
| berkas (arsip), checklist, template_checklist, template_surat | – | – | RCUD | RCUD |
| surat, tanda_tangan, notulen | – | – | RCUD | RCUD |
| sesi_absen, **kehadiran** | – | – | RCUD | RCUD |
| **log** | – | – | R saja (diisi trigger) | R saja |
| nomor_surat | – | – | R saja (diambil lewat fungsi) | R saja |
| notifikasi | – | – | milik sendiri | milik sendiri |
| profiles | – | R/U diri sendiri | R semua, U diri sendiri | R semua, U semua |
| email_pengingat | – | – | milik sendiri | – (admin pun tidak bisa baca email orang lain) |
| pengingat_terkirim | – | – | – | – (hanya Edge Function) |
| **masukan** | – (kirim lewat fungsi) | – | **–** | R + D |
| setelan (buka/tutup form isi data) | – | – | R saja (diubah admin lewat fungsi) | R saja |
| **form, form_bagian, form_pertanyaan** (18 Des) | – (lewat fungsi) | – | RCU, D: pertanyaan; form hanya pembuat | RCUD |
| **form_jawaban, form_unggahan** (18 Des) | – (lewat fungsi) | – | R; D jawaban hanya pembuat form | R + D |
| form_laporan ("Bukan saya?") | – | – | – | R |
| form_nim_gagal (rem NIM salah) | – | – | – | – |
| Storage `arsip`, `ttd`, `form-unggahan` | 0 file terlihat | 0 file terlihat | terlihat | terlihat |
| Storage `form-header` (poster form) | publik lewat URL (memang untuk umum) | | unggah/hapus | unggah/hapus |

Pemeriksaan tambahan (lulus):
- Tugas INTERNAL (publik = false) tidak terlihat guest/menunggu.
- Akun "menunggu" tidak bisa menaikkan perannya sendiri ("Hanya admin yang boleh mengubah role").
- Pengurus tidak bisa mengubah profil orang lain.
- Data sensitif, log, kehadiran, dan masukan **tidak terbaca guest**.

### 1b. Fungsi yang bisa dipanggil guest (tanpa login)
| Fungsi | Untuk | Penjagaan |
|---|---|---|
| `info_sesi` | judul & jam sesi absen | tidak berisi data pribadi |
| `absen_lokasi`, `ajukan_izin` | absen & izin peserta | hanya saat sesi dibuka, NIM harus terdaftar |
| `kirim_masukan` (baru) | form masukan beta | maks 5 kiriman/10 menit/perangkat, maks 60/10 menit total, teks ≤ 1000 huruf, rating 1–5 |
| `jarak_meter` | hitung jarak | matematika saja |
| `status_isi_data`, `isi_data_mandiri` | form isi data #isi-data | admin bisa TUTUP; maks 30 isian/10 menit; NIM ganda ditolak tanpa data pemilik |
| `info_form` (18 Des) | judul & pertanyaan form | pertanyaan hanya dikirim saat form buka; tanpa data pengisi |
| `cek_nim_form` | NIM → nama **tersamar** | 10 NIM salah/perangkat/form = diblokir |
| `izin_unggah_form` | izin unggah 1 file | form buka, NIM terdaftar, ≤ 10 MB, PDF/JPG/PNG/DOCX, 20 file/10 menit/perangkat, tolak kalau Storage > 900 MB; file hanya bisa diunggah ke path berizin selama 15 menit |
| `kirim_jawaban`, `ubah_jawaban`, `ambil_jawaban_saya` | isi & edit jawaban | semua aturan dicek ulang di server (wajib, tipe, pilihan, kuota, jam, sekali/berkali, alur bagian); edit butuh token rahasia (disimpan sebagai md5); 10 kiriman/10 menit/perangkat |
| `lapor_bukan_saya` | laporan ke admin | 3/hari/perangkat, 30/jam total |

### 1c. Rahasia di riwayat git (101 commit, semua cabang)
- Satu-satunya kunci yang pernah ter-commit: kunci **anon** (role `anon`, memang publik). ✅
- Tidak ada kunci `service_role`, `sk-ant-` (Anthropic), `re_` (Resend), token GitHub, kunci privat, atau string koneksi database. ✅
- Tidak ada file data massa (`DATA MASSA*`, `.xlsx`, `.csv`) atau `.env` yang pernah ter-commit. ✅
- Tidak ada NIM/nomor HP asli di file terlacak (yang ada hanya data contoh `16526001`, `+6281200000001`, dst.). ✅

### 1d. Temuan
| # | Tingkat | Temuan | Status |
|---|---|---|---|
| T1 | **Sedang** | Selama sesi absensi **dibuka**, siapa pun yang punya link absen bisa mengetik NIM sembarang dan website menjawab **nama lengkap** pemilik NIM (lalu mencatatnya hadir, walau TIDAK VALID kalau di luar lokasi). NIM berurutan, jadi daftar nama bisa ditebak, dan "titip absen" mungkin. | ✅ Diperbaiki (P1 = A): nama disamarkan + maks 10 NIM salah per perangkat per sesi (`supabase/migrasi-absen-samaran.sql`) |
| T2 | Rendah | Pengurus bisa membuat notifikasi lonceng untuk akun lain (policy `notifikasi` mengizinkan insert oleh pengurus). Website sendiri tidak memakai ini; risikonya hanya iseng antarpengurus. | Dicatat, tidak diubah (pengurus dipercaya) |
| T3 | Rendah | Rem spam masukan memakai kode perangkat di browser, jadi bisa diakali. Ada batas global 60 kiriman/10 menit dan admin bisa MENGHAPUS spam. | Diterima untuk beta |

### 1e. File internal tidak tayang (`.vercelignore`), dicek di website live
`CLAUDE.md`, `BRIEF.md`, `README.md`, `PERTANYAAN-UNTUK-DEO.md`, `MULAI-DI-CLAUDE-CODE.md`, `LOOP-KERJA.md`, `LOG-LOOP.md`,
`supabase/*.sql`, `supabase/functions/*`, `referensi/`, `.github/`, `.claude/`, `.gitignore`, `.vercelignore`, `vercel.json`,
`steir26-assets.zip`, `.git/config` → **semua 404** ✅.
(File baru `CEK-BETA.md` & `BETA-LAUNCH.md` ikut ditambahkan ke `.vercelignore`.)

---

### 1f. Uji RLS ulang 18 Des 2026
- **Postgres lokal**, semua migrasi (termasuk `migrasi-form.sql`), matriks 31 tabel × 4 peran: hasil seperti tabel 1a. Tabel form tidak terbaca guest/menunggu; jawaban hanya bisa dihapus pembuat form/admin (pengurus lain: 0 baris terhapus).
- **Website live, kunci anon** (hanya jumlah baris, tanpa isi): `anggota`, `anggota_sensitif`, `kehadiran`, `log`, `surat`, `tanda_tangan`, `notulen`, `profiles`, `berkas`, `notifikasi`, `nomor_surat`, dan lainnya = **0 baris**. `masukan`, `setelan`, `sesi_absen`, `absen_gagal`, `email_pengingat`, `pengingat_terkirim` = **ditolak (401)**. Yang terlihat hanya tabel beranda publik (1 pengumuman). Storage `arsip` & `ttd` = **0 file**. Setelah `migrasi-form.sql` terpasang (18 Des 09.55): `form`, `form_jawaban`, `form_unggahan` = **ditolak (401)**; fungsi pembantu `boleh_hapus_file_form` = ditolak untuk guest (42501), jadi versi file terbaru yang terpasang; `info_form` untuk id yang tidak ada = `{"ada": false}` → layar "form sudah dihapus".
- Uji khusus Form di Postgres lokal (13 kelompok, semua lulus): NIM tak terdaftar ditolak, rem 10 NIM salah, kuota penuh & tutup otomatis + notifikasi, jam tutup/belum buka, branching (bagian yang dilompati diabaikan walau ada pertanyaan wajib), file > 10 MB/tipe salah/path liar ditolak, file milik NIM lain tidak bisa dipakai, sekali bisa diedit (token salah ditolak), rem 10 kiriman, "Bukan saya?" ke admin, log tidak kebanjiran, migrasi aman dijalankan ulang.

## 2. Fungsi (pratinjau lokal, data contoh, Chrome headless)

| Jalur | Hasil |
|---|---|
| Surat: tulis → simpan → AMBIL NOMOR → UNDUH WORD (.docx terunduh) | ✅ |
| Anggota: NIM "1652" ditolak ("NIM harus 8 angka"), NIM benar + nama ber-emoji tersimpan, EKSPOR Excel | ✅ |
| Absensi: sesi baru + PAKAI LOKASI SAYA + rekap Excel | ✅ |
| Absen peserta (`?s=ID#absen`): NIM salah ditolak, NIM tak terdaftar ditolak, NIM benar → HADIR | ✅ |
| Tugas: tambah → KANBAN → KALENDER | ✅ |
| Notulen: buat → simpan | ✅ |
| Arsip: unggah foto 1600×1200 (dikompres) | ✅ |
| Kalender (publik) | ✅ |
| Admin: daftar akun + daftar masukan beta | ✅ |
| Surat: TTD sekali pakai (unggah/gambar, terkunci setelah FINAL, tertanam di .docx) | ✅ 12/12 (17 Des) |
| Form isi data #isi-data: NIM 8 angka, NIM ganda, centang persetujuan, BUKA/TUTUP admin | ✅ 6/6 (17 Des) |
| **Form (18 Des):** link langsung, NIM salah/tak terdaftar, nama tersamar + Bukan saya?, wajib, branching + KEMBALI, unggah (tipe/ukuran), KIRIM, sekali + EDIT JAWABAN, kuota/jam tutup/belum buka, SALIN LINK/WA, template, editor semua tipe, hasil JAWABAN/REKAP/BELUM + SALIN, unduh Excel, hapus jawaban, TUTUP | ✅ 15/15 |
| Log | ✅ |
| Notifikasi: buka panel → TANDAI DIBACA | ✅ |
| Cari (Ctrl+K) "rapat" → 12 hasil | ✅ |
| KELOLA: tambah pengumuman → tampil di beranda | ✅ |
| Profil: buka, NIM salah ditolak | ✅ |
| **Baru:** Masukan: rating wajib, kirim, terima kasih, kiriman ke-5 dalam 10 menit ditolak, pita beta bisa ditutup & diingat | ✅ |
| **Baru:** di live sebelum migrasi: kirim masukan → "menunggu pemasangan database", isian tidak hilang | ✅ |

0 error console di semua jalur. Yang belum bisa diuji Claude (butuh akun asli): lihat PR di PERTANYAAN-UNTUK-DEO.md.

---

### 2b. Uji ujung-ke-ujung ke database tiruan (18 Des 2026)
Kode website yang **asli** (bukan mode pratinjau) dijalankan ke Postgres lokal berdata palsu lewat **PostgREST** (mesin API yang sama dengan Supabase) + tiruan sederhana Storage/Auth. Login disimulasikan dengan token uji lokal.

| Jalur | Hasil |
|---|---|
| Form: pengurus buat dari template (+ unggah file) → SALIN LINK → guest: NIM salah/benar tersamar → branching → unggah PDF → KIRIM → EDIT JAWABAN → NIM ganda ditolak → kuota penuh + lonceng → pengurus lain: HASIL/REKAP/BELUM, tanpa tombol hapus → pembuat: hapus jawaban & form, database + storage bersih, tercatat di Log | ✅ 8/8 (menemukan 1 bug storage, sudah diperbaiki) |
| `#isi-data`: NIM ganda ditolak tanpa nama pemilik; data baru masuk `anggota` (sumber form, belum terverifikasi) + `anggota_sensitif` | ✅ |
| `#masukan`: tersimpan lewat fungsi; guest membaca tabel = ditolak (42501) | ✅ |
| Absen lokasi: NIM tak terdaftar ditolak (tercatat di `absen_gagal`), di dalam radius = HADIR valid + nama tersamar, 11,8 km dari lokasi = HADIR · TIDAK VALID | ✅ |

## 3. Tampilan

- 14 layar + semua tab-nya + halaman absen peserta, **Malam & Siang**, di **1440, 1280, 390 (iPhone 14, UA Safari iOS), 375 (iPhone SE)** = **216 kombinasi**.
- Hasil: **0 error console, 0 elemen meluber.**
- Diperbaiki: tombol HAPUS di tabel masukan patah jadi "HAPU / S"; bar atas di HP 360 px turun jadi 2–3 baris (sekarang 1 baris + tanggal).
- Catatan: Safari iOS hanya **diemulasikan** di Chrome. Cek di iPhone asli = PR untukmu.

---

## 4. Aksesibilitas & kinerja (Lighthouse, beranda, HP)

| Putaran | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| Sebelum perbaikan (3 putaran) | 75–91 | 96 | 100 | 100 |
| **Sesudah perbaikan** (3 putaran, live 17 Des) | **89 / 95 / 95** | **100** | **100** | **100** |

Angka sesudah: FCP 1,1–1,4 s · LCP 2,9–3,2 s · TBT 0–100 ms · CLS 0,001.

**18 Des (modul Form, pratinjau lokal):** halaman isi `#form?id=1` A11y **100** (HP & laptop), menu Form A11y 96 → **100** setelah
tombol hijau (#2E9A4C 3,6:1 → #237F3E 5,0:1) dan tombol biru bawaan (#2F8ACC → #2878B5 4,7:1) digelapkan untuk seluruh website.

Yang diperbaiki:
- **Layout shift (CLS 0,216 → 0):** pita beta dulu muncul setelah JavaScript jalan sehingga isi halaman terdorong. Sekarang pita ada sejak awal dan disembunyikan sebelum halaman tergambar kalau sudah ditutup.
- **Kontras warna:** tombol biru (putih di #2F8ACC = 3,7:1 → #2878B5 = 4,7:1), hari yang sudah lewat di Event Schedule (4,2:1 → 6,6:1 Malam / 4,7:1 Siang), kedip "PRESS START" sekarang hilang-muncul penuh.
- **Gambar tanpa ukuran:** logo & layar start diberi `width`/`height`.
- **Font Google** dimuat tanpa menahan tampilan pertama.

Yang belum (butuh build step atau alat tambahan, sengaja tidak dilakukan karena aturan "tanpa build step"):
- Logo hero PNG 201 KB (WebP bisa ±10 KB lebih kecil per gambar; butuh alat konversi).
- 14 file CSS & 18 file JS terpisah (bisa digabung dengan build step).

---

## 5. Ketahanan

| Uji | Hasil |
|---|---|
| Internet putus → pita merah "KONEKSI TERPUTUS"; tersambung lagi → pita hilang | ✅ |
| Sesi login kedaluwarsa (JWT expired) → "Sesi login sudah habis. Keluar, lalu masuk lagi." | ✅ (simulasi pesan) |
| Teks sangat panjang (360 emoji + 300 huruf + URL 900 huruf) di pengumuman → beranda HP tidak meluber | ✅ |
| Emoji di nama anggota, perihal surat, nama file arsip | ✅ |
| NIM salah (huruf, < 8 angka, tidak terdaftar) di Anggota, Profil, dan halaman absen | ✅ |
| Masukan > 1000 huruf (ditempel) → ditolak dengan pesan | ✅ |
| Penyimpanan browser diblokir (Safari "Block All Cookies") → website tetap jalan | ✅ (dulu bisa berhenti total) |

Diperbaiki: 9 tempat yang masih menampilkan pesan teknis Supabase (mis. "JWT expired", "new row violates row-level security")
sekarang memakai kalimat ramah; file > 50 MB → "File terlalu besar (maksimal 50 MB per file)".

---

## 6. Batas paket gratis (perkiraan untuk ±350 pengguna)

Batas resmi (dicek 17 Des 2026, bisa berubah: cek supabase.com/pricing & vercel.com/pricing):
- **Supabase Free:** database 500 MB, storage 1 GB, egress 5 GB/bulan (+5 GB cached), 50.000 MAU, **project dijeda setelah 1 minggu tidak aktif**.
- **Vercel Hobby:** 100 GB transfer/bulan, 1 juta edge request/bulan, **hanya untuk penggunaan non-komersial**; kalau terlampaui, Vercel bisa menjeda sampai 30 hari.

| Sumber daya | Perkiraan pemakaian | Batas | Aman? |
|---|---|---|---|
| Vercel transfer | 1 kunjungan pertama ≈ 0,5 MB. 350 orang × 30 kunjungan/bulan × 0,5 MB (anggap tanpa cache) ≈ **5 GB** | 100 GB | ✅ sangat aman |
| Vercel edge request | ≈ 25 permintaan/kunjungan × 10.500 kunjungan ≈ **260 ribu** | 1 juta | ✅ (bisa sesak kalau kunjungan ≥ 4× perkiraan) |
| Supabase database | teks saja: 324 anggota, ±35 ribu baris kehadiran/tahun, log ±100 ribu baris ≈ **< 50 MB** | 500 MB | ✅ |
| Supabase egress | beranda ≈ 20 KB/kunjungan (≈ 0,2 GB) + modul pengurus ≈ 0,3 GB + **unduhan Arsip** | 5 GB | ⚠️ tergantung Arsip |
| Supabase storage | arsip + tanda tangan | 1 GB | ⚠️ pantau bar kuota di Arsip |
| MAU (login) | ±30 pengurus (massa tidak login) | 50.000 | ✅ |

**Risiko & saran:**
1. **Unduhan file besar dari Arsip menghabiskan egress.** Contoh: 1 PDF 50 MB diunduh 100 orang = 5 GB = seluruh kuota sebulan. → Jangan sebar link file Arsip ke massa; untuk file yang dibagikan ke banyak orang (proposal, LPJ, foto) pakai Google Drive. Arsip website untuk penyimpanan internal pengurus.
2. **Storage 1 GB** cepat penuh oleh foto/video. → Biarkan centang "kompres" menyala, video jangan diunggah, PDF dikompres dulu (ilovepdf.com).
3. **Dijeda karena tidak aktif:** sudah ditangani workflow keep-alive (tiap 3 hari). Kalau GitHub Actions mati (misalnya repo tidak ada aktivitas 60 hari, GitHub mematikan jadwal), project bisa dijeda → cek tab Actions sebulan sekali.
4. **Tidak ada backup otomatis** di paket gratis → lihat bagian 7.

---

## 7. Panduan cadangan (backup) untuk Deo

> Supabase Free **tidak** menyediakan backup harian yang bisa kamu pulihkan sendiri. Jadi buat cadangan sendiri,
> minimal **seminggu sekali** dan **sebelum acara besar / sebelum mengubah database**.
> File cadangan berisi data pribadi 324 massa: simpan di folder Google Drive **khusus admin**
> atau `referensi/pribadi/` (sudah di-.gitignore). **Jangan pernah** di-commit, dikirim ke grup, atau ditempel ke chat AI.

### Cara A: paling mudah (tanpa terminal), ±10 menit
1. Website → **Anggota → tab EKSPOR → UNDUH EXCEL** (data umum; admin juga dapat kolom sensitif).
2. Website → **Absensi → REKAP → UNDUH EXCEL** (massa & pengurus).
3. Website → **Admin → FEEDBACK → UNDUH EXCEL** (masukan beta).
4. Supabase Dashboard → **Table Editor** → pilih tabel → tombol **Export → Export table as CSV**. Lakukan untuk:
   `anggota`, `anggota_sensitif`, `kehadiran`, `sesi_absen`, `surat`, `nomor_surat`, `notulen`, `tenggat`, `checklist`,
   `agenda`, `pengumuman`, `kartu`, `berkas`, `profiles`, `masukan`, `log`.
5. Supabase → **Storage** → bucket `arsip` dan `ttd` → pilih semua → **Download**.
6. Masukkan semuanya ke satu folder bernama tanggal, misalnya `cadangan-2026-12-20`, lalu zip.

### Cara B: satu file lengkap (pakai terminal di laptopmu), ±5 menit
1. Supabase → **Connect** (tombol di atas) → **Session pooler** → salin connection string
   (`postgresql://postgres.rrhhtuvxtygpnwnkpqno:[YOUR-PASSWORD]@...pooler.supabase.com:5432/postgres`).
   Password database bisa di-reset di Project Settings → Database (tidak dipakai website, jadi aman di-reset).
2. Di Terminal (bukan di chat dengan Claude):
   ```
   mkdir -p ~/Documents/steir26-sekretariat/referensi/pribadi/cadangan
   cd ~/Documents/steir26-sekretariat/referensi/pribadi/cadangan
   pg_dump "TEMPEL_CONNECTION_STRING_DI_SINI" --schema=public --no-owner -f cadangan-$(date +%F).sql
   ```
   Ketik password sendiri saat diminta. Kalau muncul error *server version mismatch*: `brew install postgresql@17`
   lalu ulangi dengan `/opt/homebrew/opt/postgresql@17/bin/pg_dump ...`.
3. File storage (Arsip) tetap diunduh lewat Dashboard (Cara A langkah 5).

### Memulihkan
- Satu tabel terhapus/rusak: Table Editor → tabel → **Insert → Import data from CSV**.
- Semua hilang: buat project baru → jalankan file `supabase/*.sql` berurutan (lihat README) → impor CSV per tabel,
  atau `psql "CONNECTION_STRING_BARU" -f cadangan-YYYY-MM-DD.sql`.

### Jangan
- Jangan buat backup otomatis lewat GitHub Actions: repo ini **public**, jadi file hasil backup bisa terbaca orang lain.
- Jangan simpan connection string berisi password di file proyek.
