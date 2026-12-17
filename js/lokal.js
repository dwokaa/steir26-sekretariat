// ============================================================
// lokal.js — Penyimpanan kecil di browser (localStorage) yang AMAN
// ------------------------------------------------------------
// Di beberapa keadaan, localStorage bisa melempar error, misalnya:
// Safari dengan "Block All Cookies", mode privat lama, atau penyimpanan penuh.
// Kalau dipakai langsung, satu error itu bisa menghentikan seluruh website.
// Tiga fungsi di bawah membungkusnya dengan try/catch: kalau gagal,
// website tetap jalan, hanya pilihannya tidak diingat.
// ============================================================

// gudang: "localStorage" (diingat terus) atau "sessionStorage" (hilang saat tab ditutup)

// Baca nilai tersimpan. Kalau tidak ada / gagal, kembalikan "cadangan".
function bacaLokal(kunci, cadangan = null, gudang = "localStorage") {
  try {
    const nilai = window[gudang].getItem(kunci);
    return nilai === null ? cadangan : nilai;
  } catch {
    return cadangan;
  }
}

// Simpan nilai (teks). Kalau gagal, diam saja.
function simpanLokal(kunci, nilai, gudang = "localStorage") {
  try {
    window[gudang].setItem(kunci, nilai);
  } catch {
    /* penyimpanan browser tidak tersedia: abaikan */
  }
}

// Hapus satu nilai. Kalau gagal, diam saja.
function hapusLokal(kunci, gudang = "localStorage") {
  try {
    window[gudang].removeItem(kunci);
  } catch {
    /* abaikan */
  }
}

// Kode acak perangkat ini (untuk rem spam di server: form masukan & absen). Dibuat sekali, lalu diingat.
// Bukan identitas: tidak berisi nama, NIM, atau apa pun tentang pengguna.
function kodePerangkat() {
  let kode = bacaLokal("steir26-perangkat");
  if (!kode) {
    kode = (window.crypto?.randomUUID?.() || "p-" + Date.now() + "-" + Math.random().toString(36).slice(2));
    simpanLokal("steir26-perangkat", kode);
  }
  return kode;
}
