# Brief - Modul FORM (pembuat form ala Google Form)
Disusun dari wawancara /interview-deo, 17 Des 2026. Tenggat: ±4–5 hari (dikerjakan sekaligus, tanpa tahap).

## Ringkasan
Menu baru **FORM** di hotbar. Pengurus membuat form (pendaftaran acara/kepanitiaan, survei, pendataan); massa yang NIM-nya terdaftar mengisi tanpa login; jawaban masuk database website, terhubung ke data Anggota, bisa direkap, digrafikkan, dan diekspor ke Excel.

## Keputusan
**Peran**
- Membuat form: semua pengurus (+ admin).
- Mengisi: hanya massa dengan NIM terdaftar (tanpa login). Identitas TIDAK otomatis dari Anggota (Q4=b): pengisi mengetik NIM; NIM dicek ada di tabel anggota.
- Melihat jawaban: semua pengurus.
- Pengaman NIM (disetujui): nama tampil tersamar setelah NIM diketik (seperti absen), batas percobaan NIM salah per perangkat per form, tombol "Bukan saya?" untuk melapor ke admin.

**Isi form**
- Semua tipe pertanyaan: jawaban singkat, paragraf, pilihan ganda, kotak centang, dropdown, tanggal/jam, skala 1–5, angka, UNGGAH FILE.
- Beberapa bagian (section) + lompat ke bagian lain berdasarkan jawaban (branching).
- Template siap pakai: Pendaftaran Panitia, Survei Kepuasan Acara, Pendataan Ukuran Baju, Konfirmasi Kehadiran.
- Tidak ada fitur duplikat form (Q12=b).
- Pengaturan per form: jam buka–tutup otomatis, kuota maksimal (tutup otomatis saat penuh), tombol tutup manual. (Tanpa batas jurusan/jalur.)
- Pengisian per form: "Sekali, bisa diedit sampai ditutup" atau "Berkali-kali". [asumsi]
- Data Anggota yang ikut ke jawaban: diatur per form oleh pembuat (pilihan: nama+NIM+jurusan; tambah no HP & ID LINE). Default nama+NIM+jurusan.
- Setelah mengisi: pesan terima kasih (bisa diubah) + tombol edit jawaban bila diizinkan. [asumsi]
- Gambar header (poster) satu per form.

**Hasil**
- Daftar "siapa yang belum mengisi" dibanding 322 massa + tombol SALIN daftar.
- Rekap grafik per pertanyaan (pie/bar untuk pilihan, daftar untuk teks) + ekspor Excel/CSV.
- Notifikasi lonceng ke pembuat: kuota hampir penuh / form ditutup.
- Tombol SALIN PESAN WA (ajakan + link).
- Jawaban disimpan sampai dihapus pembuat/admin.

**Tampilan**
- Menu FORM di hotbar; halaman isi bertema pixel penuh (Malam/Siang), ramah HP, latar polos.

## Teknis & keamanan (wajib)
- Database: file MIGRASI BARU supabase/migrasi-form.sql (tabel form, pertanyaan, bagian, jawaban; RLS: anon hanya lewat fungsi security definer kirim_jawaban; baca khusus pengurus). JANGAN edit .sql lama. Claude chat yang memasang.
- Unggah file: bucket privat "form-unggahan", batas 10 MB per file, tipe dibatasi (pdf, jpg, png, docx), path per form/jawaban, akses lewat signed URL ≤5 menit untuk pengurus. File ikut terhapus saat jawaban/form dihapus. Peringatkan pembuat soal kuota storage gratis (1 GB).
- Rem anti-spam per perangkat; batas panjang teks; validasi di server, bukan hanya di browser.
- Website tetap jalan sebelum migrasi dipasang ("menunggu pemasangan database").
- Uji di Postgres lokal + pratinjau data contoh; JANGAN memakai/ss data asli. Malam+Siang, 1440/1280/390 px, 0 error console.

## Asumsi
- Q14: pilihan pengisian = "sekali bisa diedit" / "berkali-kali".
- Q16: pesan terima kasih + tombol edit jawaban.

## Hal terbuka
- Q25 (hal yang belum ditanyakan) dan Q26 (kekhawatiran) tidak dijawab.

## Risiko
- Ruang lingkup besar (branching + unggah file) untuk 4–5 hari.
- Tanpa login, NIM bisa dipakai orang lain; pengaman di atas mengurangi, tidak menghilangkan.
- Kuota storage gratis bila banyak unggahan.
