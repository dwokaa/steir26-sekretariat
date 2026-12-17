/* ============================================================
   form.js — Modul FORM (pembuat form ala Google Form)
   ------------------------------------------------------------
   Isi file ini, berurutan:
     1. Data & pembantu
     2. Template (4 bawaan)
     3. Daftar form (pengurus)
     4. Editor form (pertanyaan, bagian, lompat bagian, pengaturan)
     5. Hasil: JAWABAN, REKAP, BELUM MENGISI, unduh
     6. Halaman isi #form?id=N (massa, tanpa login)
     7. Mode pratinjau (tiruan fungsi database, pakai data contoh)
     8. Pasang semua tombol
   Database: supabase/migrasi-form.sql. Sumber keputusan: BRIEF-FORM.md.
   Kalau migrasinya BELUM dipasang, layar menampilkan "menunggu pemasangan database".
   ============================================================ */


// ---------- 1. DATA & PEMBANTU ----------

// Semua tipe pertanyaan (sama dengan daftar di migrasi-form.sql)
const TIPE_PERTANYAAN = [
  { tipe: "singkat",       label: "Jawaban singkat" },
  { tipe: "paragraf",      label: "Paragraf" },
  { tipe: "pilihan_ganda", label: "Pilihan ganda" },
  { tipe: "kotak_centang", label: "Kotak centang" },
  { tipe: "dropdown",      label: "Dropdown" },
  { tipe: "tanggal",       label: "Tanggal" },
  { tipe: "jam",           label: "Jam" },
  { tipe: "skala",         label: "Skala 1–5" },
  { tipe: "angka",         label: "Angka" },
  { tipe: "unggah",        label: "Unggah file" },
];
const TIPE_BERPILIHAN = ["pilihan_ganda", "kotak_centang", "dropdown"];
const TIPE_FILE_FORM = ["application/pdf", "image/jpeg", "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const MAKS_FILE_FORM = 10 * 1024 * 1024; // 10 MB per file
const MAKS_HEADER = 3 * 1024 * 1024;     // poster header: 3 MB

const dataForm = {
  siap: true,        // false = migrasi-form.sql belum dipasang
  daftar: [],        // semua form
  jumlah: {},        // { form_id: jumlah jawaban }
  edit: null,        // form yang sedang diedit: { form, bagian, pertanyaan }
  hasil: null,       // hasil yang sedang dibuka: { form, pertanyaan, jawaban, unggahan }
  tabHasil: "jawaban",
  anggota: null,     // daftar anggota (untuk BELUM MENGISI)
};

// Kunci acak pendek untuk bagian/pertanyaan, misalnya "q_k3x9a1"
function kunciAcak(awal) {
  return awal + "_" + Math.random().toString(36).slice(2, 8);
}

// Link isi form, misalnya https://steir26-sekretariat.vercel.app/#form?id=3
function linkForm(id) {
  return location.origin + location.pathname + "#form?id=" + id;
}

// Ambil id form dari alamat (#form?id=3)
function idFormDariAlamat() {
  const cocok = location.hash.match(/[?&]id=(\d+)/);
  return cocok ? Number(cocok[1]) : null;
}

// Status form (aturan sama dengan status_form di database)
function statusForm(f, jumlah) {
  const sekarang = Date.now();
  if (f.ditutup) return "tutup";
  if (f.buka_mulai && sekarang < new Date(f.buka_mulai)) return "belum";
  if (f.buka_sampai && sekarang > new Date(f.buka_sampai)) return "tutup";
  if (f.kuota && jumlah >= f.kuota) return "penuh";
  return "buka";
}
const LABEL_STATUS = { buka: "BUKA", belum: "BELUM BUKA", tutup: "DITUTUP", penuh: "KUOTA PENUH" };

// Waktu ISO → tulisan Indonesia "17 Des 2026, 19.30"
function waktuTeks(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
}

// ISO → nilai untuk <input type="datetime-local"> (jam WIB), dan sebaliknya
function keIsianWaktu(iso) {
  if (!iso) return "";
  const wib = new Date(new Date(iso).getTime() + 7 * 3600000);
  return wib.toISOString().slice(0, 16);
}
function dariIsianWaktu(nilai) {
  return nilai ? new Date(nilai + ":00+07:00").toISOString() : null;
}

// Ubah pesan error dari server jadi kalimat ramah
function pesanGagalForm(error) {
  const m = String(error?.message || "");
  if (belumTerpasang(error))
    return "Modul Form sedang menunggu pemasangan database. Coba lagi nanti, ya!";
  if (error?.code === "P0001") return m; // pesan dari migrasi-form.sql sudah berbahasa Indonesia
  if (/mime type|not supported/i.test(m)) return "Tipe file tidak diizinkan. Pakai PDF, JPG, PNG, atau DOCX.";
  if (/exceeded the maximum|too large/i.test(m)) return "File terlalu besar (maksimal 10 MB).";
  return pesanGagal(error);
}

// true kalau error berarti tabel/fungsi form belum ada (migrasi belum dipasang)
function belumTerpasang(error) {
  const m = String(error?.message || "");
  return ["PGRST202", "PGRST205", "42P01", "42883"].includes(error?.code) ||
    /could not find the (function|table)|does not exist/i.test(m);
}

async function salinTeks(teks, kabarnya = "DISALIN!") {
  try { await navigator.clipboard.writeText(teks); kabar(kabarnya); Suara.klik(); }
  catch { await dialogRPG({ judul: "SALIN MANUAL", teks }); }
}


// ---------- 2. TEMPLATE (4 BAWAAN) ----------
// Setiap template: judul, deskripsi, daftar bagian, daftar pertanyaan (kunci dibuat saat dipakai)

const TEMPLATE_FORM = {
  panitia: {
    nama: "Pendaftaran Panitia",
    form: { judul: "Pendaftaran Panitia", deskripsi: "Daftar jadi panitia acara angkatan. Isi sekali, bisa diedit selama form masih buka.", mode: "sekali", data_anggota: "kontak" },
    bagian: [{ judul: "Pilihan divisi" }, { judul: "Motivasi" }],
    pertanyaan: [
      { b: 0, tipe: "pilihan_ganda", judul: "Divisi pilihan pertama", wajib: true, pilihan: ["Acara", "Humas", "Logistik", "Dokumentasi", "Konsumsi"] },
      { b: 0, tipe: "dropdown", judul: "Divisi pilihan kedua", pilihan: ["Acara", "Humas", "Logistik", "Dokumentasi", "Konsumsi"] },
      { b: 0, tipe: "skala", judul: "Seberapa siap kamu meluangkan waktu? (1 = sedikit, 5 = banyak)", wajib: true },
      { b: 1, tipe: "paragraf", judul: "Kenapa kamu ingin jadi panitia?", wajib: true },
      { b: 1, tipe: "unggah", judul: "CV / portofolio (opsional, PDF)" },
    ],
  },
  survei: {
    nama: "Survei Kepuasan Acara",
    form: { judul: "Survei Kepuasan Acara", deskripsi: "Bantu kami membuat acara berikutnya lebih seru.", mode: "sekali", data_anggota: "dasar" },
    bagian: [{ judul: "Penilaian" }],
    pertanyaan: [
      { b: 0, tipe: "skala", judul: "Secara keseluruhan, seberapa puas kamu?", wajib: true },
      { b: 0, tipe: "kotak_centang", judul: "Bagian yang paling kamu suka", pilihan: ["Materi", "Games", "Konsumsi", "Doorprize", "Teman baru"] },
      { b: 0, tipe: "paragraf", judul: "Kritik dan saran" },
    ],
  },
  baju: {
    nama: "Pendataan Ukuran Baju",
    form: { judul: "Pendataan Ukuran Baju Angkatan", deskripsi: "Pilih ukuran baju angkatan. Cek tabel ukuran sebelum memilih.", mode: "sekali", data_anggota: "dasar" },
    bagian: [{ judul: "Ukuran" }],
    pertanyaan: [
      { b: 0, tipe: "pilihan_ganda", judul: "Ukuran baju", wajib: true, pilihan: ["S", "M", "L", "XL", "XXL"] },
      { b: 0, tipe: "pilihan_ganda", judul: "Jenis lengan", wajib: true, pilihan: ["Pendek", "Panjang"] },
      { b: 0, tipe: "angka", judul: "Jumlah baju yang dipesan", wajib: true, pengaturan: { min: 1, max: 5 } },
    ],
  },
  hadir: {
    nama: "Konfirmasi Kehadiran",
    form: { judul: "Konfirmasi Kehadiran", deskripsi: "Konfirmasi apakah kamu bisa hadir.", mode: "sekali", data_anggota: "dasar" },
    bagian: [{ judul: "Kehadiran" }, { judul: "Alasan tidak hadir" }],
    pertanyaan: [
      // "Tidak" langsung lompat ke bagian 2 (alasan); "Hadir" langsung kirim
      { b: 0, tipe: "pilihan_ganda", judul: "Apakah kamu akan hadir?", wajib: true, pilihan: ["Hadir", "Tidak hadir"], lompatKe: { "Hadir": "kirim", "Tidak hadir": 1 } },
      { b: 1, tipe: "paragraf", judul: "Alasan tidak hadir", wajib: true },
    ],
  },
};

// Bangun isi editor dari template (atau form kosong kalau kunci tidak ada)
function dariTemplate(kunciTemplate) {
  const t = TEMPLATE_FORM[kunciTemplate];
  const dasar = { id: null, judul: "", deskripsi: "", header_path: null, buka_mulai: null, buka_sampai: null, kuota: null,
    ditutup: false, mode: "sekali", data_anggota: "dasar", pesan_terima_kasih: "Terima kasih! Jawabanmu sudah tersimpan." };
  if (!t) {
    const b = kunciAcak("b");
    return { form: dasar, bagian: [{ kunci: b, judul: "", deskripsi: "", lanjut: null }],
      pertanyaan: [{ kunci: kunciAcak("q"), bagian_kunci: b, tipe: "singkat", judul: "", keterangan: "", wajib: false, pilihan: [], lompat: {}, pengaturan: {} }] };
  }
  const bagian = t.bagian.map((b) => ({ kunci: kunciAcak("b"), judul: b.judul, deskripsi: "", lanjut: null }));
  const pertanyaan = t.pertanyaan.map((q) => {
    const lompat = {};
    for (const [pilihan, ke] of Object.entries(q.lompatKe || {})) lompat[pilihan] = ke === "kirim" ? "kirim" : bagian[ke].kunci;
    return { kunci: kunciAcak("q"), bagian_kunci: bagian[q.b].kunci, tipe: q.tipe, judul: q.judul, keterangan: "",
      wajib: !!q.wajib, pilihan: q.pilihan || [], lompat, pengaturan: q.pengaturan || {} };
  });
  return { form: { ...dasar, ...t.form }, bagian, pertanyaan };
}


// ---------- 3. DAFTAR FORM (pengurus) ----------

async function muatDaftarForm() {
  if (MODE_PRATINJAU) {
    dataForm.daftar = DATA_CONTOH.form;
    dataForm.jumlah = {};
    for (const j of DATA_CONTOH.form_jawaban) dataForm.jumlah[j.form_id] = (dataForm.jumlah[j.form_id] || 0) + 1;
    return;
  }
  const { data, error } = await sb.from("form").select("*").order("dibuat", { ascending: false });
  dataForm.siap = !error || !belumTerpasang(error);
  dataForm.daftar = data || [];
  if (error) { console.error("Form:", error.message); return; }
  // Hitung jawaban per form. Pakai count (tanpa mengambil barisnya), karena Supabase
  // hanya mengirim maksimal 1000 baris per permintaan.
  dataForm.jumlah = {};
  await Promise.all(dataForm.daftar.map(async (f) => {
    const { count } = await sb.from("form_jawaban").select("id", { count: "exact", head: true }).eq("form_id", f.id);
    dataForm.jumlah[f.id] = count || 0;
  }));
}

// Menu FORM (tanpa ?id=): daftar form untuk pengurus
async function bukaForm() {
  const boleh = bolehMengubah();
  $("form-terkunci").hidden = boleh;
  $("form-pengurus").hidden = !boleh;
  if (!boleh) { pasangSprite($("sprite-form-kunci"), karakterAcak(), "sleep"); return; }
  await muatDaftarForm();
  $("form-belum-siap").hidden = dataForm.siap;
  if (!dataForm.siap) pasangSprite($("sprite-form-siap"), karakterAcak(), "sleep");
  tampilkanBagianForm("daftar");
  tampilkanDaftarForm();
}

// Tampilkan salah satu: "daftar", "editor", atau "hasil"
function tampilkanBagianForm(nama) {
  $("form-daftar-wadah").hidden = nama !== "daftar" || !dataForm.siap;
  $("form-editor").hidden = nama !== "editor";
  $("form-hasil").hidden = nama !== "hasil";
  window.scrollTo({ top: 0 });
}

function tampilkanDaftarForm() {
  if (!dataForm.daftar.length) {
    $("daftar-form").innerHTML = `<div class="panel kosong"><div class="sprite" id="sprite-kosong-form"></div><p>Belum ada form. Klik + FORM BARU atau pilih template.</p></div>`;
    pasangSprite($("sprite-kosong-form"), karakterAcak(), "sleep");
    return;
  }
  $("daftar-form").innerHTML = dataForm.daftar.map((f) => {
    const jumlah = dataForm.jumlah[f.id] || 0;
    const status = statusForm(f, jumlah);
    return `
      <article class="panel kartu-form" data-id="${f.id}">
        <div class="kepala-kartu-form">
          <h3>${aman(f.judul)}</h3>
          <span class="lencana status-form-${status}">${LABEL_STATUS[status]}</span>
        </div>
        <p class="teks-kecil">${jumlah}${f.kuota ? " / " + f.kuota : ""} jawaban · ${f.mode === "sekali" ? "sekali (bisa diedit)" : "berkali-kali"}${f.buka_sampai ? " · tutup " + aman(waktuTeks(f.buka_sampai)) : ""}</p>
        <div class="aksi-surat">
          <button type="button" class="tombol tombol-kecil tombol-hijau" data-aksi="hasil">HASIL</button>
          <button type="button" class="tombol tombol-kecil tombol-biru" data-aksi="edit">EDIT</button>
          <button type="button" class="tombol tombol-kecil tombol-kuning" data-aksi="link">SALIN LINK</button>
          <button type="button" class="tombol tombol-kecil" data-aksi="wa">SALIN PESAN WA</button>
          <button type="button" class="tombol tombol-kecil" data-aksi="tutup">${f.ditutup ? "BUKA LAGI" : "TUTUP"}</button>
        </div>
      </article>`;
  }).join("");
}

// Teks siap tempel ke grup WA/LINE
function pesanWA(f) {
  let teks = `📋 *${f.judul}*\n`;
  if (f.deskripsi) teks += f.deskripsi + "\n";
  if (f.buka_sampai) teks += `⏰ Ditutup: ${waktuTeks(f.buka_sampai)} WIB\n`;
  if (f.kuota) teks += `👥 Kuota: ${f.kuota} orang\n`;
  teks += `\nIsi di sini (cukup ketik NIM, tanpa login):\n${linkForm(f.id)}`;
  return teks;
}

async function aksiKartuForm(e) {
  const tombol = e.target.closest("button[data-aksi]");
  if (!tombol) return;
  const id = Number(tombol.closest(".kartu-form").dataset.id);
  const f = dataForm.daftar.find((x) => x.id === id);
  const aksi = tombol.dataset.aksi;
  if (aksi === "hasil") bukaHasilForm(id);
  if (aksi === "edit") bukaEditorForm(id);
  if (aksi === "link") salinTeks(linkForm(id), "LINK DISALIN!");
  if (aksi === "wa") salinTeks(pesanWA(f), "PESAN DISALIN!");
  if (aksi === "tutup") aturTutupForm(f);
}

// TUTUP manual / BUKA LAGI
async function aturTutupForm(f) {
  const tutup = !f.ditutup;
  if (tutup && !(await dialogRPG({ judul: "TUTUP FORM?", teks: `"${f.judul}" tidak bisa diisi lagi sampai dibuka kembali.`, konfirmasi: true, pose: "panic" }))) return;
  if (MODE_PRATINJAU) f.ditutup = tutup;
  else {
    const { error } = await sb.from("form").update({ ditutup: tutup }).eq("id", f.id);
    if (error) { dialogRPG({ judul: "GAGAL", teks: pesanGagalForm(error), pose: "panic" }); return; }
    f.ditutup = tutup;
  }
  kabar(tutup ? "FORM DITUTUP" : "FORM DIBUKA");
  tampilkanDaftarForm();
}


// ---------- 4. EDITOR FORM ----------

async function bukaEditorForm(id, kunciTemplate) {
  if (id) {
    let bagian, pertanyaan;
    if (MODE_PRATINJAU) {
      bagian = DATA_CONTOH.form_bagian.filter((b) => b.form_id === id);
      pertanyaan = DATA_CONTOH.form_pertanyaan.filter((q) => q.form_id === id);
    } else {
      const [b, q] = await Promise.all([
        sb.from("form_bagian").select("*").eq("form_id", id).order("urut"),
        sb.from("form_pertanyaan").select("*").eq("form_id", id).order("urut"),
      ]);
      if (b.error || q.error) { dialogRPG({ judul: "GAGAL", teks: pesanGagalForm(b.error || q.error), pose: "panic" }); return; }
      bagian = b.data; pertanyaan = q.data;
    }
    dataForm.edit = { form: structuredClone(dataForm.daftar.find((f) => f.id === id)),
      bagian: structuredClone(bagian), pertanyaan: structuredClone(pertanyaan) };
  } else {
    dataForm.edit = dariTemplate(kunciTemplate);
  }
  // Gambar header yang tersimpan di database saat editor dibuka (untuk membersihkan yang lama saat diganti)
  dataForm.edit.headerAwal = dataForm.edit.form.header_path;
  isiPengaturanForm();
  // HAPUS FORM hanya untuk pembuat form atau admin (form baru cukup BATAL)
  const f = dataForm.edit.form;
  $("fe-hapus").hidden = !f.id || !(MODE_PRATINJAU || adalahAdmin() || f.dibuat_oleh === profilSaya?.id);
  await muatPemakaianStorage();
  gambarEditor();
  $("pesan-editor-form").textContent = "";
  tampilkanBagianForm("editor");
  $("fe-judul").focus();
}

// Pengaturan form (kolom tetap di index.html)
function isiPengaturanForm() {
  const f = dataForm.edit.form;
  $("judul-editor-form").textContent = f.id ? "EDIT FORM" : "FORM BARU";
  $("fe-judul").value = f.judul;
  $("fe-deskripsi").value = f.deskripsi;
  $("fe-buka-mulai").value = keIsianWaktu(f.buka_mulai);
  $("fe-buka-sampai").value = keIsianWaktu(f.buka_sampai);
  $("fe-kuota").value = f.kuota || "";
  $("fe-mode").value = f.mode;
  $("fe-data").value = f.data_anggota;
  $("fe-terima-kasih").value = f.pesan_terima_kasih;
  $("fe-header-file").value = "";
  tampilkanHeaderEditor();
}

function urlHeader(path) {
  if (!path) return "";
  if (MODE_PRATINJAU) return path; // pratinjau: path berisi alamat gambar contoh
  return sb.storage.from("form-header").getPublicUrl(path).data.publicUrl;
}

function tampilkanHeaderEditor() {
  const path = dataForm.edit.form.header_path;
  $("fe-header-pratinjau").innerHTML = path ? `<img src="${aman(urlHeader(path))}" alt="Gambar header form">` : "";
  $("fe-header-hapus").hidden = !path;
}

// Pilih gambar header: kompres (pakai fungsi modul Arsip), lalu unggah ke bucket publik form-header
async function unggahHeaderForm() {
  let file = $("fe-header-file").files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { kabar("PAKAI JPG/PNG/WEBP"); return; }
  file = await kompresGambar(file);
  if (file.size > MAKS_HEADER) { dialogRPG({ judul: "TERLALU BESAR", teks: "Gambar header maksimal 3 MB.", pose: "panic" }); return; }
  if (MODE_PRATINJAU) {
    dataForm.edit.form.header_path = URL.createObjectURL(file);
  } else {
    const ekstensi = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `header/${crypto.randomUUID()}.${ekstensi}`;
    $("fe-header-status").textContent = "Mengunggah...";
    const { error } = await sb.storage.from("form-header").upload(path, file, { contentType: file.type });
    $("fe-header-status").textContent = "";
    if (error) { dialogRPG({ judul: "GAGAL", teks: pesanGagalForm(error), pose: "panic" }); return; }
    dataForm.edit.form.header_path = path;
  }
  tampilkanHeaderEditor();
}

// Pemakaian storage seluruh website (fungsi pemakaian_storage dari modul Arsip), untuk peringatan kuota 1 GB
async function muatPemakaianStorage() {
  if (MODE_PRATINJAU) { dataForm.storage = 412 * 1024 * 1024; return; }
  const { data, error } = await sb.rpc("pemakaian_storage");
  dataForm.storage = error ? null : Number(data);
}

function tampilkanPeringatanStorage() {
  const adaUnggah = dataForm.edit.pertanyaan.some((q) => q.tipe === "unggah");
  const el = $("fe-peringatan-storage");
  el.hidden = !adaUnggah;
  if (!adaUnggah) return;
  const pakai = dataForm.storage;
  const teksPakai = pakai == null ? "" : ` Sekarang terpakai <b>${ukuranTeks(pakai)}</b> dari 1 GB (${Math.round((pakai / (1024 * 1024 * 1024)) * 100)}%).`;
  el.innerHTML = `⚠ Form ini menerima <b>unggah file</b> (maks 10 MB per file). Penyimpanan gratis website total hanya <b>1 GB</b> untuk semua modul.${teksPakai} ` +
    `Contoh: 100 orang × 5 MB = 500 MB. Minta file kecil (PDF dikompres), dan hapus form lama yang sudah tidak dipakai. Unggahan baru ditolak otomatis kalau total lewat 900 MB.`;
}

// Pilihan tujuan "lompat ke" (untuk bagian dan untuk jawaban)
function opsiTujuan(terpilih, teksKosong) {
  const ed = dataForm.edit;
  return `<option value="">${teksKosong}</option>` +
    ed.bagian.map((b, i) => `<option value="${b.kunci}"${terpilih === b.kunci ? " selected" : ""}>Ke bagian ${i + 1}${b.judul ? ": " + aman(b.judul) : ""}</option>`).join("") +
    `<option value="kirim"${terpilih === "kirim" ? " selected" : ""}>Selesai & kirim</option>`;
}

// Gambar ulang semua bagian & pertanyaan. Isian langsung disimpan ke dataForm.edit saat diketik
// (lihat ubahIsianEditor), jadi gambar ulang hanya perlu saat susunan berubah.
function gambarEditor() {
  const ed = dataForm.edit;
  tampilkanPeringatanStorage();
  const banyakBagian = ed.bagian.length > 1;
  $("fe-bagian").innerHTML = ed.bagian.map((b, ib) => {
    const daftarQ = ed.pertanyaan.map((q, iq) => ({ q, iq })).filter((x) => x.q.bagian_kunci === b.kunci);
    return `
    <section class="panel bagian-form" data-b="${ib}">
      <div class="kepala-bagian-form">
        <p class="judul-segera">BAGIAN ${ib + 1} / ${ed.bagian.length}</p>
        <div class="aksi-kecil">
          <button type="button" class="tombol tombol-kecil" data-aksi="bagian-naik" ${ib === 0 ? "disabled" : ""} aria-label="Naikkan bagian ${ib + 1}">↑</button>
          <button type="button" class="tombol tombol-kecil" data-aksi="bagian-turun" ${ib === ed.bagian.length - 1 ? "disabled" : ""} aria-label="Turunkan bagian ${ib + 1}">↓</button>
          <button type="button" class="tombol tombol-kecil tombol-merah" data-aksi="bagian-hapus" ${banyakBagian ? "" : "disabled"} aria-label="Hapus bagian ${ib + 1}">✕</button>
        </div>
      </div>
      <div class="dua">
        <label class="kolom">Judul bagian <input data-f="judul" value="${aman(b.judul)}" maxlength="200" placeholder="opsional"></label>
        <label class="kolom">Setelah bagian ini <select data-f="lanjut">${opsiTujuan(b.lanjut, "Lanjut ke bagian berikutnya")}</select></label>
      </div>
      <label class="kolom">Keterangan bagian <input data-f="deskripsi" value="${aman(b.deskripsi)}" maxlength="2000" placeholder="opsional"></label>
      <div class="daftar-pertanyaan">${daftarQ.map(({ q, iq }) => htmlPertanyaanEditor(q, iq, banyakBagian)).join("")}</div>
      <button type="button" class="tombol tombol-kecil tombol-hijau" data-aksi="tambah-q">+ PERTANYAAN</button>
    </section>`;
  }).join("");
}

function htmlPertanyaanEditor(q, iq, banyakBagian) {
  const berpilihan = TIPE_BERPILIHAN.includes(q.tipe);
  // Lompat per jawaban: hanya untuk pilihan ganda & dropdown, dan kalau bagian > 1
  const bisaLompat = banyakBagian && (q.tipe === "pilihan_ganda" || q.tipe === "dropdown");
  return `
    <div class="kartu-pertanyaan" data-q="${iq}">
      <div class="dua">
        <label class="kolom">Pertanyaan * <input data-f="judul" value="${aman(q.judul)}" maxlength="300"></label>
        <label class="kolom">Tipe <select data-f="tipe">${TIPE_PERTANYAAN.map((t) => `<option value="${t.tipe}"${t.tipe === q.tipe ? " selected" : ""}>${t.label}</option>`).join("")}</select></label>
      </div>
      <label class="kolom">Keterangan <input data-f="keterangan" value="${aman(q.keterangan)}" maxlength="1000" placeholder="opsional, misalnya contoh jawaban"></label>
      ${berpilihan ? `<label class="kolom">Pilihan (satu per baris) <textarea data-f="pilihan" rows="${Math.max(3, q.pilihan.length + 1)}">${aman(q.pilihan.join("\n"))}</textarea></label>` : ""}
      ${bisaLompat && q.pilihan.length ? `<div class="lompat-pilihan"><p class="teks-kecil">Lompat bagian berdasarkan jawaban:</p>${q.pilihan.map((p) => `
        <label class="kolom">Jika <span class="teks-pengguna">"${aman(p)}"</span> <select data-f="lompat" data-pilihan="${aman(p)}">${opsiTujuan(q.lompat[p] || "", "Ikuti aturan bagian")}</select></label>`).join("")}</div>` : ""}
      ${q.tipe === "angka" ? `<div class="dua">
        <label class="kolom">Minimal <input data-f="min" type="number" value="${q.pengaturan.min ?? ""}"></label>
        <label class="kolom">Maksimal <input data-f="max" type="number" value="${q.pengaturan.max ?? ""}"></label></div>` : ""}
      ${q.tipe === "unggah" ? `<p class="teks-kecil">PDF, JPG, PNG, atau DOCX, maks 10 MB per file. Ingat: penyimpanan website total 1 GB.</p>` : ""}
      <div class="aksi-pertanyaan">
        <label class="centang-kolom"><input data-f="wajib" type="checkbox"${q.wajib ? " checked" : ""}> Wajib</label>
        <div class="aksi-kecil">
          <button type="button" class="tombol tombol-kecil" data-aksi="q-naik" aria-label="Naikkan pertanyaan">↑</button>
          <button type="button" class="tombol tombol-kecil" data-aksi="q-turun" aria-label="Turunkan pertanyaan">↓</button>
          <button type="button" class="tombol tombol-kecil tombol-merah" data-aksi="q-hapus" aria-label="Hapus pertanyaan">✕</button>
        </div>
      </div>
    </div>`;
}

// Saat mengetik/memilih di editor: simpan ke dataForm.edit
function ubahIsianEditor(e) {
  const el = e.target;
  const f = el.dataset.f;
  if (!f) return;
  const ed = dataForm.edit;
  const kartuQ = el.closest(".kartu-pertanyaan");
  if (kartuQ) {
    const q = ed.pertanyaan[Number(kartuQ.dataset.q)];
    if (f === "wajib") q.wajib = el.checked;
    else if (f === "pilihan") {
      q.pilihan = [...new Set(el.value.split("\n").map((p) => p.trim()).filter(Boolean))];
      // Buang aturan lompat untuk pilihan yang sudah tidak ada
      for (const p of Object.keys(q.lompat)) if (!q.pilihan.includes(p)) delete q.lompat[p];
      if (e.type === "change") gambarEditor(); // perbarui daftar "Jika ..." setelah selesai mengetik
    } else if (f === "lompat") {
      if (el.value) q.lompat[el.dataset.pilihan] = el.value; else delete q.lompat[el.dataset.pilihan];
    } else if (f === "min" || f === "max") {
      if (el.value === "") delete q.pengaturan[f]; else q.pengaturan[f] = Number(el.value);
    } else if (f === "tipe") {
      q.tipe = el.value;
      if (!TIPE_BERPILIHAN.includes(q.tipe)) { q.pilihan = []; q.lompat = {}; }
      else if (!q.pilihan.length) q.pilihan = ["Pilihan 1", "Pilihan 2"];
      if (q.tipe === "kotak_centang") q.lompat = {};
      if (q.tipe !== "angka") q.pengaturan = {};
      gambarEditor();
    } else q[f] = el.value;
    return;
  }
  const kartuB = el.closest(".bagian-form");
  if (kartuB) {
    const b = ed.bagian[Number(kartuB.dataset.b)];
    b[f] = f === "lanjut" ? (el.value || null) : el.value;
  }
}

// Tombol di editor: tambah/hapus/pindah pertanyaan & bagian
async function klikEditor(e) {
  const tombol = e.target.closest("button[data-aksi]");
  if (!tombol) return;
  const ed = dataForm.edit;
  const aksi = tombol.dataset.aksi;
  const kartuB = tombol.closest(".bagian-form");
  const kartuQ = tombol.closest(".kartu-pertanyaan");
  const ib = kartuB ? Number(kartuB.dataset.b) : -1;

  if (aksi === "tambah-q") {
    const b = ed.bagian[ib];
    // Sisipkan setelah pertanyaan terakhir bagian ini (urutan array = urutan tampil)
    let posisi = -1;
    ed.pertanyaan.forEach((q, i) => { if (q.bagian_kunci === b.kunci) posisi = i; });
    if (posisi === -1) posisi = ed.pertanyaan.length - 1;
    ed.pertanyaan.splice(posisi + 1, 0, { kunci: kunciAcak("q"), bagian_kunci: b.kunci, tipe: "singkat", judul: "", keterangan: "", wajib: false, pilihan: [], lompat: {}, pengaturan: {} });
  }
  if (aksi === "q-hapus" || aksi === "q-naik" || aksi === "q-turun") {
    const iq = Number(kartuQ.dataset.q);
    const q = ed.pertanyaan[iq];
    if (aksi === "q-hapus") ed.pertanyaan.splice(iq, 1);
    else {
      // Cari tetangga di bagian yang sama
      const sebagian = ed.pertanyaan.map((x, i) => ({ x, i })).filter((y) => y.x.bagian_kunci === q.bagian_kunci).map((y) => y.i);
      const pos = sebagian.indexOf(iq);
      const tujuan = sebagian[aksi === "q-naik" ? pos - 1 : pos + 1];
      if (tujuan === undefined) return;
      [ed.pertanyaan[iq], ed.pertanyaan[tujuan]] = [ed.pertanyaan[tujuan], ed.pertanyaan[iq]];
    }
  }
  if (aksi === "bagian-naik" || aksi === "bagian-turun") {
    const tujuan = aksi === "bagian-naik" ? ib - 1 : ib + 1;
    [ed.bagian[ib], ed.bagian[tujuan]] = [ed.bagian[tujuan], ed.bagian[ib]];
  }
  if (aksi === "bagian-hapus") {
    const b = ed.bagian[ib];
    const ada = ed.pertanyaan.filter((q) => q.bagian_kunci === b.kunci).length;
    if (ada && !(await dialogRPG({ judul: "HAPUS BAGIAN?", teks: `Bagian ${ib + 1} beserta ${ada} pertanyaannya dihapus dari form.`, konfirmasi: true, pose: "panic" }))) return;
    ed.bagian.splice(ib, 1);
    ed.pertanyaan = ed.pertanyaan.filter((q) => q.bagian_kunci !== b.kunci);
    // Aturan lompat yang menunjuk bagian ini dikembalikan ke bawaan
    for (const x of ed.bagian) if (x.lanjut === b.kunci) x.lanjut = null;
    for (const q of ed.pertanyaan) for (const p of Object.keys(q.lompat)) if (q.lompat[p] === b.kunci) delete q.lompat[p];
  }
  if (aksi === "tambah-bagian") {
    ed.bagian.push({ kunci: kunciAcak("b"), judul: "", deskripsi: "", lanjut: null });
  }
  Suara.klik();
  gambarEditor();
}

// Pemeriksaan di browser sebelum SIMPAN (server memeriksa lagi)
function periksaEditor() {
  const ed = dataForm.edit;
  if (!ed.form.judul.trim()) return "Judul form wajib diisi.";
  if (!ed.pertanyaan.length) return "Tambahkan minimal satu pertanyaan.";
  for (const [i, q] of ed.pertanyaan.entries()) {
    if (!q.judul.trim()) return `Pertanyaan ke-${i + 1} belum punya judul.`;
    if (TIPE_BERPILIHAN.includes(q.tipe) && !q.pilihan.length) return `Pertanyaan "${q.judul}" butuh minimal satu pilihan.`;
  }
  const f = ed.form;
  if (f.buka_mulai && f.buka_sampai && new Date(f.buka_sampai) <= new Date(f.buka_mulai)) return "Jam tutup harus setelah jam buka.";
  if (f.kuota !== null && !(f.kuota > 0)) return "Kuota harus angka lebih dari 0 (atau kosongkan).";
  return "";
}

async function simpanEditorForm() {
  const ed = dataForm.edit;
  // Ambil pengaturan dari kolom tetap
  Object.assign(ed.form, {
    judul: $("fe-judul").value.trim(),
    deskripsi: $("fe-deskripsi").value.trim(),
    buka_mulai: dariIsianWaktu($("fe-buka-mulai").value),
    buka_sampai: dariIsianWaktu($("fe-buka-sampai").value),
    kuota: $("fe-kuota").value ? Number($("fe-kuota").value) : null,
    mode: $("fe-mode").value,
    data_anggota: $("fe-data").value,
    pesan_terima_kasih: $("fe-terima-kasih").value.trim(),
  });
  const salah = periksaEditor();
  $("pesan-editor-form").textContent = salah;
  if (salah) { Suara.batal(); return; }

  const bagian = ed.bagian.map((b) => ({ kunci: b.kunci, judul: b.judul, deskripsi: b.deskripsi, lanjut: b.lanjut }));
  const pertanyaan = ed.pertanyaan.map((q) => ({ kunci: q.kunci, bagian_kunci: q.bagian_kunci, tipe: q.tipe, judul: q.judul,
    keterangan: q.keterangan, wajib: q.wajib, pilihan: q.pilihan, lompat: q.lompat, pengaturan: q.pengaturan }));
  const tombol = $("fe-simpan");
  tombol.disabled = true;
  let id, error;
  if (MODE_PRATINJAU) id = pratinjauSimpanForm(ed.form, bagian, pertanyaan);
  else ({ data: id, error } = await sb.rpc("simpan_form", { p_form: ed.form, p_bagian: bagian, p_pertanyaan: pertanyaan }));
  tombol.disabled = false;
  if (error) { $("pesan-editor-form").textContent = pesanGagalForm(error); Suara.batal(); return; }
  ed.form.id = id;
  // Gambar header lama yang diganti/dihapus: buang dari storage supaya kuota tidak terbuang
  if (!MODE_PRATINJAU && ed.headerAwal && ed.headerAwal !== ed.form.header_path) {
    await sb.storage.from("form-header").remove([ed.headerAwal]);
  }
  kabar("FORM TERSIMPAN!");
  Suara.klik();
  await bukaForm();
}

// BATAL: gambar header yang baru diunggah tapi tidak jadi disimpan ikut dibuang
async function batalEditorForm() {
  const ed = dataForm.edit;
  if (!MODE_PRATINJAU && ed.form.header_path && ed.form.header_path !== ed.headerAwal) {
    await sb.storage.from("form-header").remove([ed.form.header_path]);
  }
  Suara.batal();
  bukaForm();
}

async function hapusFormIni() {
  const f = dataForm.edit?.form;
  if (!f?.id) { bukaForm(); return; }
  const jumlah = dataForm.jumlah[f.id] || 0;
  if (!(await dialogRPG({ judul: "HAPUS FORM?", teks: `"${f.judul}" dan ${jumlah} jawabannya (termasuk file unggahan) dihapus permanen. Unduh hasilnya dulu kalau masih perlu.`, konfirmasi: true, pose: "panic" }))) return;
  if (MODE_PRATINJAU) {
    DATA_CONTOH.form = DATA_CONTOH.form.filter((x) => x.id !== f.id);
    DATA_CONTOH.form_jawaban = DATA_CONTOH.form_jawaban.filter((x) => x.form_id !== f.id);
  } else {
    // Catat lokasi file dulu, lalu hapus form di database (jawaban & catatan file ikut terhapus).
    // File di storage baru dibuang SETELAH database berhasil, supaya kalau ditolak (bukan pembuat form)
    // tidak ada file yang hilang sementara jawabannya masih ada.
    const { data: file } = await sb.from("form_unggahan").select("path").eq("form_id", f.id);
    const paths = (file || []).map((x) => x.path);
    const { data: terhapus, error } = await sb.from("form").delete().eq("id", f.id).select("id");
    if (error || !terhapus?.length) {
      dialogRPG({ judul: "GAGAL", teks: error ? pesanGagalForm(error) : "Hanya pembuat form atau admin yang bisa menghapus form ini.", pose: "panic" });
      return;
    }
    if (paths.length) await sb.storage.from("form-unggahan").remove(paths);
    if (f.header_path) await sb.storage.from("form-header").remove([f.header_path]);
  }
  kabar("FORM DIHAPUS");
  bukaForm();
}


// ---------- 5. HASIL ----------

async function bukaHasilForm(id) {
  const f = dataForm.daftar.find((x) => x.id === id);
  let pertanyaan, jawaban, unggahan;
  if (MODE_PRATINJAU) {
    pertanyaan = DATA_CONTOH.form_pertanyaan.filter((q) => q.form_id === id);
    jawaban = DATA_CONTOH.form_jawaban.filter((j) => j.form_id === id);
    unggahan = [];
  } else {
    const [q, j, u] = await Promise.all([
      sb.from("form_pertanyaan").select("*").eq("form_id", id).order("urut"),
      // Maksimal 1000 jawaban per form (batas Supabase per permintaan); cukup untuk 1 angkatan
      sb.from("form_jawaban").select("*").eq("form_id", id).order("dikirim"),
      sb.from("form_unggahan").select("*").eq("form_id", id),
    ]);
    if (q.error || j.error) { dialogRPG({ judul: "GAGAL", teks: pesanGagalForm(q.error || j.error), pose: "panic" }); return; }
    pertanyaan = q.data; jawaban = j.data; unggahan = u.data || [];
    await bersihkanFileYatim(unggahan);
    unggahan = unggahan.filter((x) => x.jawaban_id);
  }
  dataForm.hasil = { form: f, pertanyaan, jawaban, unggahan };
  $("judul-hasil-form").textContent = f.judul;
  $("ket-hasil-form").textContent = `${jawaban.length}${f.kuota ? " / " + f.kuota : ""} jawaban · status ${LABEL_STATUS[statusForm(f, jawaban.length)]}`;
  tampilkanBagianForm("hasil");
  gantiTabHasil(dataForm.tabHasil);
}

// File yang diunggah tapi tidak jadi dipakai (pengisi batal / ganti file) dibersihkan setelah 24 jam.
// (Tidak lebih cepat: orang yang mengisi form pelan-pelan belum tentu sudah menekan KIRIM.)
async function bersihkanFileYatim(unggahan) {
  const f = dataForm.daftar.find((x) => x.id === unggahan[0]?.form_id);
  if (!f || !(adalahAdmin() || f.dibuat_oleh === profilSaya?.id)) return; // hanya pembuat form / admin yang boleh menghapus
  const batas = Date.now() - 24 * 3600000;
  const yatim = unggahan.filter((x) => !x.jawaban_id && new Date(x.dibuat) < batas);
  if (!yatim.length) return;
  await sb.storage.from("form-unggahan").remove(yatim.map((x) => x.path));
  await sb.from("form_unggahan").delete().in("id", yatim.map((x) => x.id));
}

function gantiTabHasil(tab) {
  if (!dataForm.hasil) return; // belum ada form yang dibuka hasilnya
  dataForm.tabHasil = tab;
  document.querySelectorAll("#form-hasil .tab-modul button").forEach((b) => {
    const aktif = b.dataset.tab === tab;
    b.classList.toggle("aktif", aktif);
    b.setAttribute("aria-selected", aktif);
  });
  if (tab === "jawaban") tampilkanTabJawaban();
  if (tab === "rekap") tampilkanTabRekap();
  if (tab === "belum") tampilkanTabBelum();
}

// Jawaban satu pertanyaan → teks (dipakai tabel & unduhan)
function teksJawaban(q, nilai, unggahan) {
  if (nilai === undefined || nilai === null || nilai === "") return "";
  if (q.tipe === "unggah") return (nilai || []).map((id) => unggahan.find((u) => u.id === id)?.nama_file || "file").join(", ");
  if (Array.isArray(nilai)) return nilai.join(", ");
  return String(nilai);
}

function tampilkanTabJawaban() {
  const { form: f, pertanyaan, jawaban, unggahan } = dataForm.hasil;
  const kontak = f.data_anggota === "kontak";
  if (!jawaban.length) {
    $("isi-hasil-form").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-hasil"></div><p>Belum ada jawaban. Bagikan link form-nya dulu.</p></div>`;
    pasangSprite($("sprite-kosong-hasil"), karakterAcak(), "sleep");
    return;
  }
  const bolehHapus = MODE_PRATINJAU || adalahAdmin() || f.dibuat_oleh === profilSaya?.id;
  $("isi-hasil-form").innerHTML = `
    <div class="gulung-tabel">
    <table class="tabel-surat tabel-jawaban-form">
      <thead><tr><th>#</th><th>Waktu</th><th>NIM</th><th>Nama</th><th>Jurusan</th>${kontak ? "<th>No HP</th><th>ID LINE</th>" : ""}
        ${pertanyaan.map((q) => `<th>${aman(q.judul)}</th>`).join("")}${bolehHapus ? "<th></th>" : ""}</tr></thead>
      <tbody>${jawaban.map((j, n) => `
        <tr data-id="${j.id}">
          <td class="sel-nomor">${n + 1}</td><td>${aman(waktuTeks(j.dikirim))}${j.diubah ? "<br><small>diedit</small>" : ""}</td>
          <td class="sel-nomor">${aman(j.nim)}</td><td>${aman(j.nama)}</td><td>${aman(j.jurusan || "-")}</td>
          ${kontak ? `<td>${aman(j.no_hp || "-")}</td><td>${aman(j.id_line || "-")}</td>` : ""}
          ${pertanyaan.map((q) => `<td>${q.tipe === "unggah" ? htmlFileJawaban(j.isi[q.kunci], unggahan) : aman(teksJawaban(q, j.isi[q.kunci], unggahan))}</td>`).join("")}
          ${bolehHapus ? `<td><button type="button" class="tombol tombol-kecil tombol-merah" data-aksi="hapus-jawaban" aria-label="Hapus jawaban ${aman(j.nim)}">✕</button></td>` : ""}
        </tr>`).join("")}
      </tbody>
    </table></div>`;
}

function htmlFileJawaban(daftarId, unggahan) {
  return (daftarId || []).map((id) => {
    const u = unggahan.find((x) => x.id === id);
    return `<button type="button" class="tombol tombol-kecil" data-aksi="unduh-file" data-file="${id}">⬇ ${aman(u?.nama_file || "file")}</button>`;
  }).join(" ");
}

// Unduh file unggahan: signed URL berlaku 5 menit
async function unduhFileJawaban(idFile) {
  if (MODE_PRATINJAU) { kabar("PRATINJAU: TIDAK ADA FILE"); return; }
  const u = dataForm.hasil.unggahan.find((x) => x.id === idFile);
  const { data, error } = await sb.storage.from("form-unggahan").createSignedUrl(u.path, 300, { download: u.nama_file });
  if (error) { dialogRPG({ judul: "GAGAL", teks: pesanGagalForm(error), pose: "panic" }); return; }
  window.open(data.signedUrl, "_blank", "noopener");
}

async function hapusJawabanForm(id) {
  const j = dataForm.hasil.jawaban.find((x) => x.id === id);
  if (!(await dialogRPG({ judul: "HAPUS JAWABAN?", teks: `Jawaban ${j.nim} (${j.nama}) beserta file unggahannya dihapus permanen.`, konfirmasi: true, pose: "panic" }))) return;
  if (MODE_PRATINJAU) DATA_CONTOH.form_jawaban = DATA_CONTOH.form_jawaban.filter((x) => x.id !== id);
  else {
    // Database dulu, file storage sesudahnya (alasannya sama dengan hapusFormIni)
    const paths = dataForm.hasil.unggahan.filter((u) => u.jawaban_id === id).map((u) => u.path);
    const { data: terhapus, error } = await sb.from("form_jawaban").delete().eq("id", id).select("id");
    if (error || !terhapus?.length) {
      dialogRPG({ judul: "GAGAL", teks: error ? pesanGagalForm(error) : "Hanya pembuat form atau admin yang bisa menghapus jawaban.", pose: "panic" });
      return;
    }
    if (paths.length) await sb.storage.from("form-unggahan").remove(paths);
  }
  kabar("JAWABAN DIHAPUS");
  await muatDaftarForm();
  bukaHasilForm(dataForm.hasil.form.id);
}

// REKAP: pie (pilihan ganda/dropdown), batang (kotak centang/skala), ringkasan angka, daftar teks
const WARNA_REKAP = ["#2F8ACC", "#CF2D2C", "#FBB310", "#2E9A4C", "#972121", "#1F5985", "#FCE977", "#8A5CC2"];

function tampilkanTabRekap() {
  const { pertanyaan, jawaban, unggahan } = dataForm.hasil;
  $("isi-hasil-form").innerHTML = pertanyaan.map((q) => {
    const nilai = jawaban.map((j) => j.isi[q.kunci]).filter((v) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length));
    let isi = "";
    if (!nilai.length) isi = `<p class="teks-kecil">Belum ada jawaban.</p>`;
    else if (q.tipe === "pilihan_ganda" || q.tipe === "dropdown") isi = htmlPie(hitungPilihan(q.pilihan, nilai), nilai.length);
    else if (q.tipe === "kotak_centang") isi = htmlBatang(hitungPilihan(q.pilihan, nilai.flat()), nilai.length);
    else if (q.tipe === "skala") isi = htmlBatang(hitungPilihan(["1", "2", "3", "4", "5"], nilai.map(String)), nilai.length) +
      `<p class="teks-kecil">Rata-rata: <b>${(nilai.reduce((a, b) => a + Number(b), 0) / nilai.length).toLocaleString("id-ID", { maximumFractionDigits: 2 })}</b></p>`;
    else if (q.tipe === "angka") {
      const angka = nilai.map(Number);
      isi = `<p class="teks-isi">Jumlah: <b>${angka.reduce((a, b) => a + b, 0).toLocaleString("id-ID")}</b> · Rata-rata: <b>${(angka.reduce((a, b) => a + b, 0) / angka.length).toLocaleString("id-ID", { maximumFractionDigits: 2 })}</b> · Min: <b>${Math.min(...angka)}</b> · Maks: <b>${Math.max(...angka)}</b></p>`;
    } else isi = `<ul class="daftar-teks-rekap">${nilai.slice(0, 200).map((v) => `<li>${aman(teksJawaban(q, v, unggahan))}</li>`).join("")}</ul>${nilai.length > 200 ? `<p class="teks-kecil">+${nilai.length - 200} lainnya (lihat tab JAWABAN / unduh Excel).</p>` : ""}`;
    return `<section class="rekap-pertanyaan"><h3>${aman(q.judul)}</h3><p class="teks-kecil">${nilai.length} jawaban</p>${isi}</section>`;
  }).join("") || `<p class="teks-isi">Form ini belum punya pertanyaan.</p>`;
}

function hitungPilihan(pilihan, nilai) {
  return pilihan.map((p) => ({ label: p, jumlah: nilai.filter((v) => String(v) === p).length }));
}

// Pie dari CSS conic-gradient + keterangan warna (angka juga ditulis, supaya tidak hanya mengandalkan warna)
function htmlPie(hitungan, total) {
  let mulai = 0;
  const potong = hitungan.map((h, i) => {
    const akhir = mulai + (h.jumlah / total) * 100;
    const teks = `${WARNA_REKAP[i % WARNA_REKAP.length]} ${mulai}% ${akhir}%`;
    mulai = akhir;
    return teks;
  });
  const keterangan = hitungan.map((h, i) => `<li><span class="kotak-warna" style="background:${WARNA_REKAP[i % WARNA_REKAP.length]}"></span>${aman(h.label)}: <b>${h.jumlah}</b> (${Math.round((h.jumlah / total) * 100)}%)</li>`).join("");
  return `<div class="pie-rekap"><div class="pie" role="img" aria-label="${aman(hitungan.map((h) => `${h.label} ${h.jumlah}`).join(", "))}" style="background:conic-gradient(${potong.join(",")})"></div><ul class="keterangan-pie">${keterangan}</ul></div>`;
}

function htmlBatang(hitungan, total) {
  const maks = Math.max(1, ...hitungan.map((h) => h.jumlah));
  return `<ul class="batang-rekap">${hitungan.map((h) => `
    <li><span class="label-batang">${aman(h.label)}</span><span class="jalur-batang"><span style="width:${(h.jumlah / maks) * 100}%"></span></span><b>${h.jumlah}</b><small>${Math.round((h.jumlah / total) * 100)}%</small></li>`).join("")}</ul>`;
}

// BELUM MENGISI: bandingkan dengan daftar Anggota
async function tampilkanTabBelum() {
  if (!dataForm.anggota) {
    if (MODE_PRATINJAU) dataForm.anggota = DATA_CONTOH.anggota;
    else {
      const { data, error } = await sb.from("anggota").select("nim, nama, jurusan").order("nama");
      if (error) { $("isi-hasil-form").innerHTML = `<p class="pesan-error">${aman(pesanGagal(error))}</p>`; return; }
      dataForm.anggota = data;
    }
  }
  const sudah = new Set(dataForm.hasil.jawaban.map((j) => j.nim));
  const belum = dataForm.anggota.filter((a) => !sudah.has(a.nim));
  dataForm.hasil.belum = belum;
  $("isi-hasil-form").innerHTML = `
    <div class="aksi-surat">
      <p class="teks-isi"><b>${belum.length}</b> dari ${dataForm.anggota.length} anggota belum mengisi.</p>
      <button type="button" class="tombol tombol-kecil tombol-kuning" data-aksi="salin-belum" ${belum.length ? "" : "disabled"}>SALIN DAFTAR</button>
    </div>
    ${belum.length ? `<div class="gulung-tabel"><table class="tabel-surat tabel-belum-form"><thead><tr><th>#</th><th>NIM</th><th>Nama</th><th>Jurusan</th></tr></thead>
      <tbody>${belum.map((a, n) => `<tr><td class="sel-nomor">${n + 1}</td><td class="sel-nomor">${aman(a.nim)}</td><td>${aman(a.nama)}</td><td>${aman(a.jurusan || "-")}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="teks-isi">Semua anggota sudah mengisi. GG! 🎉</p>`}`;
}

function salinBelumForm() {
  const { form: f, belum } = dataForm.hasil;
  const teks = `Belum mengisi "${f.judul}" (${belum.length} orang):\n` + belum.map((a, n) => `${n + 1}. ${a.nama} (${a.nim})`).join("\n") +
    `\n\nIsi di sini: ${linkForm(f.id)}`;
  salinTeks(teks);
}

// Unduh semua jawaban ke Excel / CSV (fungsi unduhTabel dari js/anggota.js)
function unduhHasilForm(jenis) {
  const { form: f, pertanyaan, jawaban, unggahan } = dataForm.hasil;
  if (!jawaban.length) { kabar("BELUM ADA JAWABAN"); return; }
  const baris = jawaban.map((j, n) => {
    const b = { No: n + 1, Waktu: waktuTeks(j.dikirim), NIM: j.nim, Nama: j.nama, Jurusan: j.jurusan || "" };
    if (f.data_anggota === "kontak") { b["No HP"] = j.no_hp || ""; b["ID LINE"] = j.id_line || ""; }
    // Judul kembar diberi nomor supaya kolom tidak saling menimpa
    pertanyaan.forEach((q, i) => { b[`${i + 1}. ${q.judul}`] = teksJawaban(q, j.isi[q.kunci], unggahan); });
    return b;
  });
  unduhTabel(`Form_${f.judul.replace(/[^\w]+/g, "_").slice(0, 40)}_${tanggalHariIniWIB()}`, baris, jenis);
}


// ---------- 6. HALAMAN ISI #form?id=N (massa, tanpa login) ----------

const pengisiForm = {
  info: null,      // hasil info_form
  nim: "",
  jawaban: {},     // { kunci pertanyaan: nilai }
  namaFile: {},    // { id unggahan: nama file } (untuk ditampilkan)
  riwayat: [],     // indeks bagian yang sudah dilewati (untuk tombol KEMBALI)
  bagian: 0,       // indeks bagian yang sedang tampil
  modeEdit: false, // true = sedang mengedit jawaban lama
};

function kunciLokalForm(id) { return "steir26-form-" + id; }

// Token edit disimpan di browser: { nim, token }
function tokenTersimpan(id) {
  try { return JSON.parse(bacaLokal(kunciLokalForm(id), "null")); } catch { return null; }
}

async function panggilFormRPC(nama, isi) {
  if (MODE_PRATINJAU) {
    try { return { data: PRATINJAU_FORM[nama](isi), error: null }; }
    catch (e) { return { data: null, error: { code: "P0001", message: e.message } }; }
  }
  return sb.rpc(nama, isi);
}

// Tampilkan hanya satu langkah: "status", "nim", "isi", atau "selesai"
function langkahIsiForm(nama) {
  for (const l of ["status", "nim", "isi", "selesai"]) $("isi-form-" + l).hidden = l !== nama;
}

async function bukaIsiFormPublik() {
  const id = idFormDariAlamat();
  pasangSprite($("sprite-isi-form"), karakterAcak(), "wave");
  Object.assign(pengisiForm, { info: null, nim: "", jawaban: {}, namaFile: {}, riwayat: [], bagian: 0, modeEdit: false });
  $("isi-form-judul").textContent = "MEMUAT FORM...";
  $("isi-form-deskripsi").textContent = "";
  $("isi-form-header").innerHTML = "";
  $("isi-form-pesan-nim").textContent = "";
  $("isi-form-nama").hidden = true;
  $("isi-form-lapor").hidden = true;
  langkahIsiForm("status");
  $("isi-form-status-teks").textContent = "Memuat...";

  const { data, error } = await panggilFormRPC("info_form", { p_form_id: id });
  if (error) { $("isi-form-judul").textContent = "FORM"; $("isi-form-status-teks").textContent = pesanGagalForm(error); return; }
  if (!data?.ada) { $("isi-form-judul").textContent = "FORM TIDAK DITEMUKAN"; $("isi-form-status-teks").textContent = "Link form ini salah atau form sudah dihapus. Minta link baru ke pengurus."; return; }
  pengisiForm.info = data;
  $("isi-form-judul").textContent = data.judul;
  $("isi-form-deskripsi").textContent = data.deskripsi || "";
  if (data.header_path) $("isi-form-header").innerHTML = `<img src="${aman(urlHeader(data.header_path))}" alt="Poster form ${aman(data.judul)}">`;
  $("isi-form-tenggat").textContent = [
    data.buka_sampai ? `Ditutup ${waktuTeks(data.buka_sampai)} WIB` : "",
    data.sisa_kuota != null ? `Sisa kuota: ${data.sisa_kuota}` : "",
  ].filter(Boolean).join(" · ");

  const simpanan = tokenTersimpan(id);
  const bisaEdit = data.mode === "sekali" && simpanan && (data.status === "buka" || data.status === "penuh");
  $("isi-form-edit-lama").hidden = !bisaEdit;

  if (data.status === "belum") { $("isi-form-status-teks").textContent = `Form ini belum dibuka. Dibuka ${waktuTeks(data.buka_mulai)} WIB. Datang lagi nanti, ya!`; return; }
  if (data.status === "tutup") { $("isi-form-status-teks").textContent = "Form ini sudah ditutup. Terima kasih atas minatmu!"; return; }
  if (data.status === "penuh") {
    $("isi-form-status-teks").textContent = "Kuota form ini sudah penuh." + (bisaEdit ? " Kamu masih bisa mengedit jawabanmu." : "");
    return;
  }
  langkahIsiForm("nim");
  $("isi-form-nim-input").value = simpanan?.nim || bacaLokal("steir26-nim", "");
}

// Langkah 1: cek NIM → nama tersamar
async function cekNimIsiForm(e) {
  e.preventDefault();
  const nim = $("isi-form-nim-input").value.replace(/\D/g, "");
  const pesan = $("isi-form-pesan-nim");
  pesan.textContent = "";
  $("isi-form-nama").hidden = true;
  if (!/^\d{8}$/.test(nim)) { pesan.textContent = "NIM harus 8 angka."; Suara.batal(); return; }
  const { data, error } = await panggilFormRPC("cek_nim_form", { p_form_id: pengisiForm.info.id, p_nim: nim, p_perangkat: kodePerangkat() });
  if (error || data?.gagal) { pesan.textContent = error ? pesanGagalForm(error) : data.pesan; Suara.batal(); return; }
  pengisiForm.nim = nim;
  simpanLokal("steir26-nim", nim);
  $("isi-form-nama-teks").textContent = data.nama;
  const simpanan = tokenTersimpan(pengisiForm.info.id);
  if (data.sudah && pengisiForm.info.mode === "sekali") {
    $("isi-form-sudah").textContent = simpanan?.nim === nim
      ? "NIM ini sudah mengisi form ini dari perangkat ini. Klik EDIT JAWABAN untuk mengubahnya."
      : "NIM ini sudah mengisi form ini. Jawaban hanya bisa diedit dari HP/laptop yang dipakai mengisi.";
    $("isi-form-sudah").hidden = false;
    $("isi-form-lanjut").hidden = true;
    $("isi-form-edit-lama").hidden = simpanan?.nim !== nim;
  } else {
    $("isi-form-sudah").hidden = true;
    $("isi-form-lanjut").hidden = false;
  }
  $("isi-form-nama").hidden = false;
  Suara.klik();
}

// "Bukan saya?" → laporan ke admin
async function laporBukanSaya() {
  const { error } = await panggilFormRPC("lapor_bukan_saya", { p_form_id: pengisiForm.info.id, p_nim: pengisiForm.nim,
    p_perangkat: kodePerangkat(), p_pesan: $("isi-form-lapor-pesan").value.trim() });
  if (error) { $("isi-form-lapor-status").textContent = pesanGagalForm(error); return; }
  $("isi-form-lapor-status").textContent = "Laporan terkirim ke admin. Kamu akan dihubungi. Jangan isi form dengan NIM ini dulu.";
  $("isi-form-lapor-kirim").disabled = true;
}

// Mulai mengisi (baru atau edit)
function mulaiIsiForm() {
  $("isi-form-edit-lama").hidden = true; // tombol EDIT di atas hanya untuk langkah NIM
  pengisiForm.riwayat = [];
  pengisiForm.bagian = 0;
  langkahIsiForm("isi");
  gambarBagianIsi();
}

async function mulaiEditJawaban() {
  const simpanan = tokenTersimpan(pengisiForm.info.id);
  if (!simpanan) return;
  const { data, error } = await panggilFormRPC("ambil_jawaban_saya", { p_form_id: pengisiForm.info.id, p_nim: simpanan.nim, p_token: simpanan.token });
  if (error || data?.gagal) { dialogRPG({ judul: "GAGAL", teks: error ? pesanGagalForm(error) : data.pesan, pose: "panic" }); return; }
  pengisiForm.nim = simpanan.nim;
  pengisiForm.jawaban = structuredClone(data.isi);
  pengisiForm.namaFile = {};
  for (const u of data.unggahan || []) pengisiForm.namaFile[u.id] = u.nama_file;
  pengisiForm.modeEdit = true;
  mulaiIsiForm();
}

// Daftar bagian & pertanyaan dari info form
function bagianIsi() { return pengisiForm.info.bagian; }
function pertanyaanBagian(i) { return pengisiForm.info.pertanyaan.filter((q) => q.bagian_kunci === bagianIsi()[i].kunci); }

function gambarBagianIsi() {
  const daftarB = bagianIsi();
  const b = daftarB[pengisiForm.bagian];
  $("isi-form-langkah").textContent = `BAGIAN ${pengisiForm.bagian + 1} / ${daftarB.length}`;
  $("isi-form-bagian-judul").textContent = b.judul || "";
  $("isi-form-bagian-judul").hidden = !b.judul;
  $("isi-form-bagian-ket").textContent = b.deskripsi || "";
  $("isi-form-pertanyaan").innerHTML = pertanyaanBagian(pengisiForm.bagian).map(htmlPertanyaanIsi).join("") ||
    `<p class="teks-isi">Tidak ada pertanyaan di bagian ini.</p>`;
  $("isi-form-kembali").hidden = !pengisiForm.riwayat.length;
  const terakhir = bagianBerikut() === "kirim";
  $("isi-form-maju").textContent = terakhir ? (pengisiForm.modeEdit ? "SIMPAN PERUBAHAN" : "KIRIM") : "LANJUT ▶";
  $("isi-form-pesan").textContent = "";
  window.scrollTo({ top: 0 });
}

// HTML satu pertanyaan untuk pengisi (nilai lama diisikan kembali)
function htmlPertanyaanIsi(q) {
  const nilai = pengisiForm.jawaban[q.kunci];
  const id = "fi-" + q.kunci;
  const tanda = q.wajib ? ' <b class="wajib" aria-hidden="true">*</b>' : "";
  const ket = q.keterangan ? `<small class="ket-pertanyaan">${aman(q.keterangan)}</small>` : "";
  const wajib = q.wajib ? " required" : "";
  const kepala = `<span class="judul-pertanyaan">${aman(q.judul)}${tanda}</span>${ket}`;
  let isi = "";
  if (q.tipe === "singkat") isi = `<input id="${id}" data-k="${q.kunci}" maxlength="300" value="${aman(nilai ?? "")}"${wajib}>`;
  if (q.tipe === "paragraf") isi = `<textarea id="${id}" data-k="${q.kunci}" rows="4" maxlength="3000"${wajib}>${aman(nilai ?? "")}</textarea>`;
  if (q.tipe === "tanggal") isi = `<input id="${id}" data-k="${q.kunci}" type="date" value="${aman(nilai ?? "")}"${wajib}>`;
  if (q.tipe === "jam") isi = `<input id="${id}" data-k="${q.kunci}" type="time" value="${aman(nilai ?? "")}"${wajib}>`;
  if (q.tipe === "angka") isi = `<input id="${id}" data-k="${q.kunci}" type="number" inputmode="decimal" step="any"${q.pengaturan.min != null ? ` min="${q.pengaturan.min}"` : ""}${q.pengaturan.max != null ? ` max="${q.pengaturan.max}"` : ""} value="${aman(nilai ?? "")}"${wajib}>`;
  if (q.tipe === "dropdown") isi = `<select id="${id}" data-k="${q.kunci}"${wajib}><option value="">Pilih...</option>${q.pilihan.map((p) => `<option${p === nilai ? " selected" : ""}>${aman(p)}</option>`).join("")}</select>`;
  if (q.tipe === "pilihan_ganda" || q.tipe === "kotak_centang" || q.tipe === "skala") {
    const jenis = q.tipe === "kotak_centang" ? "checkbox" : "radio";
    const pilihan = q.tipe === "skala" ? ["1", "2", "3", "4", "5"] : q.pilihan;
    const terpilih = (p) => (Array.isArray(nilai) ? nilai.includes(p) : String(nilai) === p);
    return `<fieldset class="pertanyaan-isi${q.tipe === "skala" ? " skala-isi" : ""}" data-k="${q.kunci}"><legend>${kepala}</legend>
      <div class="daftar-pilihan">${pilihan.map((p) => `<label class="centang-kolom"><input type="${jenis}" name="${id}" value="${aman(p)}"${terpilih(p) ? " checked" : ""}> ${aman(p)}</label>`).join("")}</div>
      ${q.tipe === "skala" ? `<p class="teks-kecil ujung-skala"><span>1 = sangat kurang</span><span>5 = sangat baik</span></p>` : ""}</fieldset>`;
  }
  if (q.tipe === "unggah") {
    const daftar = (nilai || []).map((fid) => `<li>📎 ${aman(pengisiForm.namaFile[fid] || "file")} <button type="button" class="tombol tombol-kecil tombol-merah" data-hapus-file="${fid}" data-k="${q.kunci}" aria-label="Lepas file">✕</button></li>`).join("");
    return `<div class="pertanyaan-isi kolom"><label for="${id}">${kepala}</label>
      <input id="${id}" type="file" data-unggah="${q.kunci}" accept=".pdf,.jpg,.jpeg,.png,.docx">
      <small class="ket-pertanyaan">PDF, JPG, PNG, atau DOCX. Maks 10 MB.</small>
      <p class="status-unggah teks-kecil" id="st-${q.kunci}" role="status"></p><ul class="daftar-file-isi">${daftar}</ul></div>`;
  }
  return `<label class="kolom pertanyaan-isi" for="${id}">${kepala}${isi}</label>`;
}

// Baca jawaban dari layar ke pengisiForm.jawaban
function bacaJawabanBagian() {
  for (const q of pertanyaanBagian(pengisiForm.bagian)) {
    if (q.tipe === "unggah") continue; // diisi saat file diunggah
    if (q.tipe === "pilihan_ganda" || q.tipe === "skala") {
      const v = document.querySelector(`input[name="fi-${q.kunci}"]:checked`)?.value;
      pengisiForm.jawaban[q.kunci] = v ?? null;
    } else if (q.tipe === "kotak_centang") {
      pengisiForm.jawaban[q.kunci] = [...document.querySelectorAll(`input[name="fi-${q.kunci}"]:checked`)].map((x) => x.value);
    } else {
      pengisiForm.jawaban[q.kunci] = $("fi-" + q.kunci).value.trim();
    }
  }
}

// Cek di browser (server mengecek lagi)
function periksaBagianIsi() {
  for (const q of pertanyaanBagian(pengisiForm.bagian)) {
    const v = pengisiForm.jawaban[q.kunci];
    const kosong = v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
    if (q.wajib && kosong) return { q, pesan: `"${q.judul}" wajib diisi.` };
    if (!kosong && q.tipe === "angka") {
      const n = Number(String(v).replace(",", "."));
      if (Number.isNaN(n)) return { q, pesan: `"${q.judul}" harus berupa angka.` };
      if (q.pengaturan.min != null && n < q.pengaturan.min) return { q, pesan: `"${q.judul}" minimal ${q.pengaturan.min}.` };
      if (q.pengaturan.max != null && n > q.pengaturan.max) return { q, pesan: `"${q.judul}" maksimal ${q.pengaturan.max}.` };
    }
  }
  return null;
}

// Bagian berikutnya (aturan sama dengan periksa_isi_form di database):
// lompat dari jawaban > "lanjut" bagian > bagian sesudahnya > kirim
function bagianBerikut() {
  const daftarB = bagianIsi();
  const b = daftarB[pengisiForm.bagian];
  let tujuan = null;
  for (const q of pertanyaanBagian(pengisiForm.bagian)) {
    const v = pengisiForm.jawaban[q.kunci];
    if ((q.tipe === "pilihan_ganda" || q.tipe === "dropdown") && v && q.lompat[v]) tujuan = q.lompat[v];
  }
  tujuan = tujuan || b.lanjut || daftarB[pengisiForm.bagian + 1]?.kunci || "kirim";
  if (tujuan === "kirim") return "kirim";
  const i = daftarB.findIndex((x) => x.kunci === tujuan);
  return i < 0 || pengisiForm.riwayat.includes(i) || i === pengisiForm.bagian ? "kirim" : i;
}

async function majuIsiForm() {
  bacaJawabanBagian();
  const salah = periksaBagianIsi();
  if (salah) {
    $("isi-form-pesan").textContent = salah.pesan;
    document.querySelector(`[data-k="${salah.q.kunci}"], [data-unggah="${salah.q.kunci}"]`)?.focus?.();
    Suara.batal();
    return;
  }
  const berikut = bagianBerikut();
  if (berikut === "kirim") { kirimIsiForm(); return; }
  pengisiForm.riwayat.push(pengisiForm.bagian);
  pengisiForm.bagian = berikut;
  Suara.klik();
  gambarBagianIsi();
}

function kembaliIsiForm() {
  bacaJawabanBagian();
  pengisiForm.bagian = pengisiForm.riwayat.pop();
  Suara.batal();
  gambarBagianIsi();
}

// Jawaban yang dikirim: hanya dari bagian yang benar-benar dilewati
function jawabanTerkirim() {
  const dilewati = [...pengisiForm.riwayat, pengisiForm.bagian].map((i) => bagianIsi()[i].kunci);
  const isi = {};
  for (const q of pengisiForm.info.pertanyaan) {
    if (!dilewati.includes(q.bagian_kunci)) continue;
    const v = pengisiForm.jawaban[q.kunci];
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) continue;
    isi[q.kunci] = v;
  }
  return isi;
}

async function kirimIsiForm() {
  const tombol = $("isi-form-maju");
  tombol.disabled = true;
  tombol.textContent = "MENGIRIM...";
  const id = pengisiForm.info.id;
  let hasil;
  if (pengisiForm.modeEdit) {
    const simpanan = tokenTersimpan(id);
    hasil = await panggilFormRPC("ubah_jawaban", { p_form_id: id, p_nim: pengisiForm.nim, p_token: simpanan?.token, p_isi: jawabanTerkirim() });
  } else {
    hasil = await panggilFormRPC("kirim_jawaban", { p_form_id: id, p_nim: pengisiForm.nim, p_perangkat: kodePerangkat(), p_isi: jawabanTerkirim() });
  }
  tombol.disabled = false;
  if (hasil.error) {
    $("isi-form-pesan").textContent = pesanGagalForm(hasil.error);
    tombol.textContent = pengisiForm.modeEdit ? "SIMPAN PERUBAHAN" : "KIRIM";
    Suara.batal();
    return;
  }
  if (hasil.data?.token) simpanLokal(kunciLokalForm(id), JSON.stringify({ nim: pengisiForm.nim, token: hasil.data.token }));
  $("isi-form-terima-kasih").textContent = pengisiForm.modeEdit ? "Perubahan jawabanmu sudah tersimpan." : pengisiForm.info.pesan_terima_kasih;
  $("isi-form-edit-selesai").hidden = !(pengisiForm.info.mode === "sekali" && tokenTersimpan(id));
  $("isi-form-lagi").hidden = pengisiForm.info.mode !== "berkali";
  pasangSprite($("sprite-form-selesai"), karakterAcak(), "happy");
  langkahIsiForm("selesai");
  Suara.start();
  window.scrollTo({ top: 0 });
}

// Unggah file untuk satu pertanyaan
async function unggahFileIsi(input) {
  const kunci = input.dataset.unggah;
  const file = input.files[0];
  const status = $("st-" + kunci);
  if (!file) return;
  status.textContent = "";
  if (!TIPE_FILE_FORM.includes(file.type)) { status.textContent = "Tipe file tidak diizinkan. Pakai PDF, JPG, PNG, atau DOCX."; input.value = ""; Suara.batal(); return; }
  if (file.size > MAKS_FILE_FORM) { status.textContent = "File terlalu besar (maksimal 10 MB)."; input.value = ""; Suara.batal(); return; }
  if ((pengisiForm.jawaban[kunci] || []).length >= 5) { status.textContent = "Maksimal 5 file per pertanyaan."; input.value = ""; return; }
  status.textContent = "Mengunggah...";
  const izin = await panggilFormRPC("izin_unggah_form", { p_form_id: pengisiForm.info.id, p_nim: pengisiForm.nim, p_perangkat: kodePerangkat(),
    p_kunci: kunci, p_nama_file: file.name, p_ukuran: file.size, p_tipe: file.type });
  if (izin.error) { status.textContent = pesanGagalForm(izin.error); input.value = ""; Suara.batal(); return; }
  if (!MODE_PRATINJAU) {
    const { error } = await sb.storage.from("form-unggahan").upload(izin.data.path, file, { contentType: file.type });
    if (error) { status.textContent = pesanGagalForm(error); input.value = ""; Suara.batal(); return; }
  }
  bacaJawabanBagian(); // simpan isian lain dulu sebelum digambar ulang
  pengisiForm.jawaban[kunci] = [...(pengisiForm.jawaban[kunci] || []), izin.data.id];
  pengisiForm.namaFile[izin.data.id] = file.name;
  gambarBagianIsi();
  $("st-" + kunci).textContent = "✓ Terunggah: " + file.name;
  Suara.klik();
}

function lepasFileIsi(tombol) {
  const kunci = tombol.dataset.k;
  bacaJawabanBagian();
  pengisiForm.jawaban[kunci] = (pengisiForm.jawaban[kunci] || []).filter((id) => String(id) !== tombol.dataset.hapusFile);
  gambarBagianIsi();
}


// ---------- 7. MODE PRATINJAU (tiruan fungsi database) ----------

function pratinjauSimpanForm(f, bagian, pertanyaan) {
  let id = f.id;
  if (!id) {
    id = Math.max(0, ...DATA_CONTOH.form.map((x) => x.id)) + 1;
    DATA_CONTOH.form.unshift({ ...f, id, dibuat_oleh: "u1", dibuat: new Date().toISOString() });
  } else Object.assign(DATA_CONTOH.form.find((x) => x.id === id), f);
  DATA_CONTOH.form_bagian = DATA_CONTOH.form_bagian.filter((b) => b.form_id !== id).concat(bagian.map((b) => ({ ...b, form_id: id })));
  DATA_CONTOH.form_pertanyaan = DATA_CONTOH.form_pertanyaan.filter((q) => q.form_id !== id).concat(pertanyaan.map((q) => ({ ...q, form_id: id })));
  return id;
}

const PRATINJAU_FORM = {
  info_form({ p_form_id }) {
    const f = DATA_CONTOH.form.find((x) => x.id === p_form_id);
    if (!f) return { ada: false };
    const jumlah = DATA_CONTOH.form_jawaban.filter((j) => j.form_id === f.id).length;
    const status = statusForm(f, jumlah);
    const terlihat = status === "buka" || status === "penuh";
    return { ada: true, id: f.id, judul: f.judul, deskripsi: f.deskripsi, header_path: f.header_path, status, mode: f.mode,
      buka_mulai: f.buka_mulai, buka_sampai: f.buka_sampai, pesan_terima_kasih: f.pesan_terima_kasih,
      sisa_kuota: f.kuota ? Math.max(f.kuota - jumlah, 0) : null,
      bagian: terlihat ? DATA_CONTOH.form_bagian.filter((b) => b.form_id === f.id) : [],
      pertanyaan: terlihat ? DATA_CONTOH.form_pertanyaan.filter((q) => q.form_id === f.id) : [] };
  },
  cek_nim_form({ p_form_id, p_nim }) {
    const a = DATA_CONTOH.anggota.find((x) => x.nim === p_nim);
    if (!a) return { gagal: true, pesan: `NIM ${p_nim} tidak terdaftar di data angkatan. Periksa lagi, atau isi data diri dulu di #isi-data.` };
    return { ok: true, nim: p_nim, nama: samarkanNama(a.nama), sudah: DATA_CONTOH.form_jawaban.some((j) => j.form_id === p_form_id && j.nim === p_nim) };
  },
  izin_unggah_form({ p_ukuran, p_tipe }) {
    if (p_ukuran > MAKS_FILE_FORM) throw new Error("File terlalu besar (maksimal 10 MB).");
    if (!TIPE_FILE_FORM.includes(p_tipe)) throw new Error("Tipe file tidak diizinkan. Pakai PDF, JPG, PNG, atau DOCX.");
    const id = Date.now();
    return { id, path: "pratinjau/" + id };
  },
  kirim_jawaban({ p_form_id, p_nim, p_isi }) {
    const f = DATA_CONTOH.form.find((x) => x.id === p_form_id);
    const jumlah = DATA_CONTOH.form_jawaban.filter((j) => j.form_id === f.id).length;
    const status = statusForm(f, jumlah);
    if (status !== "buka") throw new Error(status === "penuh" ? "Kuota form sudah penuh." : "Form sudah ditutup.");
    if (f.mode === "sekali" && DATA_CONTOH.form_jawaban.some((j) => j.form_id === f.id && j.nim === p_nim))
      throw new Error("NIM ini sudah mengisi form ini. Pakai EDIT JAWABAN dari HP yang dipakai mengisi.");
    const a = DATA_CONTOH.anggota.find((x) => x.nim === p_nim);
    const token = "pratinjau-" + Date.now();
    DATA_CONTOH.form_jawaban.push({ id: Date.now(), form_id: f.id, nim: p_nim, nama: a.nama, jurusan: a.jurusan,
      no_hp: f.data_anggota === "kontak" ? a.no_hp : null, id_line: f.data_anggota === "kontak" ? a.id_line : null,
      isi: p_isi, dikirim: new Date().toISOString(), token });
    return { ok: true, token: f.mode === "sekali" ? token : null };
  },
  ambil_jawaban_saya({ p_form_id, p_token }) {
    const j = DATA_CONTOH.form_jawaban.find((x) => x.form_id === p_form_id && x.token === p_token);
    return j ? { ok: true, isi: j.isi, unggahan: [] } : { gagal: true, pesan: "Jawaban tidak ditemukan di perangkat ini." };
  },
  ubah_jawaban({ p_form_id, p_token, p_isi }) {
    const j = DATA_CONTOH.form_jawaban.find((x) => x.form_id === p_form_id && x.token === p_token);
    if (!j) throw new Error("Jawaban tidak ditemukan di perangkat ini.");
    j.isi = p_isi; j.diubah = new Date().toISOString();
    return { ok: true };
  },
  lapor_bukan_saya() { return { ok: true }; },
};


// ---------- 8. PASANG SEMUA TOMBOL ----------

function pasangForm() {
  // Pengurus
  $("form-tombol-masuk").addEventListener("click", () => $("tombol-masuk").click());
  $("form-baru").addEventListener("click", () => bukaEditorForm(null, ""));
  $("fm-template").addEventListener("change", (e) => {
    if (e.target.value) bukaEditorForm(null, e.target.value);
    e.target.value = "";
  });
  $("daftar-form").addEventListener("click", aksiKartuForm);
  // Editor
  $("fe-bagian").addEventListener("input", ubahIsianEditor);
  $("fe-bagian").addEventListener("change", ubahIsianEditor);
  $("form-editor").addEventListener("click", klikEditor);
  $("fe-header-file").addEventListener("change", unggahHeaderForm);
  $("fe-header-hapus").addEventListener("click", () => { dataForm.edit.form.header_path = null; tampilkanHeaderEditor(); });
  $("fe-simpan").addEventListener("click", simpanEditorForm);
  $("fe-batal").addEventListener("click", batalEditorForm);
  $("fe-hapus").addEventListener("click", hapusFormIni);
  // Hasil
  $("hasil-kembali").addEventListener("click", () => { Suara.batal(); bukaForm(); });
  document.querySelectorAll("#form-hasil .tab-modul button").forEach((b) => b.addEventListener("click", () => { Suara.klik(); gantiTabHasil(b.dataset.tab); }));
  $("hasil-xlsx").addEventListener("click", () => unduhHasilForm("xlsx"));
  $("hasil-csv").addEventListener("click", () => unduhHasilForm("csv"));
  $("isi-hasil-form").addEventListener("click", (e) => {
    const t = e.target.closest("button[data-aksi]");
    if (!t) return;
    if (t.dataset.aksi === "unduh-file") unduhFileJawaban(Number(t.dataset.file));
    if (t.dataset.aksi === "hapus-jawaban") hapusJawabanForm(Number(t.closest("tr").dataset.id));
    if (t.dataset.aksi === "salin-belum") salinBelumForm();
  });
  // Halaman isi (massa)
  $("isi-form-cek").addEventListener("submit", cekNimIsiForm);
  $("isi-form-bukan").addEventListener("click", () => { $("isi-form-lapor").hidden = false; $("isi-form-lapor-pesan").focus(); });
  $("isi-form-lapor-kirim").addEventListener("click", laporBukanSaya);
  $("isi-form-lanjut").addEventListener("click", () => { pengisiForm.modeEdit = false; pengisiForm.jawaban = {}; mulaiIsiForm(); });
  $("isi-form-edit-lama").addEventListener("click", mulaiEditJawaban);
  $("isi-form-edit-selesai").addEventListener("click", mulaiEditJawaban);
  $("isi-form-lagi").addEventListener("click", () => bukaIsiFormPublik());
  $("isi-form-maju").addEventListener("click", majuIsiForm);
  $("isi-form-kembali").addEventListener("click", kembaliIsiForm);
  $("isi-form-pertanyaan").addEventListener("change", (e) => { if (e.target.dataset.unggah) unggahFileIsi(e.target); });
  $("isi-form-pertanyaan").addEventListener("click", (e) => { const t = e.target.closest("[data-hapus-file]"); if (t) lepasFileIsi(t); });
}
