# Modul Tugas Kuliah (STEI ITB / Teknik Elektro)

Tanda: tanpa tanda = Default & Mendalam · `(M)` = Mendalam saja · `→ jika …` = bersyarat.
Modul ini bisa digabung dengan modul lain. Contoh: proyek IoT untuk mata kuliah memakai modul ini dan `elektronik-iot.md`.

---

## K1 — Identitas Tugas (Lapisan 0–1)
- K1.1 Mata kuliah apa (kode dan nama)? Tugas ke berapa, atau bagian dari proyek apa?
- K1.2 Jenis luaran? Opsi: laporan / makalah / laporan praktikum / presentasi / video / kode program / proyek alat / poster / soal latihan atau PR / ujian (persiapan) / gabungan
- K1.3 Instruksi resmi atau spesifikasi tugas: bisa dilampirkan? (Kalau ada, Claude membacanya dulu dan tidak menanyakan isinya lagi.)
- K1.4 Ada rubrik penilaian? Komponen mana yang bobotnya paling besar?
- K1.5 Individu atau kelompok?
  - → jika kelompok: Berapa orang, dan bagianmu yang mana?
  - (M) → jika kelompok: Bagaimana pembagian tugas dan cara menggabungkan hasilnya? Siapa ketua atau penanggung jawab?
- (M) K1.6 Siapa penilainya (dosen atau asisten), dan apa yang biasanya mereka tekankan?
- (M) K1.7 Bobot tugas ini terhadap nilai akhir?

## K2 — Integritas Akademik & Penggunaan AI
- K2.1 Apa aturan penggunaan AI untuk tugas ini? Opsi: bebas / boleh dengan disebutkan / hanya untuk belajar dan brainstorming / dilarang / tidak disebutkan
  - → jika dilarang atau hanya untuk belajar: Claude berperan sebagai tutor yang menjelaskan konsep, memberi petunjuk, dan mereview, bukan menulis jawaban yang dikumpulkan.
  - → jika tidak disebutkan: Mau Claude bantu sebagai pembuat draf atau sebagai tutor? (Sarankan menanyakan ke dosen atau asisten jika ragu.)
- K2.2 Perlu menyertakan pernyataan penggunaan AI atau sumber bantuan?
- (M) K2.3 Ada pemeriksaan plagiarisme? Batas similarity?
- (M) K2.4 Bagian mana yang ingin kamu kerjakan sendiri supaya benar-benar paham?

## K3 — Tujuan Belajar
- K3.1 Konsep atau kompetensi apa yang sebenarnya diuji oleh tugas ini?
- K3.2 Seberapa kamu paham materinya sekarang? Opsi: belum sama sekali / samar-samar / paham tapi belum lancar / paham
- (M) K3.3 Ada bagian materi yang sering membuatmu bingung?
- (M) K3.4 Tugas ini juga persiapan untuk UTS/UAS? → jika ya: Perlu catatan ringkas atau latihan tambahan dari tugas ini?

## K4 — Format & Ketentuan Teknis Penulisan
→ jika luaran tertulis (laporan, makalah, laporan praktikum)
- K4.1 Ada template wajib? (template kelompok, himpunan, atau dosen) Lampirkan kalau ada.
- K4.2 Batas panjang? (halaman, kata) Ukuran font, spasi, margin?
- K4.3 Gaya sitasi? Opsi: IEEE / APA / Harvard / bebas
- K4.4 Bahasa: Indonesia baku (PUEBI/EYD), Inggris, atau campuran?
- (M) K4.5 Struktur bab yang diwajibkan? (Pendahuluan, Dasar Teori, Metodologi, Hasil & Pembahasan, Kesimpulan, Lampiran)
- (M) K4.6 Ketentuan gambar, tabel, dan persamaan: penomoran, caption, sumber?
- (M) K4.7 Perlu abstrak, kata pengantar, daftar isi, daftar gambar, atau lembar kendali?
- (M) K4.8 Software penulisan? Opsi: Word / Google Docs / LaTeX (Overleaf) / terserah
- (M) K4.9 Format pengumpulan? (PDF, DOCX, nama file tertentu, upload ke Edunex/LMS)

## K5 — Isi Ilmiah
→ jika laporan, makalah, atau proyek
- K5.1 Rumusan masalah atau pertanyaan utama yang dijawab?
- K5.2 Metode: studi literatur, perhitungan, simulasi, eksperimen, survei, atau gabungan?
- K5.3 Sudah ada data atau hasil? → jika belum: Bagaimana dan kapan data didapat?
- (M) K5.4 Hipotesis atau hasil yang diperkirakan?
- (M) K5.5 Berapa jumlah dan jenis referensi minimum? (jurnal, buku, datasheet, standar) Sudah punya referensi?
- (M) K5.6 Studi kasus atau lokasi spesifik? (misalnya kampus ITB Jatinangor)
- (M) K5.7 Seberapa dalam analisisnya: deskriptif, perbandingan, atau analisis error dan ketidakpastian?
- (M) K5.8 Kesimpulan dan saran harus menjawab rumusan masalah satu per satu?

## K6 — Perhitungan & Matematika
→ jika ada perhitungan (PR, praktikum, proyek mini, persiapan ujian)
- K6.1 Mau hasil akhir saja, atau langkah demi langkah lengkap dengan penjelasan?
- K6.2 Metode wajib yang harus dipakai? (misalnya metode cincin, Simpson, hukum Kirchhoff, analisis node)
- (M) K6.3 Notasi, satuan, dan jumlah angka penting yang diminta?
- (M) K6.4 Perlu verifikasi numerik (Python, Excel, simulasi) untuk mengecek hasil?
- (M) K6.5 Perlu grafik atau plot? Tools yang dipakai?
- (M) K6.6 Perlu tulisan tangan atau diketik? (memengaruhi format jawaban)

## K7 — Kode Program
→ jika tugas berupa program
- K7.1 Bahasa dan versi? (misalnya Python 3.9)
- K7.2 Ada batasan materi atau fungsi yang boleh dipakai? (misalnya tidak boleh library, hanya materi Modul 1–3)
- K7.3 Format input dan output persis seperti apa? Ada contoh test case?
- (M) K7.4 Gaya kode: sederhana dan mudah dipahami dengan komentar per baris, atau ringkas?
- (M) K7.5 Ada autograder atau format pengumpulan khusus (nama file, nama fungsi)?
- (M) K7.6 Perlu flowchart, pseudocode, atau penjelasan algoritma?
- (M) K7.7 Perlu menangani input yang salah atau kasus ekstrem?

## K8 — Presentasi, Video & Poster
→ jika luaran berupa presentasi, video, atau poster
- K8.1 Durasi atau jumlah slide maksimum? Format tertentu (misalnya 180 detik)?
- K8.2 Siapa penonton atau penilainya, dan dalam situasi apa? (di kelas, online, diunggah ke YouTube/IG)
- (M) K8.3 Ada template atau identitas visual wajib?
- (M) K8.4 Siapa yang presentasi atau tampil di video? Perlu naskah atau speaker notes?
- (M) K8.5 Untuk video: gaya (animasi, live-action, voice-over, talking head), software edit, musik, subtitle?
- (M) K8.6 Perlu sesi tanya-jawab? Perlu disiapkan daftar pertanyaan dan jawaban?
- (M) K8.7 Ada platform pengunggahan dan ketentuan judul, deskripsi, atau hashtag?

## K9 — Praktikum
→ jika laporan praktikum
- K9.1 Modul atau judul percobaan?
- K9.2 Data hasil pengamatan sudah ada? Lampirkan (foto lembar data, tabel).
- (M) K9.3 Ada tugas pendahuluan, tugas akhir, atau pertanyaan dari modul yang harus dijawab?
- (M) K9.4 Perlu analisis perbandingan teori dan hasil, serta perhitungan galat?
- (M) K9.5 Ada kejadian khusus saat praktikum yang perlu dibahas? (alat error, data aneh)

## K10 — Jadwal & Pengumpulan (Lapisan 5)
- K10.1 Tenggat pengumpulan (tanggal dan jam)?
- (M) K10.2 Ada tahapan atau asistensi sebelum tenggat? Kapan?
- (M) K10.3 Bentrok dengan tugas atau ujian lain di minggu yang sama?
- (M) K10.4 Kalau kelompok: kapan tenggat internal agar ada waktu menggabungkan dan merevisi?
- (M) K10.5 Hasil tugas ini ingin dipakai juga untuk portofolio (exchange, lomba, LinkedIn)?
  - → jika ya: Perlu versi bahasa Inggris atau versi ringkas untuk portofolio?
