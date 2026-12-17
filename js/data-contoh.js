// ============================================================
// data-contoh.js — Data pura-pura untuk pratinjau (Review 3)
// ------------------------------------------------------------
// Tanggal dibuat RELATIF terhadap hari ini, supaya pratinjau selalu
// terlihat "hidup" kapan pun dibuka. Bentuk tiap data sama dengan
// kolom tabel Supabase di BRIEF bagian 7, jadi nanti tinggal diganti.
// ============================================================

// Ambil tanggal hari ini di zona WIB dalam format "YYYY-MM-DD"
function tanggalHariIniWIB() {
  // 'en-CA' dipakai karena formatnya otomatis YYYY-MM-DD
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// Geser tanggal hari ini sebanyak n hari (n boleh negatif)
function tanggalGeser(n) {
  const d = new Date(tanggalHariIniWIB() + "T00:00:00Z"); // jam 00:00 UTC supaya aman
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Tanggal untuk hari ke-i di minggu ini (0 = Senin ... 6 = Minggu)
function tanggalMingguIni(i) {
  const d = new Date(tanggalHariIniWIB() + "T00:00:00Z");
  const hariKe = (d.getUTCDay() + 6) % 7; // ubah Minggu=0 menjadi Senin=0
  return tanggalGeser(i - hariKe);
}

const DATA_CONTOH = {
  // Tabel "kartu": Party Stats. target boleh null (bar tidak muncul).
  kartu: [
    { id: 1, label: "Anggota Party", nilai: 142, satuan: "orang", target: 150, ket: "Massa yang sudah terdata", warna: "biru", urut: 1 },
    { id: 2, label: "Surat Keluar", nilai: 23, satuan: "surat", target: null, ket: "Sejak Agustus 2026", warna: "merah", urut: 2 },
    { id: 3, label: "Kehadiran Rapat", nilai: 87, satuan: "%", target: 100, ket: "Rata-rata 4 rapat terakhir", warna: "hijau", urut: 3 },
    { id: 4, label: "Dana Terkumpul", nilai: 6.4, satuan: "juta", target: 10, ket: "Target acara Desember", warna: "emas", urut: 4 },
  ],

  // Tabel "tenggat": Quest Log. prioritas 1–3 (jumlah petir).
  tenggat: [
    { id: 1, judul: "Kirim surat peminjaman Aula Barat", tanggal: tanggalGeser(-2), kategori: "Surat", pic: "Deo", prioritas: 3, selesai: false, status: "proses", publik: true, deskripsi: "Surat untuk acara Malam Keakraban. Aula Barat dikelola Sarpras." },
    { id: 2, judul: "Rekap absensi rapat pleno", tanggal: tanggalGeser(0), kategori: "Absensi", pic: "Nadia", prioritas: 2, selesai: false },
    { id: 3, judul: "Finalisasi notulen rapat BP", tanggal: tanggalGeser(1), kategori: "Notulen", pic: "Raka", prioritas: 2, selesai: false, publik: false, deskripsi: "Tugas internal: tidak tampil untuk guest." },
    { id: 4, judul: "Isi data massa yang belum lengkap", tanggal: tanggalGeser(4), kategori: "Anggota", pic: "Salsa", prioritas: 1, selesai: false },
    { id: 5, judul: "Proposal sponsor acara akhir tahun", tanggal: tanggalGeser(9), kategori: "Surat", pic: "Deo", prioritas: 3, selesai: false },
    { id: 6, judul: "Upload LPJ ke arsip", tanggal: tanggalGeser(-5), kategori: "Arsip", pic: "Bima", prioritas: 1, selesai: true },
  ],

  // Tabel "agenda": Event Schedule minggu ini.
  agenda: [
    { id: 1, nama: "Rapat Badan Pengurus", tanggal: tanggalMingguIni(0), mulai: "19:00", selesai: "21:00", lokasi: "Zoom", jenis: "Rapat" },
    { id: 2, nama: "Kuliah Umum STEI", tanggal: tanggalMingguIni(2), mulai: "13:00", selesai: "15:00", lokasi: "Aula Barat", jenis: "Akademik" },
    { id: 3, nama: "Latihan Paduan Suara", tanggal: tanggalMingguIni(2), mulai: "16:30", selesai: "18:00", lokasi: "GKU 1", jenis: "Kegiatan" },
    { id: 4, nama: "Rapat Pleno Angkatan", tanggal: tanggalMingguIni(4), mulai: "18:30", selesai: "20:30", lokasi: "Labtek V", jenis: "Rapat" },
    { id: 5, nama: "Main Bareng STEIR26", tanggal: tanggalMingguIni(5), mulai: "09:00", selesai: "12:00", lokasi: "Lapangan Jatinangor", jenis: "Kegiatan" },
    { id: 6, nama: "Pengumpulan Tugas Kalkulus", tanggal: tanggalGeser(0), mulai: "23:59", selesai: "", lokasi: "Edunex", jenis: "Akademik" },
  ],

  // Tabel "pengumuman": tampil kalau hari ini ada di antara mulai & selesai tampil.
  pengumuman: [
    { id: 1, judul: "Form data massa dibuka!", isi: "Yang belum isi data diri, isi lewat form di grup angkatan paling lambat Jumat ini ya. Data pribadi hanya bisa dilihat pengurus.", mulai_tampil: tanggalGeser(-3), selesai_tampil: tanggalGeser(5) },
    { id: 2, judul: "Rapat pleno pindah ke Labtek V", isi: "Karena ruang GKU dipakai ujian, rapat pleno angkatan minggu ini pindah ke Labtek V lantai 2.", mulai_tampil: tanggalGeser(-1), selesai_tampil: tanggalGeser(6) },
    { id: 3, judul: "Pengumuman lama (tidak tampil)", isi: "Contoh pengumuman yang masa tayangnya sudah lewat.", mulai_tampil: tanggalGeser(-20), selesai_tampil: tanggalGeser(-10) },
  ],

  // ----- Modul Surat (tabel template_surat, surat, tanda_tangan) -----
  // Sama dengan template awal di supabase/modul-surat.sql
  template_surat: [
    { id: 1, nama: "Peminjaman Ruang", perihal: "Permohonan Peminjaman Ruang", pembuka: "Dengan hormat,",
      isi: "Sehubungan dengan akan dilaksanakannya {{acara}} oleh Angkatan STEI-R 2026, kami bermaksud untuk meminjam ruangan yang akan digunakan pada:",
      penutup: "Demikian surat permohonan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.",
      pakai_rincian: true, lampiran: "", urut: 1 },
    { id: 2, nama: "Undangan", perihal: "Undangan", pembuka: "Dengan hormat,",
      isi: "Sehubungan dengan akan dilaksanakannya {{acara}}, kami bermaksud mengundang {{kepada}} untuk hadir pada:",
      penutup: "Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.",
      pakai_rincian: true, lampiran: "", urut: 2 },
    { id: 3, nama: "Permohonan Dana / Sponsor", perihal: "Permohonan Dukungan Dana", pembuka: "Dengan hormat,",
      isi: "Dalam rangka mendukung terselenggaranya {{acara}}, kami bermaksud mengajukan permohonan dukungan dana/sponsorship kepada {{kepada}}. Kegiatan tersebut akan dilaksanakan pada:",
      penutup: "Besar harapan kami agar permohonan ini dapat dipertimbangkan. Atas perhatian dan dukungan Bapak/Ibu, kami ucapkan terima kasih.",
      pakai_rincian: true, lampiran: "1 (satu) berkas proposal kegiatan", urut: 3 },
    { id: 4, nama: "Izin Kegiatan", perihal: "Permohonan Izin Kegiatan", pembuka: "Dengan hormat,",
      isi: "Sehubungan dengan rencana pelaksanaan {{acara}} oleh Angkatan STEI-R 2026, kami memohon izin untuk menyelenggarakan kegiatan tersebut pada:",
      penutup: "Demikian surat permohonan izin ini kami sampaikan. Atas perhatian dan izin yang diberikan, kami ucapkan terima kasih.",
      pakai_rincian: true, lampiran: "", urut: 4 },
    { id: 5, nama: "Surat Bebas", perihal: "", pembuka: "Dengan hormat,", isi: "",
      penutup: "Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.", pakai_rincian: false, lampiran: "", urut: 9 },
  ],

  surat: [
    { id: 1, arah: "keluar", nomor: "001/STEI-R/XII/2026", tanggal: tanggalGeser(-6), perihal: "Permohonan Peminjaman Ruang",
      kepada: "Kepala Unit Sarana dan Prasarana ITB Kampus Jatinangor", dari: null, template_id: 1,
      perlu_persetujuan: false, disetujui_oleh: null, keterangan: null,
      isi: {
        pengirim: "Sekretariat Angkatan STEI-R 2026", tempat: "Jatinangor", alamat: "di Tempat",
        acara: "Rapat Pleno Angkatan STEI-R 2026",
        pembuka: "Dengan hormat,",
        isi: "Sehubungan dengan akan dilaksanakannya {{acara}} oleh Angkatan STEI-R 2026, kami bermaksud untuk meminjam ruangan yang akan digunakan pada:",
        pakai_rincian: true,
        rincian: { hari: "Jumat, 19 Desember 2026", waktu: "18.30 – 20.30 WIB", lokasi: "Labtek V Lantai 2", peserta: "± 150 orang" },
        kontak: "Deo (Sekretaris Angkatan)",
        penutup: "Demikian surat permohonan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.",
        lampiran: "",
        ttd: { kiri: { id: null, nama: "Deo", jabatan: "Sekretaris Angkatan" }, kanan: { id: null, nama: "Ketua Angkatan", jabatan: "Ketua Angkatan STEI-R 2026" } },
      } },
    { id: 2, arah: "keluar", nomor: null, tanggal: tanggalGeser(0), perihal: "Undangan", kepada: "{{nama}}", dari: null, template_id: 2,
      perlu_persetujuan: true, disetujui_oleh: null, keterangan: null,
      isi: {
        pengirim: "Sekretariat Angkatan STEI-R 2026", tempat: "Jatinangor", alamat: "{{jabatan}}",
        acara: "Malam Keakraban STEI-R 2026",
        pembuka: "Dengan hormat,",
        isi: "Sehubungan dengan akan dilaksanakannya {{acara}}, kami bermaksud mengundang {{kepada}} untuk hadir pada:",
        pakai_rincian: true,
        rincian: { hari: "Sabtu, 27 Desember 2026", waktu: "16.00 WIB – selesai", lokasi: "Lapangan Saraga ITB", peserta: "Massa STEI-R 2026" },
        kontak: "", penutup: "Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.",
        lampiran: "",
        ttd: { kiri: { id: null, nama: "", jabatan: "Ketua Pelaksana" }, kanan: { id: null, nama: "", jabatan: "Sekretaris Angkatan" } },
      } },
    { id: 3, arah: "masuk", nomor: "045/HMS/XII/2026", tanggal: tanggalGeser(-3), perihal: "Undangan Seminar Karier",
      kepada: null, dari: "Himpunan Mahasiswa contoh", template_id: null, perlu_persetujuan: false, disetujui_oleh: null,
      keterangan: "Sudah diteruskan ke grup angkatan", isi: {} },
  ],

  tanda_tangan: [],

  // ----- Anggota (tabel anggota + anggota_sensitif) -----
  // Nama dan NIM FIKTIF, hanya untuk pratinjau. Data massa asli tidak pernah ditaruh di kode.
  anggota: [
    { id: 1, nim: "16526001", nama: "Andi Contoh Pratama", jenis_kelamin: "Laki-Laki", jalur_masuk: "SNBT", asal_kota: "Denpasar", asal_provinsi: "Bali", asal_sekolah: "SMAN Contoh 1", no_hp: "+6281200000001", id_line: "@andi.contoh", instagram: "@andi.contoh", mbti: "INTJ", jurusan: null, terverifikasi: true, sumber: "impor" },
    { id: 2, nim: "16526002", nama: "Bunga Lestari Contoh", jenis_kelamin: "Perempuan", jalur_masuk: "SNBP", asal_kota: "Bandung", asal_provinsi: "Jawa Barat", asal_sekolah: "SMAN Contoh 3", no_hp: "081200000002", mbti: "ENFP", jurusan: null, terverifikasi: true, sumber: "impor" },
    { id: 3, nim: "16526003", nama: "Candra Wijaya", jenis_kelamin: "Laki-Laki", jalur_masuk: "IUP Batch 1", asal_kota: "Surabaya", asal_provinsi: "Jawa Timur", asal_sekolah: "SMA Contoh", no_hp: "+6281200000003", jurusan: null, terverifikasi: true, sumber: "impor" },
    { id: 4, nim: "16526004", nama: "Dewi Anggraini", jenis_kelamin: "Perempuan", jalur_masuk: "SSU Nilai UTBK", asal_kota: "Medan", asal_provinsi: "Sumatera Utara", asal_sekolah: "SMAN Contoh 2", no_hp: "+6281200000004", jurusan: null, terverifikasi: true, sumber: "impor" },
    { id: 5, nim: "16526005", nama: "Eka Saputra", jenis_kelamin: "Laki-Laki", jalur_masuk: "SNBT", asal_kota: "Makassar", asal_provinsi: "Sulawesi Selatan", asal_sekolah: "SMAN Contoh 5", no_hp: "+6281200000005", jurusan: null, terverifikasi: true, sumber: "impor" },
    { id: 6, nim: "13226006", nama: "Fajar Nugraha", jenis_kelamin: "Laki-Laki", jalur_masuk: "SSU Nilai Rapor", asal_kota: "Semarang", asal_provinsi: "Jawa Tengah", asal_sekolah: "SMA Contoh Semarang", no_hp: "+6281200000006", jurusan: null, terverifikasi: true, sumber: "impor" },
    { id: 7, nim: "18026007", nama: "Gita Permata", jenis_kelamin: "Perempuan", jalur_masuk: "SNBP", asal_kota: "Yogyakarta", asal_provinsi: "DI Yogyakarta", asal_sekolah: "SMAN Contoh 8", no_hp: "+6281200000007", jurusan: null, terverifikasi: true, sumber: "impor" },
    { id: 8, nim: "16526008", nama: "Hadi Kusuma", jenis_kelamin: "Laki-Laki", jalur_masuk: "IUP Batch 2", asal_kota: "Jakarta Selatan", asal_provinsi: "DKI Jakarta", asal_sekolah: "SMA Contoh Jakarta", no_hp: "+6281200000008", jurusan: null, terverifikasi: false, sumber: "form" },
  ],
  // Saklar form isi data mandiri (tabel setelan di migrasi-isi-data-lagi.sql)
  setelan: { isi_data_buka: true },

  anggota_sensitif: [
    { anggota_id: 1, agama: "Hindu", golongan_darah: "O", penyakit_bawaan: "-", alergi: "Udang", kontak_darurat: "+6281300000001 _ IBU" },
    { anggota_id: 8, agama: "Islam", golongan_darah: "A", penyakit_bawaan: "Asma", alergi: "-", kontak_darurat: "+6281300000008 _ AYAH" },
  ],

  // ----- Tugas: checklist per tugas + template alur birokrasi -----
  checklist: [
    { id: 1, tenggat_id: 1, teks: "Cek ketersediaan ruang dan tanggal", selesai: true, urut: 1 },
    { id: 2, tenggat_id: 1, teks: "Buat surat peminjaman (modul Surat)", selesai: true, urut: 2 },
    { id: 3, tenggat_id: 1, teks: "Minta tanda tangan Ketua Angkatan", selesai: false, urut: 3 },
    { id: 4, tenggat_id: 1, teks: "Ajukan surat ke Sarana Prasarana", selesai: false, urut: 4 },
  ],
  template_checklist: [
    { id: 1, nama: "Peminjaman Ruang", urut: 1, langkah: ["Cek ketersediaan ruang dan tanggal", "Buat surat peminjaman (modul Surat, template Peminjaman Ruang)", "Minta tanda tangan Ketua Angkatan", "Ajukan surat ke pengelola ruang / Sarana Prasarana", "Konfirmasi peminjaman disetujui", "Bagikan info ruang ke panitia", "Kembalikan ruang dalam keadaan bersih"] },
    { id: 2, nama: "Izin Kegiatan", urut: 2, langkah: ["Susun rundown dan daftar panitia", "Buat surat izin kegiatan (modul Surat)", "Minta tanda tangan Ketua Angkatan", "Ajukan ke Kemahasiswaan / pihak berwenang", "Simpan surat izin yang sudah disetujui ke Arsip"] },
    { id: 3, nama: "Rapat Angkatan", urut: 3, langkah: ["Tentukan agenda dan waktu", "Pesan tempat / buat link rapat", "Umumkan ke massa", "Siapkan sesi absensi", "Tulis notulen", "Bagikan notulen dan action item"] },
  ],

  // ----- Absensi (tabel sesi_absen + kehadiran) -----
  // Sesi 1 sedang berlangsung (QR bisa dicoba), sesi 2 sudah lewat.
  sesi_absen: [
    { id: 1, judul: "Rapat Pleno Angkatan", untuk: "massa", lokasi_nama: "GKU 1 Jatinangor", lat: -6.9277, lng: 107.7699, radius_m: 100,
      mulai: new Date(Date.now() - 20 * 60000).toISOString(), batas_terlambat: new Date(Date.now() - 5 * 60000).toISOString(), selesai: new Date(Date.now() + 60 * 60000).toISOString() },
    { id: 2, judul: "Gathering Angkatan", untuk: "massa", lokasi_nama: "Lapangan Saraga", lat: -6.887, lng: 107.611, radius_m: 200,
      mulai: tanggalGeser(-7) + "T16:00:00+07:00", batas_terlambat: tanggalGeser(-7) + "T16:15:00+07:00", selesai: tanggalGeser(-7) + "T18:00:00+07:00" },
    { id: 3, judul: "Rapat Pengurus (online)", untuk: "pengurus", lokasi_nama: "Google Meet", lat: null, lng: null, radius_m: 100,
      mulai: tanggalGeser(-2) + "T19:00:00+07:00", batas_terlambat: tanggalGeser(-2) + "T19:10:00+07:00", selesai: tanggalGeser(-2) + "T21:00:00+07:00" },
    // Sesi lama: supaya ada 3 sesi massa dan peringatan kehadiran rendah ikut muncul di pratinjau
    { id: 4, judul: "Kuliah Umum STEI", untuk: "massa", lokasi_nama: "Aula Barat", lat: null, lng: null, radius_m: 100,
      mulai: tanggalGeser(-14) + "T13:00:00+07:00", batas_terlambat: tanggalGeser(-14) + "T13:15:00+07:00", selesai: tanggalGeser(-14) + "T15:00:00+07:00" },
  ],
  // valid: true = di dalam radius, false = di luar radius / izin lokasi ditolak, null = sesi tanpa cek lokasi
  kehadiran: [
    { id: 1, sesi_id: 1, nim: "16526001", status: "hadir", waktu: new Date(Date.now() - 15 * 60000).toISOString(), lewat: "link", valid: true, jarak_m: 34 },
    { id: 2, sesi_id: 1, nim: "16526002", status: "terlambat", waktu: new Date(Date.now() - 2 * 60000).toISOString(), lewat: "link", valid: false, jarak_m: 1840 },
    { id: 3, sesi_id: 1, nim: "16526004", status: "izin", alasan: "Sakit demam", waktu: new Date(Date.now() - 60 * 60000).toISOString(), lewat: "izin", valid: null },
    { id: 4, sesi_id: 2, nim: "16526001", status: "hadir", waktu: tanggalGeser(-7) + "T16:05:00+07:00", lewat: "link", valid: true, jarak_m: 52 },
    { id: 5, sesi_id: 2, nim: "16526002", status: "hadir", waktu: tanggalGeser(-7) + "T16:08:00+07:00", lewat: "link", valid: true, jarak_m: 80 },
    { id: 6, sesi_id: 2, nim: "16526003", status: "terlambat", waktu: tanggalGeser(-7) + "T16:30:00+07:00", lewat: "link", valid: false, jarak_m: null },
    { id: 7, sesi_id: 2, nim: "16526005", status: "hadir", waktu: tanggalGeser(-7) + "T16:02:00+07:00", lewat: "manual", valid: true },
    { id: 8, sesi_id: 3, nim: "16526090", status: "hadir", waktu: tanggalGeser(-2) + "T19:03:00+07:00", lewat: "link", valid: null },
    { id: 9, sesi_id: 4, nim: "16526001", status: "hadir", waktu: tanggalGeser(-14) + "T13:02:00+07:00", lewat: "link", valid: null },
    { id: 10, sesi_id: 4, nim: "16526002", status: "hadir", waktu: tanggalGeser(-14) + "T13:05:00+07:00", lewat: "link", valid: null },
  ],

  // ----- Admin & Log (tabel profiles, log) -----
  profiles: [
    { id: "u1", username: "dwdeo.oka", display_name: "Deo", jabatan: "Sekretaris Angkatan", avatar: "ganesha", role: "admin", nim: "16526090" },
    { id: "u2", username: "nadia", display_name: "Nadia", jabatan: "Wakil Sekretaris", avatar: "et", role: "pengurus", nim: "16526091" },
    { id: "u3", username: "raka", display_name: "Raka", jabatan: "Notulis", avatar: "el", role: "pengurus" },
    { id: "u4", username: "salsa", display_name: "Salsa", jabatan: "", avatar: "eb", role: "menunggu" },
  ],
  log: [
    { id: 6, waktu: new Date(Date.now() - 5 * 60000).toISOString(), user_id: "u1", aksi: "tambah", tabel: "surat", objek_id: "2", ringkasan: "Undangan" },
    { id: 5, waktu: new Date(Date.now() - 50 * 60000).toISOString(), user_id: "u2", aksi: "selesai", tabel: "tenggat", objek_id: "6", ringkasan: "Upload LPJ ke arsip" },
    { id: 4, waktu: new Date(Date.now() - 3 * 3600000).toISOString(), user_id: "u1", aksi: "ubah", tabel: "surat", objek_id: "1", ringkasan: "001/STEI-R/XII/2026 Permohonan Peminjaman Ruang" },
    { id: 3, waktu: new Date(Date.now() - 26 * 3600000).toISOString(), user_id: "u3", aksi: "tambah", tabel: "agenda", objek_id: "4", ringkasan: "Rapat Pleno Angkatan" },
    { id: 2, waktu: new Date(Date.now() - 30 * 3600000).toISOString(), user_id: "u2", aksi: "hapus", tabel: "pengumuman", objek_id: "9", ringkasan: "Info lama" },
    { id: 1, waktu: new Date(Date.now() - 50 * 3600000).toISOString(), user_id: "u1", aksi: "ubah", tabel: "profiles", objek_id: "u2", ringkasan: "nadia" },
  ],

  // ----- Notulen (tabel notulen) -----
  notulen: [
    { id: 1, judul: "Rapat Badan Pengurus #4", tanggal: tanggalGeser(-5), mulai: "19:00", selesai: "21:00", tempat: "Zoom",
      pimpinan: "Raka", notulis: "Nadia", sesi_id: null,
      peserta: "Bima\nDeo\nNadia\nRaka\nSalsa", tidak_hadir: "Andi (izin: praktikum)",
      agenda: "Persiapan Malam Keakraban\nDana angkatan\nData massa",
      pembahasan: "Malam Keakraban: Aula Barat jadi pilihan utama, cadangan Lapangan Saraga.\n\nDana angkatan: kas terkumpul 6,4 juta dari target 10 juta.\n\nData massa: 8 orang belum mengisi.",
      keputusan: "Malam Keakraban di Aula Barat\nIuran tambahan Rp20.000 per orang",
      action_items: [
        { teks: "Kirim surat peminjaman Aula Barat", pic: "Deo", tenggat: tanggalGeser(-2), tenggat_id: 1 },
        { teks: "Ingatkan massa yang belum isi data", pic: "Salsa", tenggat: tanggalGeser(4) },
      ],
      catatan: null },
    { id: 2, judul: "Rapat Pleno Angkatan", tanggal: tanggalGeser(-12), mulai: "16:00", selesai: "18:00", tempat: "GKU 1 Jatinangor",
      pimpinan: "Raka", notulis: "Deo", sesi_id: 2, peserta: "Andi\nBima\nCitra\nEka", tidak_hadir: null,
      agenda: "Perkenalan pengurus\nProgram kerja semester", pembahasan: "Pengurus memperkenalkan divisi dan program kerja.",
      keputusan: "Rapat pleno rutin setiap 2 minggu", action_items: [], catatan: null },
  ],
  // Contoh jawaban AI (dipakai tombol BUAT DRAF DENGAN AI di mode pratinjau)
  draf_notulen: {
    agenda: ["Evaluasi absensi rapat", "Rencana gathering"],
    pembahasan: "Evaluasi absensi: kehadiran rata-rata 87%, 5 orang di bawah 75%.\n\nGathering: diusulkan Sabtu depan di Lapangan Saraga, butuh izin kegiatan.",
    keputusan: ["Gathering diadakan Sabtu depan", "Yang kehadirannya di bawah 75% dihubungi personal"],
    action_items: [
      { teks: "Ajukan izin kegiatan gathering", pic: "Bima", tenggat: tanggalGeser(3) },
      { teks: "Hubungi anggota dengan kehadiran rendah", pic: "Nadia", tenggat: "" },
    ],
  },

  // ----- Arsip (tabel berkas) -----
  berkas: [
    { id: 1, nama: "Surat Peminjaman Aula Barat.pdf", kategori: "Surat keluar", angkatan: "2026", keterangan: "023/STEI-R/XII/2026", path: "contoh/1.pdf", tipe: "application/pdf", ukuran: 182000, ukuran_asli: 182000, dibuat: tanggalGeser(-2) + "T10:00:00Z" },
    { id: 2, nama: "Proposal Malam Keakraban.pdf", kategori: "Proposal", angkatan: "2026", keterangan: null, path: "contoh/2.pdf", tipe: "application/pdf", ukuran: 1840000, ukuran_asli: 1840000, dibuat: tanggalGeser(-6) + "T10:00:00Z" },
    { id: 3, nama: "LPJ Makrab 2025.pdf", kategori: "LPJ", angkatan: "2025", keterangan: "warisan angkatan 2025", path: "contoh/3.pdf", tipe: "application/pdf", ukuran: 3100000, ukuran_asli: 3100000, dibuat: tanggalGeser(-20) + "T10:00:00Z" },
    { id: 4, nama: "Foto Gathering.jpg", kategori: "Dokumentasi", angkatan: "2026", keterangan: "Lapangan Saraga", path: "contoh/4.jpg", tipe: "image/jpeg", ukuran: 640000, ukuran_asli: 4200000, dibuat: tanggalGeser(-7) + "T12:00:00Z" },
    { id: 5, nama: "RAB Gathering.xlsx", kategori: "RAB", angkatan: "2026", keterangan: null, path: "contoh/5.xlsx", tipe: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ukuran: 24000, ukuran_asli: 24000, dibuat: tanggalGeser(-9) + "T12:00:00Z" },
  ],

  // ----- Notifikasi lonceng (tabel notifikasi) -----
  notifikasi: [
    { id: 3, pesan: "Kamu jadi PIC tugas: Proposal sponsor acara akhir tahun (tenggat 21-12-2026)", tautan: "#tugas", dibaca: false, dibuat: new Date(Date.now() - 20 * 60000).toISOString() },
    { id: 2, pesan: "Izin baru di \"Rapat Pleno Angkatan\": Dewi Anggraini — Sakit demam", tautan: "#absensi", dibaca: false, dibuat: new Date(Date.now() - 3 * 3600000).toISOString() },
    { id: 1, pesan: "Akun baru menunggu persetujuan: Salsa (@salsa)", tautan: "#admin", dibaca: true, dibuat: new Date(Date.now() - 26 * 3600000).toISOString() },
  ],

  // ----- Masukan & testimoni beta (tabel masukan, khusus admin) -----
  masukan: [
    { id: 2, dibuat: new Date(Date.now() - 2 * 3600000).toISOString(), nama: null, angkatan: null, peran: "massa", rating: 3, suka: "Absen pakai link cepat.", perbaiki: "Di HP kecil tombol menu agak rapat.", boleh_dikutip: false },
    { id: 1, dibuat: new Date(Date.now() - 26 * 3600000).toISOString(), nama: "Contoh Massa", angkatan: "2026", peran: "massa", rating: 5, suka: "Tampilan pixel-nya lucu, pengumuman gampang dicari!", perbaiki: null, boleh_dikutip: true },
  ],

  // ----- Modul Form (tabel form, form_bagian, form_pertanyaan, form_jawaban) -----
  // Form 1: dua bagian dengan lompat bagian ("Tidak hadir" → bagian alasan). Form 2: ditutup.
  form: [
    { id: 1, judul: "Konfirmasi Kehadiran Makrab", deskripsi: "Konfirmasi kehadiranmu di Malam Keakraban angkatan.", header_path: null,
      buka_mulai: null, buka_sampai: new Date(Date.now() + 3 * 86400000).toISOString(), kuota: 150, ditutup: false, mode: "sekali",
      data_anggota: "dasar", pesan_terima_kasih: "Terima kasih! Sampai jumpa di Makrab.", dibuat_oleh: "u1", dibuat: new Date(Date.now() - 2 * 86400000).toISOString() },
    { id: 2, judul: "Pendataan Ukuran Baju Angkatan", deskripsi: "Pilih ukuran baju angkatan.", header_path: null,
      buka_mulai: null, buka_sampai: null, kuota: null, ditutup: true, mode: "sekali",
      data_anggota: "kontak", pesan_terima_kasih: "Terima kasih!", dibuat_oleh: "u1", dibuat: new Date(Date.now() - 9 * 86400000).toISOString() },
  ],
  form_bagian: [
    { form_id: 1, kunci: "b_hadir", judul: "Kehadiran", deskripsi: "", lanjut: null },
    { form_id: 1, kunci: "b_alasan", judul: "Alasan tidak hadir", deskripsi: "", lanjut: null },
    { form_id: 2, kunci: "b_ukuran", judul: "Ukuran", deskripsi: "", lanjut: null },
  ],
  form_pertanyaan: [
    { form_id: 1, bagian_kunci: "b_hadir", kunci: "q_hadir", tipe: "pilihan_ganda", judul: "Apakah kamu akan hadir?", keterangan: "", wajib: true,
      pilihan: ["Hadir", "Tidak hadir"], lompat: { "Hadir": "kirim", "Tidak hadir": "b_alasan" }, pengaturan: {} },
    { form_id: 1, bagian_kunci: "b_hadir", kunci: "q_semangat", tipe: "skala", judul: "Seberapa semangat kamu?", keterangan: "", wajib: false, pilihan: [], lompat: {}, pengaturan: {} },
    { form_id: 1, bagian_kunci: "b_hadir", kunci: "q_makan", tipe: "kotak_centang", judul: "Pantangan makanan", keterangan: "Boleh lebih dari satu", wajib: false,
      pilihan: ["Tidak ada", "Vegetarian", "Alergi kacang", "Alergi seafood"], lompat: {}, pengaturan: {} },
    { form_id: 1, bagian_kunci: "b_alasan", kunci: "q_alasan", tipe: "paragraf", judul: "Alasan tidak hadir", keterangan: "", wajib: true, pilihan: [], lompat: {}, pengaturan: {} },
    { form_id: 1, bagian_kunci: "b_alasan", kunci: "q_bukti", tipe: "unggah", judul: "Surat izin (opsional)", keterangan: "", wajib: false, pilihan: [], lompat: {}, pengaturan: {} },
    { form_id: 2, bagian_kunci: "b_ukuran", kunci: "q_ukuran", tipe: "pilihan_ganda", judul: "Ukuran baju", keterangan: "", wajib: true, pilihan: ["S", "M", "L", "XL"], lompat: {}, pengaturan: {} },
    { form_id: 2, bagian_kunci: "b_ukuran", kunci: "q_jumlah", tipe: "angka", judul: "Jumlah baju", keterangan: "", wajib: true, pilihan: [], lompat: {}, pengaturan: { min: 1, max: 5 } },
  ],
  form_jawaban: [
    { id: 1, form_id: 1, nim: "16526002", nama: "Bunga Lestari Contoh", jurusan: null, isi: { q_hadir: "Hadir", q_semangat: 5, q_makan: ["Vegetarian"] }, dikirim: new Date(Date.now() - 30 * 3600000).toISOString() },
    { id: 2, form_id: 1, nim: "16526003", nama: "Candra Wijaya", jurusan: null, isi: { q_hadir: "Hadir", q_semangat: 4, q_makan: ["Tidak ada"] }, dikirim: new Date(Date.now() - 20 * 3600000).toISOString() },
    { id: 3, form_id: 1, nim: "16526004", nama: "Dewi Anggraini", jurusan: null, isi: { q_hadir: "Tidak hadir", q_alasan: "Pulang kampung, tiket sudah dibeli." }, dikirim: new Date(Date.now() - 5 * 3600000).toISOString() },
    { id: 4, form_id: 2, nim: "16526001", nama: "Andi Contoh Pratama", jurusan: null, no_hp: "+6281200000001", id_line: "@andi.contoh", isi: { q_ukuran: "L", q_jumlah: 2 }, dikirim: new Date(Date.now() - 8 * 86400000).toISOString() },
  ],
};
