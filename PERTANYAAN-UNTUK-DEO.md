# Pertanyaan untuk Deo

Terakhir diperbarui: 12 Des 2026

---

## 🔧 KERJAKAN SETELAH OLAHRAGA (urut)

Total sekitar **10 menit**. Password selalu kamu ketik sendiri. Jangan tempel password atau kunci rahasia ke chat.

**a. Deploy ke Vercel (±5 menit)**
Buka vercel.com/new, lalu:
1. **Continue with GitHub** → **Install** → pilih **Only select repositories** → `steir26-sekretariat` → **Install**.
2. Klik **Import** di samping `steir26-sekretariat`.
3. Project Name: `steir26-sekretariat` (atau `steir26` kalau mau alamat lebih pendek dan masih tersedia).
4. Framework Preset: **Other**. Build Command dan Output Directory dibiarkan kosong. Klik **Deploy**.
5. Kirim link `.vercel.app`-nya ke Claude Code. Claude akan mengecek website live-nya.

**b. Daftar akun pertama (±1 menit)**
Buka website live → **MASUK** → tab **DAFTAR** → username `deo`, nama tampilan bebas, pilih avatar, password minimal 8 karakter → **DAFTAR**.
Layar "Menunggu persetujuan" yang muncul itu normal.
Kalau muncul pesan "Username ditolak sistem login", bilang ke Claude (domain email semu `.local` perlu diganti, 1 menit).

**c. Jadikan admin (±1 menit)**
Supabase → **SQL Editor** → **New query** → tempel → **Run**:
```sql
update public.profiles set role = 'admin' where username = 'deo';
```
Setelah itu refresh website. Statusmu jadi admin.

**d. Pasang modul Surat (±1 menit)**
Supabase → **SQL Editor** → **New query** → tempel **seluruh** isi file `supabase/modul-surat.sql` → **Run**.
Harus muncul "Success. No rows returned". Kalau ada error, kirim ss ke Claude.
Setelah itu menu **Surat** di website bisa dipakai, dengan 5 template awal.

**e. Password database Supabase (0 menit)**
Kalau belum tersimpan di password manager, tidak apa-apa. Bisa di-reset kapan saja di **Project Settings → Database → Reset database password**. Website tidak memakai password ini.

**f. Hambatan lain & catatan**
- **Panel admin belum ada.** Menyetujui pendaftar lain sementara lewat SQL Editor:
  ```sql
  update public.profiles set role = 'pengurus' where username = 'USERNAME_MEREKA';
  ```
  Reset password: Edge Function sudah siap, tombolnya akan ada di panel admin (pekerjaan Claude berikutnya).
- **Admin kedua:** siapa? Sebaiknya ada, supaya ada yang bisa mereset password admin lain. Jawab kapan saja.
- File `steir26-assets.zip` (10 MB) tetap disimpan sebagai cadangan. File itu tidak ikut ke GitHub.

---

## ❓ Pertanyaan modul Surat

Sementara Claude memakai saran ⭐. Cukup jawab nomor + huruf, misalnya "S1 024, S3B".

**S1. Nomor surat pertama di website**
Di arsip ada nomor sampai 023/STEI-R/X/2026 (dan 023 terpakai dua kali). Nomor berjalan terus untuk seluruh angkatan.
- A. Lanjut dari arsip ⭐: sebutkan nomor **terakhir** yang sudah terpakai. Claude akan memberi SQL satu baris supaya nomor berikutnya otomatis +1.
- B. Mulai lagi dari 001 (sekarang begini)

**S2. Bulan & tahun di nomor (…/XII/2026) diambil dari**
- A. Tanggal surat ⭐ (sekarang begini)  B. Hari ketika tombol AMBIL NOMOR ditekan

**S3. Mail merge ke banyak penerima**
- A. Satu nomor untuk semua penerima ⭐ (sekarang begini, cocok untuk undangan massal)  B. Satu nomor per penerima

**S4. Siapa yang boleh menyetujui surat** (kalau "perlu persetujuan" dicentang)
- A. Admin ⭐ (sekarang begini)  B. Pengurus mana pun selain pembuatnya  C. Jabatan tertentu: ____

**S5. Kop surat**
- A. Logo STEI-R 26 versi Siang + "INSTITUT TEKNOLOGI BANDUNG" + alamat ITB Jatinangor ⭐ (sekarang begini)
- B. Pakai logo ITB juga (taruh file logonya di `referensi/`)
- Alamat di kop: *Jl. Let. Jen. Purn. Dr. (HC) Mashudi No. 1, Jatinangor, Sumedang 45363*. Benar? Kalau di arsip berbeda, kirim yang benar.

**S6. Format Word**
Sekarang tombol UNDUH WORD menghasilkan `.doc`, yang terbuka di Word dan Google Docs.
Kekurangannya: gambar tanda tangan di file Word diambil dari internet lewat tautan yang hanya berlaku 1 jam.
- A. Cukup begini dulu ⭐  B. Buat `.docx` asli (gambar menempel di file, butuh library tambahan dari CDN)

**S7. Template lain dari arsip**
Ada 5 template: Peminjaman Ruang, Undangan, Permohonan Dana/Sponsor, Izin Kegiatan, Surat Bebas.
Kalau di arsip ada jenis lain (surat tugas, peminjaman alat, keterangan aktif, dll.), taruh 1 contoh per jenis di `referensi/` **setelah nomor HP & NIM dihapus**, atau tambahkan sendiri di tab TEMPLATE.

**S8. Surat yang sudah disetujui lalu diubah isinya**
- A. Persetujuan tetap berlaku ⭐ (sekarang begini)  B. Persetujuan batal otomatis dan perlu disetujui ulang
