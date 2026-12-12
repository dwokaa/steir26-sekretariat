// ============================================================
// tugas.js — Modul Tugas ("QUEST BOARD") + Kalender ("WORLD MAP")
// ------------------------------------------------------------
// Tugas memakai tabel "tenggat" yang sama dengan Quest Log di beranda
// (variabel data.tenggat di app.js), jadi perubahan langsung terlihat di beranda.
//
// Tampilan: DAFTAR, KANBAN (Belum/Proses/Selesai), KALENDER, TEMPLATE CHECKLIST.
// Pengingat: lencana angka di menu Tugas + panel pengingat + dialog sekali sehari
// untuk tugas milikmu yang tenggatnya hari ini/besok/terlewat.
// ============================================================

const KOLOM_KANBAN = [
  { status: "belum",   judul: "BELUM" },
  { status: "proses",  judul: "PROSES" },
  { status: "selesai", judul: "SELESAI" },
];
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const dataTugas = {
  checklist: [],       // semua langkah checklist
  template: [],        // template_checklist
  aktif: null,         // tugas yang sedang dibuka di form (null = baru)
  langkah: [],         // checklist di form (disimpan saat SIMPAN)
  tab: "daftar",
  bulan: null,         // bulan kalender yang ditampilkan: { tahun, bulan(0-11) }
  siap: true,          // false kalau modul-tugas.sql belum dipasang
};


// ---------- 1. PEMBANTU ----------

// Status tugas. Kolom "selesai" (dari centang beranda) selalu menang.
function statusTugas(t) {
  if (t.selesai) return "selesai";
  return t.status === "selesai" ? "belum" : (t.status || "belum");
}

function petir(p) {
  return "⚡".repeat(Math.min(3, Math.max(1, p || 1)));
}

// Apakah tugas ini milik pengguna yang sedang login? (PIC berisi nama tampilan / username)
function tugasSaya(t) {
  if (!profilSaya || !t.pic) return false;
  const pic = t.pic.toLowerCase();
  return pic.includes(profilSaya.display_name.toLowerCase()) || pic.includes(profilSaya.username.toLowerCase());
}

// Tugas yang lolos cari & filter
function tugasTersaring() {
  const cari = $("t-cari").value.trim().toLowerCase();
  const pic = $("t-filter-pic").value;
  const sembunyi = $("t-sembunyi-selesai").checked;
  return data.tenggat.filter((t) => {
    if (sembunyi && statusTugas(t) === "selesai") return false;
    if (pic && t.pic !== pic) return false;
    if (cari && ![t.judul, t.kategori, t.pic, t.deskripsi].join(" ").toLowerCase().includes(cari)) return false;
    return true;
  }).sort((a, b) => a.tanggal.localeCompare(b.tanggal) || (b.prioritas || 1) - (a.prioritas || 1));
}

// Progres checklist satu tugas, contoh "2/4"
function progresChecklist(id) {
  const langkah = dataTugas.checklist.filter((c) => c.tenggat_id === id);
  return langkah.length ? `${langkah.filter((c) => c.selesai).length}/${langkah.length}` : "";
}


// ---------- 2. PENGINGAT ----------
// Dipanggil setiap Quest Log beranda digambar ulang (lihat tampilkanQuest di app.js)

function tugasMendesak() {
  return data.tenggat.filter((t) => statusTugas(t) !== "selesai" && selisihHari(t.tanggal) <= 2)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}

function perbaruiPengingatTugas() {
  const lencana = $("lencana-tugas");
  const mendesak = bolehMengubah() ? tugasMendesak() : [];
  lencana.hidden = mendesak.length === 0;
  lencana.textContent = mendesak.length;
  lencana.title = `${mendesak.length} tugas tenggatnya ≤ 2 hari atau terlewat`;

  // Dialog sekali sehari untuk tugas MILIKMU yang tenggatnya ≤ 1 hari
  if (!profilSaya || MODE_PRATINJAU) return;
  const punyaku = mendesak.filter((t) => tugasSaya(t) && selisihHari(t.tanggal) <= 1);
  const kunci = "steir26-pengingat-" + profilSaya.username;
  if (punyaku.length && localStorage.getItem(kunci) !== tanggalHariIniWIB()) {
    localStorage.setItem(kunci, tanggalHariIniWIB());
    dialogRPG({
      judul: "PENGINGAT QUEST!",
      teks: punyaku.map((t) => `${petir(t.prioritas)} ${t.judul} (${teksSisaHari(t)})`).join("\n"),
      pose: "panic",
    });
  }
}

function tampilkanPanelPengingat() {
  const mendesak = tugasMendesak();
  if (!mendesak.length) { $("pengingat-tugas").innerHTML = ""; return; }
  const lewat = mendesak.filter((t) => selisihHari(t.tanggal) < 0).length;
  $("pengingat-tugas").innerHTML = `
    <div class="panel pengingat">
      <p class="judul-pengingat">⚠ PENGINGAT: ${lewat ? `${lewat} lewat tenggat, ` : ""}${mendesak.length - lewat} jatuh tempo ≤ 2 hari</p>
      <ul>${mendesak.map((t) => `<li><button class="tautan-tugas" type="button" data-id="${t.id}">${aman(t.judul)}</button>
        <span class="meta-quest">· ${aman(t.pic || "tanpa PIC")} · ${teksSisaHari(t)}</span></li>`).join("")}</ul>
    </div>`;
}


// ---------- 3. MUAT DATA ----------

async function muatDataTugas() {
  if (MODE_PRATINJAU) {
    if (!dataTugas.template.length) {
      dataTugas.checklist = structuredClone(DATA_CONTOH.checklist);
      dataTugas.template = structuredClone(DATA_CONTOH.template_checklist);
    }
    return;
  }
  // Muat ulang tenggat: setelah login, pengurus juga melihat tugas internal (publik = false)
  const t = await sb.from("tenggat").select("*");
  if (!t.error) data.tenggat = t.data;
  const c = await sb.from("checklist").select("*").order("urut");
  const tp = await sb.from("template_checklist").select("*").order("urut");
  dataTugas.siap = !c.error && !tp.error;
  dataTugas.checklist = c.data || [];
  dataTugas.template = tp.data || [];
  tampilkanQuest();     // beranda ikut diperbarui
  isiJumlahQuest();
}


// ---------- 4. BUKA MODUL & TAB ----------

async function bukaTugas() {
  const boleh = bolehMengubah();
  $("tugas-terkunci").hidden = boleh;
  $("tugas-isi").hidden = !boleh;
  if (!boleh) { pasangSprite($("sprite-tugas-kunci"), karakterAcak(), "sleep"); return; }
  await muatDataTugas();
  if (MODE_PRATINJAU || dataAdmin.akun.length === 0) await muatAkun(); // daftar nama untuk saran PIC (js/admin.js)
  isiPilihanPic();
  gambarTugas();
}

function gantiTabTugas(nama) {
  dataTugas.tab = nama;
  document.querySelectorAll("#tugas-isi .tab-modul button").forEach((b) => {
    const aktif = b.dataset.tab === nama;
    b.classList.toggle("aktif", aktif);
    b.setAttribute("aria-selected", aktif);
  });
  document.querySelectorAll("#tugas-isi .tab-isi").forEach((p) => { p.hidden = p.id !== "tab-tg-" + nama; });
  $("alat-tugas").hidden = nama === "template";
  gambarTugas();
}

// Gambar ulang tab yang sedang aktif
function gambarTugas() {
  tampilkanPanelPengingat();
  if (dataTugas.tab === "daftar") tampilkanDaftarTugas();
  if (dataTugas.tab === "kanban") tampilkanKanban();
  if (dataTugas.tab === "kalender") $("kalender-tugas").innerHTML = htmlKalender(tugasTersaring().map(acaraTugas), "tugas");
  if (dataTugas.tab === "template") tampilkanTemplateChecklist();
}

function isiPilihanPic() {
  const nama = [...new Set([
    ...data.tenggat.map((t) => t.pic).filter(Boolean),
    ...dataAdmin.akun.filter((a) => a.role !== "menunggu").map((a) => a.display_name),
  ])].sort();
  const sekarang = $("t-filter-pic").value;
  $("t-filter-pic").innerHTML = `<option value="">Semua</option>` + nama.map((n) => `<option>${aman(n)}</option>`).join("");
  $("t-filter-pic").value = nama.includes(sekarang) ? sekarang : "";
  $("daftar-pic").innerHTML = nama.map((n) => `<option value="${aman(n)}">`).join("");
}


// ---------- 5. TAB DAFTAR ----------

function tampilkanDaftarTugas() {
  const daftar = tugasTersaring();
  if (!daftar.length) {
    $("daftar-tugas").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-tugas"></div><p>Belum ada tugas. Klik + TUGAS BARU.</p></div>`;
    pasangSprite($("sprite-kosong-tugas"), karakterAcak(), "sleep");
    return;
  }
  const warna = { belum: "lencana-redup", proses: "lencana-biru", selesai: "lencana-hijau" };
  $("daftar-tugas").innerHTML = `
    <table class="tabel-surat tabel-tugas">
      <thead><tr><th>Tenggat</th><th>Tugas</th><th>PIC</th><th>Prioritas</th><th>Checklist</th><th>Status</th></tr></thead>
      <tbody>
        ${daftar.map((t) => {
          const st = statusTugas(t);
          const lewat = st !== "selesai" && selisihHari(t.tanggal) < 0;
          return `<tr data-id="${t.id}" tabindex="0" class="${st === "selesai" ? "baris-selesai" : ""} ${lewat ? "baris-lewat" : ""}">
            <td data-label="Tenggat">${tanggalPendek(t.tanggal)}<br><span class="meta-quest">${teksSisaHari(t)}</span></td>
            <td data-label="Tugas"><b>${aman(t.judul)}</b>${t.publik === false ? ` <span class="lencana lencana-redup" title="Tidak tampil untuk guest">INTERNAL</span>` : ""}
              ${t.kategori ? `<br><span class="meta-quest">${aman(t.kategori)}</span>` : ""}</td>
            <td data-label="PIC">${aman(t.pic || "—")}</td>
            <td data-label="Prioritas" class="sel-petir">${petir(t.prioritas)}</td>
            <td data-label="Checklist">${progresChecklist(t.id) || "—"}</td>
            <td data-label="Status"><span class="lencana ${warna[st]}">${st.toUpperCase()}</span></td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
}


// ---------- 6. TAB KANBAN ----------

function tampilkanKanban() {
  const daftar = tugasTersaring();
  $("papan-kanban").innerHTML = KOLOM_KANBAN.map((k, i) => {
    const isi = daftar.filter((t) => statusTugas(t) === k.status);
    return `
      <div class="kolom-kanban panel" data-status="${k.status}">
        <p class="judul-kanban">${k.judul} <span class="jumlah-kanban">${isi.length}</span></p>
        <div class="isi-kanban">
          ${isi.map((t) => `
            <article class="kartu-tugas ${selisihHari(t.tanggal) < 0 && k.status !== "selesai" ? "kartu-lewat" : ""}" draggable="true" data-id="${t.id}" tabindex="0">
              <p class="judul-kartu-tugas">${aman(t.judul)}</p>
              <p class="meta-quest">${petir(t.prioritas)} · ${aman(t.pic || "tanpa PIC")} · ${tanggalPendek(t.tanggal)}${progresChecklist(t.id) ? ` · ☑ ${progresChecklist(t.id)}` : ""}</p>
              <div class="geser-kartu">
                ${i > 0 ? `<button type="button" class="tombol tombol-kecil" data-geser="${KOLOM_KANBAN[i - 1].status}" aria-label="Pindah ke ${KOLOM_KANBAN[i - 1].judul}">◀</button>` : "<span></span>"}
                ${i < KOLOM_KANBAN.length - 1 ? `<button type="button" class="tombol tombol-kecil" data-geser="${KOLOM_KANBAN[i + 1].status}" aria-label="Pindah ke ${KOLOM_KANBAN[i + 1].judul}">▶</button>` : ""}
              </div>
            </article>`).join("") || `<p class="kanban-kosong">—</p>`}
        </div>
      </div>`;
  }).join("");
}

// Pindah status (kanban: tombol ◀ ▶ atau seret-lepas)
async function ubahStatusTugas(id, status) {
  const t = data.tenggat.find((x) => x.id === id);
  if (!t || statusTugas(t) === status) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("tenggat").update({ status }).eq("id", id);
    if (error) { kabar("GAGAL"); console.error(error.message); return; }
  }
  t.status = status;
  t.selesai = status === "selesai";
  if (t.selesai) tampilkanQuestComplete(); else Suara.pindah();
  tampilkanQuest();
  isiJumlahQuest();
  gambarTugas();
}


// ---------- 7. KALENDER (dipakai tab KALENDER & menu Kalender) ----------

// Ubah tugas menjadi "acara" kalender
function acaraTugas(t) {
  return { tanggal: t.tanggal, teks: `${petir(t.prioritas)} ${t.judul}`, kelas: "acara-" + statusTugas(t), id: t.id };
}

// Buat HTML kalender satu bulan. acara = [{ tanggal "YYYY-MM-DD", teks, kelas, id? }]
function htmlKalender(acara, asal) {
  if (!dataTugas.bulan) {
    const [th, bl] = tanggalHariIniWIB().split("-").map(Number);
    dataTugas.bulan = { tahun: th, bulan: bl - 1 };
  }
  const { tahun, bulan } = dataTugas.bulan;
  const hariPertama = (new Date(Date.UTC(tahun, bulan, 1)).getUTCDay() + 6) % 7; // Senin = 0
  const jumlahHari = new Date(Date.UTC(tahun, bulan + 1, 0)).getUTCDate();
  const hariIni = tanggalHariIniWIB();
  const kotak = [];
  for (let i = 0; i < hariPertama; i++) kotak.push(`<div class="hari-kal kosong-kal"></div>`);
  for (let d = 1; d <= jumlahHari; d++) {
    const tgl = `${tahun}-${String(bulan + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const isi = acara.filter((a) => a.tanggal === tgl);
    kotak.push(`
      <div class="hari-kal ${tgl === hariIni ? "hari-ini" : ""} ${isi.length ? "ada-acara" : ""}">
        <span class="angka-kal">${d}</span>
        ${isi.map((a) => a.id && asal === "tugas"
          ? `<button type="button" class="acara-kal ${a.kelas}" data-id="${a.id}">${aman(a.teks)}</button>`
          : `<span class="acara-kal ${a.kelas}">${aman(a.teks)}</span>`).join("")}
      </div>`);
  }
  return `
    <div class="kepala-kal">
      <button type="button" class="tombol tombol-kecil" data-bulan="-1" aria-label="Bulan sebelumnya">◀</button>
      <p class="judul-kal">${NAMA_BULAN[bulan].toUpperCase()} ${tahun}</p>
      <button type="button" class="tombol tombol-kecil" data-bulan="1" aria-label="Bulan berikutnya">▶</button>
    </div>
    <div class="grid-kal">
      ${["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => `<div class="nama-hari-kal">${h}</div>`).join("")}
      ${kotak.join("")}
    </div>`;
}

function geserBulan(arah) {
  const b = dataTugas.bulan;
  const baru = new Date(Date.UTC(b.tahun, b.bulan + arah, 1));
  dataTugas.bulan = { tahun: baru.getUTCFullYear(), bulan: baru.getUTCMonth() };
}

// Menu Kalender (WORLD MAP): tenggat + agenda, terbuka untuk semua orang
function bukaKalenderUmum() {
  const acara = [
    ...data.tenggat.map((t) => ({ tanggal: t.tanggal, teks: `${petir(t.prioritas)} ${t.judul}`, kelas: "acara-" + statusTugas(t) })),
    ...data.agenda.map((a) => ({ tanggal: a.tanggal, teks: `${a.mulai || ""} ${a.nama}`.trim(), kelas: "acara-agenda" })),
  ];
  $("kalender-umum").innerHTML = htmlKalender(acara, "umum") +
    `<p class="catatan-kecil keterangan-kal"><span class="acara-kal acara-belum">⚡ quest</span> <span class="acara-kal acara-selesai">selesai</span> <span class="acara-kal acara-agenda">agenda</span></p>`;
}


// ---------- 8. FORM TUGAS ----------

function bukaFormTugas(t) {
  dataTugas.aktif = t;
  const f = $("form-tugas");
  f.hidden = false;
  $("judul-form-tugas").textContent = t ? "UBAH TUGAS" : "TUGAS BARU";
  $("tg-judul").value = t?.judul || "";
  $("tg-tanggal").value = t?.tanggal || tanggalHariIniWIB();
  $("tg-kategori").value = t?.kategori || "";
  $("tg-pic").value = t?.pic || (profilSaya?.display_name || "");
  $("tg-status").value = t ? statusTugas(t) : "belum";
  $("tg-deskripsi").value = t?.deskripsi || "";
  $("tg-publik").checked = t ? t.publik !== false : true;
  const p = String(t?.prioritas || 1);
  document.querySelectorAll('[name="tg-prioritas"]').forEach((r) => { r.checked = r.value === p; });
  dataTugas.langkah = t ? structuredClone(dataTugas.checklist.filter((c) => c.tenggat_id === t.id).sort((a, b) => a.urut - b.urut)) : [];
  $("tg-pilih-template").innerHTML = `<option value="">— pakai template checklist —</option>` +
    dataTugas.template.map((x) => `<option value="${x.id}">${aman(x.nama)}</option>`).join("");
  $("tugas-hapus").hidden = !t;
  $("pesan-tugas").textContent = dataTugas.siap ? "" : "Checklist belum aktif: admin perlu menjalankan supabase/modul-tugas.sql.";
  tampilkanLangkahForm();
  f.scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "start" });
  $("tg-judul").focus({ preventScroll: true });
}

function tampilkanLangkahForm() {
  const l = dataTugas.langkah;
  $("tg-progres").textContent = l.length ? `(${l.filter((x) => x.selesai).length}/${l.length} selesai)` : "";
  $("tg-checklist").innerHTML = l.map((x, i) => `
    <li class="${x.selesai ? "langkah-selesai" : ""}">
      <label><input type="checkbox" data-i="${i}" ${x.selesai ? "checked" : ""}> <span>${aman(x.teks)}</span></label>
      <button type="button" class="hapus-langkah" data-hapus="${i}" aria-label="Hapus langkah ${i + 1}">✕</button>
    </li>`).join("") || `<li class="meta-quest">Belum ada langkah.</li>`;
}

function tambahLangkah() {
  const teks = $("tg-langkah-baru").value.trim();
  if (!teks) return;
  dataTugas.langkah.push({ teks, selesai: false });
  $("tg-langkah-baru").value = "";
  tampilkanLangkahForm();
}

function pakaiTemplateChecklist() {
  const tpl = dataTugas.template.find((x) => String(x.id) === $("tg-pilih-template").value);
  if (!tpl) return;
  tpl.langkah.forEach((teks) => dataTugas.langkah.push({ teks, selesai: false }));
  if (!$("tg-kategori").value) $("tg-kategori").value = tpl.nama;
  tampilkanLangkahForm();
  kabar(`+${tpl.langkah.length} LANGKAH`);
}

async function simpanTugas(e) {
  e.preventDefault();
  const pesan = $("pesan-tugas");
  const isi = {
    judul: $("tg-judul").value.trim(),
    tanggal: $("tg-tanggal").value,
    kategori: $("tg-kategori").value.trim() || null,
    pic: $("tg-pic").value.trim() || null,
    status: $("tg-status").value,
    prioritas: Number(document.querySelector('[name="tg-prioritas"]:checked')?.value || 1),
    deskripsi: $("tg-deskripsi").value.trim() || null,
    publik: $("tg-publik").checked,
  };
  if (!isi.judul) { pesan.textContent = "Judul wajib diisi."; Suara.batal(); return; }
  if (!isi.tanggal) { pesan.textContent = "Tenggat wajib diisi."; Suara.batal(); return; }
  isi.selesai = isi.status === "selesai";

  pesan.textContent = "Menyimpan...";
  let id = dataTugas.aktif?.id;
  const langkah = dataTugas.langkah.map((x, i) => ({ teks: x.teks, selesai: !!x.selesai, urut: i + 1 }));

  if (MODE_PRATINJAU) {
    if (id) Object.assign(dataTugas.aktif, isi);
    else { id = Date.now(); data.tenggat.push({ id, ...isi }); }
  } else {
    const kueri = id ? sb.from("tenggat").update(isi).eq("id", id) : sb.from("tenggat").insert(isi);
    const { data: hasil, error } = await kueri.select().single();
    if (error) { pesan.textContent = "Gagal: " + error.message; Suara.batal(); return; }
    id = hasil.id;
    data.tenggat = data.tenggat.filter((t) => t.id !== id).concat(hasil);
    // Checklist: hapus yang lama, simpan daftar yang baru (cara paling sederhana)
    if (dataTugas.siap) {
      const h = await sb.from("checklist").delete().eq("tenggat_id", id);
      const s = langkah.length ? await sb.from("checklist").insert(langkah.map((x) => ({ ...x, tenggat_id: id }))).select() : { data: [] };
      if (h.error || s.error) { pesan.textContent = "Tugas tersimpan, checklist gagal: " + (h.error || s.error).message; return; }
      dataTugas.checklist = dataTugas.checklist.filter((c) => c.tenggat_id !== id).concat(s.data);
    }
  }
  if (MODE_PRATINJAU) {
    dataTugas.checklist = dataTugas.checklist.filter((c) => c.tenggat_id !== id)
      .concat(langkah.map((x, i) => ({ ...x, id: Date.now() + i, tenggat_id: id })));
  }

  pesan.textContent = "";
  $("form-tugas").hidden = true;
  if (isi.selesai && dataTugas.aktif && !dataTugas.aktif.selesai) tampilkanQuestComplete(); else Suara.selesai();
  dataTugas.aktif = null;
  kabar("TERSIMPAN!");
  tampilkanQuest();
  isiJumlahQuest();
  isiPilihanPic();
  gambarTugas();
}

async function hapusTugas() {
  const t = dataTugas.aktif;
  if (!t) return;
  const ya = await dialogRPG({ judul: "HAPUS TUGAS?", teks: `"${t.judul}" beserta checklist-nya akan dihapus.`, konfirmasi: true, pose: "panic" });
  if (!ya) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("tenggat").delete().eq("id", t.id);
    if (error) { $("pesan-tugas").textContent = "Gagal: " + error.message; return; }
  }
  data.tenggat = data.tenggat.filter((x) => x.id !== t.id);
  if (MODE_PRATINJAU) DATA_CONTOH.tenggat = data.tenggat;
  dataTugas.checklist = dataTugas.checklist.filter((c) => c.tenggat_id !== t.id);
  dataTugas.aktif = null;
  $("form-tugas").hidden = true;
  kabar("DIHAPUS");
  tampilkanQuest();
  isiJumlahQuest();
  gambarTugas();
}

function bukaTugasDariId(id) {
  const t = data.tenggat.find((x) => x.id === Number(id));
  if (t) { Suara.klik(); bukaFormTugas(t); }
}


// ---------- 9. TEMPLATE CHECKLIST ----------

let tplAktif = null;

function tampilkanTemplateChecklist() {
  $("daftar-tpl").innerHTML = dataTugas.template.map((x) => `
    <button type="button" class="kartu-template" data-tpl="${x.id}">
      <b>${aman(x.nama)}</b>
      <span class="meta-quest">${x.langkah.length} langkah</span>
    </button>`).join("") || `<p class="teks-isi">Belum ada template.</p>`;
}

function bukaTemplateChecklist(x) {
  tplAktif = x;
  $("form-tpl").hidden = false;
  $("tpl-nama").value = x?.nama || "";
  $("tpl-langkah").value = x ? x.langkah.join("\n") : "";
  $("tpl-hapus").hidden = !x;
  $("pesan-tpl").textContent = "";
  $("tpl-nama").focus();
}

async function simpanTemplateChecklist(e) {
  e.preventDefault();
  const isi = {
    nama: $("tpl-nama").value.trim(),
    langkah: $("tpl-langkah").value.split("\n").map((b) => b.trim()).filter(Boolean),
  };
  if (!isi.nama || !isi.langkah.length) { $("pesan-tpl").textContent = "Isi nama dan minimal satu langkah."; return; }
  if (MODE_PRATINJAU) {
    if (tplAktif) Object.assign(tplAktif, isi); else dataTugas.template.push({ id: Date.now(), urut: 99, ...isi });
  } else {
    const kueri = tplAktif ? sb.from("template_checklist").update(isi).eq("id", tplAktif.id) : sb.from("template_checklist").insert({ ...isi, urut: dataTugas.template.length + 1 });
    const { data: hasil, error } = await kueri.select().single();
    if (error) { $("pesan-tpl").textContent = "Gagal: " + error.message; return; }
    dataTugas.template = dataTugas.template.filter((x) => x.id !== hasil.id).concat(hasil);
  }
  $("form-tpl").hidden = true;
  kabar("TEMPLATE TERSIMPAN");
  tampilkanTemplateChecklist();
}

async function hapusTemplateChecklist() {
  if (!tplAktif) return;
  if (!(await dialogRPG({ judul: "HAPUS TEMPLATE?", teks: `Template "${tplAktif.nama}" dihapus. Checklist di tugas yang sudah ada tidak ikut terhapus.`, konfirmasi: true }))) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("template_checklist").delete().eq("id", tplAktif.id);
    if (error) { $("pesan-tpl").textContent = "Gagal: " + error.message; return; }
  }
  dataTugas.template = dataTugas.template.filter((x) => x.id !== tplAktif.id);
  $("form-tpl").hidden = true;
  tampilkanTemplateChecklist();
}


// ---------- 10. PASANG TOMBOL ----------

function pasangTugas() {
  document.querySelectorAll("#tugas-isi .tab-modul button").forEach((b) =>
    b.addEventListener("click", () => { Suara.pindah(); gantiTabTugas(b.dataset.tab); }));
  $("tugas-tombol-masuk").addEventListener("click", klikTombolAkun);

  // Cari & filter
  ["t-cari", "t-filter-pic", "t-sembunyi-selesai"].forEach((id) => $(id).addEventListener("input", gambarTugas));
  $("tugas-baru").addEventListener("click", () => { Suara.klik(); bukaFormTugas(null); });

  // Form
  $("form-tugas").addEventListener("submit", simpanTugas);
  $("tugas-batal").addEventListener("click", () => { Suara.batal(); $("form-tugas").hidden = true; dataTugas.aktif = null; });
  $("tugas-hapus").addEventListener("click", hapusTugas);
  $("tg-tambah-langkah").addEventListener("click", tambahLangkah);
  $("tg-langkah-baru").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tambahLangkah(); } });
  $("tg-pakai-template").addEventListener("click", pakaiTemplateChecklist);
  $("tg-checklist").addEventListener("change", (e) => {
    const i = e.target.dataset.i;
    if (i !== undefined) { dataTugas.langkah[i].selesai = e.target.checked; tampilkanLangkahForm(); }
  });
  $("tg-checklist").addEventListener("click", (e) => {
    const i = e.target.dataset.hapus;
    if (i !== undefined) { dataTugas.langkah.splice(Number(i), 1); tampilkanLangkahForm(); }
  });

  // Membuka tugas dari daftar, pengingat, kalender
  $("tugas-isi").addEventListener("click", (e) => {
    const tautan = e.target.closest(".tautan-tugas, .acara-kal[data-id], #daftar-tugas tr[data-id]");
    if (tautan) bukaTugasDariId(tautan.dataset.id);
  });
  $("daftar-tugas").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("tr[data-id]")) e.target.click(); });

  // Kanban: tombol ◀ ▶, klik kartu, seret-lepas
  const papan = $("papan-kanban");
  papan.addEventListener("click", (e) => {
    const kartu = e.target.closest(".kartu-tugas");
    if (!kartu) return;
    const geser = e.target.closest("[data-geser]");
    if (geser) ubahStatusTugas(Number(kartu.dataset.id), geser.dataset.geser);
    else bukaTugasDariId(kartu.dataset.id);
  });
  papan.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches(".kartu-tugas")) bukaTugasDariId(e.target.dataset.id); });
  papan.addEventListener("dragstart", (e) => {
    const kartu = e.target.closest(".kartu-tugas");
    if (kartu) e.dataTransfer.setData("text/plain", kartu.dataset.id);
  });
  papan.addEventListener("dragover", (e) => {
    const kolom = e.target.closest(".kolom-kanban");
    if (kolom) { e.preventDefault(); kolom.classList.add("kanban-sorot"); }
  });
  papan.addEventListener("dragleave", (e) => e.target.closest(".kolom-kanban")?.classList.remove("kanban-sorot"));
  papan.addEventListener("drop", (e) => {
    const kolom = e.target.closest(".kolom-kanban");
    if (!kolom) return;
    e.preventDefault();
    kolom.classList.remove("kanban-sorot");
    ubahStatusTugas(Number(e.dataTransfer.getData("text/plain")), kolom.dataset.status);
  });

  // Kalender: tombol bulan (tab Tugas & menu Kalender)
  document.addEventListener("click", (e) => {
    const tombol = e.target.closest(".kepala-kal [data-bulan]");
    if (!tombol) return;
    geserBulan(Number(tombol.dataset.bulan));
    if (tombol.closest("#kalender-umum")) bukaKalenderUmum(); else gambarTugas();
  });

  // Template checklist
  $("tpl-baru").addEventListener("click", () => bukaTemplateChecklist(null));
  $("daftar-tpl").addEventListener("click", (e) => {
    const k = e.target.closest("[data-tpl]");
    if (k) bukaTemplateChecklist(dataTugas.template.find((x) => String(x.id) === k.dataset.tpl));
  });
  $("form-tpl").addEventListener("submit", simpanTemplateChecklist);
  $("tpl-batal").addEventListener("click", () => { $("form-tpl").hidden = true; });
  $("tpl-hapus").addEventListener("click", hapusTemplateChecklist);
}
