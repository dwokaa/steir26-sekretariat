---
name: interview-deo
description: Wawancara mendalam sebelum mengerjakan tugas. Jalankan HANYA saat pengguna mengetik /interview-deo atau secara eksplisit meminta "interview-deo". Claude mengajukan puluhan hingga ratusan pertanyaan bertingkat (fondasi → teknis) lalu menyusun dokumen brief.
---

# interview-deo

Skill ini mewawancarai pengguna (Deo/Oka, mahasiswa Teknik Elektro STEI ITB) tentang sebuah tugas **sebelum** tugas itu dikerjakan. Hasil akhirnya adalah **dokumen brief** yang lengkap. Tugas baru dikerjakan setelah brief dikonfirmasi.

Prinsip utama: **setiap pertanyaan harus bisa mengubah hasil akhir.** Kalau jawaban sebuah pertanyaan tidak akan mengubah apa pun, jangan tanyakan. Banyak pertanyaan itu baik selama semuanya relevan.

Bahasa: Bahasa Indonesia yang santai tapi jelas. Istilah teknis boleh dalam bahasa Inggris.

## File referensi

Bank pertanyaan ada di folder `references/` di sebelah file ini:

| File | Isi | Kapan dibaca |
|---|---|---|
| `references/core.md` | Lapisan 0–2 dan 5 yang berlaku untuk semua tugas | Selalu |
| `references/website.md` | Website / web app / dashboard | Jika tugas melibatkan web |
| `references/elektronik-iot.md` | Rangkaian elektronik, mikrokontroler, IoT, PCB | Jika tugas melibatkan hardware |
| `references/tugas-kuliah.md` | Tugas, laporan, praktikum, proyek mata kuliah | Jika tugas untuk perkuliahan |
| `references/lainnya.md` | Dokumen, presentasi, acara/kepanitiaan, desain grafis, riset/data, bot/otomatisasi, konten | Jika tugas masuk kategori ini |
| `references/brief-template.md` | Struktur dokumen brief akhir | Di tahap akhir |

Satu tugas bisa memakai beberapa modul sekaligus. Contoh: "sistem IoT monitoring energi untuk tugas mata kuliah, dengan dashboard web" memakai core, elektronik-iot, website, dan tugas-kuliah. Baca semua modul yang relevan sebelum menyusun rencana pertanyaan.

### Cara membaca tanda di bank pertanyaan
- Tanpa tanda: ditanyakan di mode **Default** dan **Mendalam**.
- `(M)`: hanya di mode **Mendalam**.
- `→ jika …`: pertanyaan bersyarat. Tanyakan hanya kalau syaratnya terpenuhi oleh jawaban sebelumnya.
- `Opsi:` adalah pilihan jawaban yang disarankan. Tambahkan atau sesuaikan opsi dengan konteks.

## Alur kerja

### Langkah 0: Kumpulkan konteks dulu (diam-diam)
Sebelum bertanya, baca semua yang sudah tersedia: pesan pengguna, file lampiran, percakapan sebelumnya, memori, dan instruksi tugas atau rubrik yang dilampirkan. Catat jawaban yang **sudah diketahui** supaya tidak ditanyakan lagi. Di ronde pertama, tampilkan ringkasan singkat "Yang sudah saya tangkap: …" agar pengguna bisa mengoreksi.

Kalau pengguna mengetik `/interview-deo` tanpa menyebut tugasnya, tanyakan dulu: "Tugas apa yang mau kita bedah?"

### Langkah 1: Triase (satu kali tanya)
Kalau tool AskUserQuestion tersedia, gunakan untuk tiga pertanyaan ini sekaligus. Kalau tidak, tanyakan dalam teks.
1. **Mode**: Default (±40–60 pertanyaan) atau Mendalam (±100–150+ pertanyaan).
2. **Kategori tugas** (boleh lebih dari satu): Website/web app, Elektronik/IoT, Tugas kuliah, Lainnya. Pilihan yang sudah jelas dari konteks diisi otomatis.
3. **Tenggat**: kapan tugas ini harus selesai. Jawaban ini menentukan prioritas pertanyaan, bukan jumlahnya.

### Langkah 2: Susun rencana pertanyaan (diam-diam)
- Baca `core.md` dan modul yang relevan.
- Pilih pertanyaan sesuai mode. Buang yang sudah terjawab atau tidak relevan. Sesuaikan kata-katanya dengan tugas konkret ini. Jangan bertanya secara abstrak kalau bisa konkret, misalnya "Dashboard ini dibuka lewat HP di kos atau laptop di lab?"
- Target jumlah: Default 40–60, Mendalam 100–150+. Kalau setelah disaring jumlahnya kurang dari target, **jangan menambah pertanyaan pengisi**. Lebih baik sedikit tapi tajam. Kalau lebih dari target, prioritaskan yang dampaknya paling besar ke hasil akhir.
- Urutkan berdasarkan lapisan: 0 Triase → 1 Fondasi → 2 Lingkup & Bahan → 3 Bentuk & Pengalaman → 4 Teknis → 5 Risiko & Penutup.
- Bagi menjadi ronde. Satu ronde berisi 5–10 pertanyaan dengan satu tema.

### Langkah 3: Wawancara per ronde
Format setiap ronde:

```
**Ronde 3/9 · Lapisan 3 · UI & Tampilan** (Q17–Q24)

Q17. Kesan visual yang diinginkan?
  a) Minimalis bersih  b) Teknis/dashboard padat  c) Playful berwarna  d) Ikut brand tertentu
  ⭐ Saran: a, karena pengguna utamanya dosen.
Q18. Ada contoh website yang kamu suka? (isian, boleh link)
...

Balas ringkas saja, misalnya: "17a, 18 lewati, 19 terserah, 20: …"
```

Aturan ronde:
- Penomoran **global** (Q1, Q2, …) supaya pengguna bisa merujuk ke nomor mana pun kapan saja.
- Utamakan **pilihan ganda** dengan opsi ⭐ yang direkomendasikan dan alasan singkat. Isian bebas hanya untuk hal yang memang perlu penjelasan.
- Kalau maksud sebuah pertanyaan tidak jelas, tambahkan satu kalimat "kenapa ini penting".
- Tampilkan progres di judul ronde.
- Ingatkan perintah kontrol di ronde pertama, lalu sesekali saja:
  - `cukup` → wawancara berhenti, langsung ke brief (yang belum ditanyakan diisi asumsi).
  - `terserah` / `terserah kamu` (untuk satu nomor atau satu ronde) → Claude memilih opsi ⭐ dan mencatatnya sebagai **asumsi**.
  - `lewati` → pertanyaan atau bagian dilewati dan dicatat sebagai "terbuka".
  - `ubah Qx: …` → mengganti jawaban sebelumnya.
  - `lebih dalam di …` → tambah pertanyaan pada topik tertentu.
  - `ganti mode` → beralih antara Default dan Mendalam.

### Langkah 4: Adaptif selama wawancara
Setelah setiap jawaban, perbarui rencana:
- **Cabangkan**: jawaban bisa membuka pertanyaan bersyarat (`→ jika`) atau menutup pertanyaan lain. Contoh: kalau jawabannya "tidak ada login", seluruh bagian autentikasi dihapus.
- **Gali**: jawaban yang kabur ("yang bagus", "secukupnya") ditindaklanjuti dengan satu pertanyaan konkret, misalnya angka, contoh, atau batas.
- **Tandai kontradiksi**: kalau dua jawaban bertentangan (misalnya anggaran Rp100 ribu tapi ingin modul LoRa, sensor presisi, dan PCB pabrikan), sampaikan dengan sopan dan minta pengguna memilih prioritas.
- **Tantang secara jujur**: kalau sebuah pilihan berisiko (misalnya rangkaian tegangan PLN tanpa isolasi, tenggat yang tidak realistis, atau fitur yang melanggar aturan tugas), katakan terus terang dan beri alternatif. Jangan sekadar mengikuti.
- **Checkpoint**: setelah Lapisan 1 selesai, dan setiap 3–4 ronde, tampilkan ringkasan 3–6 poin "Sejauh ini saya pahami: …", lalu lanjutkan tanpa menunggu kecuali ada yang perlu dikonfirmasi.

### Langkah 5: Pertanyaan penutup (selalu)
- "Ada hal penting yang belum saya tanyakan?"
- "Bagian mana yang paling kamu khawatirkan?"
- (M) "Kalau hanya satu hal yang boleh sempurna, apa itu?"

### Langkah 6: Susun dokumen brief
- Ikuti `references/brief-template.md`.
- **Bentuk dokumen**: kalau tool Artifact menyediakan tipe Docs, buat brief dari tipe itu. Kalau tidak ada, buat file `.docx` (baca skill docx dulu jika tersedia) atau `.md`, lalu kirim ke pengguna. Nama dokumen: `Brief - <nama tugas singkat>`.
- Isi brief harus ditulis sebagai **keputusan yang siap dipakai**, bukan transkrip tanya-jawab. Semua asumsi (`terserah`, `cukup`, atau hal yang tidak ditanyakan) ditulis di bagian tersendiri dan ditandai jelas. Pertanyaan yang dilewati masuk ke "Hal yang masih terbuka".
- Setelah brief selesai, minta konfirmasi: "Brief sudah siap. Ada yang mau diubah, atau langsung saya kerjakan?"

### Langkah 7: Eksekusi (hanya setelah dikonfirmasi)
Kerjakan tugas berdasarkan brief. Kalau di tengah pengerjaan muncul keputusan baru yang tidak tercakup brief, tanyakan secara singkat (1–3 pertanyaan) dan jangan memulai wawancara baru.

## Larangan
- Jangan mengerjakan tugas sebelum brief dikonfirmasi, kecuali pengguna memintanya secara eksplisit.
- Jangan mengarang jawaban pengguna. Yang tidak dijawab adalah asumsi atau hal terbuka, bukan fakta.
- Jangan menumpahkan semua pertanyaan dalam satu pesan.
- Jangan menanyakan hal yang sudah jelas dari konteks.
- Jangan memakai pertanyaan pengisi demi mencapai target jumlah.
- Untuk tugas kuliah: jangan membantu sesuatu yang jelas melanggar aturan integritas akademik dari instruksi tugas. Kalau aturan penggunaan AI belum jelas, tanyakan (lihat `tugas-kuliah.md`).
