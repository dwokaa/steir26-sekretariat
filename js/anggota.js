// ============================================================
// anggota.js — Modul Anggota ("PARTY ROSTER")
// ------------------------------------------------------------
// Tab DAFTAR : cari, filter, tambah/ubah/hapus anggota
// Tab IMPOR  : unggah .xlsx/.csv data massa, cocokkan kolom, impor sekaligus
// Tab CEK    : unggah respons Google Form → siapa yang BELUM isi/vote/TTD
// Tab EKSPOR : pilih kolom → unduh Excel/CSV
// Layar #isi-data : form untuk massa tanpa login (DINYALAKAN LAGI 17 Des 2026, bagian 8)
//
// Aturan akses dijaga server (supabase/modul-anggota.sql):
// pengurus = data umum, admin = juga data sensitif, guest = hanya form isi data (kalau dibuka admin).
// ============================================================

// Daftar kolom anggota. Dipakai untuk form, tabel impor, dan ekspor sekaligus.
//   k        = nama kolom di database
//   kunci    = potongan kata di judul kolom file Excel/Google Form (untuk tebak otomatis)
//   sensitif = hanya admin
//   mandiri  = muncul di form isi data mandiri (#isi-data)
const KOLOM_ANGGOTA = [
  { k: "nim",               label: "NIM",                    kunci: ["nim"], wajib: true, ketik: "numeric", contoh: "16526xxx", mandiri: true },
  { k: "nama",              label: "Nama lengkap",           kunci: ["nama"], wajib: true, mandiri: true },
  { k: "jenis_kelamin",     label: "Jenis kelamin",          kunci: ["kelamin"], pilihan: ["Laki-Laki", "Perempuan"], mandiri: true },
  { k: "jurusan",           label: "Jurusan",                kunci: ["jurusan", "prodi"], pilihan: ["EP", "ET", "EL", "EB"] },
  { k: "jalur_masuk",       label: "Jalur masuk",            kunci: ["jalur"], contoh: "SNBT / SNBP / IUP ...", mandiri: true },
  { k: "asal_kota",         label: "Asal kota",              kunci: ["kota", "daerah"], mandiri: true },
  { k: "asal_provinsi",     label: "Asal provinsi",          kunci: ["provinsi"], mandiri: true },
  { k: "asal_sekolah",      label: "Asal sekolah",           kunci: ["sekolah"], mandiri: true },
  { k: "no_hp",             label: "Nomor HP / WA",          kunci: ["nomor hp", "no hp", "no. hp", "whatsapp", "nomor wa", "no wa"], ketik: "tel", contoh: "+62812...", mandiri: true },
  { k: "email",             label: "Email",                  kunci: ["email"], ketik: "email", mandiri: true },
  { k: "id_line",           label: "ID Line",                kunci: ["line"], mandiri: true },
  { k: "instagram",         label: "Instagram",              kunci: ["instagram"], contoh: "@username", mandiri: true },
  { k: "mbti",              label: "MBTI",                   kunci: ["mbti"], mandiri: true },
  { k: "foto",              label: "Tautan foto",            kunci: ["foto"] },
  { k: "catatan",           label: "Catatan pengurus",       kunci: [] },
  // ----- sensitif (hanya admin) -----
  // tanggal_lahir & alamat_jatinangor pindah ke sini (jawaban Deo A2, migrasi-anggota-sensitif.sql)
  { k: "tanggal_lahir",     label: "Tanggal lahir",          kunci: ["lahir"], sensitif: true, pindahan: true, contoh: "17/08/2008", mandiri: true },
  { k: "alamat_jatinangor", label: "Alamat di Jatinangor",   kunci: ["alamat"], sensitif: true, pindahan: true, mandiri: true },
  { k: "kontak_darurat",    label: "Kontak darurat (wali)",  kunci: ["darurat", "wali"], sensitif: true, contoh: "+62812... _ IBU", mandiri: true },
  { k: "agama",             label: "Agama",                  kunci: ["agama"], sensitif: true, mandiri: true },
  { k: "golongan_darah",    label: "Golongan darah",         kunci: ["golongan darah", "gol. darah", "goldar"], sensitif: true, mandiri: true },
  { k: "penyakit_bawaan",   label: "Penyakit bawaan",        kunci: ["penyakit"], sensitif: true, contoh: "isi - kalau tidak ada", mandiri: true },
  { k: "alergi",            label: "Alergi / pantangan makanan", kunci: ["alergi", "pantangan"], sensitif: true, contoh: "isi - kalau tidak ada", mandiri: true },
];
let KOLOM_SENSITIF = KOLOM_ANGGOTA.filter((k) => k.sensitif).map((k) => k.k);

// Kalau migrasi-anggota-sensitif.sql BELUM dipasang, kolom "pindahan" masih di tabel anggota biasa.
// Fungsi ini mengembalikan kolom itu ke data umum supaya website tetap jalan.
function aturKolomPindahan(sudahPindah) {
  KOLOM_ANGGOTA.filter((k) => k.pindahan).forEach((k) => { k.sensitif = sudahPindah; });
  KOLOM_SENSITIF = KOLOM_ANGGOTA.filter((k) => k.sensitif).map((k) => k.k);
  buatFormAnggota();
}

// Kolom untuk preset ekspor
const PRESET_EKSPOR = {
  kontak: ["nim", "nama", "no_hp", "id_line", "instagram"],
  umum:   KOLOM_ANGGOTA.filter((k) => !k.sensitif && k.k !== "foto" && k.k !== "catatan").map((k) => k.k),
};

const dataAnggota = {
  daftar: [],          // semua anggota (sensitif ikut digabung kalau admin)
  aktif: null,         // anggota yang sedang dibuka di form (null = tambah baru)
  impor: null,         // { judul: [...], baris: [[...]], peta: [...] } dari file impor
  cekBelum: [],        // hasil terakhir tab CEK
  formBuka: null,      // form #isi-data sedang dibuka? (null = migrasi belum dipasang)
};


// ---------- 1. PEMBANTU ----------

// Bersihkan isian: buang spasi, anggap "-" sebagai kosong
function bersih(nilai) {
  const t = String(nilai ?? "").trim();
  return t === "-" ? "" : t;
}

// Hanya angka (untuk NIM)
function hanyaAngka(teks) {
  return String(teks ?? "").replace(/\D/g, "");
}

// Nomor HP → tautan WhatsApp (wa.me/62...)
function tautanWa(hp) {
  let d = hanyaAngka(hp);
  if (!d) return "";
  if (d.startsWith("0")) d = "62" + d.slice(1);
  if (d.startsWith("8")) d = "62" + d;
  return "https://wa.me/" + d;
}

// Muat pustaka SheetJS (baca/tulis Excel) dari CDN, hanya saat dibutuhkan
function muatSheetJS() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((berhasil, gagal) => {
    const skrip = document.createElement("script");
    skrip.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
    skrip.onload = berhasil;
    skrip.onerror = () => gagal(new Error("Gagal memuat pustaka Excel. Cek koneksi internet."));
    document.head.appendChild(skrip);
  });
}

// Baca file .xlsx/.csv → array baris (setiap baris = array teks)
async function bacaFileTabel(file) {
  await muatSheetJS();
  let buku;
  if (/\.csv$/i.test(file.name)) {
    buku = XLSX.read(await file.text(), { type: "string", raw: true }); // CSV dibaca sebagai teks (UTF-8 aman)
  } else {
    buku = XLSX.read(await file.arrayBuffer(), { type: "array" });
  }
  const lembar = buku.Sheets[buku.SheetNames[0]];
  const baris = XLSX.utils.sheet_to_json(lembar, { header: 1, raw: false, defval: "" });
  return baris.filter((b) => b.some((sel) => String(sel).trim() !== "")); // buang baris kosong
}

// Cari baris judul: baris pertama (dari 5 teratas) yang punya kolom berisi "nim"
function cariBarisJudul(baris) {
  for (let i = 0; i < Math.min(5, baris.length); i++) {
    if (baris[i].some((sel) => /\bnim\b/i.test(String(sel)))) return i;
  }
  return 0;
}

// Tebak kolom database dari judul kolom file
function tebakKolom(judul, sudahDipakai) {
  const j = String(judul).toLowerCase();
  // "Nomor HP Darurat" harus jadi kontak darurat, bukan no_hp → cek kolom sensitif dulu
  const urut = [...KOLOM_ANGGOTA].sort((a, b) => (b.sensitif ? 1 : 0) - (a.sensitif ? 1 : 0));
  for (const kol of urut) {
    if (sudahDipakai.has(kol.k)) continue;
    if (kol.kunci.some((kata) => j.includes(kata))) return kol.k;
  }
  return "";
}

// Unduh tabel (array objek) sebagai Excel atau CSV
async function unduhTabel(namaFile, baris, jenis) {
  await muatSheetJS();
  const lembar = XLSX.utils.json_to_sheet(baris);
  const buku = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(buku, lembar, "Data");
  XLSX.writeFile(buku, `${namaFile}.${jenis}`, { bookType: jenis });
}

function tanggalFile() {
  return tanggalHariIniWIB(); // YYYY-MM-DD (js/data-contoh.js)
}


// ---------- 2. MUAT DATA ----------

async function muatDataAnggota() {
  if (MODE_PRATINJAU) {
    if (!dataAnggota.daftar.length) {
      const sensitif = DATA_CONTOH.anggota_sensitif;
      dataAnggota.daftar = DATA_CONTOH.anggota.map((a) => ({ ...a, ...(sensitif.find((s) => s.anggota_id === a.id) || {}) }));
    }
    return true;
  }
  const { data, error } = await sb.from("anggota").select("*").order("nama");
  if (error) { console.error("Anggota:", error.message); return false; }
  // Cek apakah tanggal lahir & alamat sudah pindah ke data sensitif (error = kolomnya belum ada)
  const cek = await sb.from("anggota_sensitif").select("tanggal_lahir").limit(1);
  const pindahan = KOLOM_ANGGOTA.find((k) => k.pindahan);
  if (pindahan.sensitif !== !cek.error) aturKolomPindahan(!cek.error);
  let daftar = data;

  // Admin: gabungkan data sensitif
  if (adalahAdmin()) {
    const hasil = await sb.from("anggota_sensitif").select("*");
    if (!hasil.error) {
      const peta = new Map(hasil.data.map((s) => [s.anggota_id, s]));
      daftar = daftar.map((a) => ({ ...a, ...(peta.get(a.id) || {}) }));
    }
  }
  dataAnggota.daftar = daftar;
  return true;
}


// ---------- 3. BUKA MODUL & TAB ----------

async function bukaAnggota() {
  const boleh = bolehMengubah();
  $("anggota-terkunci").hidden = boleh;
  $("anggota-isi").hidden = true;
  $("anggota-belum-siap").hidden = true;
  if (!boleh) { pasangSprite($("sprite-anggota-kunci"), karakterAcak(), "wave"); return; }

  if (!(await muatDataAnggota())) {
    $("anggota-belum-siap").hidden = false;
    pasangSprite($("sprite-anggota-siap"), karakterAcak(), "sleep");
    return;
  }
  $("anggota-isi").hidden = false;
  $("fs-sensitif").hidden = !adalahAdmin();
  tampilkanPanelIsiData();
  isiPilihanJalur();
  tampilkanStatistik();
  tampilkanDaftarAnggota();
  tampilkanPilihanEkspor();
}

function gantiTabAnggota(nama) {
  document.querySelectorAll("#anggota-isi .tab-modul button").forEach((b) => {
    const aktif = b.dataset.tab === nama;
    b.classList.toggle("aktif", aktif);
    b.setAttribute("aria-selected", aktif);
  });
  document.querySelectorAll("#anggota-isi .tab-isi").forEach((p) => { p.hidden = p.id !== "tab-a-" + nama; });
}


// ---------- 4. TAB DAFTAR ----------

// Pilihan filter jalur diambil dari data yang ada
function isiPilihanJalur() {
  const pilihan = $("a-jalur");
  const sekarang = pilihan.value;
  const jalur = [...new Set(dataAnggota.daftar.map((a) => a.jalur_masuk).filter(Boolean))].sort();
  pilihan.innerHTML = `<option value="">Semua</option>` + jalur.map((j) => `<option>${aman(j)}</option>`).join("");
  pilihan.value = jalur.includes(sekarang) ? sekarang : "";
}

// Kotak angka di atas daftar
function tampilkanStatistik() {
  const d = dataAnggota.daftar;
  const hitung = (f) => d.filter(f).length;
  const kotak = [
    ["ANGGOTA", d.length, "emas"],
    ["LAKI-LAKI", hitung((a) => a.jenis_kelamin === "Laki-Laki"), "biru"],
    ["PEREMPUAN", hitung((a) => a.jenis_kelamin === "Perempuan"), "merah"],
    ["PERLU DICEK", hitung((a) => !a.terverifikasi), "hijau"],
  ];
  $("statistik-anggota").innerHTML = kotak.map(([label, angka, warna]) =>
    `<div class="kotak-stat stat-${warna}"><span class="angka-stat">${angka}</span><span class="label-stat">${label}</span></div>`).join("");
}

// Anggota yang lolos cari & filter
function anggotaTersaring() {
  const cari = $("a-cari").value.trim().toLowerCase();
  const jalur = $("a-jalur").value;
  const jurusan = $("a-jurusan").value;
  const perluCek = $("a-perlu-cek").checked;
  return dataAnggota.daftar.filter((a) => {
    if (jalur && a.jalur_masuk !== jalur) return false;
    if (jurusan === "-" && a.jurusan) return false;
    if (jurusan && jurusan !== "-" && a.jurusan !== jurusan) return false;
    if (perluCek && a.terverifikasi) return false;
    if (cari) {
      const teks = [a.nim, a.nama, a.asal_kota, a.asal_provinsi, a.asal_sekolah, a.jalur_masuk, a.instagram].join(" ").toLowerCase();
      if (!teks.includes(cari)) return false;
    }
    return true;
  });
}

function tampilkanDaftarAnggota() {
  const daftar = anggotaTersaring();
  if (daftar.length === 0) {
    $("daftar-anggota").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-anggota"></div>
      <p>${dataAnggota.daftar.length ? "Tidak ada yang cocok dengan pencarian." : "Belum ada anggota. Mulai dari tab IMPOR."}</p></div>`;
    pasangSprite($("sprite-kosong-anggota"), karakterAcak(), "sleep");
    return;
  }
  $("daftar-anggota").innerHTML = `
    <p class="catatan-kecil">Menampilkan ${daftar.length} dari ${dataAnggota.daftar.length} anggota. Klik baris untuk membuka.</p>
    <table class="tabel-surat tabel-anggota">
      <thead><tr><th>NIM</th><th>Nama</th><th>Jalur</th><th>Asal</th><th>HP / WA</th><th>Status</th></tr></thead>
      <tbody>
        ${daftar.map((a) => `
          <tr data-id="${a.id}" tabindex="0">
            <td data-label="NIM" class="sel-nomor">${aman(a.nim)}</td>
            <td data-label="Nama"><b>${aman(a.nama)}</b></td>
            <td data-label="Jalur">${aman(a.jalur_masuk || "—")}</td>
            <td data-label="Asal">${aman([a.asal_kota, a.asal_provinsi].filter(Boolean).join(", ") || "—")}</td>
            <td data-label="HP / WA">${a.no_hp ? `<a href="${tautanWa(a.no_hp)}" target="_blank" rel="noopener" class="tautan-wa">${aman(a.no_hp)}</a>` : "—"}</td>
            <td data-label="Status" class="${a.jurusan || !a.terverifikasi ? "" : "sel-kosong"}">
              ${a.jurusan ? `<span class="lencana lencana-jurusan-${a.jurusan.toLowerCase()}">${a.jurusan}</span>` : ""}
              ${a.terverifikasi ? "" : `<span class="lencana lencana-hijau">BARU</span>`}
            </td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}

// Buat isian form dari KOLOM_ANGGOTA
function buatIsian(kolom, awalan) {
  return kolom.map((k) => {
    const id = awalan + k.k;
    const tanda = k.wajib ? " *" : "";
    let isian;
    if (k.pilihan) {
      isian = `<select id="${id}"><option value="">—</option>${k.pilihan.map((p) => `<option>${p}</option>`).join("")}</select>`;
    } else if (k.k === "catatan" || k.k === "alamat_jatinangor") {
      isian = `<textarea id="${id}" rows="2"></textarea>`;
    } else {
      isian = `<input id="${id}" ${k.ketik === "numeric" ? 'inputmode="numeric" maxlength="8"' : `type="${k.ketik || "text"}"`}
        ${k.contoh ? `placeholder="${aman(k.contoh)}"` : ""} autocomplete="off">`;
    }
    return `<label class="kolom">${aman(k.label)}${tanda}${isian}</label>`;
  }).join("");
}

// Buka form untuk anggota tertentu (atau kosong untuk tambah baru)
function bukaFormAnggota(anggota) {
  dataAnggota.aktif = anggota;
  const form = $("form-anggota");
  form.hidden = false;
  $("judul-form-anggota").innerHTML = anggota ? `${aman(anggota.nama)} <small>${aman(anggota.nim)}</small>` : "ANGGOTA BARU";
  for (const k of KOLOM_ANGGOTA) {
    const el = $("ag-" + k.k);
    if (el) el.value = anggota ? (anggota[k.k] ?? "") : "";
  }
  $("pesan-anggota").textContent = "";
  $("anggota-hapus").hidden = !anggota || !adalahAdmin();
  $("anggota-verifikasi").hidden = !anggota || anggota.terverifikasi;
  form.scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "start" });
  $("ag-nama").focus({ preventScroll: true });
  $("fs-riwayat").hidden = !anggota;
  if (anggota) tampilkanRiwayat(anggota.nim);
}

// ---------- RIWAYAT KEAKTIFAN ----------
// Kehadiran satu anggota di semua sesi absensi MASSA yang sudah dimulai, terbaru di atas.
// Memakai NAMA_STATUS, WARNA_STATUS, keadaanSesi dari js/absensi.js.
async function tampilkanRiwayat(nim) {
  const wadah = $("riwayat-anggota");
  wadah.innerHTML = `<p class="catatan-kecil">Memuat riwayat...</p>`;
  let sesi, hadir;
  if (MODE_PRATINJAU) {
    sesi = DATA_CONTOH.sesi_absen;
    hadir = DATA_CONTOH.kehadiran.filter((h) => h.nim === nim);
  } else {
    const a = await sb.from("sesi_absen").select("id, judul, untuk, mulai, selesai").eq("untuk", "massa").order("mulai", { ascending: false });
    const b = await sb.from("kehadiran").select("sesi_id, status, valid").eq("nim", nim);
    if (a.error || b.error) { wadah.innerHTML = `<p class="catatan-kecil">Riwayat belum bisa dimuat (modul Absensi belum dipasang?).</p>`; return; }
    sesi = a.data;
    hadir = b.data;
  }
  // Sesi yang belum dimulai tidak dihitung
  sesi = sesi.filter((s) => s.untuk === "massa" && keadaanSesi(s) !== "belum").sort((x, y) => y.mulai.localeCompare(x.mulai));
  if (dataAnggota.aktif?.nim !== nim) return; // form sudah pindah ke anggota lain
  if (!sesi.length) { wadah.innerHTML = `<p class="catatan-kecil">Belum ada sesi absensi massa.</p>`; return; }

  // Status per sesi: tidak ada catatan = Tanpa Keterangan; hadir tapi TIDAK VALID ditandai
  const baris = sesi.map((s) => {
    const h = hadir.find((x) => x.sesi_id === s.id);
    return { s, status: h ? h.status : "alpa", tidakValid: h?.valid === false && h.status !== "izin" };
  });
  const jumlahHadir = baris.filter((b) => ["hadir", "terlambat"].includes(b.status) && !b.tidakValid).length;
  const persen = Math.round((jumlahHadir / sesi.length) * 100);
  const tanggal = (iso) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  wadah.innerHTML = `
    <p class="teks-isi">Hadir <b>${jumlahHadir}</b> dari <b>${sesi.length}</b> sesi massa
      <span class="batang-persen"><span style="width:${persen}%"></span></span> <b>${persen}%</b></p>
    <ul class="daftar-riwayat">${baris.slice(0, 12).map((b) => `
      <li><span class="tgl-riwayat">${tanggal(b.s.mulai)}</span> <span>${aman(b.s.judul)}</span>
        <span class="lencana ${b.tidakValid ? "lencana-merah" : WARNA_STATUS[b.status]}">${NAMA_STATUS[b.status].toUpperCase()}${b.tidakValid ? " · TIDAK VALID" : ""}</span></li>`).join("")}
    </ul>
    ${baris.length > 12 ? `<p class="catatan-kecil">+${baris.length - 12} sesi lebih lama. Lihat lengkapnya di Absensi → REKAP.</p>` : ""}`;
}

function tutupFormAnggota() {
  $("form-anggota").hidden = true;
  dataAnggota.aktif = null;
}

// Ambil isi form → { umum: {...}, sensitif: {...} }
function bacaFormAnggota() {
  const umum = {}, sensitif = {};
  for (const k of KOLOM_ANGGOTA) {
    const el = $("ag-" + k.k);
    if (!el) continue;
    const nilai = el.value.trim() || null;
    if (k.sensitif) sensitif[k.k] = nilai; else umum[k.k] = nilai;
  }
  umum.nim = hanyaAngka(umum.nim);
  return { umum, sensitif };
}

async function simpanAnggota(e) {
  e.preventDefault();
  const { umum, sensitif } = bacaFormAnggota();
  const pesan = $("pesan-anggota");
  if (!/^\d{8}$/.test(umum.nim)) { pesan.textContent = "NIM harus 8 angka."; Suara.batal(); return; }
  if (!umum.nama) { pesan.textContent = "Nama wajib diisi."; Suara.batal(); return; }
  const ganda = dataAnggota.daftar.find((a) => a.nim === umum.nim && a.id !== dataAnggota.aktif?.id);
  if (ganda) { pesan.textContent = `NIM ${umum.nim} sudah dipakai ${ganda.nama}.`; Suara.batal(); return; }

  pesan.textContent = "Menyimpan...";
  let id = dataAnggota.aktif?.id;

  if (MODE_PRATINJAU) {
    if (id) Object.assign(dataAnggota.aktif, umum, adalahAdmin() ? sensitif : {});
    else dataAnggota.daftar.push({ id: Date.now(), ...umum, ...sensitif, terverifikasi: true, sumber: "manual" });
  } else {
    // 1) Data umum
    const hasil = id
      ? await sb.from("anggota").update(umum).eq("id", id).select().single()
      : await sb.from("anggota").insert({ ...umum, sumber: "manual" }).select().single();
    if (hasil.error) {
      pesan.textContent = hasil.error.code === "23505" ? "NIM itu sudah terdaftar." : pesanGagal(hasil.error);
      Suara.batal();
      return;
    }
    id = hasil.data.id;
    // 2) Data sensitif (admin saja)
    if (adalahAdmin()) {
      const s = await sb.from("anggota_sensitif").upsert({ anggota_id: id, ...sensitif });
      if (s.error) { pesan.textContent = "Data umum tersimpan, data sensitif gagal. " + pesanGagal(s.error); Suara.batal(); return; }
    }
    await muatDataAnggota();
  }

  Suara.selesai();
  kabar("TERSIMPAN!");
  tutupFormAnggota();
  isiPilihanJalur();
  tampilkanStatistik();
  tampilkanDaftarAnggota();
}

async function verifikasiAnggota() {
  const a = dataAnggota.aktif;
  if (!a) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("anggota").update({ terverifikasi: true }).eq("id", a.id);
    if (error) { $("pesan-anggota").textContent = pesanGagal(error); Suara.batal(); return; }
  }
  a.terverifikasi = true;
  Suara.klik();
  kabar("SUDAH DICEK");
  tutupFormAnggota();
  tampilkanStatistik();
  tampilkanDaftarAnggota();
}

async function hapusAnggota() {
  const a = dataAnggota.aktif;
  if (!a) return;
  const ya = await dialogRPG({ judul: "HAPUS ANGGOTA?", teks: `${a.nama} (${a.nim}) akan dihapus beserta data sensitifnya. Tidak bisa dibatalkan.`, konfirmasi: true, pose: "panic" });
  if (!ya) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("anggota").delete().eq("id", a.id);
    if (error) { $("pesan-anggota").textContent = pesanGagal(error); Suara.batal(); return; }
  }
  dataAnggota.daftar = dataAnggota.daftar.filter((x) => x.id !== a.id);
  kabar("DIHAPUS");
  tutupFormAnggota();
  isiPilihanJalur();
  tampilkanStatistik();
  tampilkanDaftarAnggota();
}


// ---------- 5. TAB IMPOR ----------

async function pilihFileImpor() {
  const file = $("impor-file").files[0];
  if (!file) return;
  $("impor-info").textContent = "Membaca file...";
  try {
    const semua = await bacaFileTabel(file);
    const i = cariBarisJudul(semua);
    const judul = semua[i] || [];
    const baris = semua.slice(i + 1);
    // Tebak kolom tujuan untuk tiap kolom file
    const dipakai = new Set();
    const peta = judul.map((j) => {
      const k = tebakKolom(j, dipakai);
      if (k) dipakai.add(k);
      return k;
    });
    dataAnggota.impor = { judul, baris, peta };
    $("impor-info").textContent = `${file.name}: ${baris.length} baris, ${judul.length} kolom.`;
    $("impor-langkah").hidden = false;
    tampilkanPemetaan();
    tampilkanRingkasanImpor();
  } catch (err) {
    $("impor-info").textContent = "Gagal membaca file: " + err.message;
    Suara.batal();
  }
}

// Tabel "kolom file → kolom database"
function tampilkanPemetaan() {
  const { judul, baris, peta } = dataAnggota.impor;
  const admin = adalahAdmin();
  const opsi = (pilih) => `<option value="">— abaikan —</option>` + KOLOM_ANGGOTA.map((k) =>
    `<option value="${k.k}" ${k.k === pilih ? "selected" : ""} ${k.sensitif && !admin ? "disabled" : ""}>${aman(k.label)}${k.sensitif ? " (admin)" : ""}</option>`).join("");
  $("impor-pemetaan").innerHTML = `
    <table class="tabel-surat tabel-pemetaan">
      <thead><tr><th>Kolom di file</th><th>Contoh isi</th><th>Simpan sebagai</th></tr></thead>
      <tbody>
        ${judul.map((j, i) => {
          const contoh = (baris.find((b) => bersih(b[i])) || [])[i] || "";
          return `<tr>
            <td data-label="Kolom di file">${aman(String(j).split("\n")[0] || `(kolom ${i + 1})`)}</td>
            <td data-label="Contoh isi" class="sel-contoh">${aman(String(contoh).slice(0, 40))}</td>
            <td data-label="Simpan sebagai"><select class="input-sel" data-i="${i}" aria-label="Simpan kolom ${i + 1} sebagai">${opsi(peta[i])}</select></td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
}

// Ubah baris file → objek anggota sesuai pemetaan
function barisImpor() {
  const { baris, peta } = dataAnggota.impor;
  const admin = adalahAdmin();
  return baris.map((b, n) => {
    const o = { _baris: n + 2 }; // nomor baris di Excel (judul = baris 1)
    peta.forEach((k, i) => {
      if (!k) return;
      if (KOLOM_SENSITIF.includes(k) && !admin) return;
      o[k] = bersih(b[i]);
    });
    o.nim = hanyaAngka(o.nim);
    if (o.jurusan) o.jurusan = o.jurusan.toUpperCase();
    return o;
  });
}

// Hitung: baru / diperbarui / bermasalah, sebelum impor sungguhan
function tampilkanRingkasanImpor() {
  const peta = dataAnggota.impor.peta;
  const pesan = [];
  if (!peta.includes("nim")) pesan.push("Belum ada kolom yang dipilih sebagai <b>NIM</b>.");
  if (!peta.includes("nama")) pesan.push("Belum ada kolom yang dipilih sebagai <b>Nama lengkap</b>.");

  const semua = barisImpor();
  const salah = semua.filter((o) => !/^\d{8}$/.test(o.nim) || !o.nama);
  const benar = semua.filter((o) => /^\d{8}$/.test(o.nim) && o.nama);
  const nimAda = new Set(dataAnggota.daftar.map((a) => a.nim));
  const hitungNim = {};
  benar.forEach((o) => { hitungNim[o.nim] = (hitungNim[o.nim] || 0) + 1; });
  const ganda = Object.entries(hitungNim).filter(([, n]) => n > 1);
  const unik = Object.keys(hitungNim);
  const baru = unik.filter((n) => !nimAda.has(n)).length;

  $("impor-ringkasan").innerHTML = `
    ${pesan.length ? `<p class="pesan-error">${pesan.join("<br>")}</p>` : ""}
    <div class="statistik-anggota">
      <div class="kotak-stat stat-hijau"><span class="angka-stat">${baru}</span><span class="label-stat">BARU</span></div>
      <div class="kotak-stat stat-biru"><span class="angka-stat">${unik.length - baru}</span><span class="label-stat">DIPERBARUI</span></div>
      <div class="kotak-stat stat-merah"><span class="angka-stat">${salah.length}</span><span class="label-stat">DILEWATI</span></div>
    </div>
    ${salah.length ? `<details class="rincian-masalah"><summary>${salah.length} baris dilewati (NIM bukan 8 angka atau nama kosong)</summary>
      <ul>${salah.map((o) => `<li>Baris ${o._baris}: NIM "${aman(o.nim || "kosong")}"${o.nama ? ", " + aman(o.nama) : ""}</li>`).join("")}</ul></details>` : ""}
    ${ganda.length ? `<details class="rincian-masalah"><summary>${ganda.length} NIM muncul lebih dari sekali di file (baris paling bawah yang dipakai)</summary>
      <ul>${ganda.map(([nim, n]) => `<li>${aman(nim)}: ${n}×</li>`).join("")}</ul></details>` : ""}
    ${!adalahAdmin() ? `<p class="catatan-kecil">Kamu bukan admin, jadi kolom sensitif tidak ikut diimpor.</p>` : ""}`;
  $("impor-mulai").disabled = !!pesan.length || benar.length === 0;
}

async function mulaiImpor() {
  const baris = barisImpor().filter((o) => /^\d{8}$/.test(o.nim) && o.nama);
  const ya = await dialogRPG({ judul: "IMPOR DATA?", teks: `${baris.length} baris akan diimpor. NIM yang sudah ada akan diperbarui.`, konfirmasi: true });
  if (!ya) return;
  $("pesan-impor").textContent = "Mengimpor...";
  $("impor-mulai").disabled = true;
  baris.forEach((o) => delete o._baris);

  let hasil;
  if (MODE_PRATINJAU) {
    // Tiru fungsi impor_anggota di server
    hasil = { baru: 0, diperbarui: 0 };
    for (const o of baris) {
      const lama = dataAnggota.daftar.find((a) => a.nim === o.nim);
      const isi = Object.fromEntries(Object.entries(o).filter(([, v]) => v));
      if (lama) { Object.assign(lama, isi); hasil.diperbarui++; }
      else { dataAnggota.daftar.push({ id: Date.now() + Math.random(), terverifikasi: true, sumber: "impor", ...isi }); hasil.baru++; }
    }
  } else {
    const { data, error } = await sb.rpc("impor_anggota", { p_baris: baris });
    if (error) { $("pesan-impor").textContent = pesanGagal(error); $("impor-mulai").disabled = false; Suara.batal(); return; }
    hasil = data;
    await muatDataAnggota();
  }

  $("pesan-impor").textContent = "";
  Suara.selesai();
  tampilkanQuestComplete?.();
  kabar(`${hasil.baru} BARU, ${hasil.diperbarui} DIPERBARUI`);
  $("impor-file").value = "";
  $("impor-langkah").hidden = true;
  $("impor-info").textContent = `Selesai: ${hasil.baru} baru, ${hasil.diperbarui} diperbarui.`;
  isiPilihanJalur();
  tampilkanStatistik();
  tampilkanDaftarAnggota();
}


// ---------- 6. TAB CEK BELUM ISI ----------

let cekFile = null; // { judul, baris } file respons terakhir

async function pilihFileCek() {
  const file = $("cek-file").files[0];
  if (!file) return;
  try {
    const semua = await bacaFileTabel(file);
    const i = cariBarisJudul(semua);
    cekFile = { judul: semua[i] || [], baris: semua.slice(i + 1) };
    // Pilihan kolom NIM, tebak otomatis yang judulnya berisi "nim"
    const tebakan = cekFile.judul.findIndex((j) => /\bnim\b/i.test(String(j)));
    $("cek-kolom-nim").innerHTML = cekFile.judul.map((j, n) =>
      `<option value="${n}" ${n === tebakan ? "selected" : ""}>${aman(String(j).split("\n")[0] || `(kolom ${n + 1})`)}</option>`).join("");
    $("kolom-cek-nim").hidden = false;
    hitungBelumIsi();
  } catch (err) {
    $("cek-hasil").innerHTML = `<p class="pesan-error">Gagal membaca file: ${aman(err.message)}</p>`;
  }
}

function hitungBelumIsi() {
  if (!cekFile) return;
  const kolom = Number($("cek-kolom-nim").value);
  const nimFile = new Set(cekFile.baris.map((b) => hanyaAngka(b[kolom])).filter(Boolean));
  const nimAnggota = new Set(dataAnggota.daftar.map((a) => a.nim));
  const belum = dataAnggota.daftar.filter((a) => !nimFile.has(a.nim)).sort((a, b) => a.nama.localeCompare(b.nama));
  const asing = [...nimFile].filter((n) => !nimAnggota.has(n));
  const sudah = dataAnggota.daftar.length - belum.length;
  dataAnggota.cekBelum = belum;

  $("cek-hasil").innerHTML = `
    <div class="statistik-anggota">
      <div class="kotak-stat stat-hijau"><span class="angka-stat">${sudah}</span><span class="label-stat">SUDAH</span></div>
      <div class="kotak-stat stat-merah"><span class="angka-stat">${belum.length}</span><span class="label-stat">BELUM</span></div>
      <div class="kotak-stat stat-emas"><span class="angka-stat">${dataAnggota.daftar.length ? Math.round((sudah / dataAnggota.daftar.length) * 100) : 0}%</span><span class="label-stat">PROGRES</span></div>
    </div>
    ${asing.length ? `<details class="rincian-masalah"><summary>${asing.length} NIM di file tidak ada di data anggota</summary>
      <ul>${asing.map((n) => `<li>${aman(n)}</li>`).join("")}</ul></details>` : ""}
    <div class="panel">
      <div class="aksi-surat">
        <button id="cek-unduh" class="tombol tombol-hijau" type="button" ${belum.length ? "" : "disabled"}>UNDUH EXCEL</button>
        <button id="cek-salin" class="tombol tombol-biru" type="button" ${belum.length ? "" : "disabled"}>SALIN DAFTAR</button>
      </div>
      ${belum.length ? `
      <table class="tabel-surat">
        <thead><tr><th>No</th><th>NIM</th><th>Nama</th><th>WhatsApp</th></tr></thead>
        <tbody>${belum.map((a, n) => `
          <tr><td data-label="No">${n + 1}</td><td data-label="NIM" class="sel-nomor">${aman(a.nim)}</td><td data-label="Nama">${aman(a.nama)}</td>
          <td data-label="WhatsApp">${a.no_hp ? `<a href="${tautanWa(a.no_hp)}" target="_blank" rel="noopener" class="tautan-wa">${aman(a.no_hp)}</a>` : "—"}</td></tr>`).join("")}
        </tbody>
      </table>` : `<p class="teks-isi">Semua anggota sudah mengisi! 🎉</p>`}
    </div>`;
  if (!belum.length && dataAnggota.daftar.length) tampilkanQuestComplete?.();
}

function namaKegiatanCek() {
  return ($("cek-judul").value.trim() || "Isi_Form").replace(/[^\w-]+/g, "_");
}

// Format file sama dengan file Belum_*.xlsx yang biasa dipakai: No, NIM, Nama, Nomor WA, Link WA
function unduhBelumIsi() {
  const baris = dataAnggota.cekBelum.map((a, n) => ({
    No: n + 1, NIM: a.nim, Nama: a.nama, "Nomor WA": a.no_hp || "", "Link WA": tautanWa(a.no_hp),
  }));
  unduhTabel(`Belum_${namaKegiatanCek()}`, baris, "xlsx");
}

// Teks siap tempel ke grup WA/Line
async function salinBelumIsi() {
  const teks = `Belum ${namaKegiatanCek().replace(/_/g, " ")} (${dataAnggota.cekBelum.length} orang):\n` +
    dataAnggota.cekBelum.map((a, n) => `${n + 1}. ${a.nama} (${a.nim})`).join("\n");
  try { await navigator.clipboard.writeText(teks); kabar("DISALIN!"); }
  catch { dialogRPG({ judul: "SALIN MANUAL", teks: "Browser menolak menyalin otomatis. Pakai tombol UNDUH EXCEL saja, ya." }); }
}


// ---------- 7. TAB EKSPOR ----------

function tampilkanPilihanEkspor() {
  const admin = adalahAdmin();
  const tercentang = new Set([...document.querySelectorAll("#ekspor-kolom input:checked")].map((c) => c.value));
  const awal = tercentang.size ? tercentang : new Set(PRESET_EKSPOR.kontak);
  $("ekspor-kolom").innerHTML = KOLOM_ANGGOTA.filter((k) => admin || !k.sensitif).map((k) =>
    `<label class="centang-kolom"><input type="checkbox" value="${k.k}" ${awal.has(k.k) ? "checked" : ""}> ${aman(k.label)}${k.sensitif ? " (sensitif)" : ""}</label>`).join("");
  perbaruiInfoEkspor();
}

function pakaiPreset(nama) {
  const admin = adalahAdmin();
  const pilih = nama === "semua" ? KOLOM_ANGGOTA.filter((k) => admin || !k.sensitif).map((k) => k.k)
    : nama === "kosong" ? [] : PRESET_EKSPOR[nama];
  document.querySelectorAll("#ekspor-kolom input").forEach((c) => { c.checked = pilih.includes(c.value); });
  perbaruiInfoEkspor();
}

function perbaruiInfoEkspor() {
  const jumlah = $("ekspor-ikut-filter").checked ? anggotaTersaring().length : dataAnggota.daftar.length;
  const kolom = document.querySelectorAll("#ekspor-kolom input:checked").length;
  $("ekspor-info").textContent = `${jumlah} anggota × ${kolom} kolom.`;
}

function ekspor(jenis) {
  const kolom = [...document.querySelectorAll("#ekspor-kolom input:checked")].map((c) => c.value);
  if (!kolom.length) { kabar("PILIH KOLOM DULU"); Suara.batal(); return; }
  const daftar = $("ekspor-ikut-filter").checked ? anggotaTersaring() : dataAnggota.daftar;
  const label = Object.fromEntries(KOLOM_ANGGOTA.map((k) => [k.k, k.label]));
  const baris = [...daftar].sort((a, b) => a.nama.localeCompare(b.nama)).map((a, n) => {
    const o = { No: n + 1 };
    kolom.forEach((k) => { o[label[k]] = a[k] ?? ""; });
    return o;
  });
  unduhTabel(`Data_Anggota_STEIR26_${tanggalFile()}`, baris, jenis);
  Suara.klik();
}


// ---------- 8. FORM ISI DATA MANDIRI (#isi-data) ----------
// Untuk massa yang belum terdaftar, tanpa login. Dinyalakan lagi 17 Des 2026 (keputusan Deo).
// Server (supabase/migrasi-isi-data-lagi.sql) yang menjaga: form buka/tutup, NIM 8 angka,
// NIM ganda ditolak tanpa menampilkan data pemiliknya, rem 30 isian / 10 menit,
// data pribadi & kesehatan masuk anggota_sensitif (khusus admin), isian ditandai BARU.

// Form sedang dibuka? Jawaban: true / false, atau null kalau migrasinya belum dipasang.
async function bacaStatusIsiData() {
  if (MODE_PRATINJAU) return DATA_CONTOH.setelan.isi_data_buka;
  const { data, error } = await sb.rpc("status_isi_data");
  if (error) return error.code === "PGRST202" ? null : false;
  return data === true;
}

// Buka halaman #isi-data
async function bukaIsiData() {
  const form = $("form-isi-data"), status = $("isi-data-status");
  form.hidden = true;
  status.hidden = true;
  $("isi-data-selesai").hidden = true;
  pasangSprite($("sprite-isi-data"), karakterAcak(), "wave");

  const buka = await bacaStatusIsiData();
  if (buka === true) { form.hidden = false; return; }
  status.textContent = buka === null
    ? "Form isi data sedang disiapkan (menunggu pemasangan database). Coba lagi nanti, ya."
    : "Form isi data sedang DITUTUP karena pendataan sudah selesai. Kalau datamu belum masuk, hubungi sekretariat angkatan (kontak di halaman Privasi).";
  status.hidden = false;
}

async function kirimIsiData(e) {
  e.preventDefault();
  const pesan = $("pesan-isi-data");
  const isi = {};
  for (const k of KOLOM_ANGGOTA.filter((x) => x.mandiri)) isi[k.k] = bersih($("im-" + k.k).value);
  isi.nim = hanyaAngka(isi.nim);
  if (!/^\d{8}$/.test(isi.nim)) { pesan.textContent = "NIM harus 8 angka."; Suara.batal(); return; }
  if (isi.nama.length < 3) { pesan.textContent = "Nama lengkap wajib diisi."; Suara.batal(); return; }
  if (!$("isi-setuju").checked) { pesan.textContent = "Centang persetujuan dulu, ya."; Suara.batal(); return; }
  isi.setuju = "true";

  pesan.textContent = "Mengirim...";
  $("isi-kirim").disabled = true;
  let gagal = null;
  if (MODE_PRATINJAU) {
    // Pratinjau: cek NIM ganda di data contoh (pesannya sama dengan server: tanpa nama pemilik)
    if (!DATA_CONTOH.setelan.isi_data_buka) gagal = "Form isi data sedang ditutup. Hubungi sekretariat angkatan.";
    else if (DATA_CONTOH.anggota.some((a) => a.nim === isi.nim)) gagal = `NIM ${isi.nim} sudah terdaftar. Kalau ada data yang perlu diubah, hubungi sekretariat.`;
  } else {
    const { error } = await sb.rpc("isi_data_mandiri", { p: isi });
    if (error) {
      gagal = error.code === "PGRST202" ? "Form isi data belum siap (menunggu pemasangan database)."
        : error.code === "P0001" ? error.message   // pesan dari server sudah ramah
        : pesanGagal(error);
    }
  }
  $("isi-kirim").disabled = false;
  if (gagal) { pesan.textContent = gagal; Suara.batal(); return; }

  pesan.textContent = "";
  $("form-isi-data").reset();
  $("form-isi-data").hidden = true;
  $("isi-data-selesai").hidden = false;
  pasangSprite($("sprite-isi-selesai"), karakterAcak(), "happy");
  Suara.selesai();
  window.scrollTo({ top: 0 });
}

// Panel di modul Anggota: status form, SALIN LINK, BUKA/TUTUP (admin)
async function tampilkanPanelIsiData() {
  const lencana = $("status-form-isi"), tombol = $("atur-form-isi");
  const buka = await bacaStatusIsiData();
  dataAnggota.formBuka = buka;
  lencana.textContent = buka === null ? "MENUNGGU PEMASANGAN DATABASE" : buka ? "TERBUKA" : "TERTUTUP";
  lencana.className = "lencana " + (buka === null ? "lencana-redup" : buka ? "lencana-hijau" : "lencana-merah");
  tombol.hidden = !adalahAdmin() || buka === null;
  tombol.textContent = buka ? "TUTUP FORM" : "BUKA FORM";
  tombol.className = "tombol tombol-kecil " + (buka ? "tombol-merah" : "tombol-hijau");
}

async function salinLinkIsiData() {
  const link = location.origin + location.pathname + "#isi-data";
  const teks = `Massa STEI-R 2026 yang belum terdaftar di data angkatan, isi data dirimu di sini: ${link}`;
  try { await navigator.clipboard.writeText(teks); Suara.klik(); kabar("LINK DISALIN"); }
  catch { dialogRPG({ judul: "LINK ISI DATA", teks }); }
}

async function aturFormIsiData() {
  const buka = !dataAnggota.formBuka;
  const ya = await dialogRPG({
    judul: buka ? "BUKA FORM?" : "TUTUP FORM?",
    teks: buka ? "Massa bisa mengisi data diri lewat link #isi-data." : "Link #isi-data akan menampilkan \"form ditutup\". Data yang sudah masuk tetap aman.",
    konfirmasi: true,
  });
  if (!ya) return;
  if (MODE_PRATINJAU) {
    DATA_CONTOH.setelan.isi_data_buka = buka;
  } else {
    const { error } = await sb.rpc("atur_isi_data", { p_buka: buka });
    if (error) { kabar("GAGAL"); dialogRPG({ judul: "GAGAL", teks: pesanGagal(error) }); return; }
  }
  Suara.selesai();
  kabar(buka ? "FORM DIBUKA" : "FORM DITUTUP");
  tampilkanPanelIsiData();
}


// ---------- 9. PASANG TOMBOL ----------
// Dipanggil sekali dari mulaiWebsite() di app.js

// Isian form anggota dibuat dari daftar kolom (umum & sensitif)
function buatFormAnggota() {
  $("isian-umum").innerHTML = buatIsian(KOLOM_ANGGOTA.filter((k) => !k.sensitif), "ag-");
  $("isian-sensitif").innerHTML = buatIsian(KOLOM_ANGGOTA.filter((k) => k.sensitif), "ag-");
}

function pasangAnggota() {
  buatFormAnggota();
  // Form isi data mandiri: data umum di atas, data pribadi/kesehatan (khusus admin) di bawah
  $("isian-mandiri").innerHTML = buatIsian(KOLOM_ANGGOTA.filter((k) => k.mandiri && !k.sensitif), "im-");
  $("isian-mandiri-sensitif").innerHTML = buatIsian(KOLOM_ANGGOTA.filter((k) => k.mandiri && k.sensitif), "im-");
  $("form-isi-data").addEventListener("submit", kirimIsiData);
  $("salin-link-isi").addEventListener("click", salinLinkIsiData);
  $("atur-form-isi").addEventListener("click", aturFormIsiData);

  document.querySelectorAll("#anggota-isi .tab-modul button").forEach((b) =>
    b.addEventListener("click", () => { Suara.pindah(); gantiTabAnggota(b.dataset.tab); }));
  $("anggota-tombol-masuk").addEventListener("click", klikTombolAkun);

  // Daftar
  ["a-cari", "a-jalur", "a-jurusan", "a-perlu-cek"].forEach((id) =>
    $(id).addEventListener("input", () => { tampilkanDaftarAnggota(); perbaruiInfoEkspor(); }));
  $("anggota-baru").addEventListener("click", () => { Suara.klik(); bukaFormAnggota(null); });
  $("daftar-anggota").addEventListener("click", (e) => {
    if (e.target.closest("a")) return; // klik tautan WA tidak membuka form
    const baris = e.target.closest("tr[data-id]");
    if (baris) { Suara.klik(); bukaFormAnggota(dataAnggota.daftar.find((a) => String(a.id) === baris.dataset.id)); }
  });
  $("daftar-anggota").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("tr[data-id]")) e.target.click();
  });
  $("form-anggota").addEventListener("submit", simpanAnggota);
  $("anggota-batal").addEventListener("click", () => { Suara.batal(); tutupFormAnggota(); });
  $("anggota-hapus").addEventListener("click", hapusAnggota);
  $("anggota-verifikasi").addEventListener("click", verifikasiAnggota);

  // Impor
  $("impor-file").addEventListener("change", pilihFileImpor);
  $("impor-pemetaan").addEventListener("change", (e) => {
    const pilih = e.target.closest("select[data-i]");
    if (!pilih) return;
    dataAnggota.impor.peta[Number(pilih.dataset.i)] = pilih.value;
    tampilkanRingkasanImpor();
  });
  $("impor-mulai").addEventListener("click", mulaiImpor);

  // Cek belum isi
  $("cek-file").addEventListener("change", pilihFileCek);
  $("cek-kolom-nim").addEventListener("change", hitungBelumIsi);
  $("cek-hasil").addEventListener("click", (e) => {
    if (e.target.id === "cek-unduh") unduhBelumIsi();
    if (e.target.id === "cek-salin") salinBelumIsi();
  });

  // Ekspor
  document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { Suara.klik(); pakaiPreset(b.dataset.preset); }));
  $("ekspor-kolom").addEventListener("change", perbaruiInfoEkspor);
  $("ekspor-ikut-filter").addEventListener("change", perbaruiInfoEkspor);
  $("ekspor-xlsx").addEventListener("click", () => ekspor("xlsx"));
  $("ekspor-csv").addEventListener("click", () => ekspor("csv"));

}
