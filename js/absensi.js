// ============================================================
// absensi.js — Modul Absensi ("CHECK-IN") + halaman absen peserta
// ------------------------------------------------------------
// Pengurus (#absensi):
//   Tab SESI  : buat sesi (waktu buka/tutup + titik lokasi & radius), QR/link statis,
//               daftar hadir dengan tanda VALID / TIDAK VALID, ubah status manual,
//               cetak daftar hadir (PDF), unduh Excel
//   Tab REKAP : persentase kehadiran tiap orang (sesi massa atau sesi pengurus)
// Peserta (#absen?s=ID): buka link/scan QR → ketik NIM → HADIR. Lokasi HP dicatat.
//   Di luar radius atau izin lokasi ditolak = tetap tercatat, tapi TIDAK VALID.
//   Bisa juga ajukan izin.
//
// Sesuai BRIEF: modul ini TANPA unsur game (tanpa karakter & suara).
// Aturan dicek di server: supabase/migrasi-absensi-lokasi.sql (fungsi absen_lokasi).
// ============================================================

const NAMA_STATUS = { hadir: "Hadir", terlambat: "Terlambat", izin: "Izin", alpa: "Tanpa Keterangan" };
const WARNA_STATUS = { hadir: "lencana-hijau", terlambat: "lencana-emas", izin: "lencana-biru", alpa: "lencana-merah" };
const KOLOM_SESI = "id, judul, untuk, mulai, batas_terlambat, selesai, lokasi_nama, lat, lng, radius_m";
const RADIUS_BAWAAN = 100; // meter (GPS di dalam gedung bisa meleset 20–50 m)

const dataAbsensi = {
  sesi: [],          // semua sesi
  hadir: [],         // semua baris kehadiran
  pengurus: [],      // profil pengurus yang punya NIM (untuk sesi "Pengurus")
  aktif: null,       // sesi yang sedang dibuka detailnya
  pewaktu: null,     // setInterval untuk memperbarui daftar hadir
  versiBaru: true,   // false = migrasi-absensi-lokasi.sql belum dipasang di Supabase
};


// ---------- 1. PEMBANTU ----------

// Tanggal + jam WIB → teks ISO dengan zona +07:00
function gabungWaktu(tanggal, jam) {
  return `${tanggal}T${jam}:00+07:00`;
}

// ISO → "HH:MM" WIB dan "YYYY-MM-DD" WIB (untuk mengisi form)
function jamDari(iso) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
}
function tanggalDari(iso) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}
function waktuSesi(s) {
  const tgl = new Date(s.mulai).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  return `${tgl} · ${jamDari(s.mulai)}–${jamDari(s.selesai)} WIB (terlambat setelah ${jamDari(s.batas_terlambat)})`;
}

// Keadaan sesi sekarang: "belum" / "buka" / "tutup"
function keadaanSesi(s) {
  const sekarang = Date.now();
  if (sekarang < new Date(s.mulai)) return "belum";
  if (sekarang > new Date(s.selesai)) return "tutup";
  return "buka";
}

// Ambil semua baris walaupun lebih dari 1000 (batas sekali ambil di Supabase)
async function ambilSemuaBaris(buatQuery) {
  const hasil = [];
  for (let dari = 0; ; dari += 1000) {
    const { data, error } = await buatQuery().range(dari, dari + 999);
    if (error) throw error;
    hasil.push(...data);
    if (data.length < 1000) return hasil;
  }
}

// Muat pustaka pembuat QR dari CDN, hanya saat dibutuhkan
function muatPustakaQr() {
  if (window.qrcode) return Promise.resolve();
  return new Promise((berhasil, gagal) => {
    const skrip = document.createElement("script");
    skrip.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js";
    skrip.onload = berhasil;
    skrip.onerror = () => gagal(new Error("Gagal memuat pembuat QR. Cek internet."));
    document.head.appendChild(skrip);
  });
}

// Gambar QR (SVG) dari teks
function gambarQr(teks) {
  const qr = qrcode(0, "M");
  qr.addData(teks);
  qr.make();
  return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

// Alamat yang dibuka peserta (isi QR dan link). Statis: tidak berganti.
function alamatAbsen(sesiId) {
  return `${location.origin + location.pathname}?s=${sesiId}#absen`;
}

// Teks tanda lokasi: VALID / TIDAK VALID / kosong (sesi tanpa cek lokasi)
function teksValid(h) {
  if (!h || h.valid == null) return "";
  return h.valid ? "VALID" : "TIDAK VALID";
}


// ---------- 2. MUAT DATA ----------

async function muatDataAbsensi() {
  if (!(await muatDataAnggota())) return false; // butuh daftar anggota (js/anggota.js)
  if (MODE_PRATINJAU) {
    if (!dataAbsensi.sesi.length) {
      dataAbsensi.sesi = structuredClone(DATA_CONTOH.sesi_absen);
      dataAbsensi.hadir = structuredClone(DATA_CONTOH.kehadiran);
      dataAbsensi.pengurus = DATA_CONTOH.profiles.filter((p) => p.nim && p.role !== "menunggu");
    }
    return true;
  }
  try {
    const sesi = await sb.from("sesi_absen").select(KOLOM_SESI).order("mulai", { ascending: false });
    if (sesi.error) throw sesi.error;
    dataAbsensi.sesi = sesi.data;
    dataAbsensi.hadir = await ambilSemuaBaris(() => sb.from("kehadiran").select("*").order("id"));
    // Pengurus yang sudah mengisi NIM di PROFIL (kolom nim ada setelah migrasi-absensi-lokasi.sql)
    const prof = await sb.from("profiles").select("display_name, nim, role").in("role", ["admin", "pengurus"]).not("nim", "is", null);
    dataAbsensi.pengurus = prof.error ? [] : prof.data;
    // Kolom kehadiran.valid ada = migrasi-absensi-lokasi.sql sudah dipasang
    dataAbsensi.versiBaru = !(await sb.from("kehadiran").select("valid").limit(1)).error;
    return true;
  } catch (err) {
    console.error("Absensi:", err.message);
    return false;
  }
}

// Muat ulang kehadiran satu sesi saja (dipakai saat detail sesi terbuka)
async function muatHadirSesi(sesiId) {
  if (MODE_PRATINJAU) return;
  const { data, error } = await sb.from("kehadiran").select("*").eq("sesi_id", sesiId);
  if (error) return;
  dataAbsensi.hadir = dataAbsensi.hadir.filter((h) => h.sesi_id !== sesiId).concat(data);
}


// ---------- 3. BUKA MODUL & TAB ----------

async function bukaAbsensi() {
  const boleh = bolehMengubah();
  $("absensi-terkunci").hidden = boleh;
  $("absensi-isi").hidden = true;
  $("absensi-belum-siap").hidden = true;
  if (!boleh) return;

  if (!(await muatDataAbsensi())) { $("absensi-belum-siap").hidden = false; return; }
  $("absensi-isi").hidden = false;
  if (dataAbsensi.aktif) bukaDetailSesi(dataAbsensi.aktif.id); else tampilkanDaftarSesi();
  tampilkanRekap();
  tampilkanPeringatanHadir();
}

function gantiTabAbsensi(nama) {
  document.querySelectorAll("#absensi-isi .tab-modul button").forEach((b) => {
    const aktif = b.dataset.tab === nama;
    b.classList.toggle("aktif", aktif);
    b.setAttribute("aria-selected", aktif);
  });
  document.querySelectorAll("#absensi-isi .tab-isi").forEach((p) => { p.hidden = p.id !== "tab-ab-" + nama; });
  if (nama === "rekap") tampilkanRekap();
}


// ---------- 4. DAFTAR SESI ----------

function tampilkanDaftarSesi() {
  $("detail-sesi").hidden = true;
  $("wadah-daftar-sesi").hidden = false;
  hentikanPembaruan();
  const daftar = dataAbsensi.sesi;
  if (daftar.length === 0) {
    // Keadaan kosong: karakter tidur + petunjuk
    $("daftar-sesi").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-sesi"></div><p>Belum ada sesi. Klik <b>+ SESI BARU</b>.</p></div>`;
    pasangSprite($("sprite-kosong-sesi"), karakterAcak(), "sleep");
    return;
  }
  const label = { belum: ["BELUM MULAI", "lencana-redup"], buka: ["BERLANGSUNG", "lencana-hijau"], tutup: ["SELESAI", "lencana-biru"] };
  $("daftar-sesi").innerHTML = `
    <table class="tabel-surat">
      <thead><tr><th>Kegiatan</th><th>Waktu</th><th>Tempat</th><th>Hadir</th><th>Status</th></tr></thead>
      <tbody>
        ${daftar.map((s) => {
          const [teks, warna] = label[keadaanSesi(s)];
          const hadir = dataAbsensi.hadir.filter((h) => h.sesi_id === s.id && (h.status === "hadir" || h.status === "terlambat")).length;
          return `<tr data-id="${s.id}" tabindex="0">
            <td data-label="Kegiatan"><b>${aman(s.judul)}</b>${s.untuk === "pengurus" ? ` <span class="lencana lencana-redup">PENGURUS</span>` : ""}</td>
            <td data-label="Waktu">${new Date(s.mulai).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Jakarta" })}, ${jamDari(s.mulai)}</td>
            <td data-label="Tempat">${aman(s.lokasi_nama || "—")}${s.lat != null ? " 📍" : ""}</td>
            <td data-label="Hadir" class="sel-nomor">${hadir}</td>
            <td data-label="Status"><span class="lencana ${warna}">${teks}</span></td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
}


// ---------- 5. FORM SESI ----------

function bukaFormSesi(sesi) {
  const f = $("form-sesi");
  f.hidden = false;
  $("judul-form-sesi").textContent = sesi ? "UBAH SESI" : "SESI BARU";
  const hariIni = tanggalHariIniWIB();
  $("s-judul").value = sesi?.judul || "";
  $("s-untuk").value = sesi?.untuk || "massa";
  $("s-tanggal").value = sesi ? tanggalDari(sesi.mulai) : hariIni;
  $("s-mulai").value = sesi ? jamDari(sesi.mulai) : "16:00";
  $("s-terlambat").value = sesi ? jamDari(sesi.batas_terlambat) : "16:15";
  $("s-selesai").value = sesi ? jamDari(sesi.selesai) : "18:00";
  $("s-lokasi").value = sesi?.lokasi_nama || "";
  $("s-lat").value = sesi?.lat ?? "";
  $("s-lng").value = sesi?.lng ?? "";
  $("s-radius").value = sesi?.radius_m || RADIUS_BAWAAN;
  $("s-peta").hidden = true;
  $("sesi-hapus").hidden = !sesi;
  $("pesan-sesi").textContent = "";
  f.dataset.id = sesi?.id || "";
  f.scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "start" });
}

// Isi latitude/longitude dari GPS perangkat pengurus
function pakaiLokasiSaya() {
  const pesan = $("pesan-sesi");
  if (!navigator.geolocation) { pesan.textContent = "Browser ini tidak mendukung lokasi."; return; }
  pesan.textContent = "Mengambil lokasi...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      $("s-lat").value = pos.coords.latitude.toFixed(6);
      $("s-lng").value = pos.coords.longitude.toFixed(6);
      pesan.textContent = `Lokasi terisi (akurasi ±${Math.round(pos.coords.accuracy)} m).`;
      perbaruiPeta();
    },
    (err) => { pesan.textContent = "Gagal mengambil lokasi: " + err.message + ". Coba PILIH DI PETA."; },
    { enableHighAccuracy: true, timeout: 15000 }
  );
}

// ----- Peta pilih lokasi (Leaflet + OpenStreetMap, dimuat dari CDN saat dibutuhkan) -----
const peta = { leaflet: null, penanda: null, lingkaran: null };

function muatLeaflet() {
  if (window.L) return Promise.resolve();
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css";
  document.head.appendChild(css);
  return new Promise((berhasil, gagal) => {
    const skrip = document.createElement("script");
    skrip.src = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js";
    skrip.onload = berhasil;
    skrip.onerror = () => gagal(new Error("Gagal memuat peta. Cek internet."));
    document.head.appendChild(skrip);
  });
}

// Tampilkan peta; klik di peta = pindahkan titik lokasi
async function bukaPeta() {
  const wadah = $("s-peta");
  wadah.hidden = false;
  try { await muatLeaflet(); } catch (err) { $("pesan-sesi").textContent = err.message; return; }
  if (!peta.leaflet) {
    peta.leaflet = L.map(wadah).setView([-6.9277, 107.7699], 16); // awal: ITB Jatinangor
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "© OpenStreetMap",
    }).addTo(peta.leaflet);
    peta.leaflet.on("click", (e) => {
      $("s-lat").value = e.latlng.lat.toFixed(6);
      $("s-lng").value = e.latlng.lng.toFixed(6);
      perbaruiPeta();
    });
  }
  peta.leaflet.invalidateSize(); // peta yang tadinya tersembunyi perlu dihitung ulang ukurannya
  perbaruiPeta(true);
}

// Gambar ulang titik + lingkaran radius sesuai isian
function perbaruiPeta(pusatkan) {
  if (!peta.leaflet || $("s-peta").hidden) return;
  const lat = Number($("s-lat").value), lng = Number($("s-lng").value);
  if (peta.penanda) { peta.penanda.remove(); peta.lingkaran.remove(); peta.penanda = null; }
  if ($("s-lat").value === "" || Number.isNaN(lat) || Number.isNaN(lng)) return;
  const radius = Number($("s-radius").value) || RADIUS_BAWAAN;
  peta.penanda = L.circleMarker([lat, lng], { radius: 6, color: "#CF2D2C", fillOpacity: 1 }).addTo(peta.leaflet);
  peta.lingkaran = L.circle([lat, lng], { radius, color: "#2F8ACC", fillOpacity: 0.15 }).addTo(peta.leaflet);
  if (pusatkan) peta.leaflet.setView([lat, lng], 17);
}

async function simpanSesi(e) {
  e.preventDefault();
  const pesan = $("pesan-sesi");
  const tgl = $("s-tanggal").value;
  const isi = {
    judul: $("s-judul").value.trim(),
    untuk: $("s-untuk").value,
    mulai: gabungWaktu(tgl, $("s-mulai").value),
    batas_terlambat: gabungWaktu(tgl, $("s-terlambat").value),
    selesai: gabungWaktu(tgl, $("s-selesai").value),
    lokasi_nama: $("s-lokasi").value.trim() || null,
    lat: $("s-lat").value.trim() === "" ? null : Number($("s-lat").value),
    lng: $("s-lng").value.trim() === "" ? null : Number($("s-lng").value),
    radius_m: Number($("s-radius").value) || RADIUS_BAWAAN,
  };
  // Pemeriksaan sederhana sebelum dikirim
  if (!isi.judul) { pesan.textContent = "Nama kegiatan wajib diisi."; return; }
  if (!tgl || !$("s-mulai").value || !$("s-terlambat").value || !$("s-selesai").value) { pesan.textContent = "Tanggal dan ketiga jam wajib diisi."; return; }
  if (!(isi.mulai <= isi.batas_terlambat && isi.batas_terlambat <= isi.selesai)) { pesan.textContent = "Urutan jam harus: dibuka ≤ terlambat ≤ ditutup."; return; }
  if ((isi.lat === null) !== (isi.lng === null) || Number.isNaN(isi.lat) || Number.isNaN(isi.lng)) { pesan.textContent = "Isi latitude dan longitude dua-duanya (atau kosongkan dua-duanya)."; return; }
  if (isi.radius_m < 20 || isi.radius_m > 5000) { pesan.textContent = "Radius 20–5000 meter."; return; }

  const id = Number($("form-sesi").dataset.id) || null;
  pesan.textContent = "Menyimpan...";
  let tersimpan;
  if (MODE_PRATINJAU) {
    tersimpan = { ...(dataAbsensi.sesi.find((s) => s.id === id) || {}), ...isi, id: id || Date.now() };
  } else {
    const kueri = id ? sb.from("sesi_absen").update(isi).eq("id", id) : sb.from("sesi_absen").insert(isi);
    const { data, error } = await kueri.select(KOLOM_SESI).single();
    if (error) { pesan.textContent = pesanGagal(error); return; }
    tersimpan = data;
  }
  dataAbsensi.sesi = [tersimpan, ...dataAbsensi.sesi.filter((s) => s.id !== tersimpan.id)]
    .sort((a, b) => new Date(b.mulai) - new Date(a.mulai));
  $("form-sesi").hidden = true;
  kabar("SESI TERSIMPAN");
  bukaDetailSesi(tersimpan.id);
}

async function hapusSesi() {
  const id = Number($("form-sesi").dataset.id);
  const s = dataAbsensi.sesi.find((x) => x.id === id);
  if (!s) return;
  const jumlah = dataAbsensi.hadir.filter((h) => h.sesi_id === id).length;
  const ya = await dialogRPG({ judul: "HAPUS SESI?", teks: `"${s.judul}" dan ${jumlah} catatan kehadirannya akan dihapus. Tidak bisa dibatalkan.`, konfirmasi: true, pose: "panic" });
  if (!ya) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("sesi_absen").delete().eq("id", id);
    if (error) { $("pesan-sesi").textContent = pesanGagal(error); return; }
  }
  dataAbsensi.sesi = dataAbsensi.sesi.filter((x) => x.id !== id);
  dataAbsensi.hadir = dataAbsensi.hadir.filter((h) => h.sesi_id !== id);
  dataAbsensi.aktif = null;
  $("form-sesi").hidden = true;
  kabar("SESI DIHAPUS");
  tampilkanDaftarSesi();
}


// ---------- 6. DETAIL SESI: QR + DAFTAR HADIR ----------

function bukaDetailSesi(id) {
  const s = dataAbsensi.sesi.find((x) => x.id === id);
  if (!s) { dataAbsensi.aktif = null; tampilkanDaftarSesi(); return; }
  dataAbsensi.aktif = s;
  $("wadah-daftar-sesi").hidden = true;
  $("detail-sesi").hidden = false;
  $("detail-judul").textContent = s.judul;
  $("detail-waktu").textContent = waktuSesi(s) + (s.lokasi_nama ? ` · ${s.lokasi_nama}` : "") +
    (s.lat != null ? ` · cek lokasi radius ${s.radius_m} m` : " · tanpa cek lokasi");
  $("hadir-cari").value = "";
  $("hadir-filter").value = "";
  tampilkanDaftarHadir();
  tampilkanQr();
}

function tutupDetailSesi() {
  dataAbsensi.aktif = null;
  tampilkanDaftarSesi();
}

// Daftar orang yang "seharusnya" hadir: massa = semua anggota, pengurus = profil pengurus ber-NIM
function daftarPeserta(untuk) {
  if (untuk === "pengurus") return dataAbsensi.pengurus.map((p) => ({ nim: p.nim, nama: p.display_name }));
  return dataAbsensi.daftarAnggota();
}
dataAbsensi.daftarAnggota = () => dataAnggota.daftar; // dari js/anggota.js

// Nama dari NIM: cari di anggota, lalu di profil pengurus
function namaDariNim(nim) {
  return dataAbsensi.daftarAnggota().find((a) => a.nim === nim)?.nama ||
    dataAbsensi.pengurus.find((p) => p.nim === nim)?.display_name || "(tidak ada di data anggota)";
}

// Baris daftar hadir sesi aktif: gabungan peserta + catatan kehadiran
// (yang tidak tercatat = Tanpa Keterangan)
function barisHadir() {
  const s = dataAbsensi.aktif;
  const catatan = new Map(dataAbsensi.hadir.filter((h) => h.sesi_id === s.id).map((h) => [h.nim, h]));
  const nimDaftar = [...new Set([...daftarPeserta(s.untuk).map((p) => p.nim), ...catatan.keys()])];
  return nimDaftar.map((nim) => {
    const h = catatan.get(nim);
    return { nim, nama: namaDariNim(nim), status: h?.status || "alpa", catatan: h };
  }).sort((a, b) => a.nama.localeCompare(b.nama));
}

function tampilkanDaftarHadir() {
  const s = dataAbsensi.aktif;
  const semua = barisHadir();
  const hitung = (st) => semua.filter((b) => b.status === st).length;
  const datang = hitung("hadir") + hitung("terlambat");
  const kotak = [
    ["HADIR", hitung("hadir"), "hijau"],
    ["TERLAMBAT", hitung("terlambat"), "emas"],
    ["IZIN", hitung("izin"), "biru"],
  ];
  kotak.push(["TANPA KET.", hitung("alpa"), "merah"]);
  if (s.lat != null) kotak.push(["TIDAK VALID", semua.filter((b) => b.catatan?.valid === false).length, "merah"]);
  kotak.push(["KEHADIRAN", (semua.length ? Math.round((datang / semua.length) * 100) : 0) + "%", "emas"]);
  $("statistik-sesi").innerHTML = kotak.map(([label, angka, warna]) =>
    `<div class="kotak-stat stat-${warna}"><span class="angka-stat">${angka}</span><span class="label-stat">${label}</span></div>`).join("");

  const cari = $("hadir-cari").value.trim().toLowerCase();
  const filter = $("hadir-filter").value;
  const cocokFilter = (b) => !filter || (filter === "tidak-valid" ? b.catatan?.valid === false : b.status === filter);
  const tampil = semua.filter((b) => cocokFilter(b) && (!cari || (b.nim + " " + b.nama).toLowerCase().includes(cari)));
  const cekLokasi = s.lat != null;
  // Pilihan VALID / TIDAK VALID (hanya untuk yang hadir/terlambat di sesi ber-lokasi)
  const selValid = (b) => {
    if (!cekLokasi || !b.catatan || !["hadir", "terlambat"].includes(b.status)) return "—";
    const v = b.catatan.valid;
    const jarak = b.catatan.jarak_m != null ? ` <small>${b.catatan.jarak_m} m</small>` : b.catatan.lewat === "link" && v === false ? " <small>lokasi ditolak</small>" : "";
    return `<select class="input-sel pilih-valid ${v === false ? "valid-tidak" : "valid-ya"}" aria-label="Lokasi ${aman(b.nama)}">
        <option value="ya" ${v !== false ? "selected" : ""}>VALID</option>
        <option value="tidak" ${v === false ? "selected" : ""}>TIDAK VALID</option>
      </select>${jarak}`;
  };
  const lewat = { link: " · link", qr: " · QR", manual: " · manual" };

  const pilihan = (st) => Object.entries(NAMA_STATUS).map(([k, v]) => `<option value="${k}" ${k === st ? "selected" : ""}>${v}</option>`).join("");
  $("daftar-hadir").innerHTML = `
    <form id="form-hadir-manual" class="hadir-manual" novalidate>
      <label class="kolom">Catat manual: NIM <input id="manual-nim" inputmode="numeric" maxlength="8" placeholder="8 angka"></label>
      <label class="kolom">Status <select id="manual-status">${pilihan("hadir")}</select></label>
      <button class="tombol tombol-kecil tombol-hijau" type="submit">CATAT</button>
    </form>
    ${tampil.length === 0 ? `<p class="teks-isi">${semua.length ? "Tidak ada yang cocok." : "Belum ada yang absen."}</p>` : `
    <table class="tabel-surat tabel-hadir">
      <thead><tr><th>NIM</th><th>Nama</th><th>Status</th>${cekLokasi ? "<th>Lokasi</th>" : ""}<th>Waktu / alasan</th></tr></thead>
      <tbody>
        ${tampil.map((b) => `
          <tr data-nim="${aman(b.nim)}">
            <td data-label="NIM" class="sel-nomor">${aman(b.nim)}</td>
            <td data-label="Nama">${aman(b.nama)}</td>
            <td data-label="Status"><select class="input-sel pilih-status status-${b.status}" aria-label="Status ${aman(b.nama)}">${pilihan(b.status)}</select></td>
            ${cekLokasi ? `<td data-label="Lokasi">${selValid(b)}</td>` : ""}
            <td data-label="Waktu / alasan">${b.catatan ? `${jamDari(b.catatan.waktu)}${lewat[b.catatan.lewat] || ""}${b.catatan.alasan ? ` · <i>${aman(b.catatan.alasan)}</i>` : ""}` : "—"}</td>
          </tr>`).join("")}
      </tbody>
    </table>`}`;
}

// Ubah status satu peserta (dari daftar atau form manual)
async function ubahStatusHadir(nim, status) {
  const s = dataAbsensi.aktif;
  nim = hanyaAngka(nim);
  if (!/^\d{8}$/.test(nim)) { kabar("NIM HARUS 8 ANGKA"); return; }
  const lama = dataAbsensi.hadir.find((h) => h.sesi_id === s.id && h.nim === nim);
  const baris = { sesi_id: s.id, nim, status, waktu: new Date().toISOString(), lewat: "manual", alasan: lama?.alasan || null };
  // Dicatat manual oleh pengurus = dianggap valid (kolom valid ada setelah migrasi)
  if (s.lat != null && dataAbsensi.versiBaru) baris.valid = ["hadir", "terlambat"].includes(status) ? true : null;

  if (!MODE_PRATINJAU) {
    if (status === "alpa" && lama) {
      // "Tanpa Keterangan" = tidak ada catatan, jadi catatannya dihapus
      const { error } = await sb.from("kehadiran").delete().eq("id", lama.id);
      if (error) { kabar("GAGAL"); console.error(error.message); return; }
    } else if (status !== "alpa") {
      const { data, error } = await sb.from("kehadiran").upsert(baris, { onConflict: "sesi_id,nim" }).select().single();
      if (error) { kabar("GAGAL"); console.error(error.message); return; }
      Object.assign(baris, data);
    }
  } else {
    baris.id = lama?.id || Date.now();
  }
  dataAbsensi.hadir = dataAbsensi.hadir.filter((h) => !(h.sesi_id === s.id && h.nim === nim));
  if (status !== "alpa") dataAbsensi.hadir.push(baris);
  kabar(NAMA_STATUS[status].toUpperCase());
  tampilkanDaftarHadir();
  tampilkanPeringatanHadir(); // persentase bisa berubah
}


// Pengurus mengubah tanda lokasi VALID / TIDAK VALID
async function ubahValid(nim, valid) {
  const s = dataAbsensi.aktif;
  const h = dataAbsensi.hadir.find((x) => x.sesi_id === s.id && x.nim === nim);
  if (!h) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("kehadiran").update({ valid }).eq("id", h.id);
    if (error) { kabar("GAGAL"); console.error(error.message); tampilkanDaftarHadir(); return; }
  }
  h.valid = valid;
  kabar(valid ? "DITANDAI VALID" : "DITANDAI TIDAK VALID");
  tampilkanDaftarHadir();
  tampilkanPeringatanHadir(); // persentase bisa berubah
}


// ---------- 7. QR & LINK STATIS ----------

// QR berisi link sesi yang TIDAK berganti, jadi boleh dibagikan/dicetak sebelum acara.
// Absen tetap hanya diterima antara jam dibuka dan ditutup (dicek di server).
async function tampilkanQr() {
  hentikanPembaruan();
  const s = dataAbsensi.aktif;
  const keadaan = keadaanSesi(s);
  $("kotak-qr").classList.toggle("qr-mati", keadaan === "tutup");
  try {
    await muatPustakaQr();
    const svg = gambarQr(alamatAbsen(s.id));
    $("qr-gambar").innerHTML = svg;
    $("qr-penuh-gambar").innerHTML = svg;
  } catch (err) {
    $("qr-status").textContent = "Gagal membuat QR: " + err.message;
    return;
  }
  $("qr-status").textContent = {
    belum: `Absen dibuka ${jamDari(s.mulai)}–${jamDari(s.selesai)} WIB. QR & link boleh dibagikan dari sekarang.`,
    buka: `Absen sedang dibuka sampai ${jamDari(s.selesai)} WIB.`,
    tutup: "Sesi sudah ditutup. Status masih bisa diubah manual di daftar.",
  }[keadaan];
  if (keadaan === "tutup") return;

  // Selama sesi belum ditutup: daftar hadir diperbarui tiap 10 detik
  dataAbsensi.pewaktu = setInterval(async () => {
    // Berhenti kalau detail sesi sudah ditinggalkan
    if ($("detail-sesi").hidden || $("layar-absensi").hidden || dataAbsensi.aktif?.id !== s.id) { hentikanPembaruan(); return; }
    if (keadaanSesi(s) !== keadaan) { tampilkanQr(); return; }
    await muatHadirSesi(s.id);
    if (!document.activeElement?.closest("#daftar-hadir")) tampilkanDaftarHadir(); // jangan ganggu yang sedang mengetik
  }, 10000);
}

function hentikanPembaruan() {
  clearInterval(dataAbsensi.pewaktu);
  dataAbsensi.pewaktu = null;
}

function bukaQrPenuh() {
  $("qr-penuh-judul").textContent = dataAbsensi.aktif.judul;
  $("qr-penuh").hidden = false;
  document.documentElement.requestFullscreen?.().catch(() => {});
}
function tutupQrPenuh() {
  $("qr-penuh").hidden = true;
  if (document.fullscreenElement) document.exitFullscreen();
}

// Satu link untuk absen hadir DAN izin (dibagikan ke grup WA)
async function salinLinkIzin() {
  const s = dataAbsensi.aktif;
  const teks = `Absensi "${s.judul}" (${jamDari(s.mulai)}–${jamDari(s.selesai)} WIB). Hadir atau izin lewat link ini: ${alamatAbsen(s.id)}`;
  try { await navigator.clipboard.writeText(teks); kabar("LINK DISALIN"); }
  catch { dialogRPG({ judul: "LINK IZIN", teks }); }
}


// ---------- 8. CETAK & EXCEL ----------

function cetakDaftarHadir() {
  const s = dataAbsensi.aktif;
  const baris = barisHadir();
  $("area-cetak").innerHTML = `
    <div class="kertas daftar-hadir-cetak">
      <p class="dh-judul">DAFTAR HADIR</p>
      <p class="dh-sub">${aman(s.judul)}<br>${aman(waktuSesi(s))}${s.lokasi_nama ? "<br>" + aman(s.lokasi_nama) : ""}</p>
      <table class="dh-tabel">
        <thead><tr><th>No</th><th>NIM</th><th>Nama</th><th>Keterangan</th><th>Paraf</th></tr></thead>
        <tbody>${baris.map((b, i) => `<tr><td>${i + 1}</td><td>${aman(b.nim)}</td><td>${aman(b.nama)}</td>
          <td>${NAMA_STATUS[b.status]}${b.catatan?.valid === false ? " · TIDAK VALID" : ""}${b.catatan?.alasan ? ` (${aman(b.catatan.alasan)})` : ""}</td><td></td></tr>`).join("")}</tbody>
      </table>
      <p class="dh-catatan">Dicetak ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB · Sekretariat Angkatan STEI-R 2026</p>
    </div>`;
  window.print();
}

function excelDaftarHadir() {
  const s = dataAbsensi.aktif;
  const baris = barisHadir().map((b, i) => ({
    No: i + 1, NIM: b.nim, Nama: b.nama, Status: NAMA_STATUS[b.status],
    "Jam (WIB)": b.catatan ? jamDari(b.catatan.waktu) : "", Lewat: b.catatan?.lewat || "",
    Lokasi: teksValid(b.catatan), "Jarak (m)": b.catatan?.jarak_m ?? "", Alasan: b.catatan?.alasan || "",
  }));
  unduhTabel(`Absensi_${s.judul.replace(/[^\w-]+/g, "_")}_${tanggalDari(s.mulai)}`, baris, "xlsx"); // js/anggota.js
}


// ---------- 9. REKAP ----------

// Rekap untuk "massa" atau "pengurus" (pilihan di tab REKAP).
// Hadir yang ditandai TIDAK VALID tidak dihitung hadir (dihitung di kolom sendiri).
function hitungRekap(untuk = $("rekap-untuk").value) {
  const sesiDipakai = dataAbsensi.sesi.filter((s) => s.untuk === untuk && keadaanSesi(s) !== "belum");
  const idSesi = new Set(sesiDipakai.map((s) => s.id));
  const kosong = () => ({ hadir: 0, terlambat: 0, izin: 0, tidakValid: 0 });
  const perNim = {};
  dataAbsensi.hadir.filter((h) => idSesi.has(h.sesi_id) && h.status !== "alpa").forEach((h) => {
    perNim[h.nim] = perNim[h.nim] || kosong();
    if (h.valid === false && h.status !== "izin") perNim[h.nim].tidakValid += 1;
    else perNim[h.nim][h.status] += 1;
  });
  const jumlah = sesiDipakai.length;
  return {
    jumlah,
    baris: daftarPeserta(untuk).map((a) => {
      const c = perNim[a.nim] || kosong();
      const tanpaKet = jumlah - c.hadir - c.terlambat - c.izin - c.tidakValid; // yang tidak tercatat = tanpa keterangan
      return { nim: a.nim, nama: a.nama, ...c, alpa: tanpaKet, persen: jumlah ? Math.round(((c.hadir + c.terlambat) / jumlah) * 100) : 0 };
    }).sort((x, y) => x.persen - y.persen || x.nama.localeCompare(y.nama)),
  };
}

function tampilkanRekap() {
  const untuk = $("rekap-untuk").value;
  const { jumlah, baris } = hitungRekap();
  const batas = Number($("rekap-batas").value) || 0;
  const cari = $("rekap-cari").value.trim().toLowerCase();
  const hanyaRendah = $("rekap-rendah").checked;
  simpanLokal("steir26-batas-hadir", $("rekap-batas").value); // batas diingat browser
  const tampil = baris.filter((b) => (!cari || (b.nim + " " + b.nama).toLowerCase().includes(cari)) && (!hanyaRendah || b.persen < batas));
  if (jumlah === 0) { $("daftar-rekap").innerHTML = `<p class="teks-isi">Belum ada sesi ${untuk} yang sudah dimulai.</p>`; return; }
  if (baris.length === 0) {
    $("daftar-rekap").innerHTML = `<p class="teks-isi">Belum ada pengurus yang mengisi NIM. Minta setiap pengurus klik avatarnya di kanan atas → isi <b>NIM</b> → SIMPAN.</p>`;
    return;
  }
  const rendah = baris.filter((b) => b.persen < batas).length;
  $("daftar-rekap").innerHTML = `
    <p class="catatan-kecil">${jumlah} sesi · ${baris.length} orang · ${rendah} di bawah ${batas}%.</p>
    <table class="tabel-surat tabel-rekap">
      <thead><tr><th>NIM</th><th>Nama</th><th>Hadir</th><th>Terlambat</th><th>Izin</th><th>Tdk valid</th><th>Tanpa Ket.</th><th>Kehadiran</th></tr></thead>
      <tbody>${tampil.map((b) => `
        <tr class="${b.persen < batas ? "baris-rendah" : ""}">
          <td data-label="NIM" class="sel-nomor">${aman(b.nim)}</td><td data-label="Nama">${aman(b.nama)}</td>
          <td data-label="Hadir">${b.hadir}</td><td data-label="Terlambat">${b.terlambat}</td>
          <td data-label="Izin">${b.izin}</td><td data-label="Tdk valid">${b.tidakValid}</td><td data-label="Tanpa Ket.">${b.alpa}</td>
          <td data-label="Kehadiran"><span class="batang-persen"><span style="width:${b.persen}%"></span></span> <b>${b.persen}%</b></td>
        </tr>`).join("")}
      </tbody>
    </table>`;
}

function excelRekap() {
  const { baris } = hitungRekap();
  const batas = Number($("rekap-batas").value) || 0;
  unduhTabel(`Rekap_Absensi_${$("rekap-untuk").value}_STEIR26_${tanggalHariIniWIB()}`, baris.map((b, i) => ({
    No: i + 1, NIM: b.nim, Nama: b.nama, Hadir: b.hadir, Terlambat: b.terlambat, Izin: b.izin,
    "Tidak valid (lokasi)": b.tidakValid, "Tanpa Keterangan": b.alpa, "Kehadiran (%)": b.persen,
    Peringatan: b.persen < batas ? `RENDAH (< ${batas}%)` : "",
  })), "xlsx");
}

// ---------- 9b. PERINGATAN KEHADIRAN RENDAH ----------
// Kotak merah di atas modul Absensi: berapa massa/pengurus yang kehadirannya di bawah batas.
// Baru muncul setelah minimal 3 sesi, supaya tidak "heboh" di awal (1 kali absen = langsung 0%).
const SESI_MINIMAL_PERINGATAN = 3;

function tampilkanPeringatanHadir() {
  const batas = Number($("rekap-batas").value) || 0;
  const bagian = [];
  for (const untuk of ["massa", "pengurus"]) {
    const { jumlah, baris } = hitungRekap(untuk);
    const rendah = baris.filter((b) => b.persen < batas);
    if (jumlah >= SESI_MINIMAL_PERINGATAN && rendah.length) bagian.push({ untuk, jumlah, rendah });
  }
  if (!bagian.length) { $("peringatan-hadir").innerHTML = ""; return; }
  $("peringatan-hadir").innerHTML = `
    <div class="panel pengingat">
      <p class="judul-pengingat">⚠ KEHADIRAN RENDAH (di bawah ${batas}%)</p>
      <ul>${bagian.map((b) => `<li><button class="tautan-tugas" type="button" data-untuk="${b.untuk}">${b.rendah.length} ${b.untuk}</button>
        <span class="meta-quest">dari ${b.jumlah} sesi: ${b.rendah.slice(0, 5).map((r) => aman(r.nama)).join(", ")}${b.rendah.length > 5 ? ", …" : ""}</span></li>`).join("")}</ul>
    </div>`;
}


// ---------- 10. HALAMAN ABSEN PESERTA (#absen) ----------

// Panggil fungsi absen/izin di server dengan kode perangkat (rem NIM salah, migrasi-absen-samaran.sql).
// Kalau migrasi itu belum dipasang, fungsi dengan p_perangkat belum ada (kode PGRST202):
// panggil lagi versi lama tanpa p_perangkat, supaya absen tetap jalan.
async function panggilAbsen(namaFungsi, isi) {
  const hasil = await sb.rpc(namaFungsi, { ...isi, p_perangkat: kodePerangkat() });
  if (hasil.error?.code === "PGRST202") return sb.rpc(namaFungsi, isi);
  return hasil;
}

// Samarkan nama seperti di server: "Andi Contoh Pratama" → "Andi C*** P***" (dipakai mode pratinjau)
function samarkanNama(nama) {
  return String(nama || "").trim().split(/\s+/).map((kata, i) => (i === 0 ? kata : kata[0] + "***")).join(" ");
}

async function bukaAbsen() {
  const sesiId = Number(new URLSearchParams(location.search).get("s"));
  $("absen-pesan").textContent = "";
  $("absen-hasil").hidden = true;
  $("form-absen").hidden = true;
  $("absen-izin").hidden = true;
  const nimTersimpan = bacaLokal("steir26-nim", "");
  $("absen-nim").value = nimTersimpan;
  $("izin-nim").value = nimTersimpan;

  if (!sesiId) {
    $("absen-judul").textContent = "BUKA LINK ABSEN DULU";
    $("absen-info").textContent = "Halaman ini dibuka dari link atau QR absensi yang dibagikan pengurus.";
    return;
  }

  let info;
  if (MODE_PRATINJAU) {
    const s = DATA_CONTOH.sesi_absen.find((x) => x.id === sesiId);
    info = s && { judul: s.judul, lokasi: s.lokasi_nama, cek_lokasi: s.lat != null, mulai: s.mulai, batas_terlambat: s.batas_terlambat, selesai: s.selesai, buka: keadaanSesi(s) === "buka" };
  } else {
    const { data, error } = await sb.rpc("info_sesi", { p_sesi: sesiId });
    if (error) { $("absen-judul").textContent = "SESI GAGAL DIMUAT"; $("absen-info").textContent = pesanGagal(error) + " (Buka lagi link absennya.)"; return; }
    info = data;
  }
  if (!info) { $("absen-judul").textContent = "SESI TIDAK DITEMUKAN"; $("absen-info").textContent = "Mungkin sesinya sudah dihapus. Tanyakan ke pengurus."; return; }

  $("absen-judul").textContent = info.judul;
  $("absen-info").textContent = waktuSesi(info) + (info.lokasi ? ` · ${info.lokasi}` : "");
  const tutup = Date.now() > new Date(info.selesai);
  dataAbsensi.infoPeserta = { id: sesiId, cekLokasi: info.cek_lokasi };
  if (info.buka) {
    $("form-absen").hidden = false;
    $("absen-lokasi-info").hidden = !info.cek_lokasi;
  } else if (!tutup) {
    $("absen-pesan").textContent = `Absen hadir baru dibuka ${jamDari(info.mulai)} WIB. Buka lagi link ini nanti.`;
  } else {
    $("absen-pesan").textContent = "Absensi sesi ini sudah ditutup.";
  }
  if (!tutup) $("absen-izin").hidden = false;
}

// Ambil lokasi peserta (kalau sesi memeriksa lokasi)
function ambilLokasiPeserta() {
  return new Promise((berhasil, gagal) => {
    if (!navigator.geolocation) { gagal(new Error("Browser ini tidak mendukung lokasi.")); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => berhasil(pos.coords),
      () => gagal(new Error("Izin lokasi ditolak atau lokasi tidak ditemukan.")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

async function kirimAbsen(e) {
  e.preventDefault();
  const pesan = $("absen-pesan");
  const nim = hanyaAngka($("absen-nim").value);
  if (!/^\d{8}$/.test(nim)) { pesan.textContent = "NIM harus 8 angka."; return; }
  const info = dataAbsensi.infoPeserta;
  $("absen-kirim").disabled = true;
  try {
    // Lokasi diambil kalau sesi memeriksa lokasi. Kalau ditolak, absen TETAP dikirim
    // (server menandainya TIDAK VALID).
    let lat = null, lng = null, akurasi = null;
    if (info.cekLokasi) {
      pesan.textContent = "Mengambil lokasi...";
      try {
        const c = await ambilLokasiPeserta();
        lat = c.latitude; lng = c.longitude; akurasi = Math.round(c.accuracy);
      } catch { /* lanjut tanpa lokasi */ }
    }
    pesan.textContent = "Mengirim...";
    let hasil;
    if (MODE_PRATINJAU) {
      const a = DATA_CONTOH.anggota.find((x) => x.nim === nim);
      hasil = !a ? { gagal: true, pesan: `NIM ${nim} tidak terdaftar. Periksa lagi, atau hubungi sekretariat.` }
        : { status: "hadir", nama: samarkanNama(a.nama), sudah: false, valid: info.cekLokasi ? lat != null : null, jarak: null, radius: RADIUS_BAWAAN };
    } else {
      const { data, error } = await panggilAbsen("absen_lokasi", { p_sesi: info.id, p_nim: nim, p_lat: lat, p_lng: lng, p_akurasi: akurasi });
      if (error) {
        // Fungsi belum ada = migrasi belum dipasang admin
        if (/absen_lokasi|function/i.test(error.message)) throw new Error("Absensi versi baru belum dipasang. Minta pengurus mencatat kehadiranmu manual.");
        throw error;
      }
      hasil = data;
    }
    // NIM tidak terdaftar / terlalu banyak NIM salah: server menjawab {gagal, pesan}
    if (hasil?.gagal) { pesan.textContent = hasil.pesan; return; }
    simpanLokal("steir26-nim", nim);
    pesan.textContent = "";
    $("form-absen").hidden = true;
    $("absen-izin").hidden = true;
    // Penjelasan lokasi untuk peserta
    let catatan = hasil.sudah ? "Kamu sudah tercatat sebelumnya." : "";
    if (hasil.valid === false) {
      catatan += (catatan ? " " : "") + (hasil.jarak != null
        ? `Lokasimu ${hasil.jarak} m dari tempat kegiatan (batas ${hasil.radius} m), jadi ditandai TIDAK VALID. Kalau kamu sudah di lokasi, klik COBA LAGI.`
        : "Izin lokasi ditolak, jadi kehadiranmu ditandai TIDAK VALID. Izinkan lokasi untuk website ini (ikon gembok di samping alamat), lalu klik COBA LAGI.");
    }
    tampilkanHasilAbsen(hasil.status, hasil.nama, catatan, hasil.valid);
  } catch (err) {
    pesan.textContent = pesanGagal(err); // internet putus → kalimat ramah
  } finally {
    $("absen-kirim").disabled = false;
  }
}

async function kirimIzin(e) {
  e.preventDefault();
  const pesan = $("absen-pesan");
  const nim = hanyaAngka($("izin-nim").value);
  const alasan = $("izin-alasan").value.trim();
  if (!/^\d{8}$/.test(nim)) { pesan.textContent = "NIM harus 8 angka."; return; }
  if (alasan.length < 5) { pesan.textContent = "Tulis alasan izin (minimal 5 huruf)."; return; }
  $("izin-kirim").disabled = true;
  try {
    let hasil;
    if (MODE_PRATINJAU) {
      const a = DATA_CONTOH.anggota.find((x) => x.nim === nim);
      hasil = !a ? { gagal: true, pesan: `NIM ${nim} tidak terdaftar. Periksa lagi, atau hubungi sekretariat.` }
        : { status: "izin", nama: samarkanNama(a.nama) };
    } else {
      const { data, error } = await panggilAbsen("ajukan_izin", { p_sesi: dataAbsensi.infoPeserta.id, p_nim: nim, p_alasan: alasan });
      if (error) throw error;
      hasil = data;
    }
    if (hasil?.gagal) { pesan.textContent = hasil.pesan; return; }
    simpanLokal("steir26-nim", nim);
    pesan.textContent = "";
    $("form-absen").hidden = true;
    $("absen-izin").hidden = true;
    tampilkanHasilAbsen("izin", hasil.nama, "Izinmu sudah tercatat.");
  } catch (err) {
    pesan.textContent = pesanGagal(err); // internet putus → kalimat ramah
  } finally {
    $("izin-kirim").disabled = false;
  }
}

function tampilkanHasilAbsen(status, nama, catatan, valid) {
  const hasil = $("absen-hasil");
  hasil.hidden = false;
  hasil.className = `hasil-absen hasil-${valid === false ? "tidak-valid" : status}`;
  hasil.innerHTML = `
    <p class="hasil-tanda">${valid === false ? "!" : "✔"}</p>
    <p class="hasil-status">${NAMA_STATUS[status].toUpperCase()}${valid === false ? " · TIDAK VALID" : ""}</p>
    <p class="teks-isi"><b>${aman(nama)}</b><br>${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB${catatan ? "<br>" + aman(catatan) : ""}</p>
    ${valid === false ? `<button id="absen-ulang" class="tombol tombol-biru" type="button">COBA LAGI</button>` : ""}`;
}

// Tombol COBA LAGI (hasil TIDAK VALID): tampilkan form absen lagi, NIM tetap terisi.
// Server mengganti catatan lama kalau percobaan baru VALID.
function cobaAbsenLagi() {
  $("absen-hasil").hidden = true;
  $("form-absen").hidden = false;
  $("absen-pesan").textContent = "";
  $("absen-kirim").focus();
}


// ---------- 11. PASANG TOMBOL ----------

function pasangAbsensi() {
  document.querySelectorAll("#absensi-isi .tab-modul button").forEach((b) =>
    b.addEventListener("click", () => gantiTabAbsensi(b.dataset.tab)));
  $("absensi-tombol-masuk").addEventListener("click", klikTombolAkun);

  // Sesi
  $("sesi-baru").addEventListener("click", () => bukaFormSesi(null));
  $("form-sesi").addEventListener("submit", simpanSesi);
  $("sesi-batal").addEventListener("click", () => { $("form-sesi").hidden = true; });
  $("sesi-hapus").addEventListener("click", hapusSesi);
  $("s-pakai-lokasi").addEventListener("click", pakaiLokasiSaya);
  $("s-hapus-lokasi").addEventListener("click", () => { $("s-lat").value = ""; $("s-lng").value = ""; perbaruiPeta(); });
  $("s-pilih-peta").addEventListener("click", bukaPeta);
  ["s-lat", "s-lng", "s-radius"].forEach((id) => $(id).addEventListener("input", () => perbaruiPeta()));
  $("daftar-sesi").addEventListener("click", (e) => {
    const baris = e.target.closest("tr[data-id]");
    if (baris) bukaDetailSesi(Number(baris.dataset.id));
  });
  $("daftar-sesi").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("tr[data-id]")) e.target.click(); });

  // Detail
  $("detail-tutup").addEventListener("click", tutupDetailSesi);
  $("detail-ubah").addEventListener("click", () => bukaFormSesi(dataAbsensi.aktif));
  $("qr-layar-penuh").addEventListener("click", bukaQrPenuh);
  $("qr-penuh").addEventListener("click", tutupQrPenuh);
  $("qr-salin-izin").addEventListener("click", salinLinkIzin);
  $("hadir-cari").addEventListener("input", tampilkanDaftarHadir);
  $("hadir-filter").addEventListener("change", tampilkanDaftarHadir);
  $("hadir-cetak").addEventListener("click", cetakDaftarHadir);
  $("hadir-excel").addEventListener("click", excelDaftarHadir);
  $("daftar-hadir").addEventListener("change", (e) => {
    const pilih = e.target.closest(".pilih-status");
    if (pilih) ubahStatusHadir(pilih.closest("tr").dataset.nim, pilih.value);
    const valid = e.target.closest(".pilih-valid");
    if (valid) ubahValid(valid.closest("tr").dataset.nim, valid.value === "ya");
  });
  $("daftar-hadir").addEventListener("submit", (e) => {
    e.preventDefault();
    ubahStatusHadir($("manual-nim").value, $("manual-status").value);
  });

  // Rekap
  $("rekap-cari").addEventListener("input", tampilkanRekap);
  $("rekap-batas").value = bacaLokal("steir26-batas-hadir", 75);
  $("rekap-batas").addEventListener("input", () => { tampilkanRekap(); tampilkanPeringatanHadir(); });
  $("rekap-rendah").addEventListener("change", tampilkanRekap);
  // Klik "N massa" di kotak peringatan → buka REKAP yang hanya berisi yang rendah
  $("peringatan-hadir").addEventListener("click", (e) => {
    const b = e.target.closest("[data-untuk]");
    if (!b) return;
    Suara.klik();
    $("rekap-untuk").value = b.dataset.untuk;
    $("rekap-rendah").checked = true;
    gantiTabAbsensi("rekap");
  });
  $("rekap-excel").addEventListener("click", excelRekap);
  $("rekap-untuk").addEventListener("change", tampilkanRekap);

  // Peserta
  $("form-absen").addEventListener("submit", kirimAbsen);
  $("form-izin").addEventListener("submit", kirimIzin);
  $("absen-hasil").addEventListener("click", (e) => { if (e.target.id === "absen-ulang") cobaAbsenLagi(); });
}
