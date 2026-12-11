# Brief - Redesign Pixel dan Website Sekretariat STEI-R 26

Dec 11, 2026 · @Deo

Mode Mendalam · 140 pertanyaan dijawab dalam 14 ronde · Kategori: desain grafis, website, organisasi

## 1. Ringkasan

Website Sekretariat STEI-R ITB Angkatan 2026 dibangun ulang sebagai website publik sungguhan bergaya pixel art 16-bit, dengan mode Siang dan Malam, login pengurus, dan akses baca untuk massa umum. Pekerjaan ini juga menghasilkan identitas visual pixel lengkap: logo pixel glow-in-the-dark dalam 5 versi, 5 karakter gajah chibi, dan paket aset siap pakai untuk website, media sosial, dan kampanye. Penggunanya pengurus inti sekretariat (sebagai editor) dan seluruh massa STEI-R (sebagai pembaca). Proyek ini menjadi alat kerja badan pengurus, bahan kampanye calon sekretaris angkatan/himpunan, dan portofolio exchange. Tenggat awal 1–2 hari, tapi kualitas dan kelengkapan didahulukan di atas kecepatan.

**Pembagian kerja:** Claude membuat aset dan kode, lalu Deo memindahkan proyek ke Claude Code untuk deploy dan pengembangan modul berikutnya.

## 2. Tujuan dan ukuran keberhasilan

- **Tujuan utama:** website tidak terasa generik, sehingga pengurus senang dan rutin memakainya.
- **Tujuan sampingan:** karya portofolio desain dan web untuk program exchange, sekaligus bahan kampanye sekretaris angkatan/himpunan.
- **Taruhan:** sangat penting bagi badan pengurus.
- **Kriteria selesai:**
  - Semua aset di Lingkup tersedia dalam format SVG, PNG ukuran asli, dan PNG 8x.
  - Website tampil di URL publik.
  - Pengurus bisa register, login, dan mengubah data; guest bisa membaca tanpa login.
  - Mode Siang/Malam berfungsi.
- **Kriteria bagus:** ditentukan sendiri oleh Deo saat review. Hal yang paling harus sempurna adalah **tampilan website**.
- **Yang bisa mengecewakan:** belum disebutkan; akan dilihat saat review.

## 3. Pengguna dan peran

| Peran | Siapa | Bisa melakukan |
| --- | --- | --- |
| Admin | Deo dan pengurus yang ditunjuk (lebih dari satu) | Semua hal, menyetujui pendaftar, mereset password, mengatur peran |
| Pengurus | Pengurus inti sekretariat (sekitar 5–15 orang) | Menambah dan mengubah data semua modul, melihat log, notulen, dan data anggota |
| Menunggu | Orang yang sudah register tapi belum disetujui admin | Sama dengan Guest, ditambah layar "Menunggu persetujuan Party Leader" |
| Guest | Massa umum STEI-R, tanpa login | Membaca beranda (ringkasan, tenggat, agenda, pengumuman). Tidak bisa melihat log, notulen, atau data pribadi anggota. |

Perangkat utama adalah laptop; HP harus tetap nyaman dipakai. Sapaan karakter memakai "STEIR26" untuk semua orang, misalnya "Selamat sore, STEIR26!".

## 4. Lingkup

### Aset desain (paket ZIP)

| Wajib | Kalau sempat | Tidak dibuat |
| --- | --- | --- |
| Logo utama setia ke aslinya, versi Malam (glow) dan Siang (outline) | Cover sorotan IG (6 ikon modul) | Stiker WA |
| 4 tafsir ulang logo: Emblem Ganesha, Title screen "PRESS START", Monogram 26, Inti energi |  | Banner LinkedIn |
| Logo bulat 1080×1080 |  |  |
| Banner website 1600×400, Siang dan Malam |  |  |
| Post IG 1080×1350, Story IG 1080×1920, latar Zoom/Discord 1920×1080 |  |  |
| 5 karakter (Ganesha, EP, ET, EL, EB) × 7 pose, dalam GIF dan sprite sheet |  |  |
| Ikon modul pixel, favicon, kursor |  |  |
| Elemen UI (tombol, kotak dialog RPG, border) dalam PNG untuk Canva/PPT |  |  |
| Pola latar pixel, partikel petir |  |  |
| Satu lembar panduan merek (PNG/PDF) |  |  |
| Info font beserta tautannya |  |  |

### Website: halaman dan fitur lintas modul

- **Wajib:**
  - Layar "PRESS START" (sekali per sesi)
  - Beranda pixel
  - Login dan register pengurus, dengan persetujuan admin
  - Profil pengurus dengan avatar karakter
  - Pencarian global
  - Notifikasi lonceng
  - Pengumuman
  - Kalender bulanan
  - Halaman Log (khusus pengurus)
- **Nanti:** halaman publik "Tentang STEI-R 26".

### Fitur modul

Pada tahap pertama, setiap modul cukup punya menu dan layar desain. Fungsinya dibuat bertahap dengan urutan: **Surat, Anggota, Absensi, Tugas, Notulen, Arsip**.

| Modul | Wajib (versi pertama modul) | Nanti |
| --- | --- | --- |
| Surat | Template dari arsip surat lama (peminjaman ruang, undangan, permohonan dana/sponsor, izin kegiatan, dan jenis lain yang ditemukan di arsip); nomor otomatis anti-bentrok; hasil PDF dan Word; tanda tangan scan ditempel otomatis (dengan izin pemiliknya); persetujuan opsional per surat; mail merge; buku agenda surat keluar dan masuk; pencarian |  |
| Anggota | Data lengkap (data sensitif hanya untuk admin); impor dari Excel/CSV; form isi mandiri dengan cek NIM ganda; fitur "Belum Isi/Vote/TTD" (cocokkan respons Google Form dengan data massa); ekspor sesuai keperluan; data pribadi hanya untuk pengurus | Riwayat keaktifan |
| Absensi | Untuk pengurus dan massa; QR berganti tiap 30 detik + NIM; cek lokasi; status Hadir / Terlambat / Izin / Tanpa Keterangan; izin diisi peserta; rekap persentase; daftar hadir PDF; ekspor Excel; tanpa unsur game | Peringatan kehadiran rendah |
| Notulen | Template lengkap; peserta otomatis dari absensi; action item menjadi tugas; draf notulen dengan AI dari rekaman/transkrip; pencarian; tombol salin untuk WA; hanya untuk pengurus |  |
| Tugas | Daftar, Kanban, kalender; prioritas ⚡ sampai ⚡⚡⚡; pengingat di website; template checklist birokrasi (misalnya alur peminjaman ruang) | Pengingat lewat email |
| Arsip | Supabase Storage; arsip warisan angkatan sebelumnya; kategori: Surat keluar, Surat masuk, Proposal, LPJ, RAB, Notulen, Juknis/SOP, Data massa, Desain/logo, Dokumentasi; kompresi file dan indikator kuota | Serah terima: tidak dibuat |

### Beranda

- **Party Stats (Ringkasan):** kartu berupa status RPG, dengan bar yang muncul kalau target diisi.
- **Quest Log (Tenggat):** tenggat dengan prioritas ⚡, efek "QUEST COMPLETE" saat selesai, dan glitch merah untuk yang terlambat.
- **Event Schedule (Agenda):** jadwal mingguan; di HP, agenda hari ini tampil paling atas.
- **Pengumuman.**
- Data lama dari website artifact ikut dipindahkan.

## 5. Batasan dan sumber daya

- **Tenggat:** 1–2 hari untuk aset dan kode awal. Urutan prioritas: kualitas visual, kelengkapan aset, lalu kecepatan. Kalau waktu mepet, mode Malam dikerjakan lebih dulu.
- **Anggaran:** Rp0 untuk sekarang. Uang kas nanti untuk domain sendiri dan, kalau perlu, Supabase Pro (sekitar $25/bulan, langganan bulanan).
- **Platform:** GitHub (kode), Vercel (tampilan, subdomain gratis `.vercel.app`), Supabase paket gratis (database, login, storage 1 GB). Semuanya memakai akun pribadi Deo.
- **Hak cipta:** gaya pixel 16-bit orisinal. Tidak memakai karakter, logo, atau font milik Nintendo, Undertale, atau Marvel, dan tidak menyalin sprite GraphicRiver. Nuansa "Asgard" dibuat sebagai kota emas di atas awan ala mitologi Nordik.
- **Kredit:** "Logo asli: Dena Nathania Calya · Adaptasi pixel: Sekretariat STEI-R 26".

**Bahan yang sudah ada:**

- Brosur "Makna & Cerita Logo" karya Dena Nathania Calya, berisi palet, filosofi warna, 4 pilar jurusan, dan tagline.
- Logo PNG dan banner lama.
- Referensi gaya: sprite rusa 16-bit, petir glow Dovetail, dan cahaya ala Undertale (ss).
- Arsip surat di laptop (`Documents/Angkatan dan Organisasi/Angkatan STEI-R 2026`) dan Google Drive.
- File `DATA MASSA STEI-R 2026` (xlsx/csv) dan file-file `Belum_*.xlsx`.

## 6. Spesifikasi visual

### Palet

Enam warna resmi dari brosur logo, ditambah hijau untuk EB:

| Peran | Hex |
| --- | --- |
| Merah gajah (keberanian dan tekad) | #CF2D2C, gelap #972121 |
| Biru fakultas (ketenangan) | #2F8ACC, gelap #1F5985 |
| Kuning petir | #FCE977, emas #FBB310 |
| Hijau EB (tambahan) | ditentukan saat membuat palet |
| Latar Siang | krem hangat sekitar #FFF8E7 |
| Latar Malam | hitam pekat (varian biru malam dan ungu kehitaman dicoba dulu) |

Palet dibatasi sekitar 16 warna, termasuk gradasinya, untuk semua aset.

### Logo

- **Logo utama** setia ke komposisi asli: gajah merah membentuk huruf S, angka 26, TE, petir sebagai I, R, dan 4 ikon jurusan (EP segitiga, ET menara, EL petir, EB hati dengan garis detak). Lebar grid sekitar 96 px (16-bit).
- **Glow:** setiap elemen menyala dengan warnanya sendiri, dan petir menjadi yang paling terang.
- **Versi Siang:** tanpa glow, dengan outline gelap tebal.
- **4 tafsir ulang:**
  - Emblem Ganesha (lencana bulat)
  - Title screen dengan "PRESS START" dan tagline
  - Monogram 26 + petir
  - Inti energi: petir dalam lingkaran cahaya, dengan 4 ikon jurusan mengorbit
- **Tagline** "Seek. Think. Explore. Innovate. Rise" muncul di semua aset utama.
- **Motif utama:** petir pixel yang bersinar (menggantikan hati pixel).

### Karakter

- 5 gajah chibi (tinggi 2–3 kepala), sprite 48×48 px.
- Nama diusulkan Claude; kalau Deo kurang suka, cukup pakai nama Ganesha/EP/ET/EL/EB.
- Kepribadian dipilihkan sesuai jurusan.

| Karakter | Konsep | Warna aksen | Kepribadian |
| --- | --- | --- | --- |
| Ganesha | Ksatria berzirah emas yang memegang petir, tetap lucu | Emas | Pemimpin yang hangat |
| EP (Tenaga Listrik) | Helm proyek, sarung tangan isolasi, gulungan kabel | Merah | Tegas, kuat |
| ET (Telekomunikasi) | Headset dengan antena, gelombang sinyal | Biru | Suka mengobrol |
| EL (Elektro) | Kacamata pelindung, solder, chip IC | Kuning | Ulik, iseng |
| EB (Biomedis) | Jas lab, stetoskop, monitor detak | Hijau | Peduli, teliti |

**Pose untuk semua karakter:** diam (2 frame), senang, panik, tidur, melambai, berjalan (4 frame), dan avatar wajah. Karakter muncul secara acak di semua peran: menyapa, keadaan kosong, notifikasi, dan saat tenggat terlambat.

### Tema dan UI

- **Mode:**
  - **Siang "Asgard":** kota emas di atas awan, hangat.
  - **Malam:** gelap, dengan glow dan partikel petir yang bergerak halus.
  - Website dibuka dalam mode Malam secara default, dan pilihan manual pengguna diingat.
  - Pergantian mode diiringi kilatan petir.
- **Tata letak:**
  - Bergaya layar game: bar status di atas (logo mini, nama situs, tanggal, "⚡ n QUEST", tombol suara, Siang/Malam, nama pengguna).
  - Di laptop, menu RPG vertikal dengan kursor petir; di HP, hotbar di bawah.
  - Di layar lebar, layar game di tengah dengan pemandangan pixel di sisinya.
- **Komponen:**
  - Panel berupa kotak dialog RPG, dan tombol berupa blok yang "turun" saat ditekan.
  - Judul bagian pakai istilah game dengan keterangan bahasa Indonesia di bawahnya.
  - Kartu ringkasan berupa status RPG.
- **Teks:**
  - Font pixel untuk judul, angka, dan tombol (Pixelify Sans atau Silkscreen); font sans untuk isi, minimal 15 px, kontras sesuai standar.
  - Dialog karakter muncul huruf demi huruf.
  - Bahasa karakter: Indonesia santai dengan istilah game bahasa Inggris.
- **Efek:**
  - Glitch merah hanya untuk tenggat yang terlambat.
  - "QUEST COMPLETE!" sekitar 1,5 detik saat tenggat selesai.
  - Dialog konfirmasi YA/TIDAK sebelum menghapus.
- **Suara dan kursor:**
  - Efek suara synth chiptune nyala secara default, dengan tombol bisu yang diingat. Tanpa musik latar.
  - Kursor pixel (di laptop).
  - Ukuran pixel menyesuaikan layar, minimal 2x.

## 7. Spesifikasi teknis

### Stack

| Bagian | Pilihan | Alasan |
| --- | --- | --- |
| Tampilan | HTML, CSS, dan JavaScript biasa (tanpa framework, tanpa build step), dengan komentar bahasa Indonesia | Mudah dipahami dan diubah Deo sendiri |
| Database dan login | Supabase (Postgres, Auth, Storage, Edge Functions); `supabase-js` dimuat dari CDN | Gratis, login aman, aturan akses dijaga di server |
| Hosting | Vercel, terhubung ke repo GitHub; setiap `git push` otomatis memperbarui website | Gratis, alamat `.vercel.app`, domain bisa ditambahkan nanti |
| Aset | SVG, PNG ukuran asli, dan PNG 8x; GIF; sprite sheet PNG + JSON | Tajam di semua ukuran |
| Suara | Web Audio API (synth chiptune), tanpa file audio | Tanpa urusan lisensi |

### Login dan keamanan

- **Register:** dengan username dan password. Di balik layar, Supabase Auth memakai email semu `username@steir26.local`, tanpa verifikasi email.
- **Status pendaftar:** setelah register, statusnya `menunggu` sampai disetujui admin.
- **Reset password:** lewat admin, dengan tombol di panel admin yang memanggil Edge Function. Pengguna yang lupa password menghubungi admin.
- **Aturan akses (Row Level Security) di setiap tabel:**
  - Guest (anon) hanya bisa membaca tabel beranda.
  - Pengurus bisa menulis.
  - Log, notulen, dan data pribadi anggota hanya bisa dibaca pengurus.
  - Kolom sensitif (pantangan makanan, kontak darurat) hanya bisa dibaca admin.
- **Kunci:**
  - Kunci `anon` boleh ada di kode tampilan.
  - Kunci `service_role` hanya disimpan di secret Edge Function, dan **tidak boleh di-commit ke GitHub**.
- **Log:** dicatat otomatis oleh trigger database setiap ada tambah, ubah, hapus, atau selesai. Isinya siapa, kapan, apa, tabel, dan id.

### Tabel awal (fase website)

| Tabel | Kolom utama |
| --- | --- |
| `profiles` | id (= auth user), username, display\_name, jabatan, avatar (ganesha/ep/et/el/eb), role (admin/pengurus/menunggu) |
| `kartu` | id, label, nilai, satuan, target, ket, warna, urut |
| `tenggat` | id, judul, tanggal, kategori, pic, prioritas (1–3), selesai |
| `agenda` | id, nama, tanggal, mulai, selesai, lokasi, jenis |
| `pengumuman` | id, judul, isi, mulai\_tampil, selesai\_tampil |
| `notifikasi` | id, untuk\_user, pesan, tautan, dibaca |
| `log` | id, waktu, user\_id, aksi, tabel, objek\_id, ringkasan |

Tabel modul (`surat`, `nomor_surat`, `template_surat`, `anggota`, `kegiatan`, `sesi_absen`, `kehadiran`, `notulen`, `tugas`, `checklist`, `berkas`) mengikuti spesifikasi Dasbor Sekretariat dan dibuat bertahap per modul.

### Catatan teknis per modul

- **Surat:**
  - Penomoran memakai fungsi database dengan kunci, supaya nomor tidak pernah dobel. Di arsip ditemukan nomor 023/STEI-R/X/2026 terpakai dua kali.
  - Format `NNN/STEI-R/<romawi>/<tahun>`, dengan nomor urut berjalan terus untuk seluruh angkatan dan semua pengirim.
  - Struktur template dari arsip:
    - Kop: ITB, nama pengirim, alamat Jatinangor
    - Nomor dan Hal, tempat dan tanggal, Kepada Yth., pembuka
    - Blok rincian (Hari/Tanggal, Waktu, Tempat, Peserta), kontak PJ, penutup
    - Dua kolom tanda tangan, lalu Lampiran
  - Cara membuat Word dan PDF di browser ditentukan saat modul ini dibuat.
- **Absensi:** token QR dibuat oleh Edge Function setiap 30 detik. Cek lokasi memakai Geolocation API browser dengan persetujuan peserta.
- **Anggota:** impor CSV/XLSX di browser. Fitur "Belum isi" mencocokkan NIM dari file respons Google Form dengan tabel anggota.
- **Arsip:** Supabase Storage (1 GB gratis), dengan kompresi gambar/PDF sebelum unggah dan indikator kuota.

### Hosting dan perawatan

- Repo GitHub di akun pribadi Deo, dan Vercel terhubung ke repo itu.
- **Keep-alive:** jadwal GitHub Actions menyapa Supabase setiap 3 hari, supaya proyek gratis tidak di-pause setelah seminggu tidak aktif.
- **Data lama:** isi website artifact claude.ai dipindahkan ke Supabase sekali saja.

### Struktur folder proyek

```
steir26-sekretariat/
  CLAUDE.md            instruksi tetap untuk Claude Code
  BRIEF.md             brief ini
  index.html           beranda
  css/  js/            gaya dan logika (komentar bahasa Indonesia)
  assets/              logo, karakter, ui, ikon, banner (hasil paket desain)
  supabase/            schema.sql, policies.sql, functions/
  .github/workflows/   keep-alive.yml
  referensi/           logo asli, brosur makna logo, contoh surat
```

## 8. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Logo pixel tidak terasa seperti logo asli | Ditolak pengurus, kerja karakter terbuang | Titik review 1 dilakukan sebelum karakter dibuat |
| Karakter 5 × 7 pose (sekitar 50 frame) memakan waktu | Tenggat 1–2 hari terlewat | Ganesha dibuat dulu, lalu EP, ET, EL, EB; pose diam dan avatar didahulukan |
| Kunci `service_role` bocor ke GitHub | Siapa pun bisa mengubah atau menghapus data | Hanya disimpan di secret Edge Function; ada file `.gitignore` dan peringatan di CLAUDE.md |
| Proyek Supabase gratis di-pause setelah 1 minggu tidak aktif | Website tidak bisa memuat data | Jadwal keep-alive GitHub Actions + panduan menyalakan ulang |
| Storage 1 GB penuh | Arsip tidak bisa diunggah | Kompresi file, indikator kuota, upgrade Pro dengan uang kas |
| Data pribadi massa (NIM, HP) terbuka ke guest | Pelanggaran privasi | Aturan akses di server; data anggota hanya untuk pengurus |
| Pengguna lupa password | Tidak bisa masuk | Reset oleh admin; admin lebih dari satu orang |
| Akun pribadi Deo jadi pemilik semua layanan | Serah terima sulit saat ganti pengurus | Proyek Supabase dan Vercel bisa dipindahkan; caranya dicatat di panduan |
| Efek dan suara mengganggu saat rapat | Orang menutup tab | Tombol bisu selalu terlihat; animasi mengikuti pengaturan "kurangi gerakan" |

## 9. Asumsi yang diambil Claude

- **\[Asumsi\]** Suara nyala secara default, **dengan tombol bisu** yang diingat. Deo tidak membantah usulan ini.
- **\[Asumsi\]** Varian warna latar Malam (hitam pekat, biru malam, ungu kehitaman) dicoba dulu di pratinjau, lalu Deo memilih.
- **\[Asumsi\]** Lebar grid logo sekitar 96 px; favicon dan logo bulat memakai versi mini sendiri.
- **\[Asumsi\]** Konsep detail karakter (zirah Ganesha, atribut jurusan) mengikuti usulan Q35, dengan EB membawa monitor detak setelah motif hati diganti petir.
- **\[Asumsi\]** Font judul memakai Pixelify Sans atau Silkscreen, dipilih saat pratinjau.
- **\[Asumsi\]** Stack HTML/CSS/JS biasa tanpa framework, supaya kodenya mudah dipahami.
- **\[Asumsi\]** Format tanggal Indonesia dan zona waktu WIB.
- **\[Asumsi\]** Brief ini menggantikan bagian yang bertentangan di spesifikasi Dasbor Sekretariat (Apps Script diganti Supabase + Vercel).

## 10. Hal yang masih terbuka

| Hal | Siapa | Kapan |
| --- | --- | --- |
| Bagian yang paling dikhawatirkan (Q105 dilewati) | Deo | Kapan saja |
| Hal yang bisa mengecewakan (Q9: "lihat nanti") | Deo | Titik review |
| Nama karakter | Claude usulkan, Deo pilih | Titik review 2 |
| Warna latar Malam final | Deo | Titik review 3 |
| Arsip surat angkatan sebelumnya: lokasi file dan izinnya | Deo | Sebelum modul Surat |
| Contoh tanda tangan scan dan izin pemiliknya | Deo | Sebelum modul Surat |
| Domain sendiri yang dibeli dengan uang kas | Deo dan bendahara | Setelah website jalan |

## 11. Rencana kerja

Empat fase, dengan tiga titik review dari Deo. Fase A dan B dikerjakan Claude di chat ini, sambil Deo belajar dan menyiapkan akun. Fase C dan D dikerjakan di Claude Code di laptop Deo.

Rencana kerja (4 fase):
- Fase A, Paket desain (Claude di claude.ai): palet + logo 5 versi, karakter 5 x 7 pose, UI/ikon/banner, ZIP + panduan merek. Review 1 (logo) dan Review 2 (karakter).
- Fase B, Kode website (Claude di claude.ai): beranda pixel, login + peran, skema Supabase, CLAUDE.md + BRIEF.md. Review 3 (pratinjau website).
- Fase C, Pindah + deploy (Deo + Claude Code): pasang Claude Code, akun GitHub/Supabase/Vercel, website live di .vercel.app, migrasi data lama.
- Fase D, Modul berfungsi (Claude Code): 1 Surat, 2 Anggota, 3 Absensi, 4 Tugas, 5 Notulen, 6 Arsip.

Selama Fase A dan B berjalan, Deo sudah bisa mengerjakan langkah persiapan Fase C: memasang Claude Code dan membuat akun GitHub, Supabase, dan Vercel. Perkiraan waktu: Fase A dan B sekitar 1–2 hari termasuk review, Fase C sekitar 1–2 jam, dan Fase D bertahap satu modul demi satu modul.

## 12. Lampiran: ringkasan jawaban wawancara

| Ronde | Topik | Keputusan kunci |
| --- | --- | --- |
| 1 (Q1–Q11) | Fondasi | Taruhan tinggi; Claude mengerjakan semua; tujuan: tidak generik + portofolio; aset juga untuk medsos dan kampanye; pengguna pengurus inti; nuansa game tapi tetap alat kerja; mode Malam didahulukan |
| 2 (Q12–Q21) | Lingkup aset | Aset 1–10 wajib; ZIP; logo utama setia + tafsir ulang; grid 16-bit; ikon EP/ET/EL/EB benar; glow warna asli dengan petir paling terang; Siang pakai outline; palet terbatas; referensi brosur Dena + ss Undertale |
| 3 (Q22–Q31) | Logo dan nuansa | 4 tafsir ulang; tagline di semua aset utama; kredit pembuat logo; favorit: hati (diganti petir), dua sisi, partikel, cahaya; Siang Asgard; glitch untuk terlambat; partikel petir; latar Malam hitam (dicoba); Siang krem; font pixel + sans |
| 4 (Q32–Q42) | Karakter | Chibi; anak gajah dengan kostum jurusan; Ganesha ksatria lucu; EP merah, ET biru, EL kuning, EB hijau; 48 px; semua pose; nama diusulkan; muncul acak; bahasa campuran |
| 5–6 (Q43–Q63) | UI | Layout layar game; kotak dialog RPG; judul game + keterangan Indonesia; status RPG; ikon matahari/bulan; kilatan petir; suara nyala + bisu; kursor pixel; PRESS START sekali per sesi; banner pemandangan; menu RPG/hotbar; dialog mengetik; QUEST COMPLETE; konfirmasi hapus; sapaan STEIR26; default Malam; agenda di atas pada HP |
| 7 (Q64–Q73) | Format | SVG + PNG asli + PNG 8x; glow transparan + berlatar; semua ukuran kecuali LinkedIn; GIF + sprite sheet; tanpa stiker WA; panduan merek; folder per jenis; nama file bahasa Inggris; UI dalam PNG; info font |
| 8–10 (Q74–Q101) | Teknis | Pratinjau dulu; boleh data contoh di pratinjau; kode sederhana dengan komentar; suara dari kode; tanpa musik; laptop dominan; GitHub nanti; login sungguhan (Supabase); admin lebih dari satu; transparan untuk guest; data lama ikut; prioritas ⚡ + target; log lengkap; Vercel + subdomain gratis; register perlu persetujuan; username saja, reset oleh admin; guest tanpa login; log khusus pengurus; akun pribadi; keep-alive |
| 11–14 (Q102–Q140) | Fitur dan proses | 3 titik review; brief di Docs + BRIEF.md/CLAUDE.md; tampilan website harus sempurna; log di halaman sendiri; fitur modul sesuai tabel Lingkup; fitur lintas modul wajib kecuali halaman Tentang; urutan: Surat, Anggota, Absensi, Tugas, Notulen, Arsip |

**Referensi:**

- Brosur "Makna & Cerita Logo" (Dena Nathania Calya)
- Logo dan banner STEI-R 26
- Spesifikasi Dasbor Sekretariat
- Website artifact versi lama
- Arsip surat di `Documents/Angkatan dan Organisasi/Angkatan STEI-R 2026`
