// ============================================================
// Edge Function: reset-password
// ------------------------------------------------------------
// Dipanggil dari panel admin untuk mengganti password pengurus yang lupa.
// Alur:
//   1. Cek siapa yang memanggil (dari token login di header Authorization).
//   2. Pastikan pemanggil adalah ADMIN (dibaca dari tabel profiles).
//   3. Ganti password target memakai kunci service_role.
//
// Kunci service_role TIDAK ditulis di sini. Supabase otomatis menyediakannya
// untuk Edge Function lewat variabel SUPABASE_SERVICE_ROLE_KEY.
//
// Deploy (sekali, dari Terminal di folder proyek):
//   supabase functions deploy reset-password
// ============================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

// Header CORS supaya website (beda domain) boleh memanggil fungsi ini
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Pembantu: kirim jawaban JSON
function jawab(isi: unknown, status = 200) {
  return new Response(JSON.stringify(isi), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  // Browser mengirim "OPTIONS" dulu untuk cek CORS
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return jawab({ error: "Pakai POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // 1. Siapa pemanggilnya? (klien biasa yang membawa token login pemanggil)
  const tokenPemanggil = req.headers.get("Authorization") ?? "";
  const klienPemanggil = createClient(url, anon, {
    global: { headers: { Authorization: tokenPemanggil } },
  });
  const { data: { user } } = await klienPemanggil.auth.getUser();
  if (!user) return jawab({ error: "Harus login." }, 401);

  // 2. Apakah pemanggil admin?
  const { data: profil } = await klienPemanggil
    .from("profiles").select("role").eq("id", user.id).single();
  if (profil?.role !== "admin") return jawab({ error: "Hanya admin yang boleh mereset password." }, 403);

  // 3. Baca permintaan: { user_id: "...", password_baru: "..." }
  let isi: { user_id?: string; password_baru?: string };
  try { isi = await req.json(); } catch { return jawab({ error: "Format permintaan salah." }, 400); }
  if (!isi.user_id || !isi.password_baru) return jawab({ error: "user_id dan password_baru wajib diisi." }, 400);
  if (isi.password_baru.length < 8) return jawab({ error: "Password minimal 8 karakter." }, 400);

  // 4. Ganti password dengan klien ber-hak service_role (hanya ada di server)
  const klienAdmin = createClient(url, serviceRole);
  const { error } = await klienAdmin.auth.admin.updateUserById(isi.user_id, {
    password: isi.password_baru,
  });
  if (error) return jawab({ error: error.message }, 400);

  return jawab({ ok: true, pesan: "Password berhasil diganti." });
});
