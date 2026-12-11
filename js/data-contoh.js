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
    { id: 1, judul: "Kirim surat peminjaman Aula Barat", tanggal: tanggalGeser(-2), kategori: "Surat", pic: "Deo", prioritas: 3, selesai: false },
    { id: 2, judul: "Rekap absensi rapat pleno", tanggal: tanggalGeser(0), kategori: "Absensi", pic: "Nadia", prioritas: 2, selesai: false },
    { id: 3, judul: "Finalisasi notulen rapat BP", tanggal: tanggalGeser(1), kategori: "Notulen", pic: "Raka", prioritas: 2, selesai: false },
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
};
