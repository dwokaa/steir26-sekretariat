/* ============================================================
   arsip.js — Modul Arsip ("VAULT"), khusus pengurus
   ------------------------------------------------------------
   Isi file ini, berurutan:
     1. Data & pembantu
     2. Muat data, kuota, buka modul
     3. Slot kategori + daftar berkas
     4. Kompresi gambar (di browser, sebelum unggah)
     5. Unggah
     6. Unduh & hapus
     7. Pasang semua tombol
   File asli disimpan di Supabase Storage bucket "arsip" (privat);
   data tiap file (nama, kategori, ukuran) di tabel "berkas".
   ============================================================ */


// ---------- 1. DATA & PEMBANTU ----------

// Kategori sesuai BRIEF (harus sama dengan daftar di supabase/modul-arsip.sql)
const KATEGORI_ARSIP = [
  { nama: "Surat keluar", ikon: "✉" },
  { nama: "Surat masuk",  ikon: "📨" },
  { nama: "Proposal",     ikon: "📘" },
  { nama: "LPJ",          ikon: "📗" },
  { nama: "RAB",          ikon: "💰" },
  { nama: "Notulen",      ikon: "📝" },
  { nama: "Juknis/SOP",   ikon: "📜" },
  { nama: "Data massa",   ikon: "👥" },
  { nama: "Desain/logo",  ikon: "🎨" },
  { nama: "Dokumentasi",  ikon: "📷" },
];

const KUOTA_BYTE = 1024 * 1024 * 1024;   // paket gratis Supabase: 1 GB storage
const MAKS_FILE = 50 * 1024 * 1024;      // batas per file: 50 MB

const dataArsip = {
  daftar: [],        // semua baris tabel berkas
  kategori: "",      // kategori yang sedang dipilih ("" = semua)
  terpakai: null,    // byte storage terpakai (null = belum tahu)
  siap: true,        // false = modul-arsip.sql belum dipasang
};

// Byte → teks mudah dibaca: "1,4 MB"
function ukuranTeks(byte) {
  if (byte == null) return "-";
  if (byte < 1024) return byte + " B";
  if (byte < 1024 * 1024) return (byte / 1024).toLocaleString("id-ID", { maximumFractionDigits: 0 }) + " KB";
  return (byte / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " MB";
}

// Nama file → aman untuk lokasi storage (hanya huruf, angka, titik, minus, garis bawah)
function namaAman(nama) {
  return nama.normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-80);
}


// ---------- 2. MUAT DATA, KUOTA, BUKA MODUL ----------

async function muatDataArsip() {
  if (MODE_PRATINJAU) {
    if (!dataArsip.daftar.length) dataArsip.daftar = structuredClone(DATA_CONTOH.berkas);
    dataArsip.terpakai = dataArsip.daftar.reduce((n, b) => n + b.ukuran, 0) + 2_400_000; // + contoh file tanda tangan
    return;
  }
  const { data, error } = await sb.from("berkas").select("*").order("dibuat", { ascending: false });
  dataArsip.siap = !error;
  dataArsip.daftar = data || [];
  if (error) { console.error("Arsip:", error.message); return; }
  const kuota = await sb.rpc("pemakaian_storage");
  dataArsip.terpakai = kuota.error ? null : Number(kuota.data);
}

async function bukaArsip() {
  const boleh = bolehMengubah();
  $("arsip-terkunci").hidden = boleh;
  $("arsip-isi").hidden = !boleh;
  if (!boleh) { pasangSprite($("sprite-arsip-kunci"), karakterAcak(), "sleep"); return; }
  await muatDataArsip();
  $("arsip-belum").hidden = dataArsip.siap;
  for (const id of ["kuota-arsip", "slot-kategori", "alat-arsip"]) $(id).hidden = !dataArsip.siap;
  gambarArsip();
}

function gambarArsip() {
  tampilkanKuota();
  isiPilihanAngkatan();
  tampilkanSlotKategori();
  tampilkanDaftarArsip();
}

function tampilkanKuota() {
  const pakai = dataArsip.terpakai;
  if (pakai == null) { $("teks-kuota").textContent = "tidak diketahui"; $("isi-kuota").style.width = "0"; return; }
  const persen = Math.min(100, (pakai / KUOTA_BYTE) * 100);
  $("teks-kuota").textContent = `${ukuranTeks(pakai)} / 1 GB (${persen.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%)`;
  $("isi-kuota").style.width = Math.max(persen, 0.5) + "%";
  $("kuota-arsip").dataset.level = persen >= 90 ? "penuh" : persen >= 75 ? "waspada" : "aman";
  $("ket-kuota").textContent = persen >= 90
    ? "⚠ Storage hampir penuh. Hapus berkas lama/dobel, atau pertimbangkan Supabase Pro (uang kas)."
    : persen >= 75 ? "Storage mulai penuh. Kompres PDF besar sebelum diunggah." : "Termasuk gambar tanda tangan modul Surat.";
}

// Pilihan angkatan: dari data + "2026"
function isiPilihanAngkatan() {
  const semua = [...new Set(["2026", ...dataArsip.daftar.map((b) => b.angkatan)])].sort().reverse();
  const sekarang = $("ar-filter-angkatan").value;
  $("ar-filter-angkatan").innerHTML = `<option value="">Semua</option>` + semua.map((a) => `<option>${aman(a)}</option>`).join("");
  $("ar-filter-angkatan").value = semua.includes(sekarang) ? sekarang : "";
  $("daftar-angkatan").innerHTML = semua.map((a) => `<option value="${aman(a)}">`).join("");
}


// ---------- 3. SLOT KATEGORI + DAFTAR BERKAS ----------

function tampilkanSlotKategori() {
  const jumlah = (k) => dataArsip.daftar.filter((b) => !k || b.kategori === k).length;
  const slot = [{ nama: "", ikon: "🗃", label: "Semua" }, ...KATEGORI_ARSIP];
  $("slot-kategori").innerHTML = slot.map((k) => `
    <button type="button" class="slot${dataArsip.kategori === k.nama ? " aktif" : ""}" data-kategori="${aman(k.nama)}" aria-pressed="${dataArsip.kategori === k.nama}">
      <span class="ikon-slot" aria-hidden="true">${k.ikon}</span>
      <span class="nama-slot">${aman(k.label || k.nama)}</span>
      <span class="jumlah-slot">${jumlah(k.nama)}</span>
    </button>`).join("");
}

function tampilkanDaftarArsip() {
  const cari = $("ar-cari").value.trim().toLowerCase();
  const angkatan = $("ar-filter-angkatan").value;
  const daftar = dataArsip.daftar.filter((b) =>
    (!dataArsip.kategori || b.kategori === dataArsip.kategori) &&
    (!angkatan || b.angkatan === angkatan) &&
    (!cari || (b.nama + " " + (b.keterangan || "")).toLowerCase().includes(cari)));

  if (!daftar.length) {
    // Keadaan kosong: karakter (bingung kalau hasil cari kosong, tidur kalau arsip memang kosong)
    const adaIsi = dataArsip.daftar.length > 0;
    $("daftar-arsip").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-arsip"></div><p>${adaIsi ? "Tidak ada berkas yang cocok." : "Arsip masih kosong. Klik + UNGGAH BERKAS."}</p></div>`;
    pasangSprite($("sprite-kosong-arsip"), karakterAcak(), adaIsi ? "panic" : "sleep");
    return;
  }
  $("daftar-arsip").innerHTML = `
    <table class="tabel-surat tabel-arsip">
      <thead><tr><th>Nama berkas</th><th>Kategori</th><th>Angkatan</th><th>Ukuran</th><th>Diunggah</th><th></th></tr></thead>
      <tbody>${daftar.map((b) => `
        <tr>
          <td data-label="Nama"><b class="nama-berkas">${aman(b.nama)}</b>${b.keterangan ? `<br><small>${aman(b.keterangan)}</small>` : ""}</td>
          <td data-label="Kategori">${aman(b.kategori)}</td>
          <td data-label="Angkatan">${aman(b.angkatan)}</td>
          <td data-label="Ukuran" class="sel-nomor">${ukuranTeks(b.ukuran)}${b.ukuran_asli > b.ukuran ? `<br><small class="hemat">hemat ${Math.round((1 - b.ukuran / b.ukuran_asli) * 100)}%</small>` : ""}</td>
          <td data-label="Diunggah">${aman(tanggalPendek(b.dibuat.slice(0, 10)))}</td>
          <td><div class="sel-aksi">
            <button type="button" class="tombol tombol-kecil tombol-biru" data-unduh="${b.id}">UNDUH</button>
            <button type="button" class="tombol tombol-kecil tombol-merah" data-hapus="${b.id}">HAPUS</button>
          </div></td>
        </tr>`).join("")}
      </tbody>
    </table>`;
}


// ---------- 4. KOMPRESI GAMBAR ----------
// Foto diperkecil (sisi terpanjang maks 2000 px) lalu disimpan ulang sebagai JPEG kualitas 82%.
// PNG (bisa transparan, misalnya logo) disimpan sebagai WebP supaya transparansinya tidak hilang.
// Kalau hasilnya malah lebih besar, file asli yang dipakai. PDF & file lain tidak diubah.

const BISA_DIKOMPRES = ["image/jpeg", "image/png", "image/webp"];

// Batas waktu: kalau browser terlalu lama mengompres, unggah file asli saja
function denganBatasWaktu(janji, ms) {
  return Promise.race([janji, new Promise((_, gagal) => setTimeout(() => gagal(new Error("terlalu lama")), ms))]);
}

async function kompresGambar(file) {
  if (!BISA_DIKOMPRES.includes(file.type) || file.size < 300 * 1024) return file;
  try {
    return await denganBatasWaktu(prosesKompres(file), 15000);
  } catch {
    return file; // gagal / terlalu lama: unggah apa adanya
  }
}

async function prosesKompres(file) {
  const alamat = URL.createObjectURL(file);
  try {
    // Pakai <img> (bukan createImageBitmap) supaya foto HP otomatis diputar sesuai orientasinya
    const gambar = new Image();
    await new Promise((selesai, gagal) => {
      gambar.onload = selesai;
      gambar.onerror = gagal;
      gambar.src = alamat;
    });
    const skala = Math.min(1, 2000 / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    kanvas.getContext("2d").drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    const tipe = file.type === "image/png" ? "image/webp" : "image/jpeg";
    const blob = await new Promise((r) => kanvas.toBlob(r, tipe, 0.82));
    if (!blob || blob.size >= file.size || blob.type !== tipe) return file; // tidak lebih kecil / browser tidak mendukung
    const ekstensi = tipe === "image/webp" ? ".webp" : ".jpg";
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ekstensi, { type: tipe });
  } finally {
    URL.revokeObjectURL(alamat);
  }
}


// ---------- 5. UNGGAH ----------

function bukaFormArsip() {
  $("ar-file").value = "";
  $("ar-kategori").value = dataArsip.kategori || $("ar-kategori").value || "Surat keluar";
  $("ar-keterangan").value = "";
  $("ar-antrean").innerHTML = "";
  $("pesan-arsip").textContent = "";
  $("form-arsip").hidden = false;
  $("form-arsip").scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "start" });
}

async function unggahArsip(e) {
  e.preventDefault();
  const file = [...$("ar-file").files];
  const pesan = $("pesan-arsip");
  if (!file.length) { pesan.textContent = "Pilih file dulu."; Suara.batal(); return; }
  const kategori = $("ar-kategori").value;
  const angkatan = $("ar-angkatan").value.trim() || "2026";
  const keterangan = $("ar-keterangan").value.trim() || null;
  const kompres = $("ar-kompres").checked;

  // Satu baris status per file
  $("ar-antrean").innerHTML = file.map((f, i) => `<li id="antre-${i}">${aman(f.name)} <span>menunggu...</span></li>`).join("");
  const status = (i, teks, kelas = "") => {
    const s = $("antre-" + i).querySelector("span");
    s.textContent = teks;
    s.className = kelas;
  };
  $("arsip-kirim").disabled = true;
  pesan.textContent = "";
  let berhasil = 0;

  for (const [i, asli] of file.entries()) {
    const f = kompres ? await kompresGambar(asli) : asli;
    if (f.size > MAKS_FILE) {
      // Jawaban Deo R1: PDF tidak dikompres di website; arahkan ke ilovepdf.com
      const saran = /\.pdf$/i.test(f.name) ? ". Kecilkan dulu di ilovepdf.com/id/compress_pdf, lalu unggah lagi" : "";
      status(i, `terlalu besar (${ukuranTeks(f.size)}, maks 50 MB)${saran}`, "gagal");
      continue;
    }
    if (dataArsip.terpakai != null && dataArsip.terpakai + f.size > KUOTA_BYTE) { status(i, "kuota storage penuh", "gagal"); continue; }
    status(i, f !== asli ? `mengunggah (${ukuranTeks(asli.size)} → ${ukuranTeks(f.size)})...` : `mengunggah (${ukuranTeks(f.size)})...`);

    // Lokasi unik di bucket: kategori/waktu-nama
    const path = `${namaAman(kategori)}/${Date.now()}-${namaAman(f.name)}`;
    const baris = { nama: f.name, kategori, angkatan, keterangan, path, tipe: f.type || null, ukuran: f.size, ukuran_asli: asli.size };

    if (MODE_PRATINJAU) {
      Object.assign(baris, { id: Date.now() + i, dibuat: new Date().toISOString(), urlContoh: URL.createObjectURL(f) });
    } else {
      const up = await sb.storage.from("arsip").upload(path, f, { contentType: f.type || "application/octet-stream" });
      if (up.error) { status(i, "gagal: " + up.error.message, "gagal"); continue; }
      const { data: hasil, error } = await sb.from("berkas").insert(baris).select().single();
      if (error) {
        await sb.storage.from("arsip").remove([path]); // jangan tinggalkan file tanpa data
        status(i, "gagal: " + error.message, "gagal");
        continue;
      }
      Object.assign(baris, hasil);
    }
    dataArsip.daftar.unshift(baris);
    if (dataArsip.terpakai != null) dataArsip.terpakai += f.size;
    status(i, f !== asli ? `✔ selesai, hemat ${Math.round((1 - f.size / asli.size) * 100)}%` : "✔ selesai", "berhasil");
    berhasil++;
  }

  $("arsip-kirim").disabled = false;
  $("ar-file").value = "";
  if (berhasil) { Suara.selesai(); kabar(`${berhasil} BERKAS TERSIMPAN`); } else Suara.batal();
  gambarArsip();
}


// ---------- 6. UNDUH & HAPUS ----------

async function unduhBerkas(id) {
  const b = dataArsip.daftar.find((x) => x.id === id);
  if (!b) return;
  Suara.klik();
  let url = b.urlContoh;
  if (!MODE_PRATINJAU) {
    // Link sementara (60 detik) karena bucket privat
    const { data, error } = await sb.storage.from("arsip").createSignedUrl(b.path, 60, { download: b.nama });
    if (error) { kabar("GAGAL UNDUH"); console.error(error.message); return; }
    url = data.signedUrl;
  }
  if (!url) { kabar("CONTOH: TIDAK ADA FILE"); return; }
  const a = document.createElement("a");
  a.href = url;
  a.download = b.nama;
  document.body.append(a);
  a.click();
  a.remove();
}

async function hapusBerkas(id) {
  const b = dataArsip.daftar.find((x) => x.id === id);
  if (!b) return;
  if (!confirm(`Hapus "${b.nama}" dari arsip? File akan hilang permanen.`)) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("berkas").delete().eq("id", id);
    if (error) { kabar("GAGAL HAPUS"); console.error(error.message); return; }
    await sb.storage.from("arsip").remove([b.path]);
  }
  dataArsip.daftar = dataArsip.daftar.filter((x) => x.id !== id);
  if (dataArsip.terpakai != null) dataArsip.terpakai = Math.max(0, dataArsip.terpakai - b.ukuran);
  Suara.batal();
  kabar("BERKAS DIHAPUS");
  gambarArsip();
}


// ---------- 7. PASANG SEMUA TOMBOL ----------

function pasangArsip() {
  $("ar-kategori").innerHTML = KATEGORI_ARSIP.map((k) => `<option>${aman(k.nama)}</option>`).join("");
  $("arsip-tombol-masuk").addEventListener("click", klikTombolAkun);
  $("arsip-unggah").addEventListener("click", () => { Suara.klik(); bukaFormArsip(); });
  $("arsip-batal").addEventListener("click", () => { Suara.batal(); $("form-arsip").hidden = true; });
  $("form-arsip").addEventListener("submit", unggahArsip);
  $("ar-cari").addEventListener("input", tampilkanDaftarArsip);
  $("ar-filter-angkatan").addEventListener("change", tampilkanDaftarArsip);
  $("slot-kategori").addEventListener("click", (e) => {
    const slot = e.target.closest("[data-kategori]");
    if (!slot) return;
    Suara.klik();
    dataArsip.kategori = slot.dataset.kategori;
    tampilkanSlotKategori();
    tampilkanDaftarArsip();
  });
  $("daftar-arsip").addEventListener("click", (e) => {
    const unduh = e.target.closest("[data-unduh]");
    const hapus = e.target.closest("[data-hapus]");
    if (unduh) unduhBerkas(Number(unduh.dataset.unduh));
    if (hapus) hapusBerkas(Number(hapus.dataset.hapus));
  });
}
