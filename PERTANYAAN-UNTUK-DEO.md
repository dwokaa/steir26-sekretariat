# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 18 Des 2026, ±03.15 WIB (modul FORM jadi, menunggu pemasangan database)

**Selesai sejak rekap terakhir** (sudah tayang di website)
- **🆕 MODUL FORM (ala Google Form) sudah tayang, menunggu database (PR 0):** menu **Form** di hotbar. Kamu bisa membuat form baru atau memakai 4 template, dengan semua tipe pertanyaan termasuk unggah file, bagian + lompat bagian, gambar header, jam buka–tutup, kuota, TUTUP, sekali/berkali-kali, data Anggota yang ikut, pesan terima kasih, SALIN LINK, dan SALIN PESAN WA. Massa mengisi tanpa login di `#form?id=N`: ketik NIM → nama tersamar + BUKAN SAYA? → isi per bagian → KIRIM → EDIT JAWABAN. Hasil tersedia di tab JAWABAN / REKAP (pie & batang) / BELUM MENGISI (+ SALIN), plus UNDUH EXCEL/CSV dan unduh file unggahan. Diuji di Postgres lokal (13 kelompok uji: NIM tak terdaftar, rem 10 NIM salah, kuota, jam tutup, branching, file >10 MB/tipe salah, guest tidak bisa membaca jawaban, sekali bisa diedit) + pratinjau 15/15. Sapuan 248 layar: tidak ada yang meluber dan tidak ada error. Lighthouse aksesibilitas 100.
- **Pemeriksaan ulang (CEK-BETA.md bagian 1f):** uji RLS lokal 31 tabel × 4 peran lulus. Uji live dengan kunci anon (hanya jumlah baris, tanpa isi): semua tabel sensitif 0 baris atau ditolak, storage arsip/ttd 0 file. BETA-LAUNCH.md mendapat skenario tester 8 (massa isi form) dan 9 (pengurus buat form) + 1 item checklist H-1.
- **Form diuji ujung-ke-ujung ke database tiruan:** kode website yang asli (bukan mode pratinjau) dijalankan ke Postgres lokal berdata palsu, lewat PostgREST (mesin API yang sama dengan Supabase). Skenarionya: pengurus membuat form, guest mengisi + unggah file + edit, kuota penuh + notifikasi, pengurus lain melihat hasil, pembuat menghapus. Hasil 8/8 lulus. Jalur publik lain juga diuji dengan cara yang sama: isi data diri, masukan, dan absen di dalam/di luar radius, hasil 4/4 lulus (CEK-BETA.md bagian 2b). Uji ini menemukan 1 bug (file tertinggal setelah form dihapus) dan bug itu sudah diperbaiki.
- **Form, perbaikan hapus:** dulu, kalau pengurus yang bukan pembuat form menekan HAPUS FORM, file unggahannya sudah terhapus padahal form-nya batal dihapus. Sekarang database dihapus dulu, file belakangan. Tombol HAPUS FORM hanya muncul untuk pembuat form dan admin.
- **HP kecil (320–360 px, misalnya iPhone SE lama):** label hotbar tidak lagi terpotong, dan beranda tidak lagi melebar ke samping karena tulisan "TERLAMBAT n hari". Semua layar dicek di 320 px, Malam & Siang: tidak ada yang meluber.
- **Peringatan kuota storage di editor Form:** kalau form punya pertanyaan unggah file, editor menampilkan pemakaian storage sekarang (mis. 412 MB dari 1 GB) dan contoh hitungannya.
- **Perbaikan kecil yang ikut:** di HP panel SIMPAN form tidak lagi tertutup hotbar; gambar header lama dibersihkan dari storage; ikon pengumuman di beranda tidak lagi tergencet di HP.
- **Perbaikan kecil lain:** judul berfont pixel yang mengandung "fi" dulu tampil aneh ("Konfirmasi" → "KonArmasi"), sekarang benar. Tombol hijau dan tombol biru bawaan sedikit digelapkan supaya tulisannya lebih terbaca (kontras ≥ 4,5:1).
- **Form isi data mandiri `#isi-data` dinyalakan lagi:** link https://steir26-sekretariat.vercel.app/#isi-data (tombol SALIN LINK di menu Anggota). Data pribadi & kesehatan masuk ke data sensitif (khusus admin), ada centang persetujuan + tautan Privasi, dan kamu (admin) bisa BUKA/TUTUP FORM di menu Anggota setelah pendataan selesai. ✅ AKTIF & TERBUKA (dipasang Claude chat 21:00). Coba sekali dari HP dengan NIM uji, cek tanda BARU di Anggota, lalu HAPUS data uji itu.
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
0. **Pasang `supabase/migrasi-form.sql` (±2 menit, minta Claude chat), lalu coba modul Form (±5 menit):** file ini hanya MENAMBAH tabel/fungsi/bucket baru (form-unggahan privat, form-header publik untuk poster) dan tidak mengubah data lama. Tidak butuh Edge Function atau kunci. Pakai versi file TERBARU di repo (versi 18 Des 03.05: file unggahan hanya bisa dihapus pembuat form/admin; file sisa form yang sudah dihapus ikut bersih). Setelah terpasang: Form → template Konfirmasi Kehadiran → SIMPAN → SALIN LINK → buka di HP → isi dengan NIM-mu → cek tab JAWABAN/REKAP → HAPUS form uji itu.
1. **Kembalikan nomor surat ke 024 (±2 menit, minta Claude chat):** jalankan `supabase/perbaikan-nomor-uji.sql`. Langkah 1 di file itu hanya MENAMPILKAN nomor 024–026 dan surat ujinya; pastikan ketiganya memang surat uji, baru jalankan seluruh file. Hasil: 3 nomor uji dihapus dari buku nomor, surat uji kembali DRAF (hapus sendiri di Surat kalau mau), surat berikutnya 024. Pengaman: kalau ternyata bukan tepat 3 nomor setelah 023, file batal tanpa mengubah apa pun. Lain kali, tes AMBIL NOMOR cukup di pratinjau lokal.
2. **Ikuti checklist H-1 di `BETA-LAUNCH.md` (±20 menit):** kirim 1 masukan uji di `#masukan` lalu HAPUS di Admin → FEEDBACK, cek pratinjau link di WhatsApp, dan cadangan pertama.
3. **Tes di iPhone asli (±5 menit):** Safari iPhone, Malam & Siang, kirim masukan. Kirim ss kalau ada yang aneh.
4. **Coba absensi (±3 menit):** Absensi → + SESI BARU → PILIH DI PETA → SIMPAN → SALIN LINK ABSEN → buka di HP → ketik NIM (nama harus tersamar). Coba sekali dengan izin lokasi ditolak (harus TIDAK VALID).
5. **Coba UNDUH WORD + TTD sekali pakai (±3 menit):** Surat → buka surat draf → INSERT TANDA TANGAN (SEKALI PAKAI) → GAMBAR LANGSUNG → PAKAI → UNDUH WORD → buka di Word/Google Docs (TTD harus menempel). Cek juga Admin → Log.
6. **Isi NIM di PROFIL (±1 menit)** dan minta pengurus lain juga.
7. **Tes RESET PW (±2 menit)** antara kamu & Than.
8. **Pengingat email (opsional, ±10 menit):** README bagian "Pengingat email" (Resend). Kunci diketik sendiri di Supabase, jangan ditempel ke chat.

**Pertanyaan**
- Tidak ada pertanyaan terbuka. (P1 dijawab A dan sudah diterapkan.)

**Catatan**
- ✅ PR lama "pasang 4 migrasi" SELESAI (dipasang Claude chat 17 Des 13:30). Semua SQL + Edge Function ttd-sekali sudah terpasang, kecuali `perbaikan-nomor-uji.sql` (PR 1) dan Edge Function pengingat-email (opsional).
- Data massa asli tidak pernah dibaca/di-ss Claude; semua uji memakai data contoh & Postgres lokal.
- Lighthouse dijalankan dengan Lighthouse lokal (kuota PageSpeed Google habis); angka akhir ada di CEK-BETA.md bagian 4.

---

## ⏳ Menunggu

- **S7. Template lain dari arsip angkatan 25:** menunggu file arsip baru di `referensi/`. Claude tidak akan bertanya lagi sampai ada file baru.
