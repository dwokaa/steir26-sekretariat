// ============================================================
// akun.js — Sambungan Supabase, login, register, dan peran
// ------------------------------------------------------------
// Login memakai USERNAME + password. Di balik layar, Supabase Auth
// butuh email, jadi kita pakai email semu: username@steir26.local
// (tanpa verifikasi email; "Confirm email" dimatikan di Supabase).
//
// Peran (kolom role di tabel profiles):
//   menunggu  = baru register, belum disetujui admin (sama seperti guest)
//   pengurus  = boleh mengubah data
//   admin     = pengurus + mengatur peran & reset password
// Aturan sebenarnya dijaga di SERVER (supabase/policies.sql).
// Pengecekan di sini hanya untuk tampilan.
// ============================================================

// Mode pratinjau = Supabase belum diisi di js/config.js
const MODE_PRATINJAU = !SUPABASE_URL || !SUPABASE_ANON_KEY;

// Klien Supabase (null di mode pratinjau). "supabase" berasal dari script CDN di index.html.
const sb = MODE_PRATINJAU ? null : supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Profil pengguna yang sedang login (null = guest)
let profilSaya = null;

// Ubah username menjadi email semu
function emailDari(username) {
  return `${username}@${DOMAIN_EMAIL}`;
}

// Username: huruf kecil, angka, titik, garis bawah; 3–30 karakter (sama dengan aturan di schema.sql)
function usernameValid(username) {
  return /^[a-z0-9_.]{3,30}$/.test(username);
}

// Boleh mengubah data? (pratinjau: boleh, supaya efek bisa dicoba)
function bolehMengubah() {
  if (MODE_PRATINJAU) return true;
  return profilSaya?.role === "admin" || profilSaya?.role === "pengurus";
}

// Ambil profil dari database untuk sesi yang sedang aktif
async function muatProfil() {
  profilSaya = null;
  if (!sb) return;
  const { data: sesi } = await sb.auth.getSession();
  if (!sesi.session) return; // belum login
  const { data, error } = await sb.from("profiles").select("*").eq("id", sesi.session.user.id).single();
  if (error) console.error("Gagal memuat profil:", error.message);
  profilSaya = data;
}

// Terjemahkan pesan error Supabase ke bahasa yang ramah
function pesanErrorAkun(error) {
  const m = (error?.message || "").toLowerCase();
  if (m.includes("invalid login credentials")) return "Username atau password salah.";
  if (m.includes("already registered") || m.includes("database error saving new user"))
    return "Username sudah dipakai. Coba username lain.";
  if (m.includes("password")) return "Password minimal 8 karakter.";
  if (m.includes("email")) return "Username ditolak sistem login. Laporkan ke admin.";
  return "Gagal: " + (error?.message || "kesalahan tidak dikenal");
}


// ---------- TAMPILAN BAR PENGGUNA ----------

function perbaruiBarPengguna() {
  if (typeof perbaruiLonceng === "function") perbaruiLonceng(); // lonceng ikut login/keluar (js/notifikasi.js)
  if (typeof perbaruiTombolKelola === "function") perbaruiTombolKelola(); // tombol ✎ KELOLA di beranda (js/kelola.js)
  const login = !!profilSaya;

  // Menu Admin hanya untuk admin (pratinjau: tampil supaya bisa dicoba)
  $("menu-admin").hidden = !(MODE_PRATINJAU || profilSaya?.role === "admin");

  // Guest: tulisan GUEST + tombol MASUK. Login: tombol profil (avatar + nama); KELUAR ada di dalam dialog profil.
  $("label-guest").hidden = login;
  $("tombol-masuk").hidden = login;
  $("tombol-profil").hidden = !login;
  if (!login) return;
  $("nama-profil").textContent = profilSaya.display_name + (profilSaya.role === "menunggu" ? " (menunggu)" : "");
  $("avatar-pengguna").src = `assets/characters/${profilSaya.avatar}/${profilSaya.avatar}-avatar-1x.png`;
}

// Layar khusus untuk akun yang belum disetujui
function tampilkanMenunggu() {
  dialogRPG({
    judul: "MENUNGGU PERSETUJUAN",
    teks: "Akunmu sudah terdaftar! Tunggu Party Leader (admin) menyetujui, ya. Sementara itu kamu bisa membaca beranda seperti Guest.",
    karakter: profilSaya?.avatar || "ganesha",
    pose: "sleep",
  });
}


// ---------- DIALOG MASUK / DAFTAR ----------

let modeDaftar = false; // false = form MASUK, true = form DAFTAR

function aturModeForm(daftar) {
  modeDaftar = daftar;
  $("kolom-daftar").hidden = !daftar;
  $("masuk-judul").textContent = daftar ? "DAFTAR PENGURUS" : "LOGIN PENGURUS";
  $("masuk-kirim").textContent = daftar ? "DAFTAR" : "MASUK";
  $("tab-masuk").classList.toggle("aktif", !daftar);
  $("tab-daftar").classList.toggle("aktif", daftar);
  $("form-masuk").password.autocomplete = daftar ? "new-password" : "current-password";
  $("masuk-pesan").textContent = "";
}

async function kirimFormMasuk(e) {
  e.preventDefault(); // jangan muat ulang halaman
  const form = $("form-masuk");
  const username = form.username.value.trim().toLowerCase();
  const password = form.password.value;
  const pesan = $("masuk-pesan");

  if (!usernameValid(username)) {
    pesan.textContent = "Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah.";
    return;
  }
  if (password.length < 8) { pesan.textContent = "Password minimal 8 karakter."; return; }

  pesan.textContent = "Memproses...";
  $("masuk-kirim").disabled = true;

  let hasil;
  if (modeDaftar) {
    // Data tambahan ini dibaca trigger buat_profil_baru di schema.sql
    hasil = await sb.auth.signUp({
      email: emailDari(username),
      password,
      options: {
        data: {
          username,
          display_name: form.display_name.value.trim() || username,
          avatar: form.avatar.value || "ganesha",
        },
      },
    });
  } else {
    hasil = await sb.auth.signInWithPassword({ email: emailDari(username), password });
  }
  $("masuk-kirim").disabled = false;

  if (hasil.error) { pesan.textContent = pesanErrorAkun(hasil.error); Suara.batal(); return; }

  // Berhasil: muat ulang halaman, supaya SEMUA data diambil ulang sesuai peran baru
  // (misalnya tugas INTERNAL baru terlihat setelah login). Layar yang sedang dibuka (#modul) tetap.
  $("dialog-masuk").close();
  form.reset();
  sessionStorage.setItem("steir26-baru-masuk", "ya"); // dibaca pasangAkun() setelah muat ulang
  location.reload();
}

// Tombol MASUK / KELUAR di bar status
async function klikTombolAkun() {
  Suara.klik();
  if (MODE_PRATINJAU) {
    dialogRPG({
      judul: "LOGIN PENGURUS",
      teks: "Login aktif setelah Supabase tersambung (isi js/config.js). Sekarang kamu melihat pratinjau dengan data contoh.",
      pose: "wave",
    });
    return;
  }
  if (profilSaya) {
    // Sedang login → konfirmasi keluar
    if (await dialogRPG({ judul: "KELUAR?", teks: "Yakin mau keluar dari akun ini?", konfirmasi: true })) {
      await sb.auth.signOut();
      // Muat ulang halaman: data pengurus (anggota, notulen, tugas INTERNAL, dll.) yang masih
      // tersimpan di memori ikut terhapus, jadi tidak terlihat oleh orang berikutnya di perangkat ini.
      location.reload();
    }
    return;
  }
  aturModeForm(false);
  $("dialog-masuk").showModal();
}

// Dipanggil sekali dari mulaiWebsite() di app.js
async function pasangAkun() {
  $("tombol-masuk").addEventListener("click", klikTombolAkun);
  $("form-masuk").addEventListener("submit", kirimFormMasuk);
  $("tab-masuk").addEventListener("click", () => { Suara.pindah(); aturModeForm(false); });
  $("tab-daftar").addEventListener("click", () => { Suara.pindah(); aturModeForm(true); });
  $("masuk-batal").addEventListener("click", () => { Suara.batal(); $("dialog-masuk").close(); });

  await muatProfil();
  perbaruiBarPengguna();

  // Baru saja masuk/daftar (lihat kirimFormMasuk): sapa akun yang masih menunggu persetujuan
  if (sessionStorage.getItem("steir26-baru-masuk")) {
    sessionStorage.removeItem("steir26-baru-masuk");
    if (profilSaya?.role === "menunggu") setTimeout(tampilkanMenunggu, 600);
  }
}
