# BETA-LAUNCH.md — Paket peluncuran BETA

- **Website:** https://steir26-sekretariat.vercel.app
- **Link testimoni & masukan:** https://steir26-sekretariat.vercel.app/#masukan
- Laporan pemeriksaan: `CEK-BETA.md`

---

## (a) Checklist hari-H

### H-1 (sehari sebelum)
- [ ] Pasang `supabase/migrasi-testimoni.sql` (atau minta Claude chat). Cek: tabel `masukan` ada, fungsi `kirim_masukan` ada.
- [ ] Buka `#masukan` di HP → kirim 1 masukan uji ("tes, hapus") → muncul TERIMA KASIH → di **Admin → FEEDBACK** masukannya terlihat → **HAPUS**.
- [x] Halaman **Privasi** sudah dicek Deo (17 Des) dan tidak lagi DRAF. Kontak: LINE Dwdeo.oka.
- [ ] Isi beranda lewat **✎ KELOLA**: 1 pengumuman "Website Sekretariat versi beta sudah bisa dicoba!" + agenda minggu ini.
- [ ] Pastikan tidak ada data uji yang tertinggal (surat/tugas/pengumuman berjudul "tes").
- [ ] Buat cadangan pertama (CEK-BETA.md bagian 7, Cara A).
- [ ] Cek pratinjau link: tempel link website di chat WhatsApp ke dirimu sendiri → harus muncul gambar logo + 5 gajah.
- [ ] Minta 2–3 pengurus login dan isi NIM di PROFIL.
- [ ] Modul Form: pastikan `supabase/migrasi-form.sql` sudah dipasang (menu Form tidak lagi "menunggu pemasangan database"). Buat 1 form uji dari template → isi dari HP → cek HASIL → HAPUS form uji.

### Hari-H
- [ ] Pagi: buka website di HP & laptop, mode Malam & Siang. Tidak ada pita merah "DATA GAGAL DIMUAT".
- [ ] Kirim pesan ajakan (bagian b): versi grup angkatan + japri pengurus.
- [ ] Siang & malam: cek **Admin → FEEDBACK** dan lonceng notifikasi (setiap masukan baru memberi notifikasi ke admin).
- [ ] Balas cepat laporan bug yang serius (tidak bisa absen, tidak bisa login). Catat di PERTANYAAN-UNTUK-DEO.md supaya loop Claude memperbaikinya.

### H+3 dan H+7
- [ ] Unduh Excel masukan (bagian d). Kelompokkan: bug, saran fitur, pujian.
- [ ] Pilih testimoni yang **boleh dikutip** untuk poster/laporan.
- [ ] Kirim ucapan terima kasih + ringkasan perbaikan ke grup.
- [ ] Cek pemakaian Supabase (Dashboard → Usage) dan Vercel (Usage). Bandingkan dengan perkiraan di CEK-BETA.md bagian 6.

---

## (b) Pesan ajakan

### Versi grup angkatan
> Halo STEI-R 26! ⚡🐘
>
> Website **Sekretariat STEI-R 26** sekarang bisa dicoba dalam **versi BETA**:
> 👉 https://steir26-sekretariat.vercel.app
>
> Di sana ada pengumuman, agenda minggu ini, tenggat (Quest Log), kalender, absen lewat link, dan form pendaftaran/survei yang cukup diisi pakai NIM.
> Tampilannya pixel art ala game, ada mode Siang & Malam juga 😆
>
> Kami butuh bantuan kalian: coba buka di HP, klik-klik sebentar (±5 menit), lalu isi masukan di sini:
> 📝 https://steir26-sekretariat.vercel.app/#masukan
> (tanpa login, nama boleh dikosongkan)
>
> Apa pun boleh: yang kalian suka, yang bikin bingung, error di HP tertentu. Makasih banyak! 🙏
> — Sekretariat STEI-R 26

### Versi japri pengurus
> Halo [nama]! Website Sekretariat versi BETA sudah siap dicoba: https://steir26-sekretariat.vercel.app
>
> Boleh minta tolong ±15 menit untuk tes bagian pengurus?
> 1. Klik **MASUK → DAFTAR** (kalau belum punya akun), nanti aku setujui.
> 2. Coba 2–3 skenario dari daftar ini sesuai tugasmu: [tempel skenario bagian c yang relevan]
> 3. Isi masukan di https://steir26-sekretariat.vercel.app/#masukan (pilih "Pengurus").
>
> Catatan: data massa di website itu ASLI, jadi tolong jangan di-ss atau disebar ya. Kalau mau coba-coba,
> buat data dengan judul "TES" lalu hapus lagi. Makasih! 🙏

---

## (c) Skenario yang perlu dicoba tester

| # | Siapa | Skenario | Yang diperhatikan |
|---|---|---|---|
| 1 | Massa | Buka website di HP → lewati PRESS START → baca pengumuman, agenda minggu ini, dan Quest Log. Ganti mode Siang/Malam. | Tulisan terbaca? Ada yang terpotong? Lambat? |
| 2 | Massa | Buka **Kalender** → cari tenggat bulan ini. Coba **Cari** (ikon kaca pembesar) dengan kata "rapat". | Gampang ketemu? |
| 3 | Massa | Saat ada sesi absen: buka link absen dari pengurus → ketik NIM → izinkan lokasi. Coba sekali dengan lokasi ditolak. | Status HADIR / TIDAK VALID jelas? |
| 4 | Massa | Isi **form masukan** sampai muncul TERIMA KASIH. | Form jelas? Tombol mudah ditekan di HP? |
| 5 | Pengurus | Daftar akun → setelah disetujui, isi NIM di PROFIL → buat **Tugas** dengan checklist → pindahkan di KANBAN → tandai selesai. | Notifikasi lonceng muncul untuk PIC? |
| 6 | Pengurus (sekretaris) | **Surat**: tulis surat dari template → AMBIL NOMOR → UNDUH WORD → buka di Word/Google Docs. | Kop & tanda tangan rapi? Nomor benar? |
| 7 | Pengurus | **Absensi**: buat sesi + PILIH DI PETA → bagikan link → lihat daftar hadir & rekap Excel. **Notulen**: buat notulen dari sesi itu → SALIN UNTUK WA. | Data hadir masuk real-time? Rekap cocok? |
| 8 | Massa | Buka link **form** dari pengurus (`…/#form?id=N`) → ketik NIM → cek namamu tampil tersamar → isi sampai KIRIM → coba **EDIT JAWABAN**. Coba juga NIM salah sekali. | Nama tersamar benar? Pertanyaan per bagian jelas di HP? Unggah file jalan? |
| 9 | Pengurus | **Form**: buat form dari template (misalnya Konfirmasi Kehadiran) → atur jam tutup & kuota → SALIN PESAN WA → setelah ada jawaban, buka HASIL: REKAP, BELUM MENGISI (+ SALIN DAFTAR), UNDUH EXCEL. Lalu HAPUS form uji. | Editor mudah dipahami? Lompat bagian benar? Excel rapi? |

---

## (d) Cara membaca & mengekspor testimoni

1. Login sebagai **admin** → menu **Admin** → gulir ke bagian **FEEDBACK** (di bawah daftar akun).
2. Baris atas menampilkan ringkasan: jumlah masukan, rata-rata rating ★, dan berapa yang **boleh dikutip**.
3. Pilihan **Tampilkan**:
   - **Semua**
   - **Boleh dikutip**: hanya masukan yang mencentang izin, aman dipakai untuk poster/laporan (kutip apa adanya; nama hanya kalau mereka menulisnya).
   - **Rating 1–3**: bahan perbaikan paling penting.
4. **UNDUH EXCEL / UNDUH CSV** mengunduh daftar sesuai pilihan "Tampilkan" (kolom: waktu WIB, nama, angkatan, peran, rating, yang disukai, perlu diperbaiki, boleh dikutip).
5. Spam atau masukan uji → tombol **HAPUS** di baris itu (permanen).
6. Setiap masukan baru juga muncul di **lonceng notifikasi** semua admin.
7. Hanya admin (kamu & Than) yang bisa melihat masukan; pengurus biasa tidak. File Excel-nya simpan di folder khusus admin, jangan di-commit.

Tips merangkum: tempel isi kolom "Perlu diperbaiki" (tanpa nama) ke Claude → minta dikelompokkan jadi bug / saran / pujian, lalu tulis hasilnya di PERTANYAAN-UNTUK-DEO.md supaya loop Claude mengerjakannya.
