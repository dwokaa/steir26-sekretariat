# Sekretariat STEI-R 26

Website Sekretariat STEI-R ITB Angkatan 2026, bergaya pixel art 16-bit.
Massa umum bisa membaca beranda tanpa login; pengurus login untuk mengubah data.

- **Tampilan:** HTML + CSS + JavaScript biasa (tanpa framework, tanpa build step)
- **Backend:** [Supabase](https://supabase.com) (database, login, storage)
- **Hosting:** [Vercel](https://vercel.com). Setiap `git push` ke `main` otomatis tayang.

Logo asli: Dena Nathania Calya · Adaptasi pixel: Sekretariat STEI-R 26

---

## Menjalankan di laptop

```bash
cd ~/Documents/steir26-sekretariat
python3 -m http.server 5500
```

Lalu buka <http://localhost:5500>. Tekan `Ctrl + C` di Terminal untuk berhenti.

Selama `js/config.js` masih kosong, website berjalan dalam **mode pratinjau**:
semua data diambil dari `js/data-contoh.js`, dan login belum aktif.

## Isi folder

```
index.html              beranda (satu-satunya halaman untuk sekarang)
css/style.css           semua tampilan: warna Siang/Malam, panel, tombol, efek, HP
js/config.js            URL + kunci anon Supabase (kunci anon memang publik)
js/data-contoh.js       data pura-pura untuk mode pratinjau
js/suara.js             efek suara chiptune (Web Audio, tanpa file audio)
js/karakter.js          animasi sprite 5 karakter gajah
js/app.js               logika beranda
js/akun.js              login, register, peran
js/surat.js             modul Surat (Mail Room)
js/admin.js             panel admin + halaman log
js/anggota.js           modul Anggota (Party Roster) + form isi data
js/absensi.js           modul Absensi (Check-in) + halaman absen peserta
js/tugas.js             modul Tugas (Quest Board) + Kalender (World Map)
js/notulen.js           modul Notulen (Save File) + draf AI
js/arsip.js             modul Arsip (Vault) + kompresi foto + kuota
js/cari.js              pencarian global (Ctrl+K)
js/notifikasi.js        lonceng notifikasi
js/profil.js            dialog profil & ganti password
js/kelola.js            EDIT MODE: kelola pengumuman, agenda, Party Stats
js/tentang.js           halaman publik Tentang STEI-R 26
js/masukan.js           BETA: pita beta, form masukan & testimoni (#masukan), daftar masukan admin
js/form.js              modul Form (pembuat form ala Google Form) + halaman isi #form?id=N
js/lokal.js             simpan/baca localStorage dengan aman (try/catch)
css/surat.css           tampilan modul Surat
supabase/modul-surat.sql  tabel + aturan akses modul Surat
supabase/migrasi-testimoni.sql  tabel masukan BETA + fungsi kirim_masukan (guest)
supabase/migrasi-form.sql       modul Form: tabel form, jawaban, unggahan + fungsi untuk pengisi (guest)
CEK-BETA.md             laporan pemeriksaan sebelum beta (keamanan, fungsi, tampilan, kuota, cadangan)
BETA-LAUNCH.md          paket peluncuran beta (checklist, pesan ajakan, skenario tester)
assets/                 paket desain (logo, karakter, ikon, UI, banner)
supabase/schema.sql     tabel, fungsi peran, trigger log
supabase/policies.sql   aturan akses (Row Level Security)
supabase/functions/     Edge Function reset-password (khusus admin), ttd-sekali (TTD sekali pakai)
.github/workflows/      keep-alive.yml (menyapa Supabase tiap 3 hari)
```

## Memasang Supabase (sekali saja)

1. Buat proyek di supabase.com. Nama `steir26-sekretariat`, region **Southeast Asia (Singapore)**.
   Simpan password database di password manager. Jangan kirim ke siapa pun.
2. **SQL Editor > New query**: tempel isi `supabase/schema.sql`, lalu **Run**.
3. Query baru: tempel isi `supabase/policies.sql`, lalu **Run**.
4. **Authentication > Sign In / Providers > Email**: matikan **Confirm email**.
   Login memakai email semu `username@steir26.local` yang tidak bisa menerima email.
5. **Project Settings > API**: salin **Project URL** dan kunci **anon public** ke `js/config.js`.
   Kunci **service_role** jangan pernah disalin ke kode.
6. Register akun sendiri lewat website, lalu jadikan admin pertama lewat SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where username = 'USERNAME_KAMU';
   ```
   (Admin pertama proyek ini: `dwdeo.oka`, sudah admin.) Pendaftar lain disetujui lewat menu **Admin** di website.
7. Edge Function `reset-password`: **Edge Functions > Deploy a new function > Via Editor**,
   beri nama `reset-password`, lalu tempel isi `supabase/functions/reset-password/index.ts`.
   (Atau lewat Supabase CLI: `supabase functions deploy reset-password`.)

## Modul Surat

Setelah langkah di atas, jalankan `supabase/modul-surat.sql`, lalu `supabase/migrasi-surat-nomor.sql` di SQL Editor (sekali saja).
Isinya tabel surat, template, buku nomor (anti-bentrok), tanda tangan, dan bucket privat `ttd`.

- **Nomor surat:** `NNN/STEI-R/<bulan romawi>/<tahun>`. Bulan & tahun diambil dari hari tombol AMBIL NOMOR ditekan. Urutan lanjut dari arsip (nomor terakhir arsip 023, jadi mulai 024).

- **CETAK / PDF:** membuka jendela cetak browser. Pilih "Simpan sebagai PDF" untuk mendapat file PDF.
- **UNDUH WORD:** file `.docx` asli (pustaka `docx` dari CDN). Logo dan gambar tanda tangan menempel di file.
- **Mail merge:** unggah CSV, lalu tulis `{{nama_kolom}}` di kolom mana pun.
- **TTD sekali pakai:** tombol INSERT TANDA TANGAN (SEKALI PAKAI) di editor surat. Gambar diunggah (latar putih
  otomatis transparan) atau digambar langsung, lalu dikunci ke SATU surat: tidak masuk pustaka TTD, tidak bisa dipakai
  surat lain, dan tidak bisa diganti setelah surat FINAL (bernomor tanpa persetujuan) atau DISETUJUI. File disimpan di
  `ttd/ttd-sekali/<id surat>/` dan hanya bisa dibuka lewat Edge Function `ttd-sekali` (link 5 menit, khusus pengurus).
  Pasang: jalankan `supabase/migrasi-ttd-sekali.sql`, lalu deploy `supabase/functions/ttd-sekali` (tanpa kunci baru:
  `supabase functions deploy ttd-sekali`, atau Edge Functions > Deploy a new function > Via Editor, nama `ttd-sekali`).
  Catatan jujur: siapa pun yang bisa melihat surat tetap bisa melihat gambarnya; fitur ini mencegah pemakaian ulang
  di website, bukan screenshot.

## Modul Anggota

Jalankan `supabase/modul-anggota.sql`, lalu `supabase/migrasi-anggota-sensitif.sql` di SQL Editor (sekali saja). Setelah itu:

- **IMPOR:** unggah `.xlsx`/`.csv` data massa. Kolom ditebak otomatis dari judul kolom Google Form.
- **CEK BELUM ISI:** unggah respons Google Form, lalu unduh `Belum_<kegiatan>.xlsx` (No, NIM, Nama, Nomor WA, Link WA).
- **EKSPOR:** pilih kolom, lalu unduh Excel/CSV.
- Data sensitif (tanggal lahir, alamat Jatinangor, kesehatan, agama, kontak darurat) ada di tabel terpisah `anggota_sensitif` yang hanya bisa dibaca admin.
- **Form isi data mandiri `#isi-data`** (tanpa login, dinyalakan lagi 17 Des 2026): untuk massa yang belum terdaftar.
  Pasang `supabase/migrasi-isi-data-lagi.sql`. NIM 8 angka, NIM ganda ditolak tanpa menampilkan data pemiliknya,
  maksimal 30 isian / 10 menit, isian ditandai BARU sampai dicek pengurus. Tanggal lahir, alamat, kesehatan & kontak
  darurat masuk `anggota_sensitif` (khusus admin). Di tab Anggota: SALIN LINK, dan admin bisa BUKA/TUTUP FORM.

## Modul Absensi

Jalankan `supabase/modul-absensi.sql`, lalu `supabase/migrasi-absensi-lokasi.sql` di SQL Editor (setelah modul-anggota.sql).

- Pengurus membuat sesi di menu **Absensi**: jam dibuka, batas terlambat, jam ditutup, lalu titik lokasi (GPS HP atau **PILIH DI PETA**) dan radius (bawaan 100 m).
- QR dan link sesi statis: `/?s=<sesi>#absen`. Boleh dibagikan sebelum acara; absen hanya diterima saat sesi dibuka (dicek fungsi database `absen_lokasi`).
- Peserta mengetik NIM, dan lokasi HP-nya dicatat. Di dalam radius = **VALID**. Di luar radius atau izin lokasi ditolak = tetap tercatat, tapi **TIDAK VALID**. Pengurus bisa mengubah tandanya di daftar hadir.
- Link yang sama dipakai untuk mengajukan izin.
- Sesi **Pengurus** memakai NIM yang diisi tiap pengurus di dialog PROFIL. Tab REKAP bisa menampilkan sesi massa atau sesi pengurus.

## Modul Tugas

Jalankan `supabase/modul-tugas.sql` di SQL Editor. File ini menambah kolom ke tabel `tenggat`, jadi Quest Log di beranda dan modul Tugas memakai data yang sama. Guest hanya melihat tugas publik.

- Tampilan: DAFTAR, KANBAN, KALENDER, dan TEMPLATE CHECKLIST.
- Pengingat ada di website: angka di menu Tugas, panel di atas daftar, dan dialog sekali sehari untuk PIC.
- Menu **Kalender** menggabungkan tenggat dan agenda, dan terbuka untuk semua orang.

## Modul Notulen

Jalankan `supabase/modul-notulen.sql` di SQL Editor. Notulen hanya bisa dibaca pengurus.

- Template lengkap, pencarian, SALIN UNTUK WA, peserta otomatis dari sesi absensi, action item → tugas.
- **Draf AI (opsional, berbayar):** Edge Function `draf-notulen`. Pasang sekali dari Terminal di folder proyek:
  ```
  supabase secrets set ANTHROPIC_API_KEY=<kunci dari console.anthropic.com>   # ketik sendiri, jangan di-commit
  supabase functions deploy draf-notulen
  ```
  Tanpa langkah ini, tombol AI memberi tahu "AI belum dipasang" dan cara gratis (SALIN PROMPT → claude.ai) tetap bisa dipakai.

## Modul Arsip

Jalankan `supabase/modul-arsip.sql` di SQL Editor. File ini membuat tabel `berkas`, bucket privat `arsip` (maks 50 MB per file), dan fungsi kuota `pemakaian_storage()`. Arsip hanya untuk pengurus.

- Unggah banyak file sekaligus, 10 kategori, filter angkatan (arsip warisan), pencarian, unduh, dan hapus.
- Foto dikompres di browser sebelum diunggah. PDF diunggah apa adanya.
- Bar kuota menghitung semua file di Storage (termasuk tanda tangan) terhadap batas 1 GB paket gratis.

## Modul Form

`supabase/migrasi-form.sql` sudah terpasang (18 Des 2026). Untuk proyek baru: pasang sekali. Sebelum dipasang, menu Form menampilkan "menunggu pemasangan database" dan bagian lain website tetap jalan. Tidak butuh Edge Function atau kunci rahasia.

- **Pengurus (menu FORM):** + FORM BARU atau mulai dari 4 template (Pendaftaran Panitia, Survei Kepuasan Acara, Pendataan Ukuran Baju, Konfirmasi Kehadiran). Semua tipe pertanyaan: singkat, paragraf, pilihan ganda, kotak centang, dropdown, tanggal, jam, skala 1–5, angka (min/maks), unggah file.
- **Bagian & lompat bagian:** tiap bagian punya aturan "setelah bagian ini"; pilihan ganda/dropdown bisa melompat ke bagian lain atau langsung kirim berdasarkan jawaban.
- **Pengaturan:** jam buka–tutup (WIB), kuota (form tutup otomatis saat penuh), tombol TUTUP, "sekali per NIM (bisa diedit)" atau "berkali-kali", data Anggota yang ikut (nama+NIM+jurusan, atau + No HP & ID LINE), gambar header, pesan terima kasih.
- **Bagikan:** SALIN LINK (`https://steir26-sekretariat.vercel.app/#form?id=N`) atau SALIN PESAN WA.
- **Massa (tanpa login):** buka link → ketik NIM → nama tampil tersamar ("Andi C*** P***") + tombol BUKAN SAYA? (lapor ke admin) → isi per bagian → KIRIM. 10 NIM salah dari satu perangkat di satu form = perangkat itu diblokir di form itu. EDIT JAWABAN hanya dari perangkat yang dipakai mengisi (token rahasia di browser).
- **Hasil:** tab JAWABAN (tabel, hapus jawaban: pembuat form/admin), REKAP (pie untuk pilihan ganda/dropdown, batang untuk kotak centang/skala, ringkasan angka, daftar teks), BELUM MENGISI (dibanding daftar Anggota + SALIN DAFTAR), UNDUH EXCEL/CSV, unduh file unggahan (link berlaku 5 menit).
- **Unggahan:** bucket privat `form-unggahan` (maks 10 MB; PDF/JPG/PNG/DOCX). Guest hanya bisa mengunggah ke lokasi yang baru diizinkan server (15 menit). File ikut terhapus saat jawaban/form dihapus; file yang tidak jadi dipakai dibersihkan saat pengurus membuka hasil. Server menolak unggahan baru kalau total Storage > 900 MB (batas gratis 1 GB).
- **Notifikasi lonceng** untuk pembuat form: kuota hampir penuh (90%), kuota penuh, form ditutup orang lain. Laporan "Bukan saya?" masuk ke lonceng admin.
- Semua aturan (wajib, tipe, pilihan, kuota, jam, sekali/berkali, ukuran & tipe file, rem spam) diperiksa ulang di server.

## Pencarian global

Tombol 🔍 di bar atas (atau Ctrl+K / tombol "/") membuka satu kotak cari untuk semua modul. Guest hanya mencari data publik. Kodenya ada di `js/cari.js`. Sumber data per modul diatur di daftar `SUMBER_CARI`, jadi modul baru cukup ditambah satu entri.

## Cache gambar (vercel.json)

File di `assets/` disimpan browser selama 1 hari (lalu diperbarui diam-diam di latar), supaya kunjungan berikutnya lebih cepat. Kalau mengganti gambar dan ingin langsung terlihat oleh semua orang, beri nama file baru (misalnya `logo-v2.png`). File `js/` dan `css/` tidak di-cache lama, jadi perubahan kode langsung tayang.

## Halaman Tentang

`/#tentang` (tautan di kaki halaman) adalah halaman publik tanpa login: makna logo, 4 pilar jurusan dengan karakternya, filosofi warna, dan tipografi, diambil dari brosur karya Dena Nathania Calya. Teksnya langsung di `index.html` (cari `layar-tentang`), jadi bisa diubah tanpa database.

## Kelola beranda (EDIT MODE)

Pengurus yang login melihat tombol **✎ KELOLA** di bagian Party Stats, Event Schedule, dan News Board beranda (atau buka `/#kelola`). Di sana pengumuman, agenda, dan kartu Party Stats bisa ditambah, diubah, dan dihapus (`js/kelola.js`). Tidak perlu SQL tambahan: izin menulis untuk pengurus sudah ada di `policies.sql`, dan setiap perubahan tercatat di Log. Tenggat (Quest Log) diatur di modul Tugas.

## Profil

Klik avatar + nama di kanan atas (setelah login): ganti nama tampilan, avatar karakter, dan password sendiri (`js/profil.js`). Username, role, dan jabatan hanya bisa diubah admin; ini dijaga trigger `jaga_profil` di database.

## Masukan & testimoni BETA

Jalankan `supabase/migrasi-testimoni.sql` di SQL Editor (sekali saja). Siapa saja bisa mengisi form di `#masukan` tanpa login
(maks 5 kiriman per 10 menit per perangkat). Hanya admin yang bisa membaca, menyaring, mengunduh (Excel/CSV), dan menghapus
masukan di menu **Admin → FEEDBACK**. Halaman `#privasi` menjelaskan data yang disimpan. Cara mencadangkan data: `CEK-BETA.md` bagian 7.

## Pengingat email (opsional)

Email pengingat tenggat (H-3, H-1, hari-H) ke PIC tugas yang sudah mengisi email asli di dialog PROFIL.

1. Jalankan `supabase/migrasi-pengingat-email.sql` di SQL Editor.
2. Daftar gratis di [resend.com](https://resend.com), buat API key. Untuk mengirim ke email orang lain, Resend meminta domain sendiri yang diverifikasi; tanpa domain, email hanya bisa dikirim ke email pemilik akun Resend (cukup untuk mencoba).
3. Supabase → **Edge Functions → Secrets**: isi `RESEND_API_KEY` dan `EMAIL_PENGIRIM` (contoh `Sekretariat STEI-R 26 <onboarding@resend.dev>`). Kunci diketik sendiri di Supabase, jangan ditempel ke chat.
4. Deploy fungsi: **Edge Functions → Deploy a new function → Via Editor**, nama `pengingat-email`, tempel isi `supabase/functions/pengingat-email/index.ts`.
5. Selesai. GitHub Actions `pengingat-email.yml` memanggilnya setiap hari pukul 07.07 WIB (bisa dicoba manual: tab Actions → Pengingat email → Run workflow).

## Notifikasi lonceng

Jalankan `supabase/modul-notifikasi.sql` di SQL Editor (setelah modul Surat, Absensi, dan Tugas). Trigger database membuat notifikasi otomatis; website (`js/notifikasi.js`) hanya membaca dan menandai dibaca. Setiap orang hanya bisa membaca notifikasinya sendiri.

## Deploy ke Vercel

1. Push repo ini ke GitHub.
2. vercel.com > **Add New > Project** > pilih repo ini.
3. Framework Preset **Other**. Build Command dan Output Directory dikosongkan. Lalu **Deploy**.
4. Selesai: website tayang di `https://<nama-proyek>.vercel.app`. Setiap push ke `main` otomatis memperbarui.

## Keep-alive (supaya Supabase gratis tidak di-pause)

Di GitHub: **Settings > Secrets and variables > Actions > New repository secret**, isi:

| Nama | Isi |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | kunci anon |

Cek di tab **Actions > Keep-alive Supabase > Run workflow**.
Catatan: GitHub menghentikan jadwal otomatis kalau repo tidak ada commit selama 60 hari.
Kalau itu terjadi, cukup klik **Enable workflow** di tab Actions.

**Kalau proyek terlanjur di-pause:** buka dashboard Supabase dan klik **Restore project**.
Datanya tidak hilang.

## Aturan keamanan

- Kunci `service_role` **tidak pernah** ada di kode ini. Edge Function membacanya dari server Supabase.
- Semua tabel memakai Row Level Security. Guest hanya bisa membaca tabel beranda.
- Data pribadi (data massa, surat berisi HP/NIM) disimpan di `referensi/pribadi/`.
  Folder itu tidak ikut ke GitHub (lihat `.gitignore`).

## Serah terima ke pengurus berikutnya

Proyek Supabase bisa dipindahkan ke organisasi lain (**Organization settings > Transfer project**),
dan proyek Vercel ke akun/tim lain (**Settings > Transfer**). Repo GitHub bisa di-transfer
dari **Settings > Danger Zone > Transfer ownership**.
