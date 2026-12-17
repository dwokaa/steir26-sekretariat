/* ============================================================
   notulen.js — Modul Notulen ("SAVE FILE"), khusus pengurus
   ------------------------------------------------------------
   Isi file ini, berurutan:
     1. Data & pembantu
     2. Muat data & buka modul
     3. Daftar notulen + pencarian
     4. Form: isi, simpan, hapus
     5. Peserta otomatis dari absensi
     6. Action item (bisa dijadikan tugas)
     7. Draf AI dari transkrip (Edge Function, atau cara gratis lewat claude.ai)
     8. Salin untuk WhatsApp
     9. Pasang semua tombol
   ============================================================ */


// ---------- 1. DATA & PEMBANTU ----------

const dataNotulen = {
  daftar: [],      // semua notulen
  aktif: null,     // notulen yang sedang dibuka di form (null = baru)
  action: [],      // action item di form: [{ teks, pic, tenggat, tenggat_id }]
  siap: true,      // false = tabel notulen belum dipasang
};

// Instruksi untuk AI. Isinya sama dengan INSTRUKSI di supabase/functions/draf-notulen/index.ts
const PROMPT_NOTULEN = `Kamu notulis rapat Sekretariat angkatan STEI-R ITB 2026.
Dari transkrip rapat, susun draf notulen dalam Bahasa Indonesia yang rapi dan ringkas.
- agenda: daftar topik yang dibahas, berurutan.
- pembahasan: ringkasan per agenda (beberapa kalimat per agenda, pisahkan agenda dengan baris kosong). Tulis poin penting, angka, dan alasan; jangan menyalin obrolan.
- keputusan: hanya hal yang benar-benar disepakati di rapat.
- action_items: tugas konkret yang harus dikerjakan setelah rapat. pic = nama orang/divisi yang disebut (kosongkan kalau tidak disebut). tenggat = tanggal format YYYY-MM-DD kalau disebut atau bisa dihitung dari tanggal rapat ("Jumat depan"), selain itu string kosong.
Jangan mengarang hal yang tidak ada di transkrip.`;

// Teks banyak baris → daftar baris yang tidak kosong
function barisTeks(teks) {
  return String(teks || "").split("\n").map((b) => b.trim()).filter(Boolean);
}

// Format tanggal panjang: "Sabtu, 12 Desember 2026"
function tanggalPanjang(tanggal) {
  return new Date(tanggal + "T00:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}


// ---------- 2. MUAT DATA & BUKA MODUL ----------

async function muatDataNotulen() {
  if (MODE_PRATINJAU) {
    if (!dataNotulen.daftar.length) dataNotulen.daftar = structuredClone(DATA_CONTOH.notulen);
    return;
  }
  const { data, error } = await sb.from("notulen").select("*").order("tanggal", { ascending: false });
  dataNotulen.siap = !error;
  dataNotulen.daftar = data || [];
  if (error) console.error("Notulen:", error.message);
}

async function bukaNotulen() {
  const boleh = bolehMengubah();
  $("notulen-terkunci").hidden = boleh;
  $("notulen-isi").hidden = !boleh;
  if (!boleh) { pasangSprite($("sprite-notulen-kunci"), karakterAcak(), "sleep"); return; }
  await muatDataNotulen();
  $("notulen-belum").hidden = dataNotulen.siap;
  $("alat-notulen").hidden = !dataNotulen.siap;
  if (MODE_PRATINJAU || dataAdmin.akun.length === 0) await muatAkun(); // saran nama (js/admin.js)
  if (typeof isiPilihanPic === "function") isiPilihanPic();         // datalist nama (js/tugas.js)
  tampilkanDaftarNotulen();
}


// ---------- 3. DAFTAR NOTULEN + PENCARIAN ----------

function tampilkanDaftarNotulen() {
  const cari = $("n-cari").value.trim().toLowerCase();
  const daftar = dataNotulen.daftar.filter((n) => {
    if (!cari) return true;
    const semua = [n.judul, n.tempat, n.pimpinan, n.notulis, n.peserta, n.agenda, n.pembahasan, n.keputusan, n.catatan,
      ...(n.action_items || []).map((a) => a.teks + " " + a.pic)].join(" ").toLowerCase();
    return semua.includes(cari);
  });

  if (!dataNotulen.siap) { $("daftar-notulen").innerHTML = ""; return; }
  if (!daftar.length) {
    // Keadaan kosong: karakter (bingung kalau hasil cari kosong, tidur kalau memang belum ada)
    $("daftar-notulen").innerHTML = `<div class="panel kosong"><div class="sprite" id="sprite-kosong-notulen"></div><p>${cari ? "Tidak ada notulen yang cocok." : "Belum ada notulen. Klik + NOTULEN BARU."}</p></div>`;
    pasangSprite($("sprite-kosong-notulen"), karakterAcak(), cari ? "panic" : "sleep");
    return;
  }
  $("daftar-notulen").innerHTML = daftar.map((n) => {
    const keputusan = barisTeks(n.keputusan);
    const aksi = n.action_items || [];
    return `
      <button type="button" class="panel kartu-notulen" data-id="${n.id}">
        <span class="tanggal-notulen">${aman(tanggalPendek(n.tanggal))}${n.tempat ? " · " + aman(n.tempat) : ""}</span>
        <b class="judul-notulen">${aman(n.judul)}</b>
        <span class="meta-notulen">${barisTeks(n.peserta).length} hadir · ${keputusan.length} keputusan · ${aksi.length} action item</span>
        ${keputusan[0] ? `<span class="cuplikan-notulen">✔ ${aman(keputusan[0])}</span>` : ""}
      </button>`;
  }).join("");
}


// ---------- 4. FORM: ISI, SIMPAN, HAPUS ----------

function bukaFormNotulen(n) {
  dataNotulen.aktif = n || null;
  const x = n || {};
  $("judul-form-notulen").textContent = n ? "UBAH NOTULEN" : "NOTULEN BARU";
  $("nt-judul").value = x.judul || "";
  $("nt-tanggal").value = x.tanggal || new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD hari ini
  $("nt-mulai").value = (x.mulai || "").slice(0, 5);
  $("nt-selesai").value = (x.selesai || "").slice(0, 5);
  $("nt-tempat").value = x.tempat || "";
  $("nt-pimpinan").value = x.pimpinan || "";
  $("nt-notulis").value = x.notulis || (n ? "" : profilSaya?.display_name || "");
  $("nt-peserta").value = x.peserta || "";
  $("nt-tidak-hadir").value = x.tidak_hadir || "";
  $("nt-agenda").value = x.agenda || "";
  $("nt-pembahasan").value = x.pembahasan || "";
  $("nt-keputusan").value = x.keputusan || "";
  $("nt-catatan").value = x.catatan || "";
  $("nt-transkrip").value = "";
  $("nt-jawaban").value = "";
  $("nt-cara-gratis").hidden = true;
  $("pesan-ai").textContent = "";
  $("pesan-notulen").textContent = "";
  dataNotulen.action = structuredClone(x.action_items || []);
  $("notulen-hapus").hidden = !n;
  isiPilihanSesi();
  tampilkanAction();
  $("form-notulen").hidden = false;
  $("nt-judul").focus();
  $("form-notulen").scrollIntoView({ behavior: KURANGI_GERAK ? "auto" : "smooth", block: "start" });
}

// Kumpulkan isi form jadi satu objek (sama dengan kolom tabel notulen)
function isiFormNotulen() {
  bacaAction();
  return {
    judul: $("nt-judul").value.trim(),
    tanggal: $("nt-tanggal").value,
    mulai: $("nt-mulai").value || null,
    selesai: $("nt-selesai").value || null,
    tempat: $("nt-tempat").value.trim() || null,
    pimpinan: $("nt-pimpinan").value.trim() || null,
    notulis: $("nt-notulis").value.trim() || null,
    sesi_id: Number($("nt-sesi").value) || dataNotulen.aktif?.sesi_id || null,
    peserta: $("nt-peserta").value.trim() || null,
    tidak_hadir: $("nt-tidak-hadir").value.trim() || null,
    agenda: $("nt-agenda").value.trim() || null,
    pembahasan: $("nt-pembahasan").value.trim() || null,
    keputusan: $("nt-keputusan").value.trim() || null,
    action_items: dataNotulen.action.filter((a) => a.teks.trim()),
    catatan: $("nt-catatan").value.trim() || null,
  };
}

async function simpanNotulen(e) {
  e?.preventDefault();
  const pesan = $("pesan-notulen");
  const isi = isiFormNotulen();
  if (!isi.judul) { pesan.textContent = "Judul rapat wajib diisi."; Suara.batal(); return false; }
  if (!isi.tanggal) { pesan.textContent = "Tanggal wajib diisi."; Suara.batal(); return false; }

  pesan.textContent = "Menyimpan...";
  const id = dataNotulen.aktif?.id;
  let hasil;
  if (MODE_PRATINJAU) {
    hasil = { ...(dataNotulen.aktif || { id: Date.now() }), ...isi };
  } else {
    const kueri = id ? sb.from("notulen").update(isi).eq("id", id) : sb.from("notulen").insert(isi);
    const r = await kueri.select().single();
    if (r.error) { pesan.textContent = pesanGagal(r.error); Suara.batal(); return false; }
    hasil = r.data;
  }
  dataNotulen.daftar = [hasil, ...dataNotulen.daftar.filter((n) => n.id !== hasil.id)]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  dataNotulen.aktif = hasil;
  $("notulen-hapus").hidden = false;
  $("judul-form-notulen").textContent = "UBAH NOTULEN";
  pesan.textContent = "";
  Suara.selesai();
  kabar("NOTULEN TERSIMPAN");
  tampilkanDaftarNotulen();
  return true;
}

async function hapusNotulen() {
  const n = dataNotulen.aktif;
  if (!n) return;
  if (!confirm(`Hapus notulen "${n.judul}"? Tindakan ini tidak bisa dibatalkan.`)) return;
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("notulen").delete().eq("id", n.id);
    if (error) { $("pesan-notulen").textContent = pesanGagal(error); Suara.batal(); return; }
  }
  dataNotulen.daftar = dataNotulen.daftar.filter((x) => x.id !== n.id);
  dataNotulen.aktif = null;
  $("form-notulen").hidden = true;
  Suara.batal();
  kabar("NOTULEN DIHAPUS");
  tampilkanDaftarNotulen();
}


// ---------- 5. PESERTA OTOMATIS DARI ABSENSI ----------

// Isi pilihan sesi absensi (butuh modul Absensi; kalau belum dipasang, pilihan kosong)
async function isiPilihanSesi() {
  const pilih = $("nt-sesi");
  pilih.innerHTML = '<option value="">— ambil dari sesi absensi —</option>';
  if (typeof muatDataAbsensi !== "function") return;
  if (!dataAbsensi.sesi.length) await muatDataAbsensi();
  for (const s of dataAbsensi.sesi) {
    const o = document.createElement("option");
    o.value = s.id;
    o.textContent = `${tanggalPendek(s.mulai.slice(0, 10))} · ${s.judul}`;
    pilih.append(o);
  }
  if (dataNotulen.aktif?.sesi_id) pilih.value = dataNotulen.aktif.sesi_id;
}

function ambilPesertaAbsensi() {
  const sesiId = Number($("nt-sesi").value);
  if (!sesiId) { $("pesan-notulen").textContent = "Pilih sesi absensi dulu."; Suara.batal(); return; }
  const sesi = dataAbsensi.sesi.find((s) => s.id === sesiId);
  const namaDari = (nim) => dataAnggota.daftar.find((a) => a.nim === nim)?.nama || nim;
  const baris = dataAbsensi.hadir.filter((h) => h.sesi_id === sesiId);
  const hadir = baris.filter((h) => h.status === "hadir" || h.status === "terlambat")
    .map((h) => namaDari(h.nim) + (h.status === "terlambat" ? " (terlambat)" : ""));
  const izin = baris.filter((h) => h.status === "izin" || h.status === "alpa")
    .map((h) => namaDari(h.nim) + (h.status === "izin" ? ` (izin${h.alasan ? ": " + h.alasan : ""})` : " (tanpa keterangan)"));

  $("nt-peserta").value = hadir.sort().join("\n");
  $("nt-tidak-hadir").value = izin.sort().join("\n");
  // Info rapat ikut diisi kalau masih kosong
  if (sesi) {
    if (!$("nt-judul").value) $("nt-judul").value = sesi.judul;
    if (!$("nt-tempat").value && sesi.lokasi_nama) $("nt-tempat").value = sesi.lokasi_nama;
    $("nt-tanggal").value = new Date(sesi.mulai).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
    if (!$("nt-mulai").value) $("nt-mulai").value = new Date(sesi.mulai).toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
  }
  $("pesan-notulen").textContent = "";
  Suara.klik();
  kabar(`${hadir.length} PESERTA DIAMBIL`);
}


// ---------- 6. ACTION ITEM ----------

function tampilkanAction() {
  $("nt-action").innerHTML = dataNotulen.action.map((a, i) => `
    <div class="baris-action" data-i="${i}">
      <input class="ac-teks" value="${aman(a.teks)}" placeholder="apa yang harus dikerjakan" aria-label="Action item ${i + 1}">
      <input class="ac-pic" value="${aman(a.pic || "")}" list="daftar-pic" placeholder="PIC" aria-label="PIC">
      <input class="ac-tenggat" type="date" value="${aman(a.tenggat || "")}" aria-label="Tenggat">
      ${a.tenggat_id
        ? `<span class="lencana-tugas-jadi">✔ TUGAS #${a.tenggat_id}</span>`
        : `<button type="button" class="tombol tombol-kecil tombol-kuning" data-jadikan="${i}">→ TUGAS</button>`}
      <button type="button" class="hapus-langkah" data-hapus-action="${i}" aria-label="Hapus action item">✕</button>
    </div>`).join("") || '<p class="teks-isi">Belum ada action item.</p>';
}

// Baca ulang isi kotak action item ke dataNotulen.action (sebelum simpan / ubah daftar)
function bacaAction() {
  document.querySelectorAll("#nt-action .baris-action").forEach((b) => {
    const a = dataNotulen.action[Number(b.dataset.i)];
    a.teks = b.querySelector(".ac-teks").value.trim();
    a.pic = b.querySelector(".ac-pic").value.trim();
    a.tenggat = b.querySelector(".ac-tenggat").value;
  });
}

// Jadikan satu action item sebagai tugas di modul Tugas (tabel tenggat)
async function jadikanTugas(i) {
  bacaAction();
  const a = dataNotulen.action[i];
  const pesan = $("pesan-notulen");
  if (!a.teks) { pesan.textContent = "Isi teks action item dulu."; Suara.batal(); return; }
  if (!a.tenggat) { pesan.textContent = "Isi tenggat action item dulu (tugas wajib punya tenggat)."; Suara.batal(); return; }
  const judulRapat = $("nt-judul").value.trim();
  const tugas = {
    judul: a.teks.slice(0, 120),
    tanggal: a.tenggat,
    kategori: "Notulen",
    pic: a.pic || null,
    prioritas: 2,
    selesai: false,
  };
  // Kolom tambahan modul Tugas hanya dikirim kalau modul-tugas.sql sudah dipasang
  if (dataTugas.siap) Object.assign(tugas, { status: "belum", publik: false, deskripsi: judulRapat ? "Dari notulen: " + judulRapat : null });

  if (MODE_PRATINJAU) {
    tugas.id = Date.now();
    data.tenggat.push(tugas);
  } else {
    let { data: hasil, error } = await sb.from("tenggat").insert(tugas).select().single();
    if (error && "status" in tugas) {
      // Mungkin modul-tugas.sql belum dipasang: coba lagi tanpa kolom tambahan
      const { status, publik, deskripsi, ...dasar } = tugas;
      ({ data: hasil, error } = await sb.from("tenggat").insert(dasar).select().single());
    }
    if (error) { pesan.textContent = "Tugas belum dibuat. " + pesanGagal(error); Suara.batal(); return; }
    data.tenggat.push(hasil);
    tugas.id = hasil.id;
  }
  a.tenggat_id = tugas.id;
  tampilkanAction();
  tampilkanQuest();     // beranda & lencana Tugas ikut diperbarui
  isiJumlahQuest();
  // Simpan notulen supaya tanda "sudah jadi tugas" tidak hilang
  if (await simpanNotulen()) kabar("JADI TUGAS!");
}


// ---------- 7. DRAF AI DARI TRANSKRIP ----------

// Isi form dari jawaban AI: { agenda: [], pembahasan: "", keputusan: [], action_items: [] }
function pakaiDraf(draf) {
  if (!draf || typeof draf !== "object") throw new Error("format tidak dikenal");
  const ganti = (id, nilai) => { if (nilai) $(id).value = nilai; };
  ganti("nt-agenda", (draf.agenda || []).join("\n"));
  ganti("nt-pembahasan", draf.pembahasan || "");
  ganti("nt-keputusan", (draf.keputusan || []).join("\n"));
  bacaAction();
  for (const a of draf.action_items || []) {
    const tenggat = /^\d{4}-\d{2}-\d{2}$/.test(a.tenggat || "") ? a.tenggat : "";
    dataNotulen.action.push({ teks: String(a.teks || ""), pic: String(a.pic || ""), tenggat });
  }
  tampilkanAction();
}

async function buatDrafAi() {
  const transkrip = $("nt-transkrip").value.trim();
  const pesan = $("pesan-ai");
  if (transkrip.length < 50) { pesan.textContent = "Tempel transkrip dulu (minimal beberapa kalimat)."; Suara.batal(); return; }
  pesan.textContent = "AI sedang membaca transkrip... (bisa 10–60 detik)";
  $("nt-draf-ai").disabled = true;

  try {
    if (MODE_PRATINJAU) {
      await new Promise((r) => setTimeout(r, 400));
      pakaiDraf(DATA_CONTOH.draf_notulen);
    } else {
      const { data: jawaban, error } = await sb.functions.invoke("draf-notulen", {
        body: { transkrip, judul: $("nt-judul").value.trim(), tanggal: $("nt-tanggal").value },
      });
      if (error || jawaban?.error) {
        // Pesan dari Edge Function ada di dalam respons error
        let isi = jawaban;
        try { isi = await error.context.json(); } catch { /* bukan JSON: fungsi belum di-deploy / jaringan */ }
        const belumAda = !isi || isi.kode === "belum_dipasang" || error?.name === "FunctionsFetchError" || error?.context?.status === 404;
        pesan.textContent = belumAda
          ? "AI belum dipasang di server. Pakai tombol SALIN PROMPT (gratis lewat claude.ai)."
          : (isi?.error ? "Gagal: " + isi.error : pesanGagal(error));
        Suara.batal();
        return;
      }
      pakaiDraf(jawaban.draf);
    }
    pesan.textContent = "✔ Draf terisi di bawah. Periksa dan edit sebelum SIMPAN.";
    Suara.selesai();
    kabar("DRAF SIAP");
  } finally {
    $("nt-draf-ai").disabled = false;
  }
}

// Cara gratis: salin prompt + transkrip, tempel di claude.ai, lalu tempel jawabannya
async function salinPrompt() {
  const transkrip = $("nt-transkrip").value.trim();
  if (transkrip.length < 50) { $("pesan-ai").textContent = "Tempel transkrip dulu."; Suara.batal(); return; }
  const teks = PROMPT_NOTULEN +
    `\n\nJawab HANYA dengan JSON (tanpa teks lain) berbentuk:\n{"agenda": ["..."], "pembahasan": "...", "keputusan": ["..."], "action_items": [{"teks": "...", "pic": "...", "tenggat": "YYYY-MM-DD atau kosong"}]}` +
    `\n\nJudul rapat: ${$("nt-judul").value.trim() || "-"}\nTanggal rapat: ${$("nt-tanggal").value || "-"}\n\n<transkrip>\n${transkrip}\n</transkrip>`;
  try {
    await navigator.clipboard.writeText(teks);
    kabar("PROMPT DISALIN");
  } catch {
    $("pesan-ai").textContent = "Browser menolak menyalin otomatis.";
  }
  $("nt-cara-gratis").hidden = false;
  $("nt-jawaban").focus();
}

function pakaiJawabanTempel() {
  const teks = $("nt-jawaban").value;
  // Ambil bagian {...} saja (kalau jawaban dibungkus ```json atau ada kalimat pembuka)
  const awal = teks.indexOf("{"), akhir = teks.lastIndexOf("}");
  try {
    pakaiDraf(JSON.parse(teks.slice(awal, akhir + 1)));
    $("pesan-ai").textContent = "✔ Draf terisi di bawah. Periksa dan edit sebelum SIMPAN.";
    Suara.selesai();
  } catch {
    $("pesan-ai").textContent = "Jawaban tidak terbaca. Pastikan yang ditempel adalah teks JSON dari claude.ai.";
    Suara.batal();
  }
}


// ---------- 8. SALIN UNTUK WHATSAPP ----------
// WhatsApp: *tebal*, _miring_. Daftar memakai "1." dan "-".

function teksWa() {
  const n = isiFormNotulen();
  const bagian = [];
  bagian.push(`*NOTULEN ${n.judul.toUpperCase()}*`);
  const jam = n.mulai ? ` · ${n.mulai.slice(0, 5)}${n.selesai ? "–" + n.selesai.slice(0, 5) : ""} WIB` : "";
  bagian.push(`📅 ${n.tanggal ? tanggalPanjang(n.tanggal) : "-"}${jam}` + (n.tempat ? `\n📍 ${n.tempat}` : ""));
  const orang = [n.pimpinan && `Pemimpin: ${n.pimpinan}`, n.notulis && `Notulis: ${n.notulis}`].filter(Boolean).join(" · ");
  if (orang) bagian.push(orang);
  const hadir = barisTeks(n.peserta);
  if (hadir.length) bagian.push(`*Hadir (${hadir.length}):* ${hadir.join(", ")}`);
  const absen = barisTeks(n.tidak_hadir);
  if (absen.length) bagian.push(`*Tidak hadir:* ${absen.join(", ")}`);
  const agenda = barisTeks(n.agenda);
  if (agenda.length) bagian.push("*Agenda*\n" + agenda.map((x, i) => `${i + 1}. ${x}`).join("\n"));
  if (n.pembahasan) bagian.push("*Pembahasan*\n" + n.pembahasan);
  const keputusan = barisTeks(n.keputusan);
  if (keputusan.length) bagian.push("*Keputusan*\n" + keputusan.map((x) => `✅ ${x}`).join("\n"));
  if (n.action_items.length) {
    bagian.push("*Action Item*\n" + n.action_items.map((a) =>
      `- ${a.teks}${a.pic ? ` — _${a.pic}_` : ""}${a.tenggat ? ` (⏰ ${tanggalPendek(a.tenggat)})` : ""}`).join("\n"));
  }
  if (n.catatan) bagian.push("*Catatan*\n" + n.catatan);
  bagian.push("_Sekretariat STEI-R 26_");
  return bagian.join("\n\n");
}

async function salinUntukWa() {
  if (!$("nt-judul").value.trim()) { $("pesan-notulen").textContent = "Isi judul rapat dulu."; Suara.batal(); return; }
  try {
    await navigator.clipboard.writeText(teksWa());
    Suara.klik();
    kabar("DISALIN! TEMPEL DI WA");
  } catch {
    $("pesan-notulen").textContent = "Browser menolak menyalin otomatis.";
  }
}


// ---------- 9. PASANG SEMUA TOMBOL ----------

function pasangNotulen() {
  $("notulen-tombol-masuk").addEventListener("click", klikTombolAkun);
  $("n-cari").addEventListener("input", tampilkanDaftarNotulen);
  $("notulen-baru").addEventListener("click", () => { Suara.klik(); bukaFormNotulen(null); });
  $("daftar-notulen").addEventListener("click", (e) => {
    const kartu = e.target.closest(".kartu-notulen");
    if (!kartu) return;
    Suara.klik();
    bukaFormNotulen(dataNotulen.daftar.find((n) => String(n.id) === kartu.dataset.id));
  });

  $("form-notulen").addEventListener("submit", simpanNotulen);
  $("notulen-batal").addEventListener("click", () => { Suara.batal(); $("form-notulen").hidden = true; dataNotulen.aktif = null; });
  $("notulen-hapus").addEventListener("click", hapusNotulen);
  $("notulen-salin-wa").addEventListener("click", salinUntukWa);
  $("nt-ambil-peserta").addEventListener("click", ambilPesertaAbsensi);

  $("nt-tambah-action").addEventListener("click", () => {
    bacaAction();
    dataNotulen.action.push({ teks: "", pic: "", tenggat: "" });
    tampilkanAction();
    document.querySelector("#nt-action .baris-action:last-child .ac-teks")?.focus();
  });
  $("nt-action").addEventListener("click", (e) => {
    const jadikan = e.target.closest("[data-jadikan]");
    const hapus = e.target.closest("[data-hapus-action]");
    if (jadikan) jadikanTugas(Number(jadikan.dataset.jadikan));
    if (hapus) {
      bacaAction();
      dataNotulen.action.splice(Number(hapus.dataset.hapusAction), 1);
      tampilkanAction();
    }
  });

  $("nt-draf-ai").addEventListener("click", buatDrafAi);
  $("nt-salin-prompt").addEventListener("click", salinPrompt);
  $("nt-pakai-jawaban").addEventListener("click", pakaiJawabanTempel);
}
