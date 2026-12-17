// ============================================================
// app.js — Logika utama beranda
// ------------------------------------------------------------
// Isi file ini, berurutan:
//   1. Pembantu kecil (ambil elemen, tanggal, teks aman)
//   2. Data (DATA_CONTOH saat pratinjau, atau dari Supabase)
//   3. Bar status (tanggal, jumlah quest, suara, mode)
//   4. Mode Siang/Malam + kilatan petir + partikel
//   5. Dialog karakter (huruf demi huruf)
//   6. Party Stats, Quest Log, Event Schedule, Pengumuman
//   7. Menu RPG + layar modul
//   8. Layar PRESS START, dialog RPG
//   9. Mulai!
// ============================================================


// ---------- 1. PEMBANTU KECIL ----------

// Singkatan untuk document.getElementById
const $ = (id) => document.getElementById(id);

// Amankan teks sebelum dimasukkan ke HTML (mencegah kode jahat di data)
function aman(teks) {
  const div = document.createElement("div");
  div.textContent = teks ?? "";
  return div.innerHTML;
}

// Selisih hari antara tanggal "YYYY-MM-DD" dan hari ini (WIB).
// Positif = masih ke depan, negatif = sudah lewat.
function selisihHari(tanggal) {
  const a = new Date(tanggalHariIniWIB() + "T00:00:00Z");
  const b = new Date(tanggal + "T00:00:00Z");
  return Math.round((b - a) / 86400000); // 86.400.000 ms = 1 hari
}

// Ubah "YYYY-MM-DD" jadi tulisan Indonesia, misalnya "Kam, 11 Des"
function tanggalPendek(tanggal) {
  return new Date(tanggal + "T00:00:00Z").toLocaleDateString("id-ID", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  });
}

// Jam sekarang di WIB (0–23)
function jamWIB() {
  return Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" })) % 24;
}



// ---------- 2. DATA ----------
// Mode pratinjau: DATA_CONTOH. Kalau Supabase tersambung: dibaca dari database.
let data = { kartu: [], tenggat: [], agenda: [], pengumuman: [] };

// Ambil semua baris satu tabel. Kalau gagal, kembalikan daftar kosong (website tetap tampil).
// Terjemahkan error Supabase/jaringan ke kalimat yang ramah (dipakai semua modul saat menyimpan gagal)
function pesanGagal(error) {
  const m = String(error?.message || error || "");
  const kode = error?.code || "";
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(m))
    return "Gagal tersambung ke server. Cek internetmu, lalu coba lagi.";
  if (/jwt|token.*expired|not authenticated/i.test(m)) return "Sesi login sudah habis. Keluar, lalu masuk lagi.";
  if (kode === "42501" || /row-level security|permission denied/i.test(m))
    return "Kamu tidak punya izin untuk ini (khusus pengurus/admin).";
  if (kode === "23505") return "Data itu sudah ada (ganda). Periksa lagi isiannya.";
  if (kode === "23514") return "Ada isian yang formatnya tidak sesuai aturan. Periksa lagi.";
  if (kode === "23503") return "Data ini masih dipakai di bagian lain, jadi belum bisa diubah/dihapus.";
  if (/exceeded the maximum|payload too large|entity too large/i.test(m)) return "File terlalu besar (maksimal 50 MB per file).";
  return "Gagal: " + (m || "kesalahan tidak dikenal");
}

// true kalau ada tabel beranda yang gagal dibaca (biasanya karena internet putus)
let gagalMuat = false;

async function ambilTabel(nama) {
  const { data: baris, error } = await sb.from(nama).select("*");
  if (error) { console.error(`Gagal membaca tabel ${nama}:`, error.message); gagalMuat = true; return []; }
  return baris;
}

// Pita di bawah bar atas: beri tahu kalau internet putus atau data gagal dimuat,
// supaya daftar yang kosong tidak disangka "memang belum ada isinya".
function tampilkanPitaKoneksi() {
  let teks = "";
  if (!navigator.onLine) teks = "KONEKSI TERPUTUS. Data yang tampil mungkin belum terbaru, dan perubahan belum bisa disimpan.";
  else if (gagalMuat) teks = "DATA GAGAL DIMUAT. Cek internetmu, lalu klik MUAT ULANG.";
  $("pita-teks").textContent = teks;
  $("pita-koneksi").hidden = !teks;
}

function pasangPitaKoneksi() {
  window.addEventListener("offline", tampilkanPitaKoneksi);
  window.addEventListener("online", tampilkanPitaKoneksi); // tersambung lagi: pita hilang (atau minta muat ulang)
  $("pita-muat-ulang").addEventListener("click", () => location.reload());
  tampilkanPitaKoneksi();
}

async function muatData() {
  if (MODE_PRATINJAU) { data = DATA_CONTOH; return; }
  // Keempat tabel diminta BERSAMAAN (Promise.all), bukan satu per satu, supaya beranda lebih cepat tampil
  const [kartu, tenggat, agenda, pengumuman] = await Promise.all(
    ["kartu", "tenggat", "agenda", "pengumuman"].map((nama) => ambilTabel(nama))
  );
  data = {
    kartu,
    tenggat,
    // Kolom jam dari database berbentuk "19:00:00"; potong jadi "19:00"
    agenda: agenda.map((a) => ({ ...a, mulai: (a.mulai || "").slice(0, 5), selesai: (a.selesai || "").slice(0, 5) })),
    pengumuman,
  };
}


// ---------- 3. BAR STATUS ----------

function isiTanggal() {
  $("tanggal").textContent = new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
  });
}

function isiJumlahQuest() {
  $("jumlah-quest").textContent = data.tenggat.filter((t) => !t.selesai).length;

  // HUD XP = persentase quest yang sudah selesai (0 kalau belum ada quest)
  const total = data.tenggat.length;
  const persen = total ? Math.round((data.tenggat.filter((t) => t.selesai).length / total) * 100) : 0;
  $("xp-isi").style.width = persen + "%";
  $("xp-teks").textContent = `XP ${persen}%`;
  $("xp-bar").setAttribute("aria-valuenow", persen);
}

// Gambar ikon suara sesuai status bisu
function perbaruiTombolSuara() {
  const img = $("tombol-suara").querySelector("img");
  img.src = Suara.bisu ? "assets/icons/sound-off-32.png" : "assets/icons/sound-on-32.png";
  $("tombol-suara").setAttribute("aria-label", Suara.bisu ? "Nyalakan suara" : "Bisukan suara");
  $("tombol-suara").setAttribute("aria-pressed", Suara.bisu ? "true" : "false");
}


// ---------- 4. MODE SIANG / MALAM ----------

function modeSekarang() {
  return document.documentElement.dataset.mode; // "malam" atau "siang"
}

// Terapkan mode: ganti gambar yang punya versi siang/malam, ikon tombol, sprite
function terapkanMode() {
  const siang = modeSekarang() === "siang";
  // Gambar dengan atribut data-malam / data-siang ditukar sumbernya
  document.querySelectorAll("img[data-malam]").forEach((img) => {
    img.src = siang ? img.dataset.siang : img.dataset.malam;
  });
  // Ikon tombol mode menunjukkan mode TUJUAN (matahari saat malam, bulan saat siang)
  $("tombol-mode").querySelector("img").src = siang ? "assets/icons/night-mode-32.png" : "assets/icons/day-mode-32.png";
  $("tombol-mode").setAttribute("aria-label", siang ? "Ganti ke mode Malam" : "Ganti ke mode Siang");
  gambarUlangSemuaSprite();
}

// Dipanggil saat tombol mode ditekan
function gantiMode() {
  const baru = modeSekarang() === "siang" ? "malam" : "siang";
  document.documentElement.dataset.mode = baru;
  simpanLokal("steir26-mode", baru); // ingat pilihan pengguna
  terapkanMode();
  Suara.petir();
  // Kilatan petir: tambahkan class, lalu lepas lagi setelah animasi selesai
  const kilat = $("kilat");
  kilat.classList.remove("nyala");
  void kilat.offsetWidth; // trik kecil agar animasi bisa diulang
  kilat.classList.add("nyala");
}

// Buat partikel petir yang melayang pelan (hanya terlihat di mode Malam, lewat CSS)
// Taburkan bintang kecil di langit hero (hanya terlihat di mode Malam, lewat CSS).
// Bintang tetap dibuat walau "kurangi gerakan" aktif; CSS yang mematikan kelipnya.
function buatBintang() {
  const langit = $("bintang");
  for (let i = 0; i < 18; i++) {
    const b = document.createElement("span");
    b.style.left = Math.random() * 100 + "%";
    b.style.top = Math.random() * 70 + "%";            // hanya bagian atas, tidak menutupi tanah
    b.style.animationDelay = -Math.random() * 3 + "s"; // kelip tidak serentak
    if (i % 4 === 0) b.className = "besar";            // sebagian bintang berbentuk plus
    langit.appendChild(b);
  }
}

function buatPartikel() {
  if (KURANGI_GERAK) return; // tidak ada animasi untuk "kurangi gerakan"
  const wadah = $("partikel");
  for (let i = 0; i < 14; i++) {
    const p = document.createElement("span");
    p.style.backgroundPositionX = -(i % 3) * 14 + "px"; // pilih salah satu dari 3 bentuk percikan
    p.style.left = Math.random() * 100 + "vw";
    p.style.animationDuration = 14 + Math.random() * 16 + "s"; // 14–30 detik
    p.style.animationDelay = -Math.random() * 30 + "s";        // mulai dari posisi acak
    wadah.appendChild(p);
  }
}


// ---------- 5. DIALOG KARAKTER (huruf demi huruf) ----------

let timerKetik = null;

// bersuara = false membuat dialog mengetik tanpa bunyi "blip"
function ketikTeks(el, teks, bersuara = true) {
  clearInterval(timerKetik);
  if (KURANGI_GERAK) { el.textContent = teks; return; } // langsung tampil semua
  el.textContent = "";
  let i = 0;
  timerKetik = setInterval(() => {
    el.textContent = teks.slice(0, ++i);
    if (bersuara && i % 2 === 0 && teks[i] !== " ") Suara.ketik(); // bunyi "blip" tiap 2 huruf
    if (i >= teks.length) clearInterval(timerKetik);
  }, 35);
}

// Kalimat pembuka sesuai jam WIB
function salam() {
  const j = jamWIB();
  if (j < 11) return "Selamat pagi";
  if (j < 15) return "Selamat siang";
  if (j < 18) return "Selamat sore";
  return "Selamat malam";
}

// Dialog tiap karakter, sesuai jurusan & kepribadiannya (BRIEF bagian 6)
function kalimatKarakter(nama) {
  const terlambat = data.tenggat.filter((t) => !t.selesai && selisihHari(t.tanggal) < 0).length;
  if (nama === "ganesha") // pemimpin yang hangat
    return `${salam()}, STEIR26! Party sudah lengkap. Ayo selesaikan quest hari ini bareng-bareng!`;
  if (nama === "ep") // Tenaga Listrik: tegas, kuat
    return terlambat > 0
      ? `Perhatian! Ada ${terlambat} quest yang TERLAMBAT. Power up, cek Quest Log sekarang!`
      : "Daya penuh, tegangan stabil! Semua quest aman. Pertahankan, ya!";
  if (nama === "et") // Telekomunikasi: suka mengobrol
    return "Halo-halo, sinyal masuk! Ada kabar baru di News Board. Jangan sampai ketinggalan info, ya~";
  if (nama === "el") // Elektro: ulik, iseng
    return "Psst... aku sudah ngulik jadwal minggu ini. Cek Event Schedule, ada yang seru!";
  return "Cek detak jantung... normal! Jaga HP (health point) kamu juga, ya. Kerja boleh, istirahat wajib."; // EB: peduli, teliti
}

// Tunggu sekian milidetik (dipakai dengan "await")
function tunggu(ms) {
  return new Promise((selesai) => setTimeout(selesai, ms));
}

// Geser sprite ke posisi kiri (px) selama ms milidetik, lalu tunggu sampai sampai
function geserSprite(el, kiri, ms) {
  el.style.transition = ms ? `left ${ms}ms linear` : "none";
  el.style.left = kiri + "px";
  return tunggu(ms);
}

// Parade karakter di panggung beranda, berulang terus:
// berjalan masuk -> menyapa (wave) -> senang (happy) -> berjalan keluar -> karakter berikutnya.
// Urutan: Ganesha, EP, ET, EL, EB (isi array KARAKTER di karakter.js).
let paradeSudahJalan = false;

async function paradeKarakter() {
  if (paradeSudahJalan) return; // jangan sampai jalan dua kali
  paradeSudahJalan = true;

  const el = $("sprite-sapa");
  const panggung = el.parentElement;
  const teks = $("teks-sapa");
  let urutan = 0;

  while (true) {
    const nama = KARAKTER[urutan % KARAKTER.length];
    const kalimat = kalimatKarakter(nama);
    const bunyi = urutan === 0; // hanya sapaan pertama yang berbunyi, supaya tidak berisik saat rapat

    if (KURANGI_GERAK) {
      // "Kurangi gerakan": tanpa berjalan. Karakter langsung berdiri di tengah,
      // dialog langsung tampil penuh, lalu berganti setelah 8 detik.
      pasangSprite(el, nama, "idle");
      el.style.left = (panggung.clientWidth - el.offsetWidth) / 2 + "px";
      teks.textContent = kalimat;
      await tunggu(8000);
    } else {
      teks.textContent = "";
      pasangSprite(el, nama, "walk");
      await geserSprite(el, -el.offsetWidth, 0);          // taruh di luar panggung kiri
      void el.offsetWidth;                                // trik: paksa browser mencatat posisi awal
      const tengah = (panggung.clientWidth - el.offsetWidth) / 2;
      await geserSprite(el, tengah, 2200);                // berjalan masuk ke tengah

      pasangSprite(el, nama, "wave");                     // melambai sambil bicara
      ketikTeks(teks, kalimat, bunyi);
      await tunggu(kalimat.length * 35 + 800);
      pasangSprite(el, nama, "happy");                    // senang, biar sempat dibaca
      await tunggu(3500);

      pasangSprite(el, nama, "walk");
      await geserSprite(el, panggung.clientWidth + 10, 2200); // berjalan keluar ke kanan
    }
    urutan++;
  }
}


// ---------- 6a. PARTY STATS (kartu ringkasan) ----------

function tampilkanKartu() {
  const kartu = [...data.kartu].sort((a, b) => a.urut - b.urut);

  // Belum ada kartu: tampilkan karakter tidur
  if (kartu.length === 0) {
    $("daftar-kartu").innerHTML = `<div class="panel kosong"><div class="sprite" id="sprite-kosong-kartu"></div><p>Belum ada stats. Pengurus bisa menambahkannya nanti~</p></div>`;
    pasangSprite($("sprite-kosong-kartu"), karakterAcak(), "sleep");
    return;
  }
  $("daftar-kartu").innerHTML = kartu.map((k) => {
    // Bar hanya muncul kalau target diisi
    let bar = "";
    if (k.target) {
      const persen = Math.min(100, Math.round((k.nilai / k.target) * 100));
      bar = `
        <div class="bar-stat" role="progressbar" aria-valuenow="${persen}" aria-valuemin="0" aria-valuemax="100" aria-label="${aman(k.label)}">
          <div class="isi-bar" style="width:${persen}%"></div>
        </div>
        <p class="ket-bar">${persen}% dari target ${aman(String(k.target))} ${aman(k.satuan)}</p>`;
    }
    return `
      <article class="panel kartu warna-${aman(k.warna)}">
        <p class="label-kartu">${aman(k.label)}</p>
        <p class="nilai-kartu">${aman(String(k.nilai).replace(".", ","))}<span>${aman(k.satuan)}</span></p>
        ${bar}
        <p class="ket-kartu">${aman(k.ket)}</p>
      </article>`;
  }).join("");
}


// ---------- 6b. QUEST LOG (tenggat) ----------

// Gambar lencana prioritas ⚡ (1–3). Lebar asli 1x: 16, 33, 50 px → tampil 2x.
const LEBAR_PRIORITAS = { 1: 32, 2: 66, 3: 100 };

function teksSisaHari(t) {
  const s = selisihHari(t.tanggal);
  if (t.selesai) return "Selesai";
  if (s < 0) return `TERLAMBAT ${-s} hari`;
  if (s === 0) return "Hari ini!";
  if (s === 1) return "Besok";
  return `${s} hari lagi`;
}

function tampilkanQuest() {
  if (typeof perbaruiPengingatTugas === "function") perbaruiPengingatTugas(); // lencana menu Tugas (js/tugas.js)
  // Urutan: belum selesai dulu (tanggal terdekat di atas), yang selesai di bawah
  const daftar = [...data.tenggat].sort((a, b) =>
    (a.selesai - b.selesai) || a.tanggal.localeCompare(b.tanggal));

  if (daftar.length === 0) {
    $("daftar-quest").innerHTML = `<li class="kosong"><div class="sprite" id="sprite-kosong-quest"></div><p>Belum ada quest. Party bisa istirahat dulu~</p></li>`;
    pasangSprite($("sprite-kosong-quest"), karakterAcak(), "sleep");
    return;
  }

  $("daftar-quest").innerHTML = daftar.map((t) => {
    const terlambat = !t.selesai && selisihHari(t.tanggal) < 0;
    const p = Math.min(3, Math.max(1, t.prioritas || 1));
    return `
      <li class="quest ${t.selesai ? "selesai" : ""} ${terlambat ? "terlambat" : ""}">
        <button class="centang" type="button" data-id="${t.id}"
                aria-label="${t.selesai ? "Tandai belum selesai" : "Tandai selesai"}: ${aman(t.judul)}"
                aria-pressed="${t.selesai}">
          <img src="assets/ui/checkbox-${t.selesai ? "on" : "off"}-8x.png" alt="">
        </button>
        <div class="isi-quest">
          <p class="judul-quest" data-teks="${aman(t.judul)}">${aman(t.judul)}</p>
          <p class="meta-quest">${aman(t.kategori)} · PIC ${aman(t.pic)} · ${tanggalPendek(t.tanggal)}</p>
        </div>
        <div class="kanan-quest">
          <img class="prioritas" src="assets/ui/priority-${p}-8x.png" width="${LEBAR_PRIORITAS[p]}" height="32" alt="Prioritas ${p}">
          <span class="sisa-hari">${teksSisaHari(t)}</span>
        </div>
      </li>`;
  }).join("");
}

// Klik kotak centang → selesai / batal selesai
async function ubahStatusQuest(id) {
  const t = data.tenggat.find((x) => x.id === id);
  if (!t) return;

  // Guest & akun "menunggu" tidak boleh mengubah
  if (!bolehMengubah()) {
    Suara.batal();
    dialogRPG({ judul: "KHUSUS PENGURUS", teks: "Login sebagai pengurus untuk menandai quest selesai.", pose: "panic" });
    return;
  }

  // Mode pratinjau: perubahan hanya di memori (hilang saat refresh).
  // Mode Supabase: simpan ke database dulu, baru ubah tampilan.
  if (sb) {
    const { error } = await sb.from("tenggat").update({ selesai: !t.selesai }).eq("id", id);
    if (error) {
      Suara.batal();
      dialogRPG({ judul: "GAGAL MENYIMPAN", teks: pesanGagal(error), pose: "panic" });
      return;
    }
  }
  t.selesai = !t.selesai;
  if (t.selesai) tampilkanQuestComplete(); else Suara.batal();
  tampilkanQuest();
  isiJumlahQuest();
}

// Efek besar "QUEST COMPLETE!" selama ~1,5 detik
function tampilkanQuestComplete() {
  Suara.selesai();
  const layar = $("quest-complete");
  pasangSprite($("sprite-complete"), karakterAcak(), "happy");
  layar.hidden = false;
  clearTimeout(layar._timer);
  layar._timer = setTimeout(() => { layar.hidden = true; }, 1500);
}


// ---------- 6c. EVENT SCHEDULE (agenda minggu ini) ----------

function tampilkanAgenda() {
  const hariIni = tanggalHariIniWIB();
  let html = "";
  for (let i = 0; i < 7; i++) {           // Senin sampai Minggu
    const tgl = tanggalMingguIni(i);
    const acara = data.agenda
      .filter((a) => a.tanggal === tgl)
      .sort((a, b) => a.mulai.localeCompare(b.mulai));
    const isiAcara = acara.length === 0
      ? `<p class="tanpa-acara">Tidak ada event</p>`
      : acara.map((a) => `
          <div class="acara">
            <span class="jam">${aman(a.mulai)}${a.selesai ? "–" + aman(a.selesai) : ""}</span>
            <span class="nama-acara">${aman(a.nama)}</span>
            <span class="lokasi">${aman(a.lokasi)} · <em>${aman(a.jenis)}</em></span>
          </div>`).join("");
    // class "hari-ini": disorot, dan di HP dipindah ke paling atas (lihat CSS)
    html += `
      <li class="hari ${tgl === hariIni ? "hari-ini" : ""} ${tgl < hariIni ? "lewat" : ""}">
        <p class="nama-hari">${tanggalPendek(tgl)}${tgl === hariIni ? ' <b class="tag-hari-ini">HARI INI</b>' : ""}</p>
        <div>${isiAcara}</div>
      </li>`;
  }
  $("daftar-agenda").innerHTML = html;
}


// ---------- 6d. PENGUMUMAN ----------

function tampilkanPengumuman() {
  const hariIni = tanggalHariIniWIB();
  // Hanya yang masa tayangnya mencakup hari ini
  const aktif = data.pengumuman.filter((p) => p.mulai_tampil <= hariIni && hariIni <= p.selesai_tampil);

  if (aktif.length === 0) {
    $("daftar-pengumuman").innerHTML = `<div class="panel kosong"><div class="sprite" id="sprite-kosong-umum"></div><p>Belum ada pengumuman. Semua tenang~</p></div>`;
    pasangSprite($("sprite-kosong-umum"), karakterAcak(), "sleep");
    return;
  }
  $("daftar-pengumuman").innerHTML = aktif.map((p) => `
    <article class="panel pengumuman">
      <img src="assets/icons/announcement-32.png" width="32" height="32" alt="">
      <div>
        <h3>${aman(p.judul)}</h3>
        <p class="teks-isi">${aman(p.isi)}</p>
      </div>
    </article>`).join("");
}


// ---------- 7. MENU RPG & LAYAR MODUL ----------

// Nama game + keterangan Indonesia untuk tiap layar
const INFO_MODUL = {
  surat:    { judul: "MAIL ROOM",    sub: "Surat",    ket: "" },
  anggota:  { judul: "PARTY ROSTER", sub: "Anggota",  ket: "" },
  "isi-data": { judul: "CHARACTER SHEET", sub: "Isi data diri", ket: "" },
  absensi:  { judul: "CHECK-IN",     sub: "Absensi",  ket: "" },
  absen:    { judul: "ABSEN",        sub: "Absen",    ket: "" },
  tugas:    { judul: "QUEST BOARD",  sub: "Tugas",    ket: "" },
  notulen:  { judul: "SAVE FILE",    sub: "Notulen",  ket: "Template notulen, peserta dari absensi, dan action item jadi tugas. Khusus pengurus." },
  form:     { judul: "FORM FORGE",   sub: "Form",     ket: "" },
  "isi-form": { judul: "FORM",       sub: "Isi form", ket: "" },
  arsip:    { judul: "VAULT",        sub: "Arsip",    ket: "Penyimpanan berkas per kategori, dengan kompresi dan indikator kuota." },
  kalender: { judul: "WORLD MAP",    sub: "Kalender", ket: "" },
  log:      { judul: "SYSTEM LOG",   sub: "Log aktivitas", ket: "" },
  admin:    { judul: "PARTY LEADER", sub: "Admin",    ket: "" },
  kelola:   { judul: "EDIT MODE",    sub: "Kelola beranda", ket: "" },
  tentang:  { judul: "ABOUT",        sub: "Tentang STEI-R 26", ket: "" },
  masukan:  { judul: "FEEDBACK",     sub: "Masukan & testimoni", ket: "" },
  privasi:  { judul: "PRIVASI",      sub: "Privasi data", ket: "" },
};

// Modul yang sudah berfungsi punya layar sendiri: nama → [id layar, fungsi pembuka]
const LAYAR_JADI = {
  surat: ["layar-surat", () => bukaSurat()], // js/surat.js
  anggota: ["layar-anggota", () => bukaAnggota()],     // js/anggota.js
  "isi-data": ["layar-isi-data", () => bukaIsiData()], // js/anggota.js bagian 8 (untuk massa, tanpa login)
  absensi: ["layar-absensi", () => bukaAbsensi()],     // js/absensi.js (pengurus)
  absen:   ["layar-absen",   () => bukaAbsen()],       // js/absensi.js (peserta scan QR, tanpa login)
  tugas:    ["layar-tugas",    () => bukaTugas()],     // js/tugas.js (pengurus)
  kalender: ["layar-kalender", () => bukaKalenderUmum()], // js/tugas.js (semua orang)
  notulen:  ["layar-notulen",  () => bukaNotulen()],   // js/notulen.js (pengurus)
  arsip:    ["layar-arsip",    () => bukaArsip()],     // js/arsip.js (pengurus)
  form:     ["layar-form",     () => bukaForm()],      // js/form.js (pengurus: daftar, editor, hasil)
  "isi-form": ["layar-isi-form", () => bukaIsiFormPublik()], // js/form.js (massa, tanpa login: #form?id=N)
  log:   ["layar-log",   () => bukaLog()],   // js/admin.js
  admin: ["layar-admin", () => bukaAdmin()], // js/admin.js
  kelola: ["layar-kelola", () => bukaKelola()], // js/kelola.js (pengurus)
  tentang: ["layar-tentang", () => bukaTentang()], // js/tentang.js (publik)
  masukan: ["layar-masukan", () => bukaMasukan()], // js/masukan.js (publik, tanpa login)
  privasi: ["layar-privasi", () => {}],            // teks tetap di index.html (publik)
};

function bukaLayar(nama) {
  // Tandai menu yang aktif
  document.querySelectorAll(".menu-rpg a").forEach((a) => {
    const aktif = a.dataset.layar === nama;
    a.classList.toggle("aktif", aktif);
    if (aktif) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });

  const info = INFO_MODUL[nama];
  const jadi = LAYAR_JADI[nama];
  $("layar-beranda").hidden = !!info;
  // Sembunyikan semua layar modul jadi, lalu tampilkan yang dipilih
  for (const [kunci, [idLayar]] of Object.entries(LAYAR_JADI)) $(idLayar).hidden = kunci !== nama;
  $("layar-modul").hidden = !info || !!jadi;
  if (jadi) {
    window.scrollTo({ top: 0 });
    return jadi[1](); // dikembalikan supaya pencarian global bisa menunggu layar selesai dimuat
  } else if (info) {
    $("modul-judul").textContent = info.judul;
    $("modul-sub").textContent = info.sub;
    $("modul-ket").textContent = info.ket;
    pasangSprite($("sprite-modul"), karakterAcak(), "sleep");
  }
  window.scrollTo({ top: 0 });
}

// Buka layar sesuai alamat (#surat, #beranda, ...)
function bukaDariAlamat() {
  // Buang bagian "?..." (misalnya #form?id=3 → "form")
  let nama = location.hash.replace("#", "").split("?")[0] || "beranda";
  // #form dengan ?id= adalah halaman isi form untuk massa
  if (nama === "form" && /[?&]id=\d+/.test(location.hash)) nama = "isi-form";
  bukaLayar(INFO_MODUL[nama] ? nama : "beranda");
}

function pasangMenu() {
  const tautan = [...document.querySelectorAll(".menu-rpg a")];
  // Bunyi saat kursor pindah & saat diklik
  tautan.forEach((a) => {
    a.addEventListener("mouseenter", () => Suara.pindah());
    a.addEventListener("click", () => Suara.klik());
  });
  // Panah atas/bawah (laptop) atau kiri/kanan (hotbar HP) menggerakkan kursor menu
  document.querySelector(".menu-rpg").addEventListener("keydown", (e) => {
    const i = tautan.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") j = (i + 1) % tautan.length;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") j = (i - 1 + tautan.length) % tautan.length;
    if (j !== null) { e.preventDefault(); tautan[j].focus(); Suara.pindah(); }
  });
  window.addEventListener("hashchange", bukaDariAlamat);
}


// ---------- 8. LAYAR PRESS START & DIALOG RPG ----------

function pasangLayarStart() {
  // Hanya sekali per sesi (sessionStorage hilang saat tab ditutup)
  // Peserta yang datang dari link/QR absen, link masukan, atau link isi data langsung ke formnya, tanpa layar PRESS START
  const langsung = ["#absen", "#masukan", "#isi-data"].includes(location.hash) || location.hash.startsWith("#form?id=");
  if (bacaLokal("steir26-start", null, "sessionStorage") || langsung) { paradeKarakter(); return; }
  const layar = $("layar-start");
  layar.hidden = false;

  function mulai() {
    simpanLokal("steir26-start", "ya", "sessionStorage");
    Suara.start();
    layar.classList.add("keluar");
    setTimeout(() => { layar.hidden = true; paradeKarakter(); }, KURANGI_GERAK ? 0 : 450);
    window.removeEventListener("keydown", mulai);
    layar.removeEventListener("click", mulai);
  }
  window.addEventListener("keydown", mulai);
  layar.addEventListener("click", mulai);
}

// Tampilkan dialog RPG. Kalau opsi.konfirmasi = true, muncul YA/TIDAK
// dan fungsi ini mengembalikan Promise berisi true (YA) / false (TIDAK).
// Contoh nanti: if (await dialogRPG({judul:"HAPUS?", teks:"...", konfirmasi:true})) { ... }
function dialogRPG({ judul, teks, konfirmasi = false, karakter = karakterAcak(), pose = "idle" }) {
  const dlg = $("dialog-rpg");
  $("dialog-judul").textContent = judul;
  $("dialog-teks").textContent = teks;
  $("dialog-tidak").hidden = !konfirmasi;
  $("dialog-ya").textContent = konfirmasi ? "YA" : "OK";
  pasangSprite($("sprite-dialog"), karakter, pose);
  dlg.showModal();
  return new Promise((selesai) => {
    $("dialog-ya").onclick = () => { Suara.klik(); dlg.close(); selesai(true); };
    $("dialog-tidak").onclick = () => { Suara.batal(); dlg.close(); selesai(false); };
    dlg.oncancel = () => selesai(false); // tombol Esc = TIDAK
  });
}


// ---------- 9. MULAI! ----------

async function mulaiWebsite() {
  await pasangAkun();   // cek apakah sudah login (akun.js)
  await muatData();     // ambil data (contoh / Supabase)
  pasangPitaKoneksi();  // pesan kalau internet putus / data gagal dimuat

  isiTanggal();
  isiJumlahQuest();
  perbaruiTombolSuara();
  terapkanMode();
  buatPartikel();
  buatBintang();

  tampilkanKartu();
  tampilkanQuest();
  tampilkanAgenda();
  tampilkanPengumuman();

  pasangMenu();
  pasangSurat();       // tombol-tombol modul Surat (js/surat.js)
  pasangAdmin();       // panel admin + log (js/admin.js)
  pasangAnggota();     // modul Anggota + form isi data (js/anggota.js)
  pasangAbsensi();     // modul Absensi + halaman absen peserta (js/absensi.js)
  pasangTugas();       // modul Tugas + Kalender (js/tugas.js)
  pasangNotulen();     // modul Notulen (js/notulen.js)
  pasangArsip();       // modul Arsip (js/arsip.js)
  pasangCari();        // pencarian global (js/cari.js)
  pasangNotifikasi();  // lonceng notifikasi (js/notifikasi.js)
  pasangProfil();      // dialog profil (js/profil.js)
  pasangKelola();      // EDIT MODE: kelola beranda (js/kelola.js)
  pasangForm();        // modul Form + halaman isi form (js/form.js)
  pasangMasukan();     // BETA: pita beta, form masukan, daftar masukan admin (js/masukan.js)
  bukaDariAlamat();

  // Tombol-tombol di bar status
  $("tombol-suara").addEventListener("click", () => { Suara.ubahBisu(); perbaruiTombolSuara(); });
  $("tombol-mode").addEventListener("click", gantiMode);

  // Kotak centang Quest Log (satu pendengar untuk semua tombol)
  $("daftar-quest").addEventListener("click", (e) => {
    const tombol = e.target.closest(".centang");
    if (tombol) ubahStatusQuest(Number(tombol.dataset.id));
  });

  if (MODE_PRATINJAU) $("label-pratinjau").hidden = false;
  setInterval(isiTanggal, 60000); // perbarui tanggal tiap menit

  pasangLayarStart();
}

mulaiWebsite();
