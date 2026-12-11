# Modul Website / Web App / Dashboard

Tanda: tanpa tanda = Default & Mendalam · `(M)` = Mendalam saja · `→ jika …` = bersyarat.

---

## W1 — Konsep & Jenis Situs (Lapisan 1–2)
- W1.1 Jenis website? Opsi: landing page / profil (organisasi, pribadi, portofolio) / blog atau konten / web app interaktif / dashboard data / e-commerce / sistem internal (admin, absensi, pendataan)
- W1.2 Satu kalimat: apa yang dilakukan pengunjung di website ini?
- W1.3 Aksi utama yang paling diharapkan dari pengunjung? (daftar, hubungi, beli, isi form, lihat data, unduh)
- W1.4 Website ini menggantikan cara lama? (Google Form, spreadsheet, grup WA, kertas)
  - → jika ya: Apa yang paling menyebalkan dari cara lama itu?
- (M) W1.5 Ada pesaing atau situs serupa? Apa yang harus lebih baik dari mereka?
- (M) W1.6 Website ini sementara (acara, tugas) atau jangka panjang?

## W2 — Pengguna & Peran
- W2.1 Siapa saja jenis penggunanya? (pengunjung umum, anggota, admin, dosen, panitia)
- W2.2 Kira-kira berapa pengguna? Opsi: <50 / 50–500 / 500–5.000 / >5.000
- W2.3 Perangkat utama pengguna? Opsi: HP dominan / laptop dominan / seimbang
- (M) W2.4 Kemampuan teknis pengguna? Ada pengguna yang gaptek atau lanjut usia?
- (M) W2.5 Pengguna mengakses di koneksi seperti apa? (WiFi kampus, data seluler terbatas)
- (M) W2.6 Buat 1–3 persona singkat: nama, tujuan, kekhawatiran.
- → jika ada beberapa peran:
  - W2.7 Apa yang bisa dan tidak bisa dilakukan setiap peran?
  - (M) W2.8 Siapa yang membuat atau menghapus akun peran lain?

## W3 — Konten & Arsitektur Informasi
- W3.1 Daftar halaman atau bagian yang kamu bayangkan.
- W3.2 Konten apa saja yang ada? (teks, foto, video, dokumen, data, formulir)
- W3.3 Siapa yang menulis konten, dan apakah sudah siap?
- W3.4 Konten sering diperbarui?
  - → jika sering: Siapa yang memperbarui, dan apakah dia bisa koding? (menentukan perlu CMS atau tidak)
- (M) W3.5 Struktur navigasi: menu atas, sidebar, satu halaman panjang, atau tab?
- (M) W3.6 Perlu fitur pencarian, filter, atau sortir?
- (M) W3.7 Ada konten multibahasa?
- (M) W3.8 Ada konten yang hanya boleh dilihat pengguna tertentu?

## W4 — Fitur & Fungsi
- W4.1 Sebutkan fitur wajib (Must), yang sebaiknya ada (Should), dan yang bisa ditunda (Could).
- W4.2 Perlu login atau akun?
  - → jika ya: Metode login? Opsi: email+password / Google / email ITB / tanpa password (link/OTP)
  - (M) → jika ya: Perlu fitur lupa password, verifikasi email, dan edit profil?
- W4.3 Ada formulir? Data apa saja yang dikumpulkan, dan ke mana datanya pergi?
- W4.4 Perlu notifikasi? Opsi: tidak / email / WhatsApp / push / di dalam situs
- (M) W4.5 Perlu unggah file? Jenis, ukuran maksimum, disimpan di mana?
- (M) W4.6 Perlu ekspor data? (CSV, Excel, PDF)
- (M) W4.7 Perlu fitur real-time? (data sensor live, chat, status berubah otomatis)
- (M) W4.8 Perlu pembayaran? → jika ya: Payment gateway apa?
- (M) W4.9 Perlu integrasi dengan layanan lain? (Google Sheets, Calendar, WhatsApp, API kampus, perangkat IoT)
- (M) W4.10 Ada proses atau alur bertahap? (pengajuan → persetujuan → selesai) Gambarkan langkahnya.

## W5 — UI (Tampilan Visual) — Lapisan 3
- W5.1 Kesan visual yang diinginkan? Opsi: minimalis bersih / modern berani / teknis-padat (dashboard) / playful / elegan formal
- W5.2 Sudah ada warna, logo, atau font yang wajib dipakai?
  - → jika belum: Warna yang kamu suka atau ingin dihindari?
- W5.3 Mode terang, gelap, atau keduanya?
- W5.4 Berikan 1–3 contoh website yang tampilannya kamu suka.
- (M) W5.5 Gaya tipografi? Opsi: sans-serif modern / serif klasik / monospace teknis
- (M) W5.6 Kepadatan tampilan? Opsi: lega banyak ruang kosong / seimbang / padat banyak info
- (M) W5.7 Gaya elemen: sudut membulat atau tajam, bayangan atau datar, ikon garis atau ikon penuh?
- (M) W5.8 Perlu ilustrasi, foto asli, atau ikon saja?
- (M) W5.9 Seberapa banyak animasi? Opsi: tanpa / halus (transisi) / mencolok
- (M) W5.10 Ada elemen khas yang harus muncul? (maskot, motif Bali, warna himpunan)

## W6 — UX (Pengalaman & Interaksi)
- W6.1 Alur utama pengguna dari datang sampai tujuan tercapai: langkahnya apa saja?
- W6.2 Berapa klik atau langkah maksimum yang masih bisa diterima untuk aksi utama?
- (M) W6.3 Apa yang dilihat pengguna saat pertama kali membuka? (above the fold)
- (M) W6.4 Apa yang ditampilkan saat data kosong, sedang dimuat, atau gagal? (empty, loading, error state)
- (M) W6.5 Validasi form: langsung saat mengetik atau saat dikirim? Pesan error-nya bergaya seperti apa?
- (M) W6.6 Perlu onboarding atau panduan untuk pengguna baru?
- (M) W6.7 Perlu konfirmasi sebelum aksi penting (hapus, kirim)? Perlu fitur undo?
- (M) W6.8 Perlu menyimpan draf atau progres pengguna?
- (M) W6.9 Untuk tabel atau data: pagination, infinite scroll, atau semuanya sekaligus?

## W7 — Responsif & Aksesibilitas
- W7.1 Prioritas desain: mobile-first atau desktop-first?
- (M) W7.2 Harus nyaman di layar seberapa kecil? (HP kecil 360px, tablet)
- (M) W7.3 Seberapa penting aksesibilitas? (kontras warna, ukuran teks, navigasi keyboard, alt text)
- (M) W7.4 Perlu bisa dicetak dengan rapi?
- (M) W7.5 Browser yang wajib didukung?

## W8 — Teknologi (Lapisan 4)
- W8.1 Ada stack yang wajib atau kamu kuasai? Opsi: HTML/CSS/JS polos / React / Next.js / Vue / Python (Flask/Django) / no-code / terserah
- W8.2 Kamu ingin kodenya mudah kamu pahami dan ubah sendiri, atau yang penting jalan?
- W8.3 Perlu backend (server dan database), atau cukup halaman statis?
  - → jika perlu backend: Opsi: Firebase / Supabase / Google Sheets sebagai database / server sendiri / terserah
- (M) W8.4 Perlu CSS framework? Opsi: Tailwind / Bootstrap / CSS sendiri / terserah
- (M) W8.5 Ada batasan materi? (misalnya tugas hanya boleh memakai yang sudah diajarkan)
- (M) W8.6 Kode perlu disimpan di GitHub? Repo publik atau privat?
- (M) W8.7 Perlu dokumentasi kode atau README?

## W9 — Data & Backend
→ jika ada backend atau data
- W9.1 Data apa saja yang disimpan? Sebutkan entitas dan isinya (misalnya Anggota: nama, NIM, angkatan).
- W9.2 Berapa banyak data, dan seberapa cepat bertambah?
- (M) W9.3 Hubungan antardata? (satu anggota bisa punya banyak absensi, dll.)
- (M) W9.4 Data lama dihapus, diarsipkan, atau disimpan selamanya?
- (M) W9.5 Perlu backup? Seberapa sering?
- (M) W9.6 Data diimpor dari sumber yang sudah ada? (spreadsheet lama)
- (M) W9.7 Perlu API untuk perangkat atau aplikasi lain? (misalnya ESP32 mengirim data ke server)

## W10 — Keamanan & Privasi
- W10.1 Ada data pribadi? (nama, NIM, nomor HP, alamat, foto)
  - → jika ya: Siapa yang boleh melihatnya? Perlu persetujuan pengguna?
- (M) W10.2 Risiko apa yang paling dikhawatirkan? (data bocor, spam form, akun dibobol)
- (M) W10.3 Perlu proteksi anti-spam (captcha, rate limit)?
- (M) W10.4 Perlu halaman kebijakan privasi?

## W11 — Performa, SEO & Analitik
- (M) W11.1 Seberapa penting kecepatan muat? Ada target?
- (M) W11.2 Website perlu mudah ditemukan di Google (SEO)?
  - → jika ya: Kata kunci apa yang biasa diketik orang untuk menemukannya?
- (M) W11.3 Perlu pratinjau link yang bagus saat dibagikan di WA atau Instagram (gambar dan judul)?
- (M) W11.4 Perlu analitik pengunjung? Data apa yang ingin diketahui?

## W12 — Hosting, Domain & Deploy
- W12.1 Website akan diakses di mana? Opsi: hanya lokal untuk demo / link publik gratis / domain sendiri
- (M) W12.2 Sudah punya hosting atau domain? Anggaran per tahun?
- (M) W12.3 Opsi hosting yang disukai? Opsi: GitHub Pages / Vercel / Netlify / Firebase / artifact Claude / terserah
- (M) W12.4 Perlu lingkungan uji (staging) sebelum dirilis?

## W13 — Pengujian, Peluncuran & Perawatan
- W13.1 Siapa yang mencoba website sebelum dirilis?
- (M) W13.2 Skenario uji wajib apa saja? (daftar, login, isi form di HP)
- (M) W13.3 Ada tanggal peluncuran atau demo tertentu?
- (M) W13.4 Setelah rilis, siapa yang memperbaiki bug dan memperbarui konten?
- (M) W13.5 Perlu panduan penggunaan untuk admin atau pengurus berikutnya?

## W14 — Kasus Ekstrem (Lapisan 5)
- (M) W14.1 Apa yang terjadi kalau banyak orang mengakses bersamaan? (misalnya saat oprec dibuka)
- (M) W14.2 Bagaimana kalau pengguna mengisi data salah atau ganda?
- (M) W14.3 Bagaimana kalau layanan pihak ketiga (API, database gratis) mati atau kuotanya habis?
- (M) W14.4 Bagaimana kalau pengguna lupa akses atau kehilangan akun?
