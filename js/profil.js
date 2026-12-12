/* ============================================================
   profil.js — Dialog PROFIL (klik avatar + nama di bar atas)
   ------------------------------------------------------------
   Pengguna yang login bisa:
     - mengganti nama tampilan
     - memilih avatar karakter (Ganesha, EP, ET, EL, EB)
     - mengganti password sendiri (diketik sendiri, tidak pernah dikirim ke mana pun selain login Supabase)
     - keluar akun
   Username, role, dan jabatan hanya bisa diubah admin (panel Admin).
   Izin di database: policy "ubah profil" + trigger jaga_profil (policies.sql, schema.sql).
   ============================================================ */

const NAMA_PERAN = { admin: "Admin (Party Leader)", pengurus: "Pengurus", menunggu: "Menunggu persetujuan" };

// Avatar yang sedang dipilih di dialog
function avatarTerpilih() {
  return document.querySelector('[name="pf-avatar"]:checked')?.value || "ganesha";
}

function bukaProfil() {
  if (!profilSaya) return;
  Suara.klik();
  $("pf-username").textContent = "@" + profilSaya.username;
  $("pf-peran").textContent = [NAMA_PERAN[profilSaya.role] || profilSaya.role, profilSaya.jabatan].filter(Boolean).join(" · ");
  $("pf-nama").value = profilSaya.display_name;
  const pilihan = document.querySelector(`[name="pf-avatar"][value="${profilSaya.avatar}"]`);
  if (pilihan) pilihan.checked = true;
  $("pf-pw").value = "";
  $("pf-pw2").value = "";
  document.querySelector(".ganti-password").open = false;
  $("pesan-profil").textContent = "";
  pasangSprite($("sprite-profil"), avatarTerpilih(), "wave");
  $("dialog-profil").showModal();
}

async function simpanProfil(e) {
  e.preventDefault();
  const pesan = $("pesan-profil");
  const nama = $("pf-nama").value.trim();
  const avatar = avatarTerpilih();
  const pw = $("pf-pw").value;
  const pw2 = $("pf-pw2").value;

  // Periksa isian dulu
  if (nama.length < 2) { pesan.textContent = "Nama tampilan minimal 2 huruf."; Suara.batal(); return; }
  if (pw || pw2) {
    if (pw.length < 8) { pesan.textContent = "Password baru minimal 8 karakter."; Suara.batal(); return; }
    if (pw !== pw2) { pesan.textContent = "Ulangi password tidak sama."; Suara.batal(); return; }
  }

  pesan.textContent = "Menyimpan...";
  $("profil-simpan").disabled = true;
  try {
    if (MODE_PRATINJAU) {
      Object.assign(profilSaya, { display_name: nama, avatar });
    } else {
      // 1. Nama & avatar
      if (nama !== profilSaya.display_name || avatar !== profilSaya.avatar) {
        const { data, error } = await sb.from("profiles").update({ display_name: nama, avatar })
          .eq("id", profilSaya.id).select().single();
        if (error) { pesan.textContent = "Gagal menyimpan profil: " + error.message; Suara.batal(); return; }
        profilSaya = data;
      }
      // 2. Password (opsional)
      if (pw) {
        const { error } = await sb.auth.updateUser({ password: pw });
        if (error) {
          pesan.textContent = "Profil tersimpan, tapi password gagal diganti: " + pesanErrorAkun(error);
          Suara.batal();
          perbaruiBarPengguna();
          return;
        }
      }
    }
  } finally {
    $("profil-simpan").disabled = false;
  }

  $("dialog-profil").close();
  perbaruiBarPengguna();
  Suara.selesai();
  kabar(pw ? "PROFIL & PASSWORD TERSIMPAN" : "PROFIL TERSIMPAN");
}

function pasangProfil() {
  $("tombol-profil").addEventListener("click", bukaProfil);
  $("form-profil").addEventListener("submit", simpanProfil);
  $("profil-tutup").addEventListener("click", () => { Suara.batal(); $("dialog-profil").close(); });
  // KELUAR: tutup dialog, lalu pakai alur keluar yang sudah ada (konfirmasi YA/TIDAK di js/akun.js)
  $("profil-keluar").addEventListener("click", () => { $("dialog-profil").close(); klikTombolAkun(); });
  // Ganti pilihan avatar → karakter di dialog ikut berganti
  document.querySelectorAll('[name="pf-avatar"]').forEach((r) =>
    r.addEventListener("change", () => { Suara.pindah(); pasangSprite($("sprite-profil"), avatarTerpilih(), "happy"); }));
}
