// ============================================================
// admin.js — Panel admin ("PARTY LEADER") dan halaman Log
// ------------------------------------------------------------
// Panel admin: daftar akun, setujui pendaftar, ubah peran & jabatan,
// reset password (memanggil Edge Function reset-password).
// Log: catatan otomatis dari trigger database (khusus pengurus).
//
// Aturan sebenarnya dijaga server (policies.sql + trigger jaga_profil):
// hanya admin yang bisa mengubah peran orang lain.
// ============================================================

const dataAdmin = {
  akun: [],   // isi tabel profiles
  log: [],    // isi tabel log
};

// Nama tampilan pengguna dari id (dipakai di log)
function namaPengguna(id) {
  const p = dataAdmin.akun.find((x) => x.id === id);
  return p ? `${p.display_name} (@${p.username})` : "sistem";
}

// Ambil semua profil (pratinjau: data contoh)
async function muatAkun() {
  if (MODE_PRATINJAU) {
    if (!dataAdmin.akun.length) dataAdmin.akun = structuredClone(DATA_CONTOH.profiles);
    return true;
  }
  const { data, error } = await sb.from("profiles").select("*").order("dibuat");
  if (error) { console.error("Profil:", error.message); return false; }
  dataAdmin.akun = data;
  return true;
}


// ---------- PANEL ADMIN ----------

function adalahAdmin() {
  return MODE_PRATINJAU || profilSaya?.role === "admin";
}

async function bukaAdmin() {
  const boleh = adalahAdmin();
  $("admin-terkunci").hidden = boleh;
  $("admin-isi").hidden = !boleh;
  $("admin-masukan").hidden = true; // ditampilkan muatMasukanAdmin() khusus admin
  if (!boleh) { pasangSprite($("sprite-admin-kunci"), karakterAcak(), "panic"); return; }
  await muatAkun();
  tampilkanAkun();
  muatMasukanAdmin(); // masukan & testimoni beta (js/masukan.js)
}

function tampilkanAkun() {
  // Pendaftar yang menunggu ditaruh paling atas
  const urutPeran = { menunggu: 0, admin: 1, pengurus: 2 };
  const daftar = [...dataAdmin.akun].sort((a, b) => urutPeran[a.role] - urutPeran[b.role] || a.username.localeCompare(b.username));
  const idSaya = MODE_PRATINJAU ? "u1" : profilSaya?.id;

  $("daftar-akun").innerHTML = `
    <table class="tabel-surat tabel-akun">
      <thead><tr><th>Akun</th><th>Jabatan</th><th>Peran</th><th>Aksi</th></tr></thead>
      <tbody>
        ${daftar.map((p) => {
          const saya = p.id === idSaya;
          return `
          <tr data-id="${aman(p.id)}" class="${p.role === "menunggu" ? "baris-menunggu" : ""}">
            <td data-label="Akun">
              <span class="sel-akun">
                <img src="assets/characters/${aman(p.avatar)}/${aman(p.avatar)}-avatar-1x.png" alt="" width="36" height="36">
                <span><b>${aman(p.display_name)}</b>${saya ? " (kamu)" : ""}<br><span class="meta-quest">@${aman(p.username)}</span></span>
              </span>
            </td>
            <td data-label="Jabatan"><input class="input-sel" data-kolom="jabatan" value="${aman(p.jabatan || "")}" aria-label="Jabatan ${aman(p.username)}"></td>
            <td data-label="Peran">
              <select class="input-sel" data-kolom="role" aria-label="Peran ${aman(p.username)}" ${saya ? "disabled" : ""}>
                ${["menunggu", "pengurus", "admin"].map((r) => `<option value="${r}" ${p.role === r ? "selected" : ""}>${r}</option>`).join("")}
              </select>
            </td>
            <td data-label="Aksi"><div class="sel-aksi">
              ${p.role === "menunggu" ? `<button class="tombol tombol-kecil tombol-hijau" type="button" data-aksi="setujui">SETUJUI</button>` : ""}
              <button class="tombol tombol-kecil tombol-biru" type="button" data-aksi="simpan">SIMPAN</button>
              <button class="tombol tombol-kecil tombol-kuning" type="button" data-aksi="reset">RESET PW</button>
            </div></td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
}

// Simpan peran & jabatan satu akun
async function simpanAkun(id, perubahan) {
  const p = dataAdmin.akun.find((x) => x.id === id);
  if (!p) return;
  if (perubahan.role === "admin" && p.role !== "admin") {
    const ya = await dialogRPG({ judul: "JADIKAN ADMIN?", teks: `${p.display_name} akan bisa mengatur peran semua orang dan mereset password.`, konfirmasi: true });
    if (!ya) { tampilkanAkun(); return; }
  }
  if (!MODE_PRATINJAU) {
    const { error } = await sb.from("profiles").update(perubahan).eq("id", id);
    if (error) { Suara.batal(); dialogRPG({ judul: "GAGAL MENYIMPAN", teks: pesanGagal(error), pose: "panic" }); return; }
  }
  Object.assign(p, perubahan);
  Suara.klik();
  kabar(perubahan.role === "pengurus" && !("jabatan" in perubahan) ? "DISETUJUI!" : "TERSIMPAN!");
  tampilkanAkun();
}

// Dialog reset password → Edge Function reset-password
function resetPassword(id) {
  const p = dataAdmin.akun.find((x) => x.id === id);
  if (!p) return;
  const dlg = $("dialog-reset");
  $("reset-untuk").textContent = `Akun: ${p.display_name} (@${p.username})`;
  $("reset-password").value = "";
  $("reset-pesan").textContent = "";
  dlg.showModal();

  $("reset-batal").onclick = () => { Suara.batal(); dlg.close(); };
  $("form-reset").onsubmit = async (e) => {
    e.preventDefault();
    const baru = $("reset-password").value;
    if (baru.length < 8) { $("reset-pesan").textContent = "Password minimal 8 karakter."; Suara.batal(); return; }
    $("reset-pesan").textContent = "Memproses...";
    if (!MODE_PRATINJAU) {
      const { data, error } = await sb.functions.invoke("reset-password", { body: { user_id: id, password_baru: baru } });
      if (error || data?.error) {
        // Pesan dari Edge Function ada di dalam respons error
        let pesan = data?.error || error.message;
        try { pesan = (await error.context.json()).error || pesan; } catch { /* biarkan pesan awal */ }
        $("reset-pesan").textContent = "Gagal: " + pesan;
        Suara.batal();
        return;
      }
    }
    dlg.close();
    Suara.selesai();
    kabar("PASSWORD DIRESET");
  };
}


// ---------- HALAMAN LOG ----------

const NAMA_AKSI = { tambah: "TAMBAH", ubah: "UBAH", hapus: "HAPUS", selesai: "SELESAI", impor: "IMPOR" };
const WARNA_AKSI = { tambah: "lencana-hijau", ubah: "lencana-biru", hapus: "lencana-merah", selesai: "lencana-emas", impor: "lencana-emas" };

async function bukaLog() {
  const boleh = bolehMengubah();
  $("log-terkunci").hidden = boleh;
  $("log-isi").hidden = !boleh;
  if (!boleh) { pasangSprite($("sprite-log-kunci"), karakterAcak(), "panic"); return; }

  await muatAkun(); // untuk menampilkan nama, bukan id
  if (MODE_PRATINJAU) {
    dataAdmin.log = structuredClone(DATA_CONTOH.log);
  } else {
    const { data, error } = await sb.from("log").select("*").order("waktu", { ascending: false }).limit(300);
    if (error) { console.error("Log:", error.message); dataAdmin.log = []; } else dataAdmin.log = data;
  }
  tampilkanLog();
}

function tampilkanLog() {
  const tabel = $("log-tabel").value;
  const cari = $("log-cari").value.trim().toLowerCase();
  const daftar = dataAdmin.log
    .filter((l) => !tabel || l.tabel === tabel)
    .filter((l) => !cari || (namaPengguna(l.user_id) + " " + (l.ringkasan || "")).toLowerCase().includes(cari));

  if (daftar.length === 0) {
    $("daftar-log").innerHTML = `<div class="kosong"><div class="sprite" id="sprite-kosong-log"></div><p>Belum ada catatan.</p></div>`;
    pasangSprite($("sprite-kosong-log"), karakterAcak(), "sleep");
    return;
  }
  $("daftar-log").innerHTML = `
    <table class="tabel-surat">
      <thead><tr><th>Waktu</th><th>Siapa</th><th>Aksi</th><th>Bagian</th><th>Ringkasan</th></tr></thead>
      <tbody>
        ${daftar.map((l) => `
          <tr>
            <td data-label="Waktu">${new Date(l.waktu).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}</td>
            <td data-label="Siapa">${aman(namaPengguna(l.user_id))}</td>
            <td data-label="Aksi"><span class="lencana ${WARNA_AKSI[l.aksi] || "lencana-redup"}">${NAMA_AKSI[l.aksi] || aman(l.aksi)}</span></td>
            <td data-label="Bagian">${aman(l.tabel)}</td>
            <td data-label="Ringkasan">${aman(l.ringkasan || "—")}</td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}


// ---------- PASANG TOMBOL ----------
// Dipanggil sekali dari mulaiWebsite() di app.js

function pasangAdmin() {
  $("daftar-akun").addEventListener("click", (e) => {
    const tombol = e.target.closest("button[data-aksi]");
    if (!tombol) return;
    const baris = tombol.closest("tr");
    const id = baris.dataset.id;
    const aksi = tombol.dataset.aksi;
    if (aksi === "setujui") simpanAkun(id, { role: "pengurus" });
    if (aksi === "reset") resetPassword(id);
    if (aksi === "simpan") {
      const perubahan = { jabatan: baris.querySelector('[data-kolom="jabatan"]').value.trim() };
      const peran = baris.querySelector('[data-kolom="role"]');
      if (!peran.disabled) perubahan.role = peran.value;
      simpanAkun(id, perubahan);
    }
  });
  $("log-tabel").addEventListener("change", tampilkanLog);
  $("log-cari").addEventListener("input", tampilkanLog);
}
