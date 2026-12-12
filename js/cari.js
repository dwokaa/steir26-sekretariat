/* ============================================================
   cari.js — Pencarian global (tombol 🔍 di bar atas, atau Ctrl+K)
   ------------------------------------------------------------
   Isi file ini, berurutan:
     1. Sumber data yang dicari (per modul)
     2. Muat data modul (khusus pengurus)
     3. Cari & tampilkan hasil
     4. Buka hasil (pindah ke modulnya)
     5. Pasang tombol & pintasan keyboard
   Guest hanya mencari data publik (tenggat publik, agenda, pengumuman).
   Pengurus juga mencari surat, anggota, notulen, dan arsip.
   ============================================================ */


// ---------- 1. SUMBER DATA ----------
// Setiap sumber: nama kelompok, ikon, khusus pengurus?, cara mengambil daftar,
// teks yang dicari, judul & keterangan hasil, dan cara membukanya.

const SUMBER_CARI = [
  {
    kelompok: "Tugas / Quest", ikon: "assets/icons/tasks-32.png", pengurus: false,
    daftar: () => data.tenggat,
    teks: (t) => [t.judul, t.kategori, t.pic, t.deskripsi],
    judul: (t) => t.judul,
    ket: (t) => [tanggalPendek(t.tanggal), t.pic && "PIC " + t.pic, statusTugas(t)].filter(Boolean).join(" · "),
    buka: async (t) => {
      if (!bolehMengubah()) return pindahKe("beranda"); // guest: lihat di Quest Log
      await pindahKe("tugas");
      bukaTugasDariId(t.id);
    },
  },
  {
    kelompok: "Agenda", ikon: "assets/icons/calendar-32.png", pengurus: false,
    daftar: () => data.agenda,
    teks: (a) => [a.nama, a.lokasi, a.jenis],
    judul: (a) => a.nama,
    ket: (a) => [tanggalPendek(a.tanggal), a.lokasi].filter(Boolean).join(" · "),
    buka: () => pindahKe("kalender"),
  },
  {
    kelompok: "Pengumuman", ikon: "assets/icons/notification-32.png", pengurus: false,
    daftar: () => data.pengumuman,
    teks: (p) => [p.judul, p.isi],
    judul: (p) => p.judul,
    ket: (p) => String(p.isi || "").slice(0, 90),
    buka: async () => {
      await pindahKe("beranda");
      $("daftar-pengumuman").scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "center" });
    },
  },
  {
    kelompok: "Surat", ikon: "assets/icons/letters-32.png", pengurus: true,
    daftar: () => dataSurat.surat,
    teks: (s) => [s.nomor, s.perihal, s.kepada, s.dari],
    judul: (s) => (s.nomor ? s.nomor + " · " : "") + s.perihal,
    ket: (s) => [s.arah === "masuk" ? "Surat masuk" : "Surat keluar", tanggalPendek(s.tanggal), s.kepada || s.dari].filter(Boolean).join(" · "),
    buka: async (s) => {
      await pindahKe("surat");
      gantiTab("agenda");                           // tab BUKU AGENDA (js/surat.js)
      isiKotakCari("cari-surat", s.nomor || s.perihal);
    },
  },
  {
    kelompok: "Anggota", ikon: "assets/icons/members-32.png", pengurus: true,
    daftar: () => dataAnggota.daftar,
    teks: (a) => [a.nama, a.nim, a.asal_kota, a.asal_sekolah],
    judul: (a) => a.nama,
    ket: (a) => [a.nim, a.asal_kota].filter(Boolean).join(" · "),
    buka: async (a) => {
      await pindahKe("anggota");
      isiKotakCari("a-cari", a.nim || a.nama);
    },
  },
  {
    kelompok: "Notulen", ikon: "assets/icons/minutes-32.png", pengurus: true,
    daftar: () => dataNotulen.daftar,
    teks: (n) => [n.judul, n.tempat, n.agenda, n.pembahasan, n.keputusan, n.peserta],
    judul: (n) => n.judul,
    ket: (n) => [tanggalPendek(n.tanggal), n.tempat].filter(Boolean).join(" · "),
    buka: async (n) => {
      await pindahKe("notulen");
      bukaFormNotulen(dataNotulen.daftar.find((x) => x.id === n.id));
    },
  },
  {
    kelompok: "Arsip", ikon: "assets/icons/archive-32.png", pengurus: true,
    daftar: () => dataArsip.daftar,
    teks: (b) => [b.nama, b.keterangan, b.kategori],
    judul: (b) => b.nama,
    ket: (b) => [b.kategori, "angkatan " + b.angkatan].join(" · "),
    buka: async (b) => {
      await pindahKe("arsip");
      isiKotakCari("ar-cari", b.nama);
    },
  },
];

const MAKS_PER_KELOMPOK = 5;
let hasilCari = [];   // hasil terakhir: [{ sumber, item }]


// ---------- 2. MUAT DATA MODUL (KHUSUS PENGURUS) ----------
// Data modul baru dimuat saat modulnya dibuka. Supaya bisa dicari dari mana saja,
// muat yang belum ada di sini. Kalau tabel belum dipasang, modul itu dilewati saja.

let sedangMemuatCari = null;

function muatDataCari() {
  if (!bolehMengubah()) return Promise.resolve();
  if (!sedangMemuatCari) {
    const muat = [];
    if (!dataSurat.sudahDimuat) muat.push(muatDataSurat());
    if (!dataAnggota.daftar.length) muat.push(muatDataAnggota());
    if (!dataNotulen.daftar.length) muat.push(muatDataNotulen());
    if (!dataArsip.daftar.length) muat.push(muatDataArsip());
    sedangMemuatCari = Promise.allSettled(muat).finally(() => { sedangMemuatCari = null; });
  }
  return sedangMemuatCari;
}


// ---------- 3. CARI & TAMPILKAN HASIL ----------

// Huruf kecil + tanpa tanda baca berlebih, supaya "001/stei" tetap cocok
function normal(teks) {
  return String(teks ?? "").toLowerCase();
}

function jalankanCari() {
  const kata = normal($("cari-global").value).trim();
  const ket = $("ket-cari");
  if (kata.length < 2) {
    $("hasil-cari").innerHTML = "";
    hasilCari = [];
    ket.textContent = bolehMengubah()
      ? "Mencari di tugas, agenda, pengumuman, surat, anggota, notulen, dan arsip."
      : "Mencari di tugas, agenda, dan pengumuman. Masuk sebagai pengurus untuk mencari surat, anggota, notulen, dan arsip.";
    return;
  }
  // Semua kata harus ada (contoh: "rapat pleno" cocok dengan "Rapat ... Pleno")
  const potongan = kata.split(/\s+/);
  hasilCari = [];
  let html = "";
  for (const sumber of SUMBER_CARI) {
    if (sumber.pengurus && !bolehMengubah()) continue;
    const cocok = (sumber.daftar() || []).filter((item) => {
      const isi = normal(sumber.teks(item).filter(Boolean).join(" "));
      return potongan.every((p) => isi.includes(p));
    });
    if (!cocok.length) continue;
    html += `<p class="kelompok-cari"><img src="${sumber.ikon}" width="16" height="16" alt=""> ${aman(sumber.kelompok)} <small>${cocok.length}</small></p>`;
    for (const item of cocok.slice(0, MAKS_PER_KELOMPOK)) {
      const i = hasilCari.push({ sumber, item }) - 1;
      html += `
        <button type="button" class="hasil-satu" role="listitem" data-hasil="${i}">
          <b>${aman(sumber.judul(item))}</b>
          <small>${aman(sumber.ket(item))}</small>
        </button>`;
    }
  }
  $("hasil-cari").innerHTML = html || `<p class="teks-isi">Tidak ada yang cocok dengan "${aman(kata)}".</p>`;
  ket.textContent = hasilCari.length ? "Enter = buka hasil pertama. Panah atas/bawah untuk memilih." : "";
}


// ---------- 4. BUKA HASIL ----------

// Pindah ke modul tanpa memicu "hashchange" dua kali, lalu tunggu modulnya selesai dimuat
async function pindahKe(nama) {
  history.pushState(null, "", "#" + nama);
  await bukaLayar(nama);
}

// Isi kotak cari milik modul, lalu picu penyaringan daftarnya
function isiKotakCari(id, teks) {
  const kotak = $(id);
  kotak.value = teks;
  kotak.dispatchEvent(new Event("input"));
  kotak.scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "center" });
}

async function bukaHasil(i) {
  const h = hasilCari[i];
  if (!h) return;
  Suara.klik();
  $("dialog-cari").close();
  await h.sumber.buka(h.item);
}


// ---------- 5. PASANG TOMBOL & PINTASAN ----------

async function bukaCari() {
  const dlg = $("dialog-cari");
  if (dlg.open) return;
  Suara.klik();
  dlg.showModal();
  $("cari-global").select();
  jalankanCari();
  // Muat data modul di belakang layar, lalu cari ulang
  const sebelum = $("ket-cari").textContent;
  if (bolehMengubah()) $("ket-cari").textContent = "Memuat data modul...";
  await muatDataCari();
  $("ket-cari").textContent = sebelum;
  jalankanCari();
}

function pasangCari() {
  $("tombol-cari").addEventListener("click", bukaCari);
  $("cari-tutup").addEventListener("click", () => { Suara.batal(); $("dialog-cari").close(); });
  $("cari-global").addEventListener("input", jalankanCari);
  $("hasil-cari").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hasil]");
    if (b) bukaHasil(Number(b.dataset.hasil));
  });

  // Keyboard di dalam dialog: Enter buka hasil pertama, panah pindah antar hasil
  $("dialog-cari").addEventListener("keydown", (e) => {
    const tombol = [...document.querySelectorAll("#hasil-cari .hasil-satu")];
    const i = tombol.indexOf(document.activeElement);
    if (e.key === "Enter" && document.activeElement === $("cari-global")) { e.preventDefault(); bukaHasil(0); }
    if (e.key === "ArrowDown" && tombol.length) { e.preventDefault(); (tombol[i + 1] || tombol[0]).focus(); }
    if (e.key === "ArrowUp" && tombol.length) { e.preventDefault(); (i <= 0 ? $("cari-global") : tombol[i - 1]).focus(); }
  });

  // Ctrl+K / Cmd+K, atau "/" saat tidak sedang mengetik, membuka pencarian
  window.addEventListener("keydown", (e) => {
    const mengetik = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !mengetik)) {
      if (!$("layar-start")?.hidden && $("layar-start")) return; // masih di layar PRESS START
      e.preventDefault();
      bukaCari();
    }
  });
}
