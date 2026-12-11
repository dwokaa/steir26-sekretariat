// ============================================================
// karakter.js — Menampilkan & menganimasikan 5 karakter gajah
// ------------------------------------------------------------
// Tiap karakter punya sprite sheet: 15 frame berjajar ke samping.
//   Malam: frame 48x48 px  -> <nama>-spritesheet.png
//   Siang: frame 54x54 px  -> <nama>-spritesheet-day.png (ada garis tepi)
// Urutan frame & kecepatan disalin dari *-spritesheet.json.
// ============================================================

const KARAKTER = ["ganesha", "ep", "et", "el", "eb"];

// Animasi: nomor frame yang diputar + lama tiap frame (milidetik)
const ANIMASI = {
  idle:  { frames: [0, 1, 0, 1, 0, 2], ms: 330 },
  happy: { frames: [3, 4], ms: 250 },
  panic: { frames: [5, 6], ms: 125 },
  sleep: { frames: [7, 8], ms: 650 },
  wave:  { frames: [9, 10], ms: 330 },
  walk:  { frames: [11, 12, 13, 14], ms: 165 },
};

// true kalau pengguna meminta "kurangi gerakan" di pengaturan perangkat
const KURANGI_GERAK = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Pilih satu karakter secara acak
function karakterAcak() {
  return KARAKTER[Math.floor(Math.random() * KARAKTER.length)];
}

// Pasang karakter + pose ke sebuah elemen <div class="sprite">.
// Skala (2x, 3x) dibaca dari variabel CSS --skala milik elemen itu.
function pasangSprite(el, nama, pose) {
  clearInterval(el._timer); // hentikan animasi lama kalau ada

  const siang = document.documentElement.dataset.mode === "siang";
  const ukuran = siang ? 54 : 48;
  const skala = parseInt(getComputedStyle(el).getPropertyValue("--skala")) || 2;
  const sisi = ukuran * skala; // ukuran tampil satu frame (px)

  el.dataset.nama = nama; // diingat supaya bisa digambar ulang saat ganti mode
  el.dataset.pose = pose;
  el.style.width = sisi + "px";
  el.style.height = sisi + "px";
  el.style.backgroundImage = `url(assets/characters/${nama}/${nama}-spritesheet${siang ? "-day" : ""}.png)`;
  el.style.backgroundSize = `${sisi * 15}px ${sisi}px`;

  const anim = ANIMASI[pose];
  let i = 0;
  function gambarFrame() {
    el.style.backgroundPosition = `-${anim.frames[i] * sisi}px 0`; // geser ke frame ke-i
    i = (i + 1) % anim.frames.length;
  }
  gambarFrame();
  if (!KURANGI_GERAK) el._timer = setInterval(gambarFrame, anim.ms);
}

// Gambar ulang semua sprite (dipakai saat mode Siang/Malam berganti)
function gambarUlangSemuaSprite() {
  document.querySelectorAll(".sprite[data-nama]").forEach((el) => {
    pasangSprite(el, el.dataset.nama, el.dataset.pose);
  });
}
