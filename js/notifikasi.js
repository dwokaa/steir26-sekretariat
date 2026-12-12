/* ============================================================
   notifikasi.js — Lonceng notifikasi di bar atas
   ------------------------------------------------------------
   Isi file ini, berurutan:
     1. Data & pembantu
     2. Muat notifikasi (dan cek ulang tiap 60 detik)
     3. Tampilkan lonceng & daftar
     4. Buka / tandai dibaca
     5. Pasang tombol
   Notifikasi dibuat OTOMATIS oleh database (supabase/modul-notifikasi.sql),
   misalnya saat kamu dijadikan PIC tugas. File ini hanya membaca & menandai dibaca.
   ============================================================ */


// ---------- 1. DATA & PEMBANTU ----------

const dataNotif = {
  daftar: [],      // notifikasi milik pengguna yang login (terbaru di atas)
  pewaktu: null,   // setInterval untuk cek ulang
};

// "5 menit lalu", "3 jam lalu", "2 hari lalu"
function waktuLalu(iso) {
  const menit = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (menit < 1) return "baru saja";
  if (menit < 60) return menit + " menit lalu";
  if (menit < 60 * 24) return Math.round(menit / 60) + " jam lalu";
  return Math.round(menit / 60 / 24) + " hari lalu";
}

function sudahLogin() {
  return MODE_PRATINJAU || !!profilSaya;
}


// ---------- 2. MUAT NOTIFIKASI ----------

async function muatNotifikasi() {
  if (!sudahLogin()) { dataNotif.daftar = []; return; }
  if (MODE_PRATINJAU) {
    if (!dataNotif.daftar.length) dataNotif.daftar = structuredClone(DATA_CONTOH.notifikasi);
    return;
  }
  // RLS: setiap orang hanya bisa membaca notifikasinya sendiri
  const { data, error } = await sb.from("notifikasi").select("*").order("dibuat", { ascending: false }).limit(30);
  if (error) { console.error("Notifikasi:", error.message); return; }
  dataNotif.daftar = data;
}

// Dipanggil setiap kali status login berubah (js/akun.js)
async function perbaruiLonceng() {
  $("tombol-lonceng").hidden = !sudahLogin();
  clearInterval(dataNotif.pewaktu);
  if (!sudahLogin()) {
    $("panel-notif").hidden = true;
    dataNotif.daftar = [];
    return;
  }
  await muatNotifikasi();
  gambarLonceng();
  // Cek ulang tiap 60 detik, hanya saat tab sedang dilihat (hemat kuota Supabase)
  if (!MODE_PRATINJAU) {
    dataNotif.pewaktu = setInterval(async () => {
      if (document.hidden) return;
      await muatNotifikasi();
      gambarLonceng();
    }, 60000);
  }
}


// ---------- 3. TAMPILKAN LONCENG & DAFTAR ----------

function gambarLonceng() {
  const belum = dataNotif.daftar.filter((n) => !n.dibaca).length;
  const lencana = $("jumlah-notif");
  lencana.hidden = belum === 0;
  lencana.textContent = belum > 9 ? "9+" : belum;
  $("tombol-lonceng").setAttribute("aria-label", belum ? `Notifikasi, ${belum} belum dibaca` : "Notifikasi");
  $("notif-baca-semua").hidden = belum === 0;

  $("daftar-notif").innerHTML = dataNotif.daftar.length
    ? dataNotif.daftar.map((n) => `
        <button type="button" class="satu-notif${n.dibaca ? "" : " belum-dibaca"}" data-notif="${n.id}">
          <span>${aman(n.pesan)}</span>
          <small>${waktuLalu(n.dibuat)}</small>
        </button>`).join("")
    : `<p class="teks-isi">Belum ada notifikasi. Kamu akan diberi tahu saat jadi PIC tugas, ada izin absensi, dan lainnya.</p>`;
}

function bukaTutupPanelNotif(buka) {
  const panel = $("panel-notif");
  panel.hidden = !buka;
  $("tombol-lonceng").setAttribute("aria-expanded", buka);
  if (buka) { Suara.klik(); gambarLonceng(); }
}


// ---------- 4. BUKA / TANDAI DIBACA ----------

async function tandaiDibaca(id) {
  const daftar = id ? dataNotif.daftar.filter((n) => n.id === id) : dataNotif.daftar.filter((n) => !n.dibaca);
  if (!daftar.length) return;
  daftar.forEach((n) => { n.dibaca = true; });
  gambarLonceng();
  if (MODE_PRATINJAU) return;
  const { error } = await sb.from("notifikasi").update({ dibaca: true }).in("id", daftar.map((n) => n.id));
  if (error) console.error("Notifikasi:", error.message);
}

async function bukaNotif(id) {
  const n = dataNotif.daftar.find((x) => x.id === id);
  if (!n) return;
  bukaTutupPanelNotif(false);
  await tandaiDibaca(id);
  if (n.tautan) location.hash = n.tautan; // pindah ke modul terkait (lewat hashchange)
}


// ---------- 5. PASANG TOMBOL ----------

function pasangNotifikasi() {
  $("tombol-lonceng").addEventListener("click", (e) => {
    e.stopPropagation();
    bukaTutupPanelNotif($("panel-notif").hidden);
  });
  $("notif-baca-semua").addEventListener("click", () => { Suara.selesai(); tandaiDibaca(null); });
  $("daftar-notif").addEventListener("click", (e) => {
    const b = e.target.closest("[data-notif]");
    if (b) bukaNotif(Number(b.dataset.notif));
  });
  // Klik di luar panel atau tekan Esc = tutup
  document.addEventListener("click", (e) => {
    if (!$("panel-notif").hidden && !e.target.closest(".bungkus-lonceng")) bukaTutupPanelNotif(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("panel-notif").hidden) { bukaTutupPanelNotif(false); $("tombol-lonceng").focus(); }
  });
  perbaruiLonceng();
}
