// ============================================================
// suara.js — Efek suara chiptune dari kode (Web Audio API)
// ------------------------------------------------------------
// Tidak ada file audio sama sekali: semua bunyi "disintesis" dari
// gelombang kotak (square), segitiga, dan derau (noise).
// Suara nyala secara default; pilihan bisu disimpan di localStorage.
// ============================================================

const Suara = {
  ctx: null, // "mesin" audio browser, dibuat saat pertama kali dipakai
  bisu: localStorage.getItem("steir26-bisu") === "ya",

  // Siapkan mesin audio (browser hanya mengizinkan setelah ada klik/tombol)
  siapkan() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === "suspended") this.ctx.resume();
  },

  // Bunyikan satu nada.
  // frek = tinggi nada (Hz), durasi = detik, mulai = jeda sebelum bunyi (detik)
  nada(frek, durasi, tipe = "square", mulai = 0, volume = 0.06) {
    if (this.bisu) return;
    this.siapkan();
    const t = this.ctx.currentTime + mulai;
    const osc = this.ctx.createOscillator(); // pembangkit gelombang
    const gain = this.ctx.createGain();      // pengatur volume
    osc.type = tipe;
    osc.frequency.setValueAtTime(frek, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + durasi); // bunyi meredup
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + durasi);
  },

  // Bunyi derau pendek (untuk petir)
  derau(durasi = 0.35, volume = 0.12) {
    if (this.bisu) return;
    this.siapkan();
    const panjang = Math.floor(this.ctx.sampleRate * durasi);
    const buffer = this.ctx.createBuffer(1, panjang, this.ctx.sampleRate);
    const isi = buffer.getChannelData(0);
    for (let i = 0; i < panjang; i++) isi[i] = (Math.random() * 2 - 1) * (1 - i / panjang); // acak, makin pelan
    const sumber = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    sumber.buffer = buffer;
    sumber.connect(gain).connect(this.ctx.destination);
    sumber.start();
  },

  // ---- Kumpulan efek yang dipakai website ----
  klik()   { this.nada(660, 0.06); },                        // tombol ditekan
  pindah() { this.nada(440, 0.04, "square", 0, 0.04); },     // kursor menu bergerak
  ketik()  { this.nada(880 + Math.random() * 120, 0.025, "square", 0, 0.025); }, // dialog huruf demi huruf
  start()  { [523, 659, 784, 1047].forEach((f, i) => this.nada(f, 0.12, "square", i * 0.08)); },
  selesai(){ [523, 659, 784, 1047, 1319].forEach((f, i) => this.nada(f, 0.16, "square", i * 0.09)); this.nada(1568, 0.4, "triangle", 0.45); },
  batal()  { this.nada(330, 0.08); this.nada(220, 0.12, "square", 0.08); },
  petir()  { this.derau(0.4, 0.1); this.nada(110, 0.3, "sawtooth", 0, 0.05); },

  // Nyalakan/matikan suara, lalu ingat pilihannya
  ubahBisu() {
    this.bisu = !this.bisu;
    localStorage.setItem("steir26-bisu", this.bisu ? "ya" : "tidak");
    if (!this.bisu) this.klik();
  },
};
