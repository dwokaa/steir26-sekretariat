// ============================================================
// tentang.js — halaman publik "Tentang STEI-R 26" (#tentang)
// ------------------------------------------------------------
// Isinya teks tetap di index.html. Di sini hanya:
// menghidupkan sprite 4 gajah jurusan (pose melambai).
// ============================================================

function bukaTentang() {
  document.querySelectorAll("#layar-tentang [data-karakter]").forEach((el) => {
    pasangSprite(el, el.dataset.karakter, "wave");
  });
}
