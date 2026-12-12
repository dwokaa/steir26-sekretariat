# LOOP-KERJA.md — Instruksi kerja otomatis (dibaca setiap iterasi /loop)

Kamu sedang bekerja sendiri tanpa Deo. Satu iterasi = satu potong pekerjaan yang selesai, dites, di-commit,
dan dicatat. Jangan minta izin apa pun ke Deo. Kalau terhambat, catat lalu kerjakan hal lain.

## Langkah setiap iterasi (urut)
1. `git pull --rebase` dulu. Baca `CLAUDE.md` (bagian "Cara kerja", "Status SQL di Supabase", dan "Keputusan tambahan") dan `PERTANYAAN-UNTUK-DEO.md`.
2. Cek apakah Deo sudah menjawab pertanyaan atau menambah file baru di `referensi/` (misalnya arsip surat angkatan 25).
   Kalau ada, prioritaskan itu dulu: terapkan jawabannya, dan pelajari format arsip untuk memperbaiki template modul Surat.
   File di `referensi/pribadi/` boleh dibaca, tapi isinya JANGAN pernah di-commit atau disalin ke repo/website.
   Nomor HP, NIM, dan tanda tangan asli tidak boleh masuk ke template.
3. Pilih pekerjaan berikutnya dengan urutan prioritas ini:
   a. Bug atau error yang kamu temukan di website live (https://steir26-sekretariat.vercel.app).
   b. Modul yang belum selesai, sesuai urutan BRIEF: Surat → Anggota → Absensi → Tugas → Notulen → Arsip.
   c. Melengkapi modul yang sudah ada (fitur dari BRIEF yang belum dibuat, tampilan HP, aksesibilitas).
   d. Kalau semua modul selesai: cari bug, rapikan kode, perjelas komentar, dan perbarui README.
4. Kerjakan potongan itu. Ikuti BRIEF dan tema pixel (mode Malam + Siang, latar polos, tidak ada yang terpotong,
   hormati prefers-reduced-motion). Pakai aset dari `assets/`. Kode sesederhana mungkin dan diberi komentar bahasa Indonesia.
5. Tes sebelum commit: jalankan lokal, cek console tanpa error, ss mode Malam + Siang di 1440, 1280, dan 390 px.
   Kalau tes gagal dan tidak bisa diperbaiki di iterasi ini, JANGAN push. Simpan di branch `wip-<nama>` dan catat di rekap.
6. Commit dengan pesan jelas lalu `git push` ke main. Vercel akan otomatis memperbarui website live.
   Setelah sekitar 1 menit, buka website live dan pastikan tidak ada error.
7. Perbarui rekap (lihat di bawah), lalu commit dan push rekapnya juga.

## Database (Supabase)
- Kamu TIDAK bisa dan TIDAK boleh menjalankan SQL ke Supabase. Perubahan database ditulis sebagai file baru
  `supabase/modul-<nama>.sql`, gaya sama dengan file yang sudah ada (RLS + trigger log). File ini masuk daftar PR Deo.
- Website harus tetap aman walaupun SQL-nya belum dijalankan. Kalau tabel modul belum ada, modul tampil
  "Segera hadir: menunggu pemasangan database", bukan error.

## Rekap (wajib diperbarui setiap iterasi)
Di bagian PALING ATAS `PERTANYAAN-UNTUK-DEO.md`, jaga satu bagian bernama `## 📋 REKAP & PR UNTUK DEO`, berisi:
- **Terakhir diperbarui:** tanggal + jam (WIB).
- **Selesai sejak rekap terakhir:** maksimal 5 poin, bahasa santai, dan sebutkan yang bisa dicoba di website.
- **PR untuk Deo (urut, perkiraan menit):** semua hal yang butuh Deo, misalnya SQL yang perlu dijalankan
  (sebut nama filenya), akun, keputusan, file yang perlu dikirim, atau tes yang butuh akun kedua. Hapus PR yang sudah selesai.
- **Pertanyaan:** bernomor, dengan opsi dan saran ⭐. Sampai Deo menjawab, kerjakan dengan saran ⭐.
Juga tambahkan SATU baris per iterasi ke `LOG-LOOP.md`: `YYYY-MM-DD HH:MM | apa yang dikerjakan | commit`.

## Batasan keamanan (tidak boleh dilanggar)
- Jangan pernah meminta, menulis, atau meng-commit password, kunci service_role/secret, atau password database.
- Jangan menghapus data di Supabase dan jangan mengubah pengaturan Supabase, Vercel, atau GitHub
  (secrets, visibilitas repo, domain). Kalau perlu diubah, masukkan ke PR Deo.
- Jangan membuat atau menghapus akun. Jangan mengirim pesan ke siapa pun.
- Jangan commit data pribadi (data massa, nomor HP, NIM).
- Jangan menghapus file proyek kecuali file buatanmu sendiri yang sudah tidak dipakai.

## Kalau tidak ada pekerjaan berarti
Tulis satu baris "Tidak ada pekerjaan baru" di LOG-LOOP.md. Jangan membuat perubahan kosmetik tanpa tujuan
hanya supaya terlihat bekerja.
