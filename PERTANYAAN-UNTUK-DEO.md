# Pertanyaan untuk Deo

---

## 📋 REKAP & PR UNTUK DEO

**Terakhir diperbarui:** 12 Des 2026, iterasi loop 15 (uji ulang menyeluruh)

**Selesai sejak rekap terakhir** (sudah tayang di website)
- **Absensi baru (B1):** QR berganti 30 detik dihapus. Sesi punya jam dibuka–ditutup + titik lokasi (GPS HP atau **PILIH DI PETA**) + radius 100 m. Peserta absen lewat link/QR statis; di luar radius atau izin lokasi ditolak = tetap tercatat tapi **TIDAK VALID**, dan pengurus bisa mengubahnya. Rekap & Excel ikut menandai. Sesi **Pengurus** sekarang punya rekap sendiri (B3: isi NIM di dialog PROFIL).
- **Anggota (A2, A3):** form isi data mandiri dimatikan; tanggal lahir & alamat Jatinangor jadi data khusus admin.
- **Surat (S1, S2, S5, S6):** UNDUH WORD sekarang `.docx` asli dengan logo & gambar TTD menempel; alamat kop Jl. Ganesa No. 10, Bandung 40132; bulan/tahun nomor dari hari AMBIL NOMOR; nomor lanjut 024.
- **Pengingat email (T3):** kodenya siap (isian email di PROFIL + Edge Function + jadwal harian 07.07 WIB). Tinggal pendaftaran Resend (PR 3).
- **Arsip (R1):** file PDF > 50 MB diberi petunjuk ke ilovepdf.com.
- **EDIT MODE (baru, wajib BRIEF):** setelah login, tombol **✎ KELOLA** di Party Stats / Event Schedule / News Board beranda. Pengumuman, agenda, dan kartu Party Stats sekarang bisa ditambah, diubah, dan dihapus dari website (tanpa SQL baru).
- Tab modul di HP sekarang turun ke baris baru (tidak ada tab terpotong). Hotbar menu bawah di HP jadi 2 baris × 5, semua menu terlihat tanpa digeser.
- Keadaan kosong di Absensi, Notulen, dan Arsip sekarang memakai karakter.
- **Peringatan kehadiran rendah (fitur "nanti"):** kotak merah di atas Absensi kalau ada massa/pengurus di bawah batas % (setelah ≥ 3 sesi); klik → rekap yang rendah saja. Kolom "Peringatan" di Excel.
- **Riwayat keaktifan (fitur "nanti"):** buka satu anggota → bagian RIWAYAT KEAKTIFAN menampilkan kehadirannya di semua sesi massa.
- **Halaman Tentang STEI-R 26 (fitur "nanti"):** publik, tautannya di kaki halaman. Isi dari brosur makna logo (tanpa NIM pembuatnya). Teks bisa kamu koreksi sendiri di `index.html` atau minta Claude.
- **Perbaikan bug:** peserta yang absennya TIDAK VALID sekarang dapat tombol **COBA LAGI** (sebelumnya harus memuat ulang halaman). Garis fokus keyboard di mode Siang jadi biru tua supaya terlihat. Pemeriksaan otomatis semua layar: semua tombol punya nama, semua isian punya label, tidak ada id ganda.
- **Bug login/keluar (penting):** setelah KELUAR, tugas INTERNAL masih terlihat di Quest Log & pencarian sampai halaman dimuat ulang. Sekarang halaman otomatis dimuat ulang setelah MASUK/KELUAR, jadi data selalu sesuai peran (dan tidak tertinggal untuk orang berikutnya di perangkat yang sama).
- **Lebih cepat dimuat:** logo hero 268 → 205 KB tanpa mengubah satu piksel pun, logo dimuat paling dulu, dan gambar di-cache browser 1 hari (`vercel.json`).
- **Teks/URL sangat panjang tidak lagi merusak tampilan:** misalnya link Google Form panjang di pengumuman atau nama lengkap yang panjang sekarang turun ke baris baru, di semua layar (HP & laptop).
- **Internet putus:** muncul pita merah "KONEKSI TERPUTUS" / "DATA GAGAL DIMUAT" + tombol MUAT ULANG (dulu beranda kosong seolah memang tidak ada isinya). Beranda juga lebih cepat tampil karena 4 tabelnya sekarang diambil bersamaan.
- **Pesan error lebih jelas:** saat menyimpan gagal, tidak ada lagi pesan teknis seperti "Failed to fetch" atau "row-level security". Gantinya misalnya "Gagal tersambung ke server. Cek internetmu" atau "Kamu tidak punya izin untuk ini". Berlaku juga di halaman absen peserta.
- **Uji ulang menyeluruh (iterasi 15):** semua layar & tab, Malam + Siang, 1440/1280/390 px: 0 error, 0 elemen meluber. Dengan "kurangi gerakan" aktif: 0 animasi berjalan (gulir otomatis di Cari/Arsip/Notulen ikut diperbaiki).

**PR untuk Deo (urut)**

> **Update 17 Des 13:35 (Claude chat):** PR 1 SELESAI. Keempat migrasi sudah terpasang dan dicek (324 tgl lahir + 319 alamat pindah utuh, nomor berikutnya 024). Modul Absensi & Tugas sudah terpasang sejak 12 Des. Data massa sudah diimpor (324 massa). Sisa PR mulai dari no. 2.

1. **Pasang 4 migrasi SQL (±3 menit):** Supabase → SQL Editor → New query → tempel **seluruh** isi file → **Run** → harus "Success". Urutannya:
   `supabase/migrasi-absensi-lokasi.sql` → `supabase/migrasi-anggota-sensitif.sql` → `supabase/migrasi-surat-nomor.sql` → `supabase/migrasi-pengingat-email.sql`.
   Semuanya sudah diuji Claude di Postgres lokal dan aman dijalankan ulang. (Atau minta Claude chat memasangnya.)
   - Sebelum migrasi absensi dipasang, peserta yang membuka link absen akan diminta menghubungi pengurus (website tidak rusak).
   - Migrasi anggota **memindahkan** tanggal lahir & alamat ke tabel khusus admin (isinya disalin dulu, tidak hilang).
2. **Coba absensi baru (±3 menit, setelah PR 1):** Absensi → + SESI BARU → **PILIH DI PETA** → klik lokasi → SIMPAN → SALIN LINK ABSEN → buka di HP → ketik NIM. Coba juga sekali dengan izin lokasi ditolak (harus tercatat TIDAK VALID).
3. **Pengingat email (opsional, ±10 menit):** ikuti README bagian "Pengingat email": daftar resend.com, isi secret `RESEND_API_KEY` & `EMAIL_PENGIRIM` di Supabase, deploy fungsi `pengingat-email`. Kunci diketik sendiri di Supabase, **jangan** ditempel ke chat. Catatan: tanpa domain sendiri, Resend hanya bisa mengirim ke email pemilik akun Resend.
4. **Coba UNDUH WORD (±1 menit):** Surat → buka satu surat → UNDUH WORD → buka di Word / Google Docs. Kalau tata letaknya berantakan, kirim ss.
5. **Isi NIM di PROFIL (±1 menit):** klik avatar → isi NIM → SIMPAN. Minta pengurus lain juga, supaya rekap sesi pengurus lengkap.
6. **Cek halaman Tentang (±2 menit):** buka kaki halaman → "Tentang STEI-R 26". Kalau ada kalimat yang kurang pas (misalnya nama jurusan), tulis koreksinya di sini.
7. **Isi beranda (±3 menit):** klik **✎ KELOLA** → tambah pengumuman & agenda minggu ini → cek beranda.
8. **Tes RESET PW (±2 menit):** sekarang ada 2 admin (kamu & Than `nathan_aria`): reset password salah satu akun dari menu Admin, lalu coba login.

**Berikutnya (dikerjakan loop, urut)**
1. Semua fitur BRIEF (wajib + "nanti") sudah ada. Berikutnya: loop menunggu hasil PR-mu (terutama PR 1: migrasi SQL). Sambil menunggu: uji ulang semua modul dengan data contoh dan perapian kecil. Kode tidak terpakai sudah dicek: tidak ada.

**Catatan**
- ✅ Semua SQL modul (schema, policies, surat, anggota, absensi, tugas, notulen, arsip, notifikasi) sudah terpasang.
- Semua pertanyaanmu sudah terjawab dan dicatat di CLAUDE.md ("Keputusan tambahan").
- 13 Des pagi: jadwal otomatis GitHub (keep-alive 08.00 WIB, pengingat email 07.07 WIB) belum dijalankan GitHub; jadwal GitHub memang bisa telat berjam-jam. Uji manual workflow email: berhasil (hanya peringatan "belum disiapkan", sesuai rancangan). Loop memantau; kunjungan ke website juga ikut menjaga Supabase tetap aktif.
- Password database Supabase tidak dipakai website. Bisa di-reset kapan saja di Project Settings → Database.

---

## ⏳ Menunggu

- **S7. Template lain dari arsip angkatan 25:** menunggu file arsip baru di `referensi/`. Claude tidak akan bertanya lagi sampai ada file baru.
