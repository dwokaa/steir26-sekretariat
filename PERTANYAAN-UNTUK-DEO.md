# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 17 Des 2026, ±14.50 WIB (loop: P1 diterapkan)

**Selesai sejak rekap terakhir** (sudah tayang di website)
- **P1 = A diterapkan:** di halaman absen, nama sekarang tampil tersamar ("Andi C*** P***"), dan setelah 10 NIM salah dari satu HP di satu sesi, HP itu tidak bisa absen lagi di sesi itu (peserta asli minta dicatat manual). Aktif setelah PR 1. Sebelum dipasang, absen tetap jalan seperti biasa.
- ✅ Form masukan `#masukan` sekarang AKTIF (migrasi-testimoni sudah dipasang Claude chat).
- **Siap BETA:** lencana **BETA** di bar atas + pita kuning "Versi beta: bantu kami dengan masukanmu" (bisa ditutup ✕, diingat browser). Coba: buka beranda.
- **Form testimoni & masukan tanpa login:** https://steir26-sekretariat.vercel.app/#masukan (nama/angkatan opsional, peran, rating 1–5, suka/perbaiki, centang "boleh dikutip"; maks 5 kiriman/10 menit/perangkat). Kamu melihat & mengunduh Excel/CSV di **Admin → FEEDBACK**.
- **Halaman Privasi (DRAF)** di kaki halaman, merujuk UU PDP. Tolong cek (PR 2).
- **Link WhatsApp/LINE sekarang punya gambar pratinjau** (logo + 5 gajah, 1200×630). `<img>` src kosong di bar atas sudah diperbaiki.
- **Pemeriksaan pra-beta lengkap → `CEK-BETA.md`:** RLS 22 tabel × 4 peran lulus (data sensitif, log, kehadiran, masukan tidak terbaca guest), tidak ada rahasia di riwayat git, file internal 404 di live, 14/14 jalur modul lulus, 216 kombinasi layar 0 error/0 meluber, Lighthouse diperbaiki (layout shift, kontras, font), 9 pesan error teknis jadi ramah, website tetap jalan walau penyimpanan browser diblokir. Panduan cadangan data ada di bagian 7.
- **Paket peluncuran → `BETA-LAUNCH.md`:** checklist hari-H, pesan ajakan (grup + japri), 7 skenario tester, cara membaca/ekspor testimoni.

**PR untuk Deo (urut)**
1. **Pasang `supabase/migrasi-absen-samaran.sql` (±2 menit, atau minta Claude chat):** SQL Editor → tempel seluruh isi → Run → "Success". Sudah diuji di Postgres lokal (nama tersamar, blokir setelah 10 NIM salah, website lama tetap jalan) & aman dijalankan ulang.
2. **Cek halaman Privasi (±5 menit):** kaki halaman → Privasi. Isi kontak resmi di bagian `[DRAF: ...]`; kalau sudah oke, bilang "privasi oke" supaya label DRAF dihapus.
3. **Ikuti checklist H-1 di `BETA-LAUNCH.md` (±20 menit):** kirim 1 masukan uji di `#masukan` lalu HAPUS di Admin → FEEDBACK, cek pratinjau link di WhatsApp, dan cadangan pertama.
4. **Tes di iPhone asli (±5 menit):** Safari iPhone, Malam & Siang, kirim masukan. Kirim ss kalau ada yang aneh.
5. **Coba absensi (±3 menit, setelah PR 1):** Absensi → + SESI BARU → PILIH DI PETA → SIMPAN → SALIN LINK ABSEN → buka di HP → ketik NIM (nama harus tersamar). Coba sekali dengan izin lokasi ditolak (harus TIDAK VALID).
6. **Coba UNDUH WORD (±1 menit):** Surat → buka satu surat → UNDUH WORD → buka di Word/Google Docs.
7. **Isi NIM di PROFIL (±1 menit)** dan minta pengurus lain juga.
8. **Tes RESET PW (±2 menit)** antara kamu & Than.
9. **Pengingat email (opsional, ±10 menit):** README bagian "Pengingat email" (Resend). Kunci diketik sendiri di Supabase, jangan ditempel ke chat.

**Pertanyaan**
- Tidak ada pertanyaan terbuka. (P1 dijawab A dan sudah diterapkan.)

**Catatan**
- ✅ PR lama "pasang 4 migrasi" SELESAI (dipasang Claude chat 17 Des 13:30). Semua SQL sudah terpasang kecuali `migrasi-absen-samaran.sql` (PR 1). `migrasi-testimoni.sql` ✅ 17 Des 14:42.
- Data massa asli tidak pernah dibaca/di-ss Claude; semua uji memakai data contoh & Postgres lokal.
- Lighthouse dijalankan dengan Lighthouse lokal (kuota PageSpeed Google habis); angka akhir ada di CEK-BETA.md bagian 4.

---

## ⏳ Menunggu

- **S7. Template lain dari arsip angkatan 25:** menunggu file arsip baru di `referensi/`. Claude tidak akan bertanya lagi sampai ada file baru.
