// ============================================================
// Edge Function: draf-notulen
// ------------------------------------------------------------
// Dipanggil dari modul Notulen (tombol "BUAT DRAF DENGAN AI").
// Alur:
//   1. Cek pemanggil sudah login dan berperan pengurus/admin.
//   2. Kirim transkrip rapat ke Claude (API Anthropic).
//   3. Claude menjawab dalam bentuk JSON yang sudah pasti formatnya
//      (structured output): agenda, pembahasan, keputusan, action item.
//   4. JSON itu dikirim balik ke website untuk mengisi form notulen.
//      Pengurus tetap memeriksa dan mengedit sebelum menyimpan.
//
// Kunci API Anthropic TIDAK ditulis di sini. Simpan sebagai secret:
//   supabase secrets set ANTHROPIC_API_KEY=...   (diketik sendiri oleh Deo di Terminal)
// Deploy:
//   supabase functions deploy draf-notulen
// Kalau secret belum ada, fungsi menjawab "AI belum dipasang" dan website
// menawarkan cara gratis: salin prompt ke claude.ai, lalu tempel jawabannya.
// ============================================================

import { createClient } from "jsr:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";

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

// Bentuk JSON yang WAJIB dijawab Claude (structured output).
// Sama persis dengan yang dibaca js/notulen.js (fungsi pakaiDraf).
const SKEMA_DRAF = {
  type: "object",
  properties: {
    agenda: { type: "array", items: { type: "string" } },
    pembahasan: { type: "string" },
    keputusan: { type: "array", items: { type: "string" } },
    action_items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          teks: { type: "string" },
          pic: { type: "string" },
          tenggat: { type: "string" },   // "YYYY-MM-DD" atau "" kalau tidak disebut
        },
        required: ["teks", "pic", "tenggat"],
        additionalProperties: false,
      },
    },
  },
  required: ["agenda", "pembahasan", "keputusan", "action_items"],
  additionalProperties: false,
};

// Instruksi untuk Claude. Disimpan sama dengan PROMPT_NOTULEN di js/notulen.js
// (dipakai untuk cara gratis lewat claude.ai), supaya hasilnya serupa.
const INSTRUKSI = `Kamu notulis rapat Sekretariat angkatan STEI-R ITB 2026.
Dari transkrip rapat, susun draf notulen dalam Bahasa Indonesia yang rapi dan ringkas.
- agenda: daftar topik yang dibahas, berurutan.
- pembahasan: ringkasan per agenda (beberapa kalimat per agenda, pisahkan agenda dengan baris kosong). Tulis poin penting, angka, dan alasan; jangan menyalin obrolan.
- keputusan: hanya hal yang benar-benar disepakati di rapat.
- action_items: tugas konkret yang harus dikerjakan setelah rapat. pic = nama orang/divisi yang disebut (kosongkan kalau tidak disebut). tenggat = tanggal format YYYY-MM-DD kalau disebut atau bisa dihitung dari tanggal rapat ("Jumat depan"), selain itu string kosong.
Jangan mengarang hal yang tidak ada di transkrip.`;

const MAKS_HURUF = 300_000; // sekitar 4–5 jam rapat; lebih dari ini ditolak

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return jawab({ error: "Pakai POST." }, 405);

  // 0. Kunci API sudah dipasang?
  const kunciAnthropic = Deno.env.get("ANTHROPIC_API_KEY");
  if (!kunciAnthropic) return jawab({ error: "AI belum dipasang.", kode: "belum_dipasang" }, 503);

  // 1. Siapa pemanggilnya, dan apakah pengurus?
  const klien = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await klien.auth.getUser();
  if (!user) return jawab({ error: "Harus login." }, 401);
  const { data: profil } = await klien.from("profiles").select("role").eq("id", user.id).single();
  if (profil?.role !== "admin" && profil?.role !== "pengurus") {
    return jawab({ error: "Hanya pengurus yang boleh memakai draf AI." }, 403);
  }

  // 2. Baca permintaan: { transkrip, judul?, tanggal? }
  let isi: { transkrip?: string; judul?: string; tanggal?: string };
  try { isi = await req.json(); } catch { return jawab({ error: "Format permintaan salah." }, 400); }
  const transkrip = (isi.transkrip ?? "").trim();
  if (transkrip.length < 50) return jawab({ error: "Transkrip terlalu pendek." }, 400);
  if (transkrip.length > MAKS_HURUF) return jawab({ error: "Transkrip terlalu panjang. Potong jadi beberapa bagian." }, 400);

  // 3. Minta draf ke Claude
  const anthropic = new Anthropic({ apiKey: kunciAnthropic });
  try {
    const hasil = await anthropic.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      output_config: {
        effort: "medium",
        format: { type: "json_schema", schema: SKEMA_DRAF },
      },
      // Kalau model utama menolak (filter keamanan), API otomatis mencoba model cadangan
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: INSTRUKSI,
      messages: [{
        role: "user",
        content: `Judul rapat: ${isi.judul || "-"}\nTanggal rapat: ${isi.tanggal || "-"}\n\n<transkrip>\n${transkrip}\n</transkrip>`,
      }],
    });

    if (hasil.stop_reason === "refusal") return jawab({ error: "AI menolak memproses transkrip ini." }, 422);
    if (hasil.stop_reason === "max_tokens") return jawab({ error: "Jawaban AI terpotong. Coba transkrip yang lebih pendek." }, 422);

    // Ambil blok teks (blok "thinking"/"fallback" dilewati), lalu ubah jadi objek
    const teks = hasil.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const draf = JSON.parse(teks);
    return jawab({ ok: true, draf });
  } catch (e) {
    // Jenis error dari SDK Anthropic: salah kunci, kuota habis, server sibuk, dll.
    if (e instanceof Anthropic.AuthenticationError) return jawab({ error: "Kunci API Anthropic salah." }, 500);
    if (e instanceof Anthropic.RateLimitError) return jawab({ error: "AI sedang sibuk / kuota habis. Coba lagi nanti." }, 429);
    if (e instanceof Anthropic.APIError) return jawab({ error: "AI gagal: " + e.message }, 502);
    if (e instanceof SyntaxError) return jawab({ error: "Jawaban AI tidak terbaca." }, 502);
    return jawab({ error: "Terjadi kesalahan: " + String(e) }, 500);
  }
});
