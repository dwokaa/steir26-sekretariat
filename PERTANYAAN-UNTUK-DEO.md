# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 17 Des 2026, ±15.00 WIB (persiapan BETA)

**Selesai sejak rekap terakhir** (sudah tayang di website)
- **Siap BETA:** lencana **BETA** di bar atas + pita kuning "Versi beta: bantu kami dengan masukanmu" (bisa ditutup ✕, diingat browser). Coba: buka beranda.
- **Form testimoni & masukan tanpa login:** https://steir26-sekretariat.vercel.app/#masukan (nama/angkatan opsional, peran, rating 1–5, suka/perbaiki, centang "boleh dikutip"; maks 5 kiriman/10 menit/perangkat). Kamu melihat & mengunduh Excel/CSV di **Admin → FEEDBACK**. Aktif setelah PR 1.
- **Halaman Privasi (DRAF)** di kaki halaman, merujuk UU PDP. Tolong cek (PR 2).
- **Link WhatsApp/LINE sekarang punya gambar pratinjau** (logo + 5 gajah, 1200×630). `<img>` src kosong di bar atas sudah diperbaiki.
- **Pemeriksaan pra-beta lengkap → `CEK-BETA.md`:** RLS 22 tabel × 4 peran lulus (data sensitif, log, kehadiran, masukan tidak terbaca guest), tidak ada rahasia di riwayat git, file internal 404 di live, 14/14 jalur modul lulus, 216 kombinasi layar 0 error/0 meluber, Lighthouse diperbaiki (layout shift, kontras, font), 9 pesan error teknis jadi ramah, website tetap jalan walau penyimpanan browser diblokir. Panduan cadangan data ada di bagian 7.
- **Paket peluncuran → `BETA-LAUNCH.md`:** checklist hari-H, pesan ajakan (grup + japri), 7 skenario tester, cara membaca/ekspor testimoni.

**PR untuk Deo (urut)**

> **Update 17 Des 14:42 (Claude chat):** PR 1 (migrasi-testimoni) SELESAI dipasang. P1 dijawab: **A** (nama disamarkan + batas 10 percobaan). Kerjakan P1 di iterasi berikutnya.

1. **Pasang `supabase/migrasi-testimoni.sql` (±2 menit, atau minta Claude chat):** SQL Editor → tempel seluruh isi → Run → "Success". Sudah diuji di Postgres lokal & aman dijalankan ulang. Sebelum dipasang, form masukan menampilkan "menunggu pemasangan database" (tidak rusak).
2. **Cek halaman Privasi (±5 menit):** kaki halaman → Privasi. Isi kontak resmi di bagian `[DRAF: ...]`; kalau sudah oke, bilang "privasi oke" supaya label DRAF dihapus.
3. **Jawab P1 di bawah (±1 menit).**
4. **Ikuti checklist H-1 di `BETA-LAUNCH.md` (±20 menit):** termasuk kirim 1 masukan uji lalu hapus, cek pratinjau link di WhatsApp, dan cadangan pertama.
5. **Tes di iPhone asli (±5 menit):** Claude hanya bisa mengemulasikan Safari iOS. Buka website di Safari iPhone, Malam & Siang, kirim masukan. Kirim ss kalau ada yang aneh.
6. **Coba absensi baru (±3 menit):** Absensi → + SESI BARU → PILIH DI PETA → SIMPAN → SALIN LINK ABSEN → buka di HP → ketik NIM. Coba juga sekali dengan izin lokasi ditolak (harus TIDAK VALID).
7. **Coba UNDUH WORD (±1 menit):** Surat → buka satu surat → UNDUH WORD → buka di Word/Google Docs.
8. **Isi NIM di PROFIL (±1 menit)** dan minta pengurus lain juga.
9. **Tes RESET PW (±2 menit)** antara kamu & Than.
10. **Pengingat email (opsional, ±10 menit):** README bagian "Pengingat email" (Resend). Kunci diketik sendiri di Supabase, jangan ditempel ke chat.

**Pertanyaan**
- **P1. Absen lewat link menampilkan NAMA untuk NIM apa pun (temuan keamanan T1, tingkat sedang).** Selama sesi dibuka, orang yang punya link bisa mengetik NIM berurutan dan melihat nama lengkap pemiliknya, atau "titip absen" (tetap TIDAK VALID kalau di luar lokasi).
  - A ⭐ Tampilkan nama **disamarkan** (mis. "Andi C*** P***") + batasi 10 percobaan NIM salah per perangkat per sesi. Butuh 1 file migrasi baru.
  - B Biarkan seperti sekarang (nama lengkap membantu peserta yakin NIM-nya benar).
  - C Tanpa nama sama sekali, hanya "NIM terdaftar ✔".
  Sampai kamu menjawab, Claude **tidak** mengubah apa pun (ini memengaruhi pengalaman absen).

**Catatan**
- ✅ PR lama "pasang 4 migrasi" SELESAI (dipasang Claude chat 17 Des 13:30). Semua SQL modul + migrasi sudah terpasang kecuali `migrasi-testimoni.sql` (PR 1).
- Data massa asli tidak pernah dibaca/di-ss Claude; semua uji memakai data contoh & Postgres lokal.
- Lighthouse dijalankan dengan Lighthouse lokal (kuota PageSpeed Google habis); angka akhir ada di CEK-BETA.md bagian 4.

---

## ⏳ Menunggu

- **S7. Template lain dari arsip angkatan 25:** menunggu file arsip baru di `referensi/`. Claude tidak akan bertanya lagi sampai ada file baru.
