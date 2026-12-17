# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 17 Des 2026, ±21.15 WIB (perbaikan nomor uji)

**Selesai sejak rekap terakhir** (sudah tayang di website)
- **Form isi data mandiri `#isi-data` dinyalakan lagi:** link https://steir26-sekretariat.vercel.app/#isi-data (tombol SALIN LINK di menu Anggota). Data pribadi & kesehatan masuk ke data sensitif (khusus admin), ada centang persetujuan + tautan Privasi, dan kamu (admin) bisa BUKA/TUTUP FORM di menu Anggota setelah pendataan selesai. Aktif setelah PR 1; sebelum itu halamannya bertuliskan "menunggu pemasangan database".
- **TTD sekali pakai (modul Surat):** tombol INSERT TANDA TANGAN (SEKALI PAKAI) di editor surat, dengan dua cara: UNGGAH gambar (latar putih otomatis transparan) atau GAMBAR LANGSUNG pakai jari. TTD dikunci ke satu surat, tidak masuk pustaka, terkunci setelah FINAL/DISETUJUI, ikut terhapus bersama suratnya, dan tercatat di Log. ✅ AKTIF (database + Edge Function terpasang Claude chat 19:45).
- **Halaman Privasi final:** label DRAF dihapus, kontak permintaan lihat/koreksi/hapus data = LINE **Dwdeo.oka**.
- **P1 = A diterapkan:** di halaman absen, nama sekarang tampil tersamar ("Andi C*** P***"), dan setelah 10 NIM salah dari satu HP di satu sesi, HP itu tidak bisa absen lagi di sesi itu (peserta asli minta dicatat manual). ✅ Sudah AKTIF (migrasinya terpasang).
- ✅ Form masukan `#masukan` sekarang AKTIF (migrasi-testimoni sudah dipasang Claude chat).
- **Siap BETA:** lencana **BETA** di bar atas + pita kuning "Versi beta: bantu kami dengan masukanmu" (bisa ditutup ✕, diingat browser). Coba: buka beranda.
- **Form testimoni & masukan tanpa login:** https://steir26-sekretariat.vercel.app/#masukan (nama/angkatan opsional, peran, rating 1–5, suka/perbaiki, centang "boleh dikutip"; maks 5 kiriman/10 menit/perangkat). Kamu melihat & mengunduh Excel/CSV di **Admin → FEEDBACK**.
- **Link WhatsApp/LINE sekarang punya gambar pratinjau** (logo + 5 gajah, 1200×630). `<img>` src kosong di bar atas sudah diperbaiki.
- **Pemeriksaan pra-beta lengkap → `CEK-BETA.md`:** RLS 22 tabel × 4 peran lulus (data sensitif, log, kehadiran, masukan tidak terbaca guest), tidak ada rahasia di riwayat git, file internal 404 di live, 14/14 jalur modul lulus, 216 kombinasi layar 0 error/0 meluber, Lighthouse diperbaiki (layout shift, kontras, font), 9 pesan error teknis jadi ramah, website tetap jalan walau penyimpanan browser diblokir. Panduan cadangan data ada di bagian 7.
- **Paket peluncuran → `BETA-LAUNCH.md`:** checklist hari-H, pesan ajakan (grup + japri), 7 skenario tester, cara membaca/ekspor testimoni.

**PR untuk Deo (urut)**
1. **Kembalikan nomor surat ke 024 (±2 menit, minta Claude chat):** jalankan `supabase/perbaikan-nomor-uji.sql`. Langkah 1 di file itu hanya MENAMPILKAN nomor 024–026 dan surat ujinya; pastikan ketiganya memang surat uji, baru jalankan seluruh file. Hasil: 3 nomor uji dihapus dari buku nomor, surat uji kembali DRAF (hapus sendiri di Surat kalau mau), surat berikutnya 024. Pengaman: kalau ternyata bukan tepat 3 nomor setelah 023, file batal tanpa mengubah apa pun. Lain kali, tes AMBIL NOMOR cukup di pratinjau lokal.
2. **Pasang `supabase/migrasi-isi-data-lagi.sql` (±2 menit, atau minta Claude chat):** SQL Editor → tempel seluruh isi → Run → "Success". Form langsung TERBUKA setelah dipasang. Sudah diuji di Postgres lokal (NIM ganda, rem 30/10 menit, buka/tutup admin, guest tidak bisa membaca data) & aman dijalankan ulang. Setelah itu coba sendiri: buka link #isi-data dari HP, isi dengan NIM uji, lalu cek tanda BARU di Anggota (dan HAPUS data uji itu).
3. **Ikuti checklist H-1 di `BETA-LAUNCH.md` (±20 menit):** kirim 1 masukan uji di `#masukan` lalu HAPUS di Admin → FEEDBACK, cek pratinjau link di WhatsApp, dan cadangan pertama.
4. **Tes di iPhone asli (±5 menit):** Safari iPhone, Malam & Siang, kirim masukan. Kirim ss kalau ada yang aneh.
5. **Coba absensi (±3 menit):** Absensi → + SESI BARU → PILIH DI PETA → SIMPAN → SALIN LINK ABSEN → buka di HP → ketik NIM (nama harus tersamar). Coba sekali dengan izin lokasi ditolak (harus TIDAK VALID).
6. **Coba UNDUH WORD + TTD sekali pakai (±3 menit):** Surat → buka surat draf → INSERT TANDA TANGAN (SEKALI PAKAI) → GAMBAR LANGSUNG → PAKAI → UNDUH WORD → buka di Word/Google Docs (TTD harus menempel). Cek juga Admin → Log.
7. **Isi NIM di PROFIL (±1 menit)** dan minta pengurus lain juga.
8. **Tes RESET PW (±2 menit)** antara kamu & Than.
9. **Pengingat email (opsional, ±10 menit):** README bagian "Pengingat email" (Resend). Kunci diketik sendiri di Supabase, jangan ditempel ke chat.

**Pertanyaan**
- Tidak ada pertanyaan terbuka. (P1 dijawab A dan sudah diterapkan.)

**Catatan**
- ✅ PR lama "pasang 4 migrasi" SELESAI (dipasang Claude chat 17 Des 13:30). Semua SQL + Edge Function ttd-sekali sudah terpasang, kecuali `migrasi-isi-data-lagi.sql` (PR 1, baru) dan Edge Function pengingat-email (opsional).
- Data massa asli tidak pernah dibaca/di-ss Claude; semua uji memakai data contoh & Postgres lokal.
- Lighthouse dijalankan dengan Lighthouse lokal (kuota PageSpeed Google habis); angka akhir ada di CEK-BETA.md bagian 4.

---

## ⏳ Menunggu

- **S7. Template lain dari arsip angkatan 25:** menunggu file arsip baru di `referensi/`. Claude tidak akan bertanya lagi sampai ada file baru.
