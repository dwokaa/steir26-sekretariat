// ============================================================
// surat.js — Modul Surat ("MAIL ROOM")
// ------------------------------------------------------------
// Isi file ini, berurutan:
//   1. Data & pembantu kecil
//   2. Ambil data (pratinjau: DATA_CONTOH, atau Supabase)
//   3. Membuka layar & tab
//   4. Formulir TULIS: isi form <-> objek surat
//   5. Membuat HTML kertas surat (dipakai pratinjau, cetak, dan Word)
//   6. Simpan, ambil nomor, setujui, hapus
//   7. Cetak / PDF dan unduh Word
//   8. Mail merge (CSV)
//   9. Buku agenda + surat masuk
//  10. Template
//  11. Tanda tangan
//  12. Pasang semua tombol
//
// Aturan sebenarnya (siapa boleh apa, nomor anti-bentrok) dijaga di server:
// supabase/modul-surat.sql. Di sini hanya tampilan dan pemanggilnya.
// ============================================================


// ---------- 1. DATA & PEMBANTU ----------

const dataSurat = {
  surat: [],        // surat keluar + masuk
  template: [],     // template_surat
  ttd: [],          // tanda_tangan
  urlTtd: {},       // id tanda tangan -> alamat gambar sementara
  aktif: null,      // surat yang sedang dibuka di tab TULIS
  merge: [],        // baris CSV untuk mail merge
  posisiMerge: 0,   // penerima yang sedang dipratinjau
  filter: "semua",  // filter buku agenda
  sudahDimuat: false,
  masukAktif: null, // surat masuk yang sedang diedit
  templateAktif: null,
};

// Id sementara untuk mode pratinjau (data hanya di memori)
let idSementara = 1000;

const BULAN_ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const PENGIRIM_BAWAAN = "Sekretariat Angkatan STEI-R 2026";
const ALAMAT_KOP = "Jl. Ganesa No. 10, Bandung 40132"; // jawaban Deo S5 (12 Des 2026)

// Nilai sebuah elemen form (singkatan)
const nilai = (id) => $(id).value;

// Salin objek supaya perubahan form tidak langsung mengubah data asli
const salin = (o) => JSON.parse(JSON.stringify(o));

// Ubah teks biasa jadi HTML aman, baris baru jadi <br>
function htmlTeks(teks) {
  return aman(teks).replace(/\n/g, "<br>");
}

// "2026-12-19" -> "19 Desember 2026"
function tanggalPanjang(tgl) {
  if (!tgl) return "";
  return new Date(tgl + "T00:00:00Z").toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

// Contoh bentuk nomor sebelum nomor asli diberikan: "…/STEI-R/XII/2026"
// Bulan & tahun nomor = hari tombol AMBIL NOMOR ditekan (jawaban Deo S2), bukan tanggal surat
function nomorSementara() {
  const d = new Date(tanggalHariIniWIB() + "T00:00:00Z");
  return `…/STEI-R/${BULAN_ROMAWI[d.getUTCMonth()]}/${d.getUTCFullYear()}`;
}

// Pesan kecil melayang di bawah layar (misal "TERSIMPAN!")
function kabar(teks) {
  let el = $("kabar");
  if (!el) {
    el = document.createElement("div");
    el.id = "kabar";
    el.className = "kabar";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = teks;
  el.classList.remove("tampil");
  void el.offsetWidth;          // trik agar animasi bisa diulang
  el.classList.add("tampil");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("tampil"), 2200); // hilang setelah 2,2 detik
}

// Status surat dalam kata-kata
function statusSurat(s) {
  if (s.arah === "masuk") return "MASUK";
  if (!s.nomor) return "DRAF";
  if (s.perlu_persetujuan && !s.disetujui_oleh) return "MENUNGGU";
  return "BERNOMOR";
}

// Apakah kertas perlu tanda air "DRAF"?
function masihDraf(s) {
  return !s.nomor || (s.perlu_persetujuan && !s.disetujui_oleh);
}


// ---------- 2. AMBIL DATA ----------

async function muatDataSurat() {
  if (MODE_PRATINJAU) {
    if (!dataSurat.sudahDimuat) {
      dataSurat.surat = salin(DATA_CONTOH.surat);
      dataSurat.template = salin(DATA_CONTOH.template_surat);
      dataSurat.ttd = salin(DATA_CONTOH.tanda_tangan);
    }
    dataSurat.sudahDimuat = true;
    return true;
  }

  const [s, t, d] = await Promise.all([
    sb.from("surat").select("*").order("tanggal", { ascending: false }).order("id", { ascending: false }),
    sb.from("template_surat").select("*").order("urut"),
    sb.from("tanda_tangan").select("*").order("nama"),
  ]);

  // Tabel belum ada = modul-surat.sql belum dijalankan
  const galat = s.error || t.error || d.error;
  if (galat) {
    console.error("Modul Surat:", galat.message);
    return false;
  }
  dataSurat.surat = s.data;
  dataSurat.template = t.data;
  dataSurat.ttd = d.data;

  // Gambar tanda tangan disimpan privat: minta alamat sementara (berlaku 1 jam)
  dataSurat.urlTtd = {};
  if (dataSurat.ttd.length) {
    const { data: url } = await sb.storage.from("ttd").createSignedUrls(dataSurat.ttd.map((x) => x.berkas), 3600);
    (url || []).forEach((u, i) => { if (u.signedUrl) dataSurat.urlTtd[dataSurat.ttd[i].id] = u.signedUrl; });
  }
  dataSurat.sudahDimuat = true;
  return true;
}


// ---------- 3. MEMBUKA LAYAR & TAB ----------

// Dipanggil app.js setiap kali menu "Surat" dibuka
async function bukaSurat() {
  const boleh = bolehMengubah();
  $("surat-terkunci").hidden = boleh;
  $("surat-isi").hidden = true;
  $("surat-belum-siap").hidden = true;

  if (!boleh) {
    pasangSprite($("sprite-surat-kunci"), karakterAcak(), "panic");
    return;
  }

  const siap = await muatDataSurat();
  if (!siap) {
    $("surat-belum-siap").hidden = false;
    pasangSprite($("sprite-surat-siap"), karakterAcak(), "sleep");
    return;
  }

  $("surat-isi").hidden = false;
  isiPilihanTemplate();
  isiPilihanTtd();
  if (!dataSurat.aktif) suratBaru(); else isiForm(dataSurat.aktif);
  tampilkanDaftarSurat();
  tampilkanDaftarTemplate();
  tampilkanDaftarTtd();
}

function gantiTab(nama) {
  document.querySelectorAll("#surat-isi .tab-modul button").forEach((b) => {
    const aktif = b.dataset.tab === nama;
    b.classList.toggle("aktif", aktif);
    b.setAttribute("aria-selected", aktif);
  });
  document.querySelectorAll("#surat-isi .tab-isi").forEach((p) => { p.hidden = p.id !== "tab-" + nama; });
}


// ---------- 4. FORMULIR TULIS ----------

// Isi <select> template
function isiPilihanTemplate() {
  $("f-template").innerHTML = `<option value="">— tanpa template —</option>` +
    dataSurat.template.map((t) => `<option value="${t.id}">${aman(t.nama)}</option>`).join("");
}

// Isi <select> gambar tanda tangan (kiri & kanan)
function isiPilihanTtd() {
  const opsi = `<option value="">— tanpa gambar —</option>` +
    dataSurat.ttd.map((d) => `<option value="${d.id}">${aman(d.nama)}${d.jabatan ? " · " + aman(d.jabatan) : ""}</option>`).join("");
  $("f-ttd-kiri").innerHTML = opsi;
  $("f-ttd-kanan").innerHTML = opsi;
}

// Surat kosong baru (memakai template pertama)
function suratBaru() {
  const t = dataSurat.template[0] || {};
  dataSurat.aktif = {
    id: null, arah: "keluar", nomor: null, tanggal: tanggalHariIniWIB(),
    perihal: t.perihal || "", kepada: "", dari: null, template_id: t.id || null,
    perlu_persetujuan: false, disetujui_oleh: null, keterangan: null,
    isi: {
      pengirim: PENGIRIM_BAWAAN, tempat: "Jatinangor", alamat: "di Tempat", acara: "",
      pembuka: t.pembuka || "Dengan hormat,", isi: t.isi || "",
      pakai_rincian: t.pakai_rincian ?? true,
      rincian: { hari: "", waktu: "", lokasi: "", peserta: "" },
      kontak: "", penutup: t.penutup || "", lampiran: t.lampiran || "",
      ttd: { kiri: { id: null, nama: "", jabatan: "" }, kanan: { id: null, nama: "", jabatan: "Sekretaris Angkatan" } },
    },
  };
  dataSurat.merge = [];
  dataSurat.posisiMerge = 0;
  $("f-csv").value = "";
  isiForm(dataSurat.aktif);
}

// Objek surat -> isi form
function isiForm(s) {
  const i = s.isi;
  $("f-template").value = s.template_id ?? "";
  $("f-pengirim").value = i.pengirim || "";
  $("f-tempat").value = i.tempat || "";
  $("f-tanggal").value = s.tanggal || "";
  $("f-perihal").value = s.perihal || "";
  $("f-lampiran").value = i.lampiran || "";
  $("f-kepada").value = s.kepada || "";
  $("f-alamat").value = i.alamat || "";
  $("f-acara").value = i.acara || "";
  $("f-pembuka").value = i.pembuka || "";
  $("f-isi").value = i.isi || "";
  $("f-pakai-rincian").checked = !!i.pakai_rincian;
  $("f-hari").value = i.rincian?.hari || "";
  $("f-waktu").value = i.rincian?.waktu || "";
  $("f-lokasi").value = i.rincian?.lokasi || "";
  $("f-peserta").value = i.rincian?.peserta || "";
  $("f-kontak").value = i.kontak || "";
  $("f-penutup").value = i.penutup || "";
  $("f-ttd-kiri").value = i.ttd?.kiri?.id ?? "";
  $("f-jabatan-kiri").value = i.ttd?.kiri?.jabatan || "";
  $("f-nama-kiri").value = i.ttd?.kiri?.nama || "";
  $("f-ttd-kanan").value = i.ttd?.kanan?.id ?? "";
  $("f-jabatan-kanan").value = i.ttd?.kanan?.jabatan || "";
  $("f-nama-kanan").value = i.ttd?.kanan?.nama || "";
  $("f-persetujuan").checked = !!s.perlu_persetujuan;
  $("pesan-surat").textContent = "";
  perbaruiTampilanTulis();
}

// Isi form -> objek surat (digabung dengan data surat aktif: id, nomor, persetujuan)
function bacaForm() {
  const lama = dataSurat.aktif;
  const idKiri = nilai("f-ttd-kiri"), idKanan = nilai("f-ttd-kanan");
  return {
    ...lama,
    tanggal: nilai("f-tanggal") || tanggalHariIniWIB(),
    perihal: nilai("f-perihal").trim(),
    kepada: nilai("f-kepada").trim(),
    template_id: nilai("f-template") ? Number(nilai("f-template")) : null,
    perlu_persetujuan: $("f-persetujuan").checked,
    isi: {
      pengirim: nilai("f-pengirim").trim(),
      tempat: nilai("f-tempat").trim(),
      alamat: nilai("f-alamat").trim(),
      acara: nilai("f-acara").trim(),
      pembuka: nilai("f-pembuka"),
      isi: nilai("f-isi"),
      pakai_rincian: $("f-pakai-rincian").checked,
      rincian: { hari: nilai("f-hari"), waktu: nilai("f-waktu"), lokasi: nilai("f-lokasi"), peserta: nilai("f-peserta") },
      kontak: nilai("f-kontak"),
      penutup: nilai("f-penutup"),
      lampiran: nilai("f-lampiran").trim(),
      ttd: {
        kiri: { id: idKiri ? Number(idKiri) : null, nama: nilai("f-nama-kiri").trim(), jabatan: nilai("f-jabatan-kiri").trim() },
        kanan: { id: idKanan ? Number(idKanan) : null, nama: nilai("f-nama-kanan").trim(), jabatan: nilai("f-jabatan-kanan").trim() },
      },
    },
  };
}

// Pakai teks template ke form (dipanggil saat pilihan template diganti)
function pakaiTemplate(id) {
  const t = dataSurat.template.find((x) => x.id === Number(id));
  if (!t) return;
  $("f-perihal").value = t.perihal;
  $("f-pembuka").value = t.pembuka;
  $("f-isi").value = t.isi;
  $("f-penutup").value = t.penutup;
  $("f-pakai-rincian").checked = t.pakai_rincian;
  $("f-lampiran").value = t.lampiran;
}

// Pilih gambar TTD -> nama & jabatan ikut terisi
function pakaiTtd(sisi) {
  const d = dataSurat.ttd.find((x) => x.id === Number(nilai("f-ttd-" + sisi)));
  if (!d) return;
  $("f-nama-" + sisi).value = d.nama;
  $("f-jabatan-" + sisi).value = d.jabatan;
}

// Perbarui lencana status, tombol, dan pratinjau
function perbaruiTampilanTulis() {
  const s = bacaForm();
  $("kolom-rincian").hidden = !s.isi.pakai_rincian;

  // Lencana status
  const nomor = $("status-nomor");
  nomor.textContent = s.nomor ? s.nomor : "DRAF · belum bernomor";
  nomor.className = "lencana " + (s.nomor ? "lencana-emas" : "lencana-redup");
  const setuju = $("status-setuju");
  setuju.hidden = !s.perlu_persetujuan;
  setuju.textContent = s.disetujui_oleh ? "DISETUJUI" : "MENUNGGU PERSETUJUAN";
  setuju.className = "lencana " + (s.disetujui_oleh ? "lencana-hijau" : "lencana-merah");
  $("status-teks").textContent = s.id ? "Tersimpan di buku agenda" : "Belum disimpan";

  // Tombol yang relevan saja
  $("surat-nomor").hidden = !!s.nomor;
  $("surat-hapus").hidden = !s.id;
  const bisaSetujui = MODE_PRATINJAU || profilSaya?.role === "admin";
  $("surat-setujui").hidden = !(s.perlu_persetujuan && !s.disetujui_oleh && s.id && bisaSetujui);

  // Navigasi mail merge
  const n = dataSurat.merge.length;
  $("navigasi-merge").hidden = n === 0;
  $("merge-posisi").textContent = `${dataSurat.posisiMerge + 1} / ${n}`;

  $("pratinjau-surat").innerHTML = htmlKertas(s, dataSurat.merge[dataSurat.posisiMerge] || {});
}


// ---------- 5. HTML KERTAS SURAT ----------

// Ganti {{nama}} dengan nilai dari baris CSV atau kolom form
function isiPlaceholder(teks, nilaiNilai) {
  return (teks || "").replace(/\{\{\s*([^}]+?)\s*\}\}/g, (asli, kunci) => {
    const k = kunci.trim().toLowerCase();
    return nilaiNilai[k] !== undefined && nilaiNilai[k] !== "" ? nilaiNilai[k] : asli;
  });
}

// Satu halaman surat sebagai HTML (pratinjau & cetak).
// s = objek surat, baris = satu baris CSV (atau {})
// Nilai placeholder {{...}} untuk satu penerima: kolom CSV (huruf kecil) + kolom form
function nilaiPlaceholder(s, baris) {
  const nilaiNilai = {};
  Object.keys(baris).forEach((k) => { nilaiNilai[k.trim().toLowerCase()] = baris[k]; });
  nilaiNilai.kepada = nilaiNilai.kepada ?? isiPlaceholder(s.kepada, nilaiNilai);
  nilaiNilai.acara = nilaiNilai.acara ?? s.isi.acara;
  return nilaiNilai;
}

function htmlKertas(s, baris) {
  const i = s.isi;
  const nilaiNilai = nilaiPlaceholder(s, baris);
  // Pembantu singkat: isi placeholder, amankan, dan tandai {{...}} yang belum terisi
  const t = (teks) => htmlTeks(isiPlaceholder(teks, nilaiNilai)).replace(/\{\{[^}]+\}\}/g, (m) => `<mark class="k-kosong">${m}</mark>`);

  // Blok rincian: baris kosong dilewati
  let rincian = "";
  if (i.pakai_rincian) {
    const r = i.rincian || {};
    const isiR = [["Hari/Tanggal", r.hari], ["Waktu", r.waktu], ["Tempat", r.lokasi], ["Peserta", r.peserta]]
      .filter(([, v]) => v && v.trim())
      .map(([k, v]) => `<tr><td class="k-label">${k}</td><td class="k-titik">:</td><td>${t(v)}</td></tr>`).join("");
    if (isiR) rincian = `<table class="k-rincian">${isiR}</table>`;
  }

  // Kolom tanda tangan
  function kolomTtd(x) {
    if (!x || (!x.nama && !x.jabatan)) return `<td></td>`;
    const url = x.id ? dataSurat.urlTtd[x.id] : null;
    const gambar = url
      ? `<img class="k-ttd-gambar" src="${aman(url)}" alt="Tanda tangan ${aman(x.nama)}" height="70">`
      : `<div class="k-ttd-ruang"></div>`;
    return `<td>${t(x.jabatan)}<br>${gambar}<br><span class="k-ttd-nama">${t(x.nama) || "(nama)"}</span></td>`;
  }

  const nomorTampil = s.nomor
    ? aman(s.nomor)
    : `<span class="k-nomor-sementara">${nomorSementara()}</span>`;

  return `
    <article class="kertas ${masihDraf(s) ? "kertas-draf" : ""}">
      ${masihDraf(s) ? `<div class="k-tanda-air" aria-hidden="true">DRAF</div>` : ""}
      <header class="k-kop">
        <img class="k-logo" src="assets/logo/logo-main-day-8x.png" alt="Logo STEI-R 26" width="122" height="59">
        <div class="k-kop-teks">
          <div class="k-kop-1">INSTITUT TEKNOLOGI BANDUNG</div>
          <div class="k-kop-2">${aman((i.pengirim || PENGIRIM_BAWAAN).toUpperCase())}</div>
          <div class="k-kop-3">${ALAMAT_KOP}</div>
        </div>
      </header>
      <hr class="k-garis">

      <table class="k-meta">
        <tr><td class="k-label">Nomor</td><td class="k-titik">:</td><td class="k-nomor">${nomorTampil}</td>
            <td class="k-kanan">${aman(i.tempat || "Jatinangor")}, ${tanggalPanjang(s.tanggal)}</td></tr>
        <tr><td class="k-label">Lampiran</td><td class="k-titik">:</td><td colspan="2">${i.lampiran ? t(i.lampiran) : "–"}</td></tr>
        <tr><td class="k-label">Hal</td><td class="k-titik">:</td><td colspan="2"><b>${t(s.perihal) || "(hal)"}</b></td></tr>
      </table>

      <p class="k-kepada">Kepada Yth.<br><b>${t(s.kepada) || "(tujuan)"}</b><br>${t(i.alamat || "di Tempat")}</p>

      <p>${t(i.pembuka)}</p>
      ${i.isi ? `<p class="k-paragraf">${t(i.isi)}</p>` : ""}
      ${rincian}
      ${i.kontak ? `<p class="k-paragraf">Informasi lebih lanjut dapat menghubungi narahubung: ${t(i.kontak)}.</p>` : ""}
      ${i.penutup ? `<p class="k-paragraf">${t(i.penutup)}</p>` : ""}

      <table class="k-ttd"><tr>${kolomTtd(i.ttd?.kiri)}${kolomTtd(i.ttd?.kanan)}</tr></table>
    </article>`;
}

// Semua halaman (satu per penerima kalau ada mail merge)
function semuaHalaman() {
  const s = bacaForm();
  return daftarPenerima().map((baris) => htmlKertas(s, baris));
}
function daftarPenerima() {
  return dataSurat.merge.length ? dataSurat.merge : [{}];
}


// ---------- 6. SIMPAN, NOMOR, SETUJUI, HAPUS ----------

// Simpan surat aktif. Mengembalikan true kalau berhasil.
async function simpanSurat(diam = false) {
  const s = bacaForm();
  if (!s.perihal) { $("pesan-surat").textContent = "Kolom Hal wajib diisi."; Suara.batal(); return false; }
  $("pesan-surat").textContent = "";

  if (MODE_PRATINJAU) {
    if (!s.id) { s.id = idSementara++; dataSurat.surat.unshift(s); }
    else dataSurat.surat = dataSurat.surat.map((x) => (x.id === s.id ? s : x));
    dataSurat.aktif = s;
  } else {
    // Hanya kolom yang boleh diubah dari website (nomor & persetujuan diatur fungsi server)
    const baris = {
      arah: "keluar", tanggal: s.tanggal, perihal: s.perihal, kepada: s.kepada,
      template_id: s.template_id, isi: s.isi, perlu_persetujuan: s.perlu_persetujuan,
    };
    const hasil = s.id
      ? await sb.from("surat").update(baris).eq("id", s.id).select().single()
      : await sb.from("surat").insert(baris).select().single();
    if (hasil.error) { $("pesan-surat").textContent = "Gagal menyimpan: " + hasil.error.message; Suara.batal(); return false; }
    const ada = dataSurat.surat.some((x) => x.id === hasil.data.id);
    dataSurat.surat = ada ? dataSurat.surat.map((x) => (x.id === hasil.data.id ? hasil.data : x)) : [hasil.data, ...dataSurat.surat];
    dataSurat.aktif = hasil.data;
  }
  if (!diam) { Suara.klik(); kabar("TERSIMPAN!"); }
  perbaruiTampilanTulis();
  tampilkanDaftarSurat();
  return true;
}

// AMBIL NOMOR: simpan dulu, lalu minta nomor ke server (anti-bentrok)
async function ambilNomor() {
  const ya = await dialogRPG({
    judul: "AMBIL NOMOR?",
    teks: "Nomor surat tidak bisa dibatalkan dan tidak akan dipakai ulang. Pastikan isi surat sudah benar.",
    konfirmasi: true,
  });
  if (!ya) return;
  if (!(await simpanSurat(true))) return;

  const s = dataSurat.aktif;
  if (MODE_PRATINJAU) {
    // Pratinjau: nomor berikutnya dihitung dari nomor tertinggi yang ada
    const tertinggi = Math.max(0, ...dataSurat.surat.filter((x) => x.arah === "keluar" && x.nomor).map((x) => parseInt(x.nomor, 10)));
    s.nomor = nomorSementara().replace("…", String(tertinggi + 1).padStart(3, "0"));
  } else {
    const { data, error } = await sb.rpc("beri_nomor_surat", { p_surat_id: s.id });
    if (error) { $("pesan-surat").textContent = "Gagal mengambil nomor: " + error.message; Suara.batal(); return; }
    s.nomor = data;
  }
  dataSurat.surat = dataSurat.surat.map((x) => (x.id === s.id ? s : x));
  Suara.selesai();
  kabar("NOMOR " + s.nomor);
  perbaruiTampilanTulis();
  tampilkanDaftarSurat();
}

async function setujuiSurat() {
  const s = dataSurat.aktif;
  if (!(await dialogRPG({ judul: "SETUJUI SURAT?", teks: `Setujui surat "${s.perihal}"?`, konfirmasi: true }))) return;
  if (MODE_PRATINJAU) {
    s.disetujui_oleh = "pratinjau";
  } else {
    const { error } = await sb.rpc("setujui_surat", { p_surat_id: s.id });
    if (error) { $("pesan-surat").textContent = "Gagal menyetujui: " + error.message; Suara.batal(); return; }
    s.disetujui_oleh = profilSaya.id;
  }
  dataSurat.surat = dataSurat.surat.map((x) => (x.id === s.id ? s : x));
  Suara.selesai();
  kabar("DISETUJUI!");
  perbaruiTampilanTulis();
  tampilkanDaftarSurat();
}

// Hapus satu surat (keluar atau masuk), dengan konfirmasi YA/TIDAK
async function hapusSurat(s) {
  const catatan = s.arah === "keluar" && s.nomor
    ? ` Nomor ${s.nomor} tetap tercatat di buku nomor dan tidak dipakai ulang.`
    : "";
  if (!(await dialogRPG({ judul: "HAPUS SURAT?", teks: `Hapus "${s.perihal}"?${catatan}`, konfirmasi: true, pose: "panic" }))) return false;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("surat").delete().eq("id", s.id);
    if (error) { kabar("GAGAL MENGHAPUS"); Suara.batal(); return false; }
  }
  dataSurat.surat = dataSurat.surat.filter((x) => x.id !== s.id);
  Suara.batal();
  kabar("DIHAPUS");
  tampilkanDaftarSurat();
  return true;
}


// ---------- 7. CETAK / PDF DAN WORD ----------

// Cetak: isi #area-cetak dengan semua halaman, lalu buka jendela cetak browser.
// Di jendela cetak, pilih "Simpan sebagai PDF" untuk mendapat file PDF.
function cetakSurat() {
  Suara.klik();
  $("area-cetak").innerHTML = semuaHalaman().join("");
  // Tunggu gambar (logo, TTD) termuat dulu supaya ikut tercetak
  const gambar = [...$("area-cetak").querySelectorAll("img")];
  Promise.all(gambar.map((g) => (g.complete ? 1 : new Promise((ok) => { g.onload = g.onerror = ok; }))))
    .then(() => window.print());
}

// ----- WORD .docx ASLI (jawaban Deo S6) -----
// Memakai pustaka "docx" (±1 MB) dari CDN, dimuat hanya saat tombol ditekan.
// Logo dan gambar tanda tangan ikut MENEMPEL di dalam file (tidak butuh internet saat dibuka).

function muatPustakaDocx() {
  if (window.docx) return Promise.resolve();
  return new Promise((berhasil, gagal) => {
    const skrip = document.createElement("script");
    skrip.src = "https://cdn.jsdelivr.net/npm/docx@9.16.2/dist/index.iife.js";
    skrip.onload = berhasil;
    skrip.onerror = () => gagal(new Error("Gagal memuat pembuat Word. Cek internet."));
    document.head.appendChild(skrip);
  });
}

// Ambil gambar lalu ubah ke PNG lewat canvas (semua jenis gambar jadi bisa ditempel di Word).
// Hasil: { data: Uint8Array, lebar, tinggi } atau null kalau gagal.
async function gambarUntukWord(url) {
  try {
    const respons = await fetch(url);
    if (!respons.ok) return null;
    const alamatLokal = URL.createObjectURL(await respons.blob());
    const img = new Image();
    await new Promise((ok, gagal) => { img.onload = ok; img.onerror = gagal; img.src = alamatLokal; });
    const kanvas = document.createElement("canvas");
    kanvas.width = img.naturalWidth;
    kanvas.height = img.naturalHeight;
    kanvas.getContext("2d").drawImage(img, 0, 0);
    URL.revokeObjectURL(alamatLokal);
    const png = await new Promise((ok) => kanvas.toBlob(ok, "image/png"));
    return { data: new Uint8Array(await png.arrayBuffer()), lebar: img.naturalWidth, tinggi: img.naturalHeight };
  } catch {
    return null;
  }
}

// Satu halaman surat sebagai isi dokumen Word (daftar Paragraph/Table)
function halamanWord(s, baris, gambar) {
  const D = window.docx;
  const i = s.isi;
  const nilaiNilai = nilaiPlaceholder(s, baris);
  const isi = (teks) => isiPlaceholder(teks || "", nilaiNilai);
  const TANPA_GARIS = D.TableBorders.NONE;
  // Tabel dengan lebar kolom tetap (satuan dxa: 1 cm ≈ 567). Lebar teks A4 dengan margin 2,5 cm = 9072.
  const tabel = (lebarKolom, baris) => new D.Table({
    columnWidths: lebarKolom, layout: D.TableLayoutType.FIXED, borders: TANPA_GARIS,
    width: { size: lebarKolom.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, rows: baris,
  });
  const lebar = (dxa) => ({ width: { size: dxa, type: D.WidthType.DXA } });

  // Teks (boleh berisi baris baru) → potongan TextRun
  const potong = (teks, gaya = {}) => String(teks).split("\n").map((bagian, n) => new D.TextRun({ text: bagian, break: n ? 1 : 0, ...gaya }));
  const paragraf = (teks, opsi = {}, gaya = {}) => new D.Paragraph({ children: potong(teks, gaya), spacing: { after: 120 }, ...opsi });
  const sel = (anak, opsi = {}) => new D.TableCell({ children: anak, borders: TANPA_GARIS, ...opsi });
  // Gambar dengan tinggi tertentu (lebar mengikuti perbandingan aslinya)
  const gambarRun = (g, tinggi) => new D.ImageRun({ type: "png", data: g.data, transformation: { width: Math.round((g.lebar / g.tinggi) * tinggi), height: tinggi } });

  const hasil = [];
  if (masihDraf(s)) hasil.push(paragraf("DRAF", { alignment: D.AlignmentType.CENTER }, { bold: true, color: "CC0000", size: 28 }));

  // Kop: logo kiri, tulisan tengah, garis ganda di bawah
  hasil.push(tabel([2000, 7072], [new D.TableRow({ children: [
      sel([new D.Paragraph({ children: gambar.logo ? [gambarRun(gambar.logo, 59)] : [] })], { ...lebar(2000), verticalAlign: D.VerticalAlignTable.CENTER }),
      sel([
        new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: potong("INSTITUT TEKNOLOGI BANDUNG", { bold: true, size: 26 }) }),
        new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: potong((i.pengirim || PENGIRIM_BAWAAN).toUpperCase(), { bold: true, size: 28 }) }),
        new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: potong(ALAMAT_KOP, { size: 20 }) }),
      ], { ...lebar(7072), verticalAlign: D.VerticalAlignTable.CENTER }),
  ] })]));
  // Garis ganda di bawah kop
  hasil.push(new D.Paragraph({ children: [new D.TextRun(" ")], border: { bottom: { style: D.BorderStyle.DOUBLE, size: 6, color: "000000", space: 1 } }, spacing: { after: 240 } }));

  // Nomor, lampiran, hal (tanggal di kanan)
  const barisMeta = (label, nilai, kanan = "", tebal = false) => new D.TableRow({ children: [
    sel([new D.Paragraph(label)], lebar(1300)),
    sel([new D.Paragraph(":")], lebar(250)),
    sel([new D.Paragraph({ children: potong(nilai, { bold: tebal, color: nilai.startsWith("…") ? "888888" : undefined }) })], lebar(3922)),
    sel([new D.Paragraph({ alignment: D.AlignmentType.RIGHT, children: potong(kanan) })], lebar(3600)),
  ] });
  hasil.push(tabel([1300, 250, 3922, 3600], [
    barisMeta("Nomor", s.nomor || nomorSementara(), `${i.tempat || "Jatinangor"}, ${tanggalPanjang(s.tanggal)}`),
    barisMeta("Lampiran", i.lampiran ? isi(i.lampiran) : "–"),
    barisMeta("Hal", isi(s.perihal) || "(hal)", "", true),
  ]));

  // Kepada
  hasil.push(new D.Paragraph({ spacing: { before: 240, after: 240 }, children: [
    ...potong("Kepada Yth."), ...potong(isi(s.kepada) || "(tujuan)", { bold: true, break: 1 }), ...potong(isi(i.alamat || "di Tempat"), { break: 1 }),
  ] }));

  const rata = { alignment: D.AlignmentType.JUSTIFIED };
  hasil.push(paragraf(isi(i.pembuka)));
  if (i.isi) hasil.push(paragraf(isi(i.isi), rata));
  if (i.pakai_rincian) {
    const r = i.rincian || {};
    const barisR = [["Hari/Tanggal", r.hari], ["Waktu", r.waktu], ["Tempat", r.lokasi], ["Peserta", r.peserta]]
      .filter(([, v]) => v && v.trim())
      .map(([k, v]) => new D.TableRow({ children: [
        sel([new D.Paragraph("")], lebar(720)), sel([new D.Paragraph(k)], lebar(1800)),
        sel([new D.Paragraph(":")], lebar(250)), sel([new D.Paragraph({ children: potong(isi(v)) })], lebar(6302)),
      ] }));
    if (barisR.length) { hasil.push(tabel([720, 1800, 250, 6302], barisR)); hasil.push(new D.Paragraph("")); }
  }
  if (i.kontak) hasil.push(paragraf(`Informasi lebih lanjut dapat menghubungi narahubung: ${isi(i.kontak)}.`, rata));
  if (i.penutup) hasil.push(paragraf(isi(i.penutup), rata));

  // Tanda tangan kiri & kanan (gambar TTD menempel kalau ada)
  const kolomTtd = (x) => {
    if (!x || (!x.nama && !x.jabatan)) return sel([new D.Paragraph("")], lebar(4536));
    const g = x.id ? gambar.ttd[x.id] : null;
    return sel([
      new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: potong(isi(x.jabatan)) }),
      new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { before: g ? 60 : 900 }, children: g ? [gambarRun(g, 70)] : [] }),
      new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: potong(isi(x.nama) || "(nama)", { bold: true, underline: {} }) }),
    ], lebar(4536));
  };
  hasil.push(new D.Paragraph({ spacing: { after: 240 } }));
  hasil.push(tabel([4536, 4536], [new D.TableRow({ children: [kolomTtd(i.ttd?.kiri), kolomTtd(i.ttd?.kanan)] })]));
  return hasil;
}

async function unduhWord() {
  Suara.klik();
  const s = bacaForm();
  const tombol = $("surat-word");
  tombol.disabled = true;
  kabar("MEMBUAT WORD...");
  try {
    await muatPustakaDocx();
    // Kumpulkan gambar: logo + tanda tangan yang dipakai surat ini
    const gambar = { logo: await gambarUntukWord("assets/logo/logo-main-day-8x.png"), ttd: {} };
    for (const x of [s.isi.ttd?.kiri, s.isi.ttd?.kanan]) {
      if (x?.id && dataSurat.urlTtd[x.id]) gambar.ttd[x.id] = await gambarUntukWord(dataSurat.urlTtd[x.id]);
    }
    const D = window.docx;
    const dokumen = new D.Document({
      creator: PENGIRIM_BAWAAN,
      title: s.perihal || "Surat",
      styles: { default: { document: { run: { font: "Times New Roman", size: 24 } } } }, // 12 pt
      // Satu bagian (halaman baru) per penerima mail merge, kertas A4, margin 2,5 cm
      sections: daftarPenerima().map((baris) => ({
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1417, right: 1417 } } },
        children: halamanWord(s, baris, gambar),
      })),
    });
    const berkas = await D.Packer.toBlob(dokumen);
    const tautan = document.createElement("a");
    tautan.href = URL.createObjectURL(berkas);
    tautan.download = `Surat ${(s.nomor || "DRAF " + s.perihal).replace(/[\\/:*?"<>|]/g, "-")}.docx`;
    tautan.click();
    setTimeout(() => URL.revokeObjectURL(tautan.href), 2000);
    kabar("FILE WORD DIUNDUH");
  } catch (err) {
    console.error("Word:", err);
    $("pesan-surat").textContent = "Gagal membuat file Word: " + err.message;
    Suara.batal();
  } finally {
    tombol.disabled = false;
  }
}


// ---------- 8. MAIL MERGE (CSV) ----------

// Pembaca CSV sederhana: mendukung tanda kutip, pemisah koma atau titik koma (Excel Indonesia)
function bacaCsv(teks) {
  teks = teks.replace(/^﻿/, ""); // buang penanda BOM dari Excel
  const barisPertama = teks.split(/\r?\n/)[0] || "";
  const pemisah = (barisPertama.match(/;/g) || []).length > (barisPertama.match(/,/g) || []).length ? ";" : ",";

  const hasil = [];
  let baris = [], sel = "", dalamKutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (dalamKutip) {
      if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; }   // "" = tanda kutip di dalam sel
      else if (c === '"') dalamKutip = false;
      else sel += c;
    } else if (c === '"') dalamKutip = true;
    else if (c === pemisah) { baris.push(sel); sel = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && teks[i + 1] === "\n") i++;
      baris.push(sel); hasil.push(baris); baris = []; sel = "";
    } else sel += c;
  }
  if (sel || baris.length) { baris.push(sel); hasil.push(baris); }

  const bersih = hasil.filter((b) => b.some((x) => x.trim() !== ""));
  if (bersih.length < 2) return [];
  const kepala = bersih[0].map((k) => k.trim().toLowerCase().replace(/\s+/g, "_"));
  return bersih.slice(1).map((b) => Object.fromEntries(kepala.map((k, j) => [k, (b[j] || "").trim()])));
}

async function unggahCsv(e) {
  const file = e.target.files[0];
  if (!file) return;
  const baris = bacaCsv(await file.text());
  if (baris.length === 0) {
    $("info-merge").textContent = "CSV kosong atau tidak terbaca. Baris pertama harus berisi nama kolom.";
    Suara.batal();
    return;
  }
  dataSurat.merge = baris;
  dataSurat.posisiMerge = 0;
  $("info-merge").textContent = `${baris.length} penerima · kolom: ${Object.keys(baris[0]).join(", ")}. Cetak & Word akan berisi ${baris.length} halaman (satu nomor surat).`;
  $("hapus-merge").hidden = false;
  Suara.klik();
  perbaruiTampilanTulis();
}

function hapusMerge() {
  dataSurat.merge = [];
  dataSurat.posisiMerge = 0;
  $("f-csv").value = "";
  $("info-merge").textContent = "";
  $("hapus-merge").hidden = true;
  perbaruiTampilanTulis();
}

function geserMerge(arah) {
  const n = dataSurat.merge.length;
  if (!n) return;
  dataSurat.posisiMerge = (dataSurat.posisiMerge + arah + n) % n;
  Suara.pindah();
  perbaruiTampilanTulis();
}


// ---------- 9. BUKU AGENDA + SURAT MASUK ----------

function tampilkanDaftarSurat() {
  const cari = ($("cari-surat").value || "").trim().toLowerCase();
  const daftar = dataSurat.surat
    .filter((s) => dataSurat.filter === "semua" || s.arah === dataSurat.filter)
    .filter((s) => !cari || [s.nomor, s.perihal, s.kepada, s.dari, s.keterangan]
      .some((v) => (v || "").toLowerCase().includes(cari)));

  if (daftar.length === 0) {
    $("daftar-surat").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-surat"></div><p>${cari ? "Tidak ada surat yang cocok." : "Buku agenda masih kosong."}</p></div>`;
    pasangSprite($("sprite-kosong-surat"), karakterAcak(), "sleep");
    return;
  }

  $("daftar-surat").innerHTML = `
    <table class="tabel-surat">
      <thead><tr><th>Tanggal</th><th>Nomor</th><th>Hal</th><th>Kepada / Dari</th><th>Status</th></tr></thead>
      <tbody>
        ${daftar.map((s) => {
          const st = statusSurat(s);
          const kelas = { DRAF: "lencana-redup", MENUNGGU: "lencana-merah", BERNOMOR: "lencana-emas", MASUK: "lencana-biru" }[st];
          return `
          <tr tabindex="0" data-id="${s.id}" aria-label="Buka surat ${aman(s.perihal)}">
            <td data-label="Tanggal">${tanggalPendek(s.tanggal)}</td>
            <td data-label="Nomor" class="sel-nomor">${aman(s.nomor || "—")}</td>
            <td data-label="Hal"><b>${aman(s.perihal)}</b></td>
            <td data-label="${s.arah === "masuk" ? "Dari" : "Kepada"}">${aman((s.arah === "masuk" ? s.dari : s.kepada) || "—")}</td>
            <td data-label="Status"><span class="lencana ${kelas}">${st}</span></td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
}

// Klik baris: surat keluar dibuka di TULIS, surat masuk dibuka di form surat masuk
function bukaDariAgenda(id) {
  const s = dataSurat.surat.find((x) => x.id === id);
  if (!s) return;
  Suara.klik();
  if (s.arah === "keluar") {
    dataSurat.aktif = salin(s);
    hapusMerge();
    isiForm(dataSurat.aktif);
    gantiTab("tulis");
  } else {
    bukaFormMasuk(s);
  }
}

function bukaFormMasuk(s) {
  dataSurat.masukAktif = s || null;
  $("judul-form-masuk").textContent = s ? "UBAH SURAT MASUK" : "CATAT SURAT MASUK";
  $("m-nomor").value = s?.nomor || "";
  $("m-tanggal").value = s?.tanggal || tanggalHariIniWIB();
  $("m-dari").value = s?.dari || "";
  $("m-perihal").value = s?.perihal || "";
  $("m-keterangan").value = s?.keterangan || "";
  $("m-hapus").hidden = !s;
  $("pesan-masuk").textContent = "";
  $("form-masuk-surat").hidden = false;
  $("m-dari").focus();
}

async function simpanSuratMasuk() {
  const baris = {
    arah: "masuk",
    nomor: nilai("m-nomor").trim() || null,
    tanggal: nilai("m-tanggal") || tanggalHariIniWIB(),
    dari: nilai("m-dari").trim(),
    perihal: nilai("m-perihal").trim(),
    keterangan: nilai("m-keterangan").trim() || null,
  };
  if (!baris.dari || !baris.perihal) { $("pesan-masuk").textContent = "Kolom Dari dan Hal wajib diisi."; Suara.batal(); return; }

  const lama = dataSurat.masukAktif;
  if (MODE_PRATINJAU) {
    const s = { ...(lama || { id: idSementara++, kepada: null, template_id: null, isi: {}, perlu_persetujuan: false, disetujui_oleh: null }), ...baris };
    dataSurat.surat = lama ? dataSurat.surat.map((x) => (x.id === s.id ? s : x)) : [s, ...dataSurat.surat];
  } else {
    const hasil = lama
      ? await sb.from("surat").update(baris).eq("id", lama.id).select().single()
      : await sb.from("surat").insert(baris).select().single();
    if (hasil.error) { $("pesan-masuk").textContent = "Gagal menyimpan: " + hasil.error.message; Suara.batal(); return; }
    dataSurat.surat = lama ? dataSurat.surat.map((x) => (x.id === hasil.data.id ? hasil.data : x)) : [hasil.data, ...dataSurat.surat];
  }
  $("form-masuk-surat").hidden = true;
  Suara.klik();
  kabar("SURAT MASUK TERCATAT");
  tampilkanDaftarSurat();
}


// ---------- 10. TEMPLATE ----------

function tampilkanDaftarTemplate() {
  $("daftar-template").innerHTML = dataSurat.template.map((t) => `
    <li><button type="button" data-id="${t.id}" class="${dataSurat.templateAktif?.id === t.id ? "aktif" : ""}">${aman(t.nama)}</button></li>`).join("");
  if (!dataSurat.templateAktif && dataSurat.template[0]) bukaTemplate(dataSurat.template[0]);
}

function bukaTemplate(t) {
  dataSurat.templateAktif = t;
  $("t-nama").value = t?.nama || "";
  $("t-perihal").value = t?.perihal || "";
  $("t-pembuka").value = t?.pembuka ?? "Dengan hormat,";
  $("t-isi").value = t?.isi || "";
  $("t-rincian").checked = t ? t.pakai_rincian : true;
  $("t-penutup").value = t?.penutup || "";
  $("t-lampiran").value = t?.lampiran || "";
  $("template-hapus").hidden = !t;
  $("pesan-template").textContent = "";
  document.querySelectorAll("#daftar-template button").forEach((b) => b.classList.toggle("aktif", Number(b.dataset.id) === t?.id));
}

async function simpanTemplate() {
  const baris = {
    nama: nilai("t-nama").trim(), perihal: nilai("t-perihal").trim(), pembuka: nilai("t-pembuka"),
    isi: nilai("t-isi"), pakai_rincian: $("t-rincian").checked, penutup: nilai("t-penutup"), lampiran: nilai("t-lampiran").trim(),
  };
  if (!baris.nama) { $("pesan-template").textContent = "Nama template wajib diisi."; Suara.batal(); return; }
  const lama = dataSurat.templateAktif;
  let hasil;
  if (MODE_PRATINJAU) {
    hasil = { ...(lama || { id: idSementara++, urut: dataSurat.template.length + 1 }), ...baris };
  } else {
    const r = lama
      ? await sb.from("template_surat").update(baris).eq("id", lama.id).select().single()
      : await sb.from("template_surat").insert({ ...baris, urut: dataSurat.template.length + 1 }).select().single();
    if (r.error) { $("pesan-template").textContent = "Gagal menyimpan: " + r.error.message; Suara.batal(); return; }
    hasil = r.data;
  }
  dataSurat.template = lama ? dataSurat.template.map((x) => (x.id === hasil.id ? hasil : x)) : [...dataSurat.template, hasil];
  dataSurat.templateAktif = hasil;
  Suara.klik();
  kabar("TEMPLATE TERSIMPAN");
  tampilkanDaftarTemplate();
  isiPilihanTemplate();
  $("f-template").value = dataSurat.aktif?.template_id ?? "";
}

async function hapusTemplate() {
  const t = dataSurat.templateAktif;
  if (!t) return;
  if (!(await dialogRPG({ judul: "HAPUS TEMPLATE?", teks: `Hapus template "${t.nama}"? Surat yang sudah dibuat tidak berubah.`, konfirmasi: true, pose: "panic" }))) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("template_surat").delete().eq("id", t.id);
    if (error) { $("pesan-template").textContent = "Gagal menghapus: " + error.message; return; }
  }
  dataSurat.template = dataSurat.template.filter((x) => x.id !== t.id);
  dataSurat.templateAktif = null;
  Suara.batal();
  tampilkanDaftarTemplate();
  isiPilihanTemplate();
}


// ---------- 11. TANDA TANGAN ----------

function tampilkanDaftarTtd() {
  if (dataSurat.ttd.length === 0) {
    $("daftar-ttd").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-ttd"></div><p>Belum ada tanda tangan tersimpan. Tanpa gambar, kolom tanda tangan di surat dibiarkan kosong untuk ditandatangani manual.</p></div>`;
    pasangSprite($("sprite-kosong-ttd"), karakterAcak(), "sleep");
    return;
  }
  $("daftar-ttd").innerHTML = dataSurat.ttd.map((d) => `
    <div class="kartu-ttd">
      <div class="gambar-ttd">${dataSurat.urlTtd[d.id] ? `<img src="${aman(dataSurat.urlTtd[d.id])}" alt="Tanda tangan ${aman(d.nama)}">` : "—"}</div>
      <div><b>${aman(d.nama)}</b><br><span class="meta-quest">${aman(d.jabatan)}</span></div>
      <button class="tombol tombol-kecil tombol-merah" type="button" data-hapus-ttd="${d.id}">HAPUS</button>
    </div>`).join("");
}

async function simpanTtd() {
  const nama = nilai("d-nama").trim(), jabatan = nilai("d-jabatan").trim();
  const file = $("d-berkas").files[0];
  const pesan = $("pesan-ttd");
  if (!nama || !file) { pesan.textContent = "Nama dan gambar wajib diisi."; Suara.batal(); return; }
  if (!$("d-izin").checked) { pesan.textContent = "Tanda tangan hanya boleh disimpan dengan izin pemiliknya."; Suara.batal(); return; }
  if (file.size > 500 * 1024) { pesan.textContent = "Gambar terlalu besar (maks. 500 KB)."; Suara.batal(); return; }
  pesan.textContent = "Mengunggah...";

  let baru;
  if (MODE_PRATINJAU) {
    baru = { id: idSementara++, nama, jabatan, berkas: file.name, izin_pemilik: true };
    dataSurat.urlTtd[baru.id] = URL.createObjectURL(file);
  } else {
    const ekstensi = file.type === "image/png" ? "png" : "jpg";
    const path = `${crypto.randomUUID()}.${ekstensi}`;
    const up = await sb.storage.from("ttd").upload(path, file, { contentType: file.type });
    if (up.error) { pesan.textContent = "Gagal mengunggah: " + up.error.message; Suara.batal(); return; }
    const r = await sb.from("tanda_tangan").insert({ nama, jabatan, berkas: path, izin_pemilik: true }).select().single();
    if (r.error) { pesan.textContent = "Gagal menyimpan: " + r.error.message; Suara.batal(); return; }
    baru = r.data;
    const { data: url } = await sb.storage.from("ttd").createSignedUrl(path, 3600);
    if (url) dataSurat.urlTtd[baru.id] = url.signedUrl;
  }
  dataSurat.ttd.push(baru);
  $("form-ttd").reset();
  pesan.textContent = "";
  Suara.klik();
  kabar("TANDA TANGAN TERSIMPAN");
  tampilkanDaftarTtd();
  isiPilihanTtd();
}

async function hapusTtd(id) {
  const d = dataSurat.ttd.find((x) => x.id === id);
  if (!d) return;
  if (!(await dialogRPG({ judul: "HAPUS TANDA TANGAN?", teks: `Hapus tanda tangan ${d.nama}? Gambarnya ikut dihapus dari penyimpanan.`, konfirmasi: true, pose: "panic" }))) return;
  if (!MODE_PRATINJAU) {
    await sb.storage.from("ttd").remove([d.berkas]);
    const { error } = await sb.from("tanda_tangan").delete().eq("id", id);
    if (error) { kabar("GAGAL MENGHAPUS"); return; }
  }
  dataSurat.ttd = dataSurat.ttd.filter((x) => x.id !== id);
  Suara.batal();
  tampilkanDaftarTtd();
  isiPilihanTtd();
}


// ---------- 12. PASANG SEMUA TOMBOL ----------
// Dipanggil sekali dari mulaiWebsite() di app.js

function pasangSurat() {
  // Tab
  document.querySelectorAll("#surat-isi .tab-modul button").forEach((b) =>
    b.addEventListener("click", () => { Suara.pindah(); gantiTab(b.dataset.tab); }));

  // Form TULIS: setiap ketikan langsung memperbarui pratinjau
  $("form-surat").addEventListener("input", perbaruiTampilanTulis);
  $("f-template").addEventListener("change", (e) => { pakaiTemplate(e.target.value); perbaruiTampilanTulis(); });
  $("f-ttd-kiri").addEventListener("change", () => { pakaiTtd("kiri"); perbaruiTampilanTulis(); });
  $("f-ttd-kanan").addEventListener("change", () => { pakaiTtd("kanan"); perbaruiTampilanTulis(); });
  $("f-csv").addEventListener("change", unggahCsv);
  $("hapus-merge").addEventListener("click", hapusMerge);
  $("merge-sebelum").addEventListener("click", () => geserMerge(-1));
  $("merge-sesudah").addEventListener("click", () => geserMerge(1));

  $("surat-baru").addEventListener("click", () => { Suara.klik(); suratBaru(); });
  $("surat-simpan").addEventListener("click", () => simpanSurat());
  $("surat-nomor").addEventListener("click", ambilNomor);
  $("surat-setujui").addEventListener("click", setujuiSurat);
  $("surat-cetak").addEventListener("click", cetakSurat);
  $("surat-word").addEventListener("click", unduhWord);
  $("surat-hapus").addEventListener("click", async () => {
    if (await hapusSurat(dataSurat.aktif)) suratBaru();
  });
  $("surat-tombol-masuk").addEventListener("click", klikTombolAkun);

  // Buku agenda
  document.querySelectorAll(".filter-arah button").forEach((b) => b.addEventListener("click", () => {
    dataSurat.filter = b.dataset.arah;
    document.querySelectorAll(".filter-arah button").forEach((x) => x.classList.toggle("aktif", x === b));
    Suara.pindah();
    tampilkanDaftarSurat();
  }));
  $("cari-surat").addEventListener("input", tampilkanDaftarSurat);
  $("daftar-surat").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (tr) bukaDariAgenda(Number(tr.dataset.id));
  });
  $("daftar-surat").addEventListener("keydown", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); bukaDariAgenda(Number(tr.dataset.id)); }
  });
  $("tombol-surat-masuk").addEventListener("click", () => { Suara.klik(); bukaFormMasuk(null); });
  $("m-batal").addEventListener("click", () => { Suara.batal(); $("form-masuk-surat").hidden = true; });
  $("m-simpan").addEventListener("click", simpanSuratMasuk);
  $("m-hapus").addEventListener("click", async () => {
    if (dataSurat.masukAktif && (await hapusSurat(dataSurat.masukAktif))) $("form-masuk-surat").hidden = true;
  });

  // Template
  $("daftar-template").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]");
    if (b) { Suara.pindah(); bukaTemplate(dataSurat.template.find((t) => t.id === Number(b.dataset.id))); }
  });
  $("template-baru").addEventListener("click", () => { Suara.klik(); bukaTemplate(null); $("t-nama").focus(); });
  $("template-simpan").addEventListener("click", simpanTemplate);
  $("template-hapus").addEventListener("click", hapusTemplate);

  // Tanda tangan
  $("ttd-simpan").addEventListener("click", simpanTtd);
  $("daftar-ttd").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hapus-ttd]");
    if (b) hapusTtd(Number(b.dataset.hapusTtd));
  });
}
