// ============================================================
// absensi.js — Modul Absensi ("CHECK-IN") + halaman absen peserta
// ------------------------------------------------------------
// Pengurus (#absensi):
//   Tab SESI  : buat sesi, tampilkan QR (berganti tiap 30 detik), daftar hadir,
//               ubah status manual, cetak daftar hadir (PDF), unduh Excel
//   Tab REKAP : persentase kehadiran tiap anggota dari semua sesi massa
// Peserta (#absen?s=..&t=..): scan QR → ketik NIM → HADIR. Bisa juga ajukan izin.
//
// Sesuai BRIEF: modul ini TANPA unsur game (tanpa karakter & suara).
// Kode QR dibuat & diperiksa di server (supabase/modul-absensi.sql).
// ============================================================

const NAMA_STATUS = { hadir: "Hadir", terlambat: "Terlambat", izin: "Izin", alpa: "Tanpa Keterangan" };
const WARNA_STATUS = { hadir: "lencana-hijau", terlambat: "lencana-emas", izin: "lencana-biru", alpa: "lencana-merah" };
// Kolom sesi yang boleh dibaca (kolom "rahasia" sengaja tidak pernah diambil)
const KOLOM_SESI = "id, judul, untuk, mulai, batas_terlambat, selesai, lokasi_nama, lat, lng, radius_m";

const dataAbsensi = {
  sesi: [],          // semua sesi
  hadir: [],         // semua baris kehadiran
  aktif: null,       // sesi yang sedang dibuka detailnya
  token: "",         // kode QR saat ini
  sisa: 30,          // detik sampai kode berganti
  pewaktu: null,     // setInterval untuk QR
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

// Alamat yang dibuka peserta saat scan QR
function alamatAbsen(sesiId, token) {
  const dasar = location.origin + location.pathname;
  return token ? `${dasar}?s=${sesiId}&t=${token}#absen` : `${dasar}?s=${sesiId}#absen`;
}


// ---------- 2. MUAT DATA ----------

async function muatDataAbsensi() {
  if (!(await muatDataAnggota())) return false; // butuh daftar anggota (js/anggota.js)
  if (MODE_PRATINJAU) {
    if (!dataAbsensi.sesi.length) {
      dataAbsensi.sesi = structuredClone(DATA_CONTOH.sesi_absen);
      dataAbsensi.hadir = structuredClone(DATA_CONTOH.kehadiran);
    }
    return true;
  }
  try {
    const sesi = await sb.from("sesi_absen").select(KOLOM_SESI).order("mulai", { ascending: false });
    if (sesi.error) throw sesi.error;
    dataAbsensi.sesi = sesi.data;
    dataAbsensi.hadir = await ambilSemuaBaris(() => sb.from("kehadiran").select("*").order("id"));
    return true;
  } catch (err) {
    console.error("Absensi:", err.message);
    return false;
  }
}

// Muat ulang kehadiran satu sesi saja (dipakai saat layar QR terbuka)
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
  hentikanQr();
  const daftar = dataAbsensi.sesi;
  if (daftar.length === 0) {
    $("daftar-sesi").innerHTML = `<p class="teks-isi">Belum ada sesi. Klik <b>+ SESI BARU</b>.</p>`;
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
  $("s-radius").value = sesi?.radius_m || 150;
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
    },
    (err) => { pesan.textContent = "Gagal mengambil lokasi: " + err.message; },
    { enableHighAccuracy: true, timeout: 15000 }
  );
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
    radius_m: Number($("s-radius").value) || 150,
  };
  // Pemeriksaan sederhana sebelum dikirim
  if (!isi.judul) { pesan.textContent = "Nama kegiatan wajib diisi."; return; }
  if (!tgl || !$("s-mulai").value || !$("s-terlambat").value || !$("s-selesai").value) { pesan.textContent = "Tanggal dan ketiga jam wajib diisi."; return; }
  if (!(isi.mulai <= isi.batas_terlambat && isi.batas_terlambat <= isi.selesai)) { pesan.textContent = "Urutan jam harus: mulai ≤ terlambat ≤ ditutup."; return; }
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
    if (error) { pesan.textContent = "Gagal: " + error.message; return; }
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
    if (error) { $("pesan-sesi").textContent = "Gagal: " + error.message; return; }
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
  tampilkanDaftarHadir();
  mulaiQr();
}

function tutupDetailSesi() {
  dataAbsensi.aktif = null;
  tampilkanDaftarSesi();
}

// Baris daftar hadir sesi aktif: gabungan anggota + catatan kehadiran
function barisHadir() {
  const s = dataAbsensi.aktif;
  const catatan = new Map(dataAbsensi.hadir.filter((h) => h.sesi_id === s.id).map((h) => [h.nim, h]));
  const anggota = new Map(dataAbsensi.daftarAnggota().map((a) => [a.nim, a]));
  // Sesi massa: semua anggota (yang tidak tercatat = Tanpa Keterangan).
  // Sesi pengurus: hanya yang tercatat (daftar pengurus belum punya NIM).
  const nimDaftar = s.untuk === "massa" ? [...new Set([...anggota.keys(), ...catatan.keys()])] : [...catatan.keys()];
  return nimDaftar.map((nim) => {
    const h = catatan.get(nim);
    return { nim, nama: anggota.get(nim)?.nama || "(tidak ada di data anggota)", status: h?.status || "alpa", catatan: h };
  }).sort((a, b) => a.nama.localeCompare(b.nama));
}
dataAbsensi.daftarAnggota = () => dataAnggota.daftar; // dari js/anggota.js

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
  if (s.untuk === "massa") {
    kotak.push(["TANPA KET.", hitung("alpa"), "merah"]);
    kotak.push(["KEHADIRAN", (semua.length ? Math.round((datang / semua.length) * 100) : 0) + "%", "emas"]);
  }
  $("statistik-sesi").innerHTML = kotak.map(([label, angka, warna]) =>
    `<div class="kotak-stat stat-${warna}"><span class="angka-stat">${angka}</span><span class="label-stat">${label}</span></div>`).join("");

  const cari = $("hadir-cari").value.trim().toLowerCase();
  const filter = $("hadir-filter").value;
  const tampil = semua.filter((b) => (!filter || b.status === filter) && (!cari || (b.nim + " " + b.nama).toLowerCase().includes(cari)));

  const pilihan = (st) => Object.entries(NAMA_STATUS).map(([k, v]) => `<option value="${k}" ${k === st ? "selected" : ""}>${v}</option>`).join("");
  $("daftar-hadir").innerHTML = `
    <form id="form-hadir-manual" class="hadir-manual" novalidate>
      <label class="kolom">Catat manual: NIM <input id="manual-nim" inputmode="numeric" maxlength="8" placeholder="8 angka"></label>
      <label class="kolom">Status <select id="manual-status">${pilihan("hadir")}</select></label>
      <button class="tombol tombol-kecil tombol-hijau" type="submit">CATAT</button>
    </form>
    ${tampil.length === 0 ? `<p class="teks-isi">${semua.length ? "Tidak ada yang cocok." : "Belum ada yang absen."}</p>` : `
    <table class="tabel-surat tabel-hadir">
      <thead><tr><th>NIM</th><th>Nama</th><th>Status</th><th>Waktu / alasan</th></tr></thead>
      <tbody>
        ${tampil.map((b) => `
          <tr data-nim="${aman(b.nim)}">
            <td data-label="NIM" class="sel-nomor">${aman(b.nim)}</td>
            <td data-label="Nama">${aman(b.nama)}</td>
            <td data-label="Status"><select class="input-sel pilih-status status-${b.status}" aria-label="Status ${aman(b.nama)}">${pilihan(b.status)}</select></td>
            <td data-label="Waktu / alasan">${b.catatan ? `${jamDari(b.catatan.waktu)}${b.catatan.lewat === "qr" ? " · QR" : b.catatan.lewat === "manual" ? " · manual" : ""}${b.catatan.alasan ? ` · <i>${aman(b.catatan.alasan)}</i>` : ""}` : "—"}</td>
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
}


// ---------- 7. QR YANG BERGANTI ----------

async function ambilToken() {
  const s = dataAbsensi.aktif;
  if (MODE_PRATINJAU) {
    // Tiruan: kode berubah tiap 30 detik (di server memakai md5 + rahasia sesi)
    const detik = Date.now() / 1000;
    dataAbsensi.token = "demo" + Math.floor(detik / 30);
    dataAbsensi.sisa = 30 - (Math.floor(detik) % 30);
    return;
  }
  const { data, error } = await sb.rpc("token_absen", { p_sesi: s.id });
  if (error) throw error;
  dataAbsensi.token = data.token;
  dataAbsensi.sisa = data.sisa;
}

async function gambarUlangQr() {
  const s = dataAbsensi.aktif;
  await muatPustakaQr();
  const svg = gambarQr(alamatAbsen(s.id, dataAbsensi.token));
  $("qr-gambar").innerHTML = svg;
  $("qr-penuh-gambar").innerHTML = svg;
}

async function mulaiQr() {
  hentikanQr();
  const s = dataAbsensi.aktif;
  const keadaan = keadaanSesi(s);
  $("kotak-qr").classList.toggle("qr-mati", keadaan !== "buka");
  $("qr-layar-penuh").disabled = keadaan !== "buka";
  if (keadaan !== "buka") {
    $("qr-gambar").innerHTML = "";
    $("qr-batang").style.width = "0";
    $("qr-status").textContent = keadaan === "belum"
      ? `QR muncul saat sesi dimulai (${jamDari(s.mulai)} WIB).`
      : "Sesi sudah ditutup. Status masih bisa diubah manual di daftar.";
    if (keadaan === "belum") dataAbsensi.pewaktu = setInterval(() => { if (keadaanSesi(s) === "buka") mulaiQr(); }, 5000);
    return;
  }

  try {
    await ambilToken();
    await gambarUlangQr();
  } catch (err) {
    $("qr-status").textContent = "Gagal membuat QR: " + err.message;
    return;
  }

  let detikMuatUlang = 0;
  const detik = async () => {
    // Berhenti kalau layar QR sudah ditinggalkan
    if ($("detail-sesi").hidden || $("layar-absensi").hidden || dataAbsensi.aktif?.id !== s.id) { hentikanQr(); return; }
    if (keadaanSesi(s) !== "buka") { mulaiQr(); return; }
    dataAbsensi.sisa -= 1;
    if (dataAbsensi.sisa <= 0) {
      try { await ambilToken(); await gambarUlangQr(); } catch { /* coba lagi detik berikutnya */ }
    }
    const lebar = `${(dataAbsensi.sisa / 30) * 100}%`;
    $("qr-batang").style.width = lebar;
    $("qr-penuh-batang").style.width = lebar;
    $("qr-status").textContent = `Kode berganti dalam ${dataAbsensi.sisa} detik · ditutup ${jamDari(s.selesai)} WIB`;
    // Daftar hadir diperbarui tiap 10 detik supaya scan peserta langsung terlihat
    detikMuatUlang += 1;
    if (detikMuatUlang >= 10) {
      detikMuatUlang = 0;
      await muatHadirSesi(s.id);
      if (!document.activeElement?.closest("#daftar-hadir")) tampilkanDaftarHadir(); // jangan ganggu yang sedang mengetik
    }
  };
  dataAbsensi.pewaktu = setInterval(detik, 1000);
}

function hentikanQr() {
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

async function salinLinkIzin() {
  const teks = `Izin tidak hadir "${dataAbsensi.aktif.judul}": ${alamatAbsen(dataAbsensi.aktif.id)}`;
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
          <td>${NAMA_STATUS[b.status]}${b.catatan?.alasan ? ` (${aman(b.catatan.alasan)})` : ""}</td><td></td></tr>`).join("")}</tbody>
      </table>
      <p class="dh-catatan">Dicetak ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB · Sekretariat Angkatan STEI-R 2026</p>
    </div>`;
  window.print();
}

function excelDaftarHadir() {
  const s = dataAbsensi.aktif;
  const baris = barisHadir().map((b, i) => ({
    No: i + 1, NIM: b.nim, Nama: b.nama, Status: NAMA_STATUS[b.status],
    "Jam (WIB)": b.catatan ? jamDari(b.catatan.waktu) : "", Lewat: b.catatan?.lewat || "", Alasan: b.catatan?.alasan || "",
  }));
  unduhTabel(`Absensi_${s.judul.replace(/[^\w-]+/g, "_")}_${tanggalDari(s.mulai)}`, baris, "xlsx"); // js/anggota.js
}


// ---------- 9. REKAP ----------

function hitungRekap() {
  const sesiMassa = dataAbsensi.sesi.filter((s) => s.untuk === "massa" && keadaanSesi(s) !== "belum");
  const idSesi = new Set(sesiMassa.map((s) => s.id));
  const perNim = {};
  dataAbsensi.hadir.filter((h) => idSesi.has(h.sesi_id)).forEach((h) => {
    perNim[h.nim] = perNim[h.nim] || { hadir: 0, terlambat: 0, izin: 0, alpa: 0 };
    perNim[h.nim][h.status] += 1;
  });
  const jumlah = sesiMassa.length;
  return {
    jumlah,
    baris: dataAbsensi.daftarAnggota().map((a) => {
      const c = perNim[a.nim] || { hadir: 0, terlambat: 0, izin: 0, alpa: 0 };
      const tanpaKet = jumlah - c.hadir - c.terlambat - c.izin; // yang tidak tercatat = tanpa keterangan
      return { nim: a.nim, nama: a.nama, ...c, alpa: tanpaKet, persen: jumlah ? Math.round(((c.hadir + c.terlambat) / jumlah) * 100) : 0 };
    }).sort((x, y) => x.persen - y.persen || x.nama.localeCompare(y.nama)),
  };
}

function tampilkanRekap() {
  const { jumlah, baris } = hitungRekap();
  const batas = Number($("rekap-batas").value) || 0;
  const cari = $("rekap-cari").value.trim().toLowerCase();
  const tampil = baris.filter((b) => !cari || (b.nim + " " + b.nama).toLowerCase().includes(cari));
  if (jumlah === 0) { $("daftar-rekap").innerHTML = `<p class="teks-isi">Belum ada sesi massa yang sudah dimulai.</p>`; return; }
  const rendah = baris.filter((b) => b.persen < batas).length;
  $("daftar-rekap").innerHTML = `
    <p class="catatan-kecil">${jumlah} sesi · ${rendah} anggota di bawah ${batas}%.</p>
    <table class="tabel-surat tabel-rekap">
      <thead><tr><th>NIM</th><th>Nama</th><th>Hadir</th><th>Terlambat</th><th>Izin</th><th>Tanpa Ket.</th><th>Kehadiran</th></tr></thead>
      <tbody>${tampil.map((b) => `
        <tr class="${b.persen < batas ? "baris-rendah" : ""}">
          <td data-label="NIM" class="sel-nomor">${aman(b.nim)}</td><td data-label="Nama">${aman(b.nama)}</td>
          <td data-label="Hadir">${b.hadir}</td><td data-label="Terlambat">${b.terlambat}</td>
          <td data-label="Izin">${b.izin}</td><td data-label="Tanpa Ket.">${b.alpa}</td>
          <td data-label="Kehadiran"><span class="batang-persen"><span style="width:${b.persen}%"></span></span> <b>${b.persen}%</b></td>
        </tr>`).join("")}
      </tbody>
    </table>`;
}

function excelRekap() {
  const { baris } = hitungRekap();
  unduhTabel(`Rekap_Absensi_STEIR26_${tanggalHariIniWIB()}`, baris.map((b, i) => ({
    No: i + 1, NIM: b.nim, Nama: b.nama, Hadir: b.hadir, Terlambat: b.terlambat, Izin: b.izin, "Tanpa Keterangan": b.alpa, "Kehadiran (%)": b.persen,
  })), "xlsx");
}


// ---------- 10. HALAMAN ABSEN PESERTA (#absen) ----------

async function bukaAbsen() {
  const p = new URLSearchParams(location.search);
  const sesiId = Number(p.get("s"));
  const token = p.get("t") || "";
  $("absen-pesan").textContent = "";
  $("absen-hasil").hidden = true;
  $("form-absen").hidden = true;
  $("absen-izin").hidden = true;
  const nimTersimpan = localStorage.getItem("steir26-nim") || "";
  $("absen-nim").value = nimTersimpan;
  $("izin-nim").value = nimTersimpan;

  if (!sesiId) {
    $("absen-judul").textContent = "SCAN QR DULU";
    $("absen-info").textContent = "Halaman ini dibuka dari QR absensi yang ditampilkan pengurus saat kegiatan.";
    return;
  }

  let info;
  if (MODE_PRATINJAU) {
    const s = DATA_CONTOH.sesi_absen.find((x) => x.id === sesiId);
    info = s && { judul: s.judul, lokasi: s.lokasi_nama, cek_lokasi: s.lat != null, mulai: s.mulai, batas_terlambat: s.batas_terlambat, selesai: s.selesai, buka: keadaanSesi(s) === "buka" };
  } else {
    const { data, error } = await sb.rpc("info_sesi", { p_sesi: sesiId });
    if (error) { $("absen-judul").textContent = "ABSENSI BELUM SIAP"; $("absen-info").textContent = error.message; return; }
    info = data;
  }
  if (!info) { $("absen-judul").textContent = "SESI TIDAK DITEMUKAN"; $("absen-info").textContent = "Mungkin sesinya sudah dihapus. Tanyakan ke pengurus."; return; }

  $("absen-judul").textContent = info.judul;
  $("absen-info").textContent = waktuSesi(info) + (info.lokasi ? ` · ${info.lokasi}` : "");
  const tutup = Date.now() > new Date(info.selesai);
  if (info.buka && token) {
    $("form-absen").hidden = false;
    $("absen-lokasi-info").hidden = !info.cek_lokasi;
    dataAbsensi.infoPeserta = { id: sesiId, token, cekLokasi: info.cek_lokasi };
  } else if (!tutup) {
    $("absen-pesan").textContent = info.buka ? "Untuk absen hadir, scan QR yang sedang tampil." : "Absensi belum dibuka.";
  } else {
    $("absen-pesan").textContent = "Absensi sesi ini sudah ditutup.";
  }
  if (!tutup) { $("absen-izin").hidden = false; dataAbsensi.infoPeserta = { ...(dataAbsensi.infoPeserta || {}), id: sesiId }; }
}

// Ambil lokasi peserta (kalau sesi memeriksa lokasi)
function ambilLokasiPeserta() {
  return new Promise((berhasil, gagal) => {
    if (!navigator.geolocation) { gagal(new Error("Browser ini tidak mendukung lokasi.")); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => berhasil(pos.coords),
      () => gagal(new Error("Izin lokasi ditolak atau lokasi tidak ditemukan. Aktifkan lokasi lalu coba lagi.")),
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
  pesan.textContent = info.cekLokasi ? "Mengambil lokasi..." : "Mengirim...";
  try {
    let lat = null, lng = null;
    if (info.cekLokasi) { const c = await ambilLokasiPeserta(); lat = c.latitude; lng = c.longitude; pesan.textContent = "Mengirim..."; }
    let hasil;
    if (MODE_PRATINJAU) {
      const a = DATA_CONTOH.anggota.find((x) => x.nim === nim);
      if (!a) throw new Error(`NIM ${nim} tidak terdaftar. Hubungi sekretariat.`);
      hasil = { status: "hadir", nama: a.nama, sudah: false };
    } else {
      const { data, error } = await sb.rpc("absen_qr", { p_sesi: info.id, p_token: info.token, p_nim: nim, p_lat: lat, p_lng: lng });
      if (error) throw error;
      hasil = data;
    }
    localStorage.setItem("steir26-nim", nim);
    pesan.textContent = "";
    $("form-absen").hidden = true;
    $("absen-izin").hidden = true;
    tampilkanHasilAbsen(hasil.status, hasil.nama, hasil.sudah ? "Kamu sudah tercatat sebelumnya." : "");
  } catch (err) {
    pesan.textContent = err.message;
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
      if (!a) throw new Error(`NIM ${nim} tidak terdaftar. Hubungi sekretariat.`);
      hasil = { status: "izin", nama: a.nama };
    } else {
      const { data, error } = await sb.rpc("ajukan_izin", { p_sesi: dataAbsensi.infoPeserta.id, p_nim: nim, p_alasan: alasan });
      if (error) throw error;
      hasil = data;
    }
    localStorage.setItem("steir26-nim", nim);
    pesan.textContent = "";
    $("form-absen").hidden = true;
    $("absen-izin").hidden = true;
    tampilkanHasilAbsen("izin", hasil.nama, "Izinmu sudah tercatat.");
  } catch (err) {
    pesan.textContent = err.message;
  } finally {
    $("izin-kirim").disabled = false;
  }
}

function tampilkanHasilAbsen(status, nama, catatan) {
  const hasil = $("absen-hasil");
  hasil.hidden = false;
  hasil.className = `hasil-absen hasil-${status}`;
  hasil.innerHTML = `
    <p class="hasil-tanda">✔</p>
    <p class="hasil-status">${NAMA_STATUS[status].toUpperCase()}</p>
    <p class="teks-isi"><b>${aman(nama)}</b><br>${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB${catatan ? "<br>" + aman(catatan) : ""}</p>`;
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
  $("s-hapus-lokasi").addEventListener("click", () => { $("s-lat").value = ""; $("s-lng").value = ""; });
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
  });
  $("daftar-hadir").addEventListener("submit", (e) => {
    e.preventDefault();
    ubahStatusHadir($("manual-nim").value, $("manual-status").value);
  });

  // Rekap
  $("rekap-cari").addEventListener("input", tampilkanRekap);
  $("rekap-batas").addEventListener("input", tampilkanRekap);
  $("rekap-excel").addEventListener("click", excelRekap);

  // Peserta
  $("form-absen").addEventListener("submit", kirimAbsen);
  $("form-izin").addEventListener("submit", kirimIzin);
}
