// ============================================================
// kelola.js — EDIT MODE: pengurus mengisi beranda dari website
// ------------------------------------------------------------
// Tiga tab, satu cara kerja yang sama (tambah / ubah / hapus):
//   PENGUMUMAN  → tabel pengumuman (NEWS BOARD)
//   AGENDA      → tabel agenda     (EVENT SCHEDULE, juga tampil di Kalender)
//   PARTY STATS → tabel kartu      (kartu ringkasan)
// Tenggat (QUEST LOG) diurus di modul Tugas.
// Izin menulis dijaga database: hanya pengurus (supabase/policies.sql). Setiap perubahan tercatat di Log.
// ============================================================

const WARNA_KARTU = ["biru", "merah", "kuning", "emas", "hijau"];

// Pengaturan tiap tab. kolom: k = nama kolom, jenis = jenis isian, wajib = harus diisi
const KELOLA = {
  pengumuman: {
    tabel: "pengumuman", nama: "pengumuman",
    ket: "Pengumuman tampil di NEWS BOARD beranda (bisa dilihat semua orang) selama tanggal tayangnya.",
    kolom: [
      { k: "judul", label: "Judul", jenis: "text", wajib: true },
      { k: "isi", label: "Isi pengumuman", jenis: "textarea", wajib: true },
      { k: "mulai_tampil", label: "Tampil mulai", jenis: "date", wajib: true, awal: () => tanggalHariIniWIB() },
      { k: "selesai_tampil", label: "Tampil sampai", jenis: "date", wajib: true, awal: () => tanggalGeser(7) },
    ],
    urut: (a, b) => b.mulai_tampil.localeCompare(a.mulai_tampil),
    judulKolom: ["Judul", "Tayang", "Status"],
    baris: (p) => {
      const hari = tanggalHariIniWIB();
      const status = hari < p.mulai_tampil ? ["TERJADWAL", "lencana-biru"] : hari > p.selesai_tampil ? ["SELESAI", "lencana-redup"] : ["TAYANG", "lencana-hijau"];
      return [`<b>${aman(p.judul)}</b>`, `${aman(p.mulai_tampil)} s.d. ${aman(p.selesai_tampil)}`, `<span class="lencana ${status[1]}">${status[0]}</span>`];
    },
  },
  agenda: {
    tabel: "agenda", nama: "agenda",
    ket: "Agenda tampil di EVENT SCHEDULE beranda (minggu ini) dan di menu Kalender. Bisa dilihat semua orang.",
    kolom: [
      { k: "nama", label: "Nama acara", jenis: "text", wajib: true },
      { k: "tanggal", label: "Tanggal", jenis: "date", wajib: true, awal: () => tanggalHariIniWIB() },
      { k: "mulai", label: "Jam mulai", jenis: "time" },
      { k: "selesai", label: "Jam selesai", jenis: "time" },
      { k: "lokasi", label: "Tempat", jenis: "text", contoh: "contoh: Labtek V / Zoom" },
      { k: "jenis", label: "Jenis", jenis: "text", contoh: "contoh: Rapat, Akademik, Kegiatan" },
    ],
    urut: (a, b) => b.tanggal.localeCompare(a.tanggal) || (a.mulai || "").localeCompare(b.mulai || ""),
    judulKolom: ["Tanggal", "Jam", "Acara", "Tempat"],
    baris: (a) => [aman(a.tanggal), aman([a.mulai, a.selesai].filter(Boolean).join("–") || "—"), `<b>${aman(a.nama)}</b>`, aman(a.lokasi || "—")],
  },
  kartu: {
    tabel: "kartu", nama: "stat",
    ket: "Kartu PARTY STATS di beranda. Isi Target kalau mau ada bar kemajuan (kosongkan kalau tidak perlu).",
    kolom: [
      { k: "label", label: "Nama stat", jenis: "text", wajib: true, contoh: "contoh: Dana Terkumpul" },
      { k: "nilai", label: "Nilai sekarang", jenis: "number", wajib: true, awal: () => 0 },
      { k: "satuan", label: "Satuan", jenis: "text", contoh: "contoh: juta, orang, %" },
      { k: "target", label: "Target (opsional)", jenis: "number" },
      { k: "ket", label: "Keterangan kecil", jenis: "text" },
      { k: "warna", label: "Warna", jenis: "select", pilihan: WARNA_KARTU, awal: () => "biru" },
      { k: "urut", label: "Urutan tampil", jenis: "number", awal: () => (data.kartu.length + 1) },
    ],
    urut: (a, b) => a.urut - b.urut,
    judulKolom: ["Urutan", "Stat", "Nilai", "Target"],
    baris: (k) => [aman(String(k.urut)), `<b>${aman(k.label)}</b>`, aman(`${k.nilai} ${k.satuan || ""}`), aman(k.target != null ? String(k.target) : "—")],
  },
};

const dataKelola = { tab: "pengumuman", aktif: null }; // aktif = baris yang sedang diubah (null = tambah baru)


// ---------- 1. BUKA LAYAR & TAB ----------

function bukaKelola() {
  const boleh = bolehMengubah();
  $("kelola-terkunci").hidden = boleh;
  $("kelola-isi").hidden = !boleh;
  if (!boleh) { pasangSprite($("sprite-kelola-kunci"), karakterAcak(), "sleep"); return; }
  gantiTabKelola(dataKelola.tab);
}

function gantiTabKelola(tab) {
  dataKelola.tab = tab;
  document.querySelectorAll("#kelola-isi .tab-modul button").forEach((b) => {
    const aktif = b.dataset.tab === tab;
    b.classList.toggle("aktif", aktif);
    b.setAttribute("aria-selected", aktif);
  });
  $("kelola-ket").textContent = KELOLA[tab].ket;
  $("kelola-baru").textContent = `+ TAMBAH ${KELOLA[tab].nama.toUpperCase()}`;
  $("form-kelola").hidden = true;
  tampilkanDaftarKelola();
}

function tampilkanDaftarKelola() {
  const c = KELOLA[dataKelola.tab];
  const daftar = [...data[c.tabel]].sort(c.urut);
  if (!daftar.length) {
    $("daftar-kelola").innerHTML = `<div class="kosong-kecil"><div class="sprite" id="sprite-kelola-kosong" role="img" aria-label="Karakter gajah"></div>
      <p class="teks-isi">Belum ada ${c.nama}. Klik <b>+ TAMBAH</b>.</p></div>`;
    pasangSprite($("sprite-kelola-kosong"), karakterAcak(), "idle");
    return;
  }
  $("daftar-kelola").innerHTML = `
    <table class="tabel-surat">
      <thead><tr>${c.judulKolom.map((j) => `<th>${j}</th>`).join("")}</tr></thead>
      <tbody>${daftar.map((x) => `<tr data-id="${x.id}" tabindex="0">${c.baris(x).map((isi, i) => `<td data-label="${c.judulKolom[i]}">${isi}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>`;
}


// ---------- 2. FORM TAMBAH / UBAH ----------

function bukaFormKelola(baris) {
  const c = KELOLA[dataKelola.tab];
  dataKelola.aktif = baris;
  $("judul-form-kelola").textContent = `${baris ? "UBAH" : "TAMBAH"} ${c.nama.toUpperCase()}`;
  // Isian dibuat dari daftar kolom
  $("isian-kelola").innerHTML = c.kolom.map((k) => {
    const nilai = baris ? baris[k.k] ?? "" : k.awal ? k.awal() : "";
    const tanda = k.wajib ? " *" : "";
    const id = "kl-" + k.k;
    if (k.jenis === "textarea") return `<label class="kolom isi-lebar">${k.label}${tanda} <textarea id="${id}" rows="4" maxlength="1000">${aman(nilai)}</textarea></label>`;
    if (k.jenis === "select") return `<label class="kolom">${k.label}${tanda} <select id="${id}">${k.pilihan.map((p) => `<option ${p === nilai ? "selected" : ""}>${p}</option>`).join("")}</select></label>`;
    return `<label class="kolom">${k.label}${tanda} <input id="${id}" type="${k.jenis}" ${k.jenis === "number" ? 'step="any"' : ""} value="${aman(String(nilai))}" placeholder="${aman(k.contoh || "")}"></label>`;
  }).join("");
  $("kelola-hapus").hidden = !baris;
  $("pesan-kelola").textContent = "";
  $("form-kelola").hidden = false;
  $("form-kelola").scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "start" });
  $("kl-" + c.kolom[0].k).focus();
}

// Baca isian form → objek untuk database (kosong = null, angka jadi Number)
function bacaFormKelola() {
  const c = KELOLA[dataKelola.tab];
  const isi = {};
  for (const k of c.kolom) {
    const teks = $("kl-" + k.k).value.trim();
    if (k.wajib && teks === "") return { salah: `${k.label} wajib diisi.` };
    if (k.jenis === "number") {
      if (teks !== "" && Number.isNaN(Number(teks))) return { salah: `${k.label} harus angka.` };
      isi[k.k] = teks === "" ? null : Number(teks);
    } else {
      isi[k.k] = teks === "" ? null : teks;
    }
  }
  // Pemeriksaan khusus
  if (isi.selesai_tampil && isi.selesai_tampil < isi.mulai_tampil) return { salah: "Tanggal 'tampil sampai' tidak boleh sebelum 'tampil mulai'." };
  if (dataKelola.tab === "kartu" && isi.urut == null) isi.urut = 0;
  return { isi };
}

async function simpanKelola(e) {
  e.preventDefault();
  const c = KELOLA[dataKelola.tab];
  const pesan = $("pesan-kelola");
  const { isi, salah } = bacaFormKelola();
  if (salah) { pesan.textContent = salah; Suara.batal(); return; }

  pesan.textContent = "Menyimpan...";
  $("kelola-simpan").disabled = true;
  let tersimpan;
  if (MODE_PRATINJAU) {
    tersimpan = { ...(dataKelola.aktif || {}), ...isi, id: dataKelola.aktif?.id || Date.now() };
  } else {
    const kueri = dataKelola.aktif ? sb.from(c.tabel).update(isi).eq("id", dataKelola.aktif.id) : sb.from(c.tabel).insert(isi);
    const { data: hasil, error } = await kueri.select().single();
    $("kelola-simpan").disabled = false;
    if (error) { pesan.textContent = "Gagal: " + error.message; Suara.batal(); return; }
    tersimpan = hasil;
    // Jam dari database berbentuk "19:00:00" → "19:00" (sama seperti di app.js)
    if (c.tabel === "agenda") { tersimpan.mulai = (tersimpan.mulai || "").slice(0, 5); tersimpan.selesai = (tersimpan.selesai || "").slice(0, 5); }
  }
  $("kelola-simpan").disabled = false;
  data[c.tabel] = [...data[c.tabel].filter((x) => x.id !== tersimpan.id), tersimpan];
  setelahBerubah(dataKelola.aktif ? "TERSIMPAN" : "DITAMBAHKAN");
}

async function hapusKelola() {
  const c = KELOLA[dataKelola.tab];
  const x = dataKelola.aktif;
  const nama = x.judul || x.nama || x.label;
  if (!(await dialogRPG({ judul: "HAPUS?", teks: `${c.nama[0].toUpperCase() + c.nama.slice(1)} "${nama}" akan dihapus dari beranda.`, konfirmasi: true, pose: "panic" }))) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from(c.tabel).delete().eq("id", x.id);
    if (error) { $("pesan-kelola").textContent = "Gagal: " + error.message; Suara.batal(); return; }
  }
  data[c.tabel] = data[c.tabel].filter((y) => y.id !== x.id);
  setelahBerubah("DIHAPUS");
}

// Setelah tambah/ubah/hapus: tutup form, gambar ulang daftar & beranda
function setelahBerubah(teks) {
  $("form-kelola").hidden = true;
  dataKelola.aktif = null;
  tampilkanDaftarKelola();
  tampilkanKartu();
  tampilkanAgenda();
  tampilkanPengumuman();
  Suara.selesai();
  kabar(teks);
}


// ---------- 3. TOMBOL "✎ KELOLA" DI BERANDA ----------

// Dipanggil saat status login berubah (js/akun.js): tombol hanya untuk pengurus
function perbaruiTombolKelola() {
  document.querySelectorAll("[data-kelola]").forEach((b) => { b.hidden = !bolehMengubah(); });
}


// ---------- 4. PASANG TOMBOL ----------

function pasangKelola() {
  document.querySelectorAll("#kelola-isi .tab-modul button").forEach((b) =>
    b.addEventListener("click", () => { Suara.pindah(); gantiTabKelola(b.dataset.tab); }));
  $("kelola-tombol-masuk").addEventListener("click", klikTombolAkun);
  $("kelola-baru").addEventListener("click", () => { Suara.klik(); bukaFormKelola(null); });
  $("form-kelola").addEventListener("submit", simpanKelola);
  $("kelola-tutup").addEventListener("click", () => { Suara.batal(); $("form-kelola").hidden = true; });
  $("kelola-hapus").addEventListener("click", hapusKelola);
  $("daftar-kelola").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    Suara.klik();
    bukaFormKelola(data[KELOLA[dataKelola.tab].tabel].find((x) => String(x.id) === tr.dataset.id));
  });
  $("daftar-kelola").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("tr[data-id]")) e.target.click(); });
  // Tombol "✎ KELOLA" di beranda: langsung ke tab yang sesuai
  document.querySelectorAll("[data-kelola]").forEach((b) => b.addEventListener("click", () => {
    dataKelola.tab = b.dataset.kelola;
    location.hash = "#kelola";
  }));
  perbaruiTombolKelola();
}
