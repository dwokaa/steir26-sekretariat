# Pertanyaan untuk Deo

Jawab kapan saja, cukup nomor + pilihan (misal "1A, 2B, 3 ok"). ⭐ = saran Claude.
Pertanyaan yang sudah dijawab dipindahkan ke "Keputusan tambahan" di CLAUDE.md.

Terakhir diperbarui: 11 Des 2026

---

## A. Langkah yang butuh akunmu (Fase C)

Claude sudah menyiapkan semua file. Langkah di bawah hanya bisa kamu lakukan sendiri
karena butuh login. Detail tiap langkah ada di `README.md`.

### 1. Repo GitHub
Buat repo baru di github.com (akun `dwokaa`), **tanpa** README/.gitignore/license
(repo harus kosong). Lalu bilang ke Claude: "repo sudah dibuat", dan Claude yang menjalankan `git push`.
- **Nama repo:** A. `steir26-sekretariat` ⭐  B. nama lain: ____
- **Visibilitas:** A. Public ⭐ (bisa jadi portofolio; tidak ada rahasia di kode)  B. Private

### 2. Proyek Supabase
Ikuti `README.md` bagian "Memasang Supabase", langkah 1–5:
buat proyek (Singapore), jalankan `schema.sql` lalu `policies.sql`, matikan **Confirm email**.
Setelah itu tempel **Project URL** dan kunci **anon public** di chat.
Kunci anon memang publik, jadi aman. **Jangan** tempel service_role atau password database.
Kalau ada error saat menjalankan SQL, kirim ss pesan errornya.

### 3. Admin pertama
Setelah website tersambung, register lewat tombol MASUK > DAFTAR, lalu jalankan SQL
di README langkah 6.
- **Username admin:** A. `deo` ⭐  B. lain: ____
- **Admin kedua** (BRIEF: admin lebih dari satu, supaya ada yang bisa mereset password admin lain): siapa? ____

### 4. Vercel
vercel.com > Add New > Project > pilih repo > Framework **Other** > Deploy (README "Deploy ke Vercel").
- **Nama proyek (menentukan alamat):** A. `steir26-sekretariat` → steir26-sekretariat.vercel.app ⭐  B. `steir26` → steir26.vercel.app (lebih pendek, kalau masih tersedia)

### 5. Secret keep-alive di GitHub
Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di Settings > Secrets and variables > Actions (README "Keep-alive").
Bisa dikerjakan bareng langkah 1, setelah langkah 2 selesai.

### 6. Edge Function reset-password
- A. Tempel lewat editor di dashboard Supabase ⭐ (tanpa memasang apa-apa)
- B. Pasang Supabase CLI di laptop (`brew install supabase/tap/supabase`). Lebih enak untuk Fase D, tapi butuh login CLI.

---

## B. Keputusan kecil (Claude sudah memilih saran ⭐ sementara, ganti kalau tidak setuju)

### 7. Nama penulis commit
Commit memakai nama **"Deo"** + email noreply GitHub-mu.
A. Tetap "Deo" ⭐  B. Nama lengkap  C. lain: ____

### 8. Data awal beranda setelah Supabase tersambung
A. Kosong; pengurus mengisi sendiri ⭐  B. Diisi data contoh dulu supaya tidak sepi (bisa dihapus nanti)

### 9. Kolom PIC (nama penanggung jawab) di Quest Log terlihat oleh guest
A. Boleh, nama panggilan bukan data sensitif ⭐  B. Sembunyikan dari guest

### 10. Suara dialog parade karakter
Supaya tidak berisik saat rapat, bunyi "blip" mengetik hanya ada pada sapaan **pertama**.
Karakter berikutnya mengetik tanpa suara. A. Begitu saja ⭐  B. Semua bersuara  C. Tidak ada sama sekali

### 11. File `steir26-assets.zip` (10 MB) di folder proyek
File ini tidak ikut ke GitHub (ada di .gitignore). A. Biarkan sebagai cadangan ⭐  B. Hapus (Claude akan minta konfirmasi dulu)

### 12. Domain email semu
Login memakai `username@steir26.local`. Kalau Supabase menolak domain `.local` saat register
(jarang, tapi mungkin), Claude akan menggantinya ke `username@steir26.invalid` di `js/config.js`
(akun yang sudah ada tidak terpengaruh, karena belum ada akun).
A. Setuju ⭐  B. Diskusikan dulu
