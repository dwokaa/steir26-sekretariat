// ============================================================
// masukan.js — Fitur BETA: pita beta, form masukan & testimoni,
//              dan daftar masukan untuk admin
// ------------------------------------------------------------
// Isi file ini, berurutan:
//   1. Pita beta (bisa ditutup, diingat browser)
//   2. Form masukan (#masukan): siapa saja, tanpa login
//   3. Daftar masukan di menu Admin (lihat, saring, unduh, hapus)
//   4. Pasang tombol
//
// Database: supabase/migrasi-testimoni.sql
//   - Guest mengirim lewat fungsi kirim_masukan() (bukan insert langsung).
//   - Hanya admin yang bisa membaca tabel "masukan".
// Kalau migrasinya BELUM dipasang, form tetap tampil, tapi saat KIRIM
// muncul pesan "menunggu pemasangan database" dan isian tidak hilang.
// ============================================================

// Batas yang sama dengan di database (supabase/migrasi-testimoni.sql)
const BATAS_TEKS_MASUKAN = 1000;  // huruf per kolom cerita
const BATAS_KIRIM = 5;            // kiriman ...
const JENDELA_KIRIM_MS = 10 * 60 * 1000; // ... per 10 menit per perangkat

// Data masukan untuk admin
let daftarMasukan = [];


// ---------- 1. PITA BETA ----------

function pasangPitaBeta() {
  // Pita sudah disembunyikan skrip kecil di index.html kalau pernah ditutup (supaya halaman tidak meloncet).
  // Di sini hanya tombol tutupnya.
  $("pita-beta-tutup").addEventListener("click", () => {
    $("pita-beta").hidden = true;
    simpanLokal("steir26-pita-beta", "tutup");
    Suara.klik();
  });
}


// ---------- 2. FORM MASUKAN ----------

// Kode acak perangkat ini (untuk rem spam di server). Dibuat sekali, lalu diingat.
// Bukan identitas: tidak berisi nama, NIM, atau apa pun tentang pengguna.
function kodePerangkat() {
  let kode = bacaLokal("steir26-perangkat");
  if (!kode) {
    kode = (window.crypto?.randomUUID?.() || "p-" + Date.now() + "-" + Math.random().toString(36).slice(2));
    simpanLokal("steir26-perangkat", kode);
  }
  return kode;
}

// Waktu-waktu kiriman dari perangkat ini dalam 10 menit terakhir (disimpan di browser)
function riwayatKirim() {
  let daftar = [];
  try { daftar = JSON.parse(bacaLokal("steir26-masukan-waktu", "[]")); } catch { daftar = []; }
  if (!Array.isArray(daftar)) daftar = [];
  return daftar.filter((t) => Date.now() - t < JENDELA_KIRIM_MS);
}

// Dipanggil saat menu #masukan dibuka
function bukaMasukan() {
  pasangSprite($("sprite-masukan"), karakterAcak(), "wave");
  $("form-masukan").hidden = false;
  $("masukan-terima-kasih").hidden = true;
}

// Tandai bintang yang menyala: semua bintang sampai nilai yang dipilih
function warnaiRating() {
  const pilih = Number(document.querySelector('input[name="masukan-rating"]:checked')?.value || 0);
  document.querySelectorAll("#pilih-rating label").forEach((label, i) => {
    label.classList.toggle("nyala", i < pilih);
  });
}

// Penghitung huruf di samping judul kolom cerita
function perbaruiHitungan() {
  $("hitung-suka").textContent = `${$("masukan-suka").value.length}/${BATAS_TEKS_MASUKAN}`;
  $("hitung-perbaiki").textContent = `${$("masukan-perbaiki").value.length}/${BATAS_TEKS_MASUKAN}`;
}

// Ubah pesan error dari server jadi kalimat ramah
function pesanGagalMasukan(error) {
  const m = String(error?.message || "");
  // Fungsi kirim_masukan belum ada = migrasi-testimoni.sql belum dipasang
  if (error?.code === "PGRST202" || /could not find the function/i.test(m))
    return "Fitur masukan sedang menunggu pemasangan database. Isianmu tidak hilang. Coba lagi nanti, ya!";
  if (m.includes("MASUKAN_SERING")) return "Terlalu banyak kiriman. Tunggu sekitar 10 menit, lalu coba lagi.";
  if (m.includes("MASUKAN_PANJANG")) return `Teks terlalu panjang (maksimal ${BATAS_TEKS_MASUKAN} huruf per kolom).`;
  if (m.includes("MASUKAN_KOSONG")) return "Isi minimal salah satu: yang kamu sukai atau yang perlu diperbaiki.";
  if (m.includes("MASUKAN_RATING")) return "Pilih rating 1 sampai 5 dulu.";
  return pesanGagal(error); // pesan umum dari app.js (internet putus, dll.)
}

async function kirimMasukan(e) {
  e.preventDefault();
  const pesan = $("pesan-masukan");
  pesan.textContent = "";

  // Ambil isian (spasi di awal/akhir dibuang)
  const isian = {
    p_nama: $("masukan-nama").value.trim(),
    p_angkatan: $("masukan-angkatan").value.trim(),
    p_peran: document.querySelector('input[name="masukan-peran"]:checked')?.value || "massa",
    p_rating: Number(document.querySelector('input[name="masukan-rating"]:checked')?.value || 0),
    p_suka: $("masukan-suka").value.trim(),
    p_perbaiki: $("masukan-perbaiki").value.trim(),
    p_boleh_dikutip: $("masukan-kutip").checked,
    p_perangkat: kodePerangkat(),
  };

  // Pemeriksaan di browser (server memeriksa lagi)
  let salah = "";
  if (!isian.p_rating) salah = "Pilih rating 1 sampai 5 dulu.";
  else if (!isian.p_suka && !isian.p_perbaiki) salah = "Isi minimal salah satu: yang kamu sukai atau yang perlu diperbaiki.";
  else if (isian.p_suka.length > BATAS_TEKS_MASUKAN || isian.p_perbaiki.length > BATAS_TEKS_MASUKAN)
    salah = `Teks terlalu panjang (maksimal ${BATAS_TEKS_MASUKAN} huruf per kolom).`;
  else if (riwayatKirim().length >= BATAS_KIRIM) salah = "Terlalu banyak kiriman. Tunggu sekitar 10 menit, lalu coba lagi.";
  if (salah) { pesan.textContent = salah; Suara.batal(); return; }

  // Jebakan robot terisi: pura-pura berhasil, tapi tidak dikirim
  if ($("masukan-jebakan").value) { tampilkanTerimaKasih(); return; }

  const tombol = $("masukan-kirim");
  tombol.disabled = true;
  tombol.textContent = "MENGIRIM...";
  let error = null;
  if (MODE_PRATINJAU) {
    // Pratinjau: simpan di memori saja (hilang saat halaman dimuat ulang)
    DATA_CONTOH.masukan.unshift({
      id: Date.now(), dibuat: new Date().toISOString(), nama: isian.p_nama || null, angkatan: isian.p_angkatan || null,
      peran: isian.p_peran, rating: isian.p_rating, suka: isian.p_suka || null, perbaiki: isian.p_perbaiki || null,
      boleh_dikutip: isian.p_boleh_dikutip,
    });
  } else {
    ({ error } = await sb.rpc("kirim_masukan", isian));
  }
  tombol.disabled = false;
  tombol.textContent = "KIRIM MASUKAN";

  if (error) {
    console.error("Masukan:", error.message);
    pesan.textContent = pesanGagalMasukan(error);
    Suara.batal();
    return;
  }

  // Catat waktu kiriman di browser (rem spam sisi browser)
  simpanLokal("steir26-masukan-waktu", JSON.stringify([...riwayatKirim(), Date.now()]));
  $("form-masukan").reset();
  warnaiRating();
  perbaruiHitungan();
  tampilkanTerimaKasih();
}

function tampilkanTerimaKasih() {
  $("form-masukan").hidden = true;
  $("masukan-terima-kasih").hidden = false;
  pasangSprite($("sprite-terima-kasih"), karakterAcak(), "happy");
  tampilkanQuestComplete(); // efek "QUEST COMPLETE!" dari app.js
  $("masukan-terima-kasih").scrollIntoView({ block: "center" });
}


// ---------- 3. DAFTAR MASUKAN (ADMIN) ----------

// Dipanggil dari bukaAdmin() di admin.js (hanya untuk admin)
async function muatMasukanAdmin() {
  $("admin-masukan").hidden = false;
  if (MODE_PRATINJAU) {
    daftarMasukan = DATA_CONTOH.masukan;
  } else {
    const { data, error } = await sb.from("masukan").select("*").order("dibuat", { ascending: false });
    if (error) {
      console.error("Masukan:", error.message);
      daftarMasukan = [];
      // Tabel belum ada = migrasi belum dipasang
      const belumAda = error.code === "42P01" || error.code === "PGRST205" || /does not exist|could not find the table/i.test(error.message);
      $("ringkasan-masukan").textContent = belumAda
        ? "Menunggu pemasangan database (supabase/migrasi-testimoni.sql)."
        : pesanGagal(error);
      $("daftar-masukan").innerHTML = "";
      return;
    }
    daftarMasukan = data;
  }
  tampilkanMasukanAdmin();
}

// Masukan yang lolos saringan
function masukanTersaring() {
  const saring = $("saring-masukan").value;
  return daftarMasukan.filter((m) =>
    !saring || (saring === "kutip" && m.boleh_dikutip) || (saring === "rendah" && m.rating <= 3));
}

function tampilkanMasukanAdmin() {
  // Ringkasan: jumlah, rata-rata rating, yang boleh dikutip
  const n = daftarMasukan.length;
  const rata = n ? (daftarMasukan.reduce((jml, m) => jml + m.rating, 0) / n).toFixed(1).replace(".", ",") : "–";
  const kutip = daftarMasukan.filter((m) => m.boleh_dikutip).length;
  $("ringkasan-masukan").innerHTML = `<b>${n}</b> masukan · rata-rata <b>${rata}</b> ★ · <b>${kutip}</b> boleh dikutip`;

  const daftar = masukanTersaring();
  if (daftar.length === 0) {
    $("daftar-masukan").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-masukan"></div><p>Belum ada masukan.</p></div>`;
    pasangSprite($("sprite-kosong-masukan"), karakterAcak(), "sleep");
    return;
  }
  $("daftar-masukan").innerHTML = `
    <table class="tabel-surat tabel-masukan">
      <thead><tr><th>Waktu</th><th>Dari</th><th>Rating</th><th>Disukai</th><th>Perlu diperbaiki</th><th>Kutip?</th><th>Aksi</th></tr></thead>
      <tbody>
        ${daftar.map((m) => `
          <tr data-id="${m.id}">
            <td data-label="Waktu">${waktuMasukan(m.dibuat)}</td>
            <td data-label="Dari">${aman(m.nama || "Anonim")}${m.angkatan ? " · " + aman(m.angkatan) : ""}<br><span class="meta-quest">${aman(m.peran)}</span></td>
            <td data-label="Rating"><span class="bintang-masukan" aria-label="${m.rating} dari 5">${"★".repeat(m.rating)}<span class="bintang-redup">${"★".repeat(5 - m.rating)}</span></span></td>
            <td data-label="Disukai">${aman(m.suka || "—")}</td>
            <td data-label="Perlu diperbaiki">${aman(m.perbaiki || "—")}</td>
            <td data-label="Kutip?">${m.boleh_dikutip ? '<span class="lencana lencana-hijau">BOLEH</span>' : '<span class="lencana lencana-redup">TIDAK</span>'}</td>
            <td data-label="Aksi"><button class="tombol tombol-kecil tombol-merah" type="button" data-aksi="hapus-masukan">HAPUS</button></td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}

// "17 Des, 14.05" (WIB)
function waktuMasukan(iso) {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
}

// Unduh masukan (sesuai saringan) sebagai Excel/CSV. unduhTabel() ada di anggota.js.
async function unduhMasukan(jenis) {
  const baris = masukanTersaring().map((m) => ({
    "Waktu (WIB)": waktuMasukan(m.dibuat),
    "Nama": m.nama || "Anonim",
    "Angkatan": m.angkatan || "",
    "Peran": m.peran,
    "Rating": m.rating,
    "Yang disukai": m.suka || "",
    "Perlu diperbaiki": m.perbaiki || "",
    "Boleh dikutip": m.boleh_dikutip ? "Ya" : "Tidak",
  }));
  if (!baris.length) { kabar("BELUM ADA MASUKAN"); return; }
  try {
    await unduhTabel(`masukan-beta-${tanggalHariIniWIB()}`, baris, jenis);
  } catch (err) {
    dialogRPG({ judul: "GAGAL MENGUNDUH", teks: pesanGagal(err), pose: "panic" });
  }
}

// Hapus satu masukan (misalnya spam), dengan konfirmasi
async function hapusMasukan(id) {
  const ya = await dialogRPG({ judul: "HAPUS MASUKAN?", teks: "Masukan ini akan dihapus permanen.", konfirmasi: true, pose: "panic" });
  if (!ya) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("masukan").delete().eq("id", id);
    if (error) { Suara.batal(); dialogRPG({ judul: "GAGAL MENGHAPUS", teks: pesanGagal(error), pose: "panic" }); return; }
  }
  daftarMasukan = daftarMasukan.filter((m) => m.id !== id);
  if (MODE_PRATINJAU) DATA_CONTOH.masukan = daftarMasukan;
  kabar("DIHAPUS");
  tampilkanMasukanAdmin();
}


// ---------- 4. PASANG TOMBOL ----------
// Dipanggil sekali dari mulaiWebsite() di app.js

function pasangMasukan() {
  pasangPitaBeta();
  $("form-masukan").addEventListener("submit", kirimMasukan);
  $("pilih-rating").addEventListener("change", warnaiRating);
  $("masukan-suka").addEventListener("input", perbaruiHitungan);
  $("masukan-perbaiki").addEventListener("input", perbaruiHitungan);
  $("masukan-lagi").addEventListener("click", bukaMasukan);

  // Admin
  $("saring-masukan").addEventListener("change", tampilkanMasukanAdmin);
  $("masukan-excel").addEventListener("click", () => unduhMasukan("xlsx"));
  $("masukan-csv").addEventListener("click", () => unduhMasukan("csv"));
  $("daftar-masukan").addEventListener("click", (e) => {
    const tombol = e.target.closest('button[data-aksi="hapus-masukan"]');
    if (tombol) hapusMasukan(Number(tombol.closest("tr").dataset.id));
  });
}
