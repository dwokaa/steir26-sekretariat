// ============================================================
// Edge Function: pengingat-email (jawaban Deo T3)
// ------------------------------------------------------------
// Dipanggil setiap pagi oleh GitHub Actions (.github/workflows/pengingat-email.yml).
// Alur:
//   1. Ambil antrian dari fungsi database antrian_pengingat()
//      (tugas belum selesai, tenggat H-3 / H-1 / hari ini, PIC sudah mengisi email di PROFIL).
//   2. Kirim email lewat Resend (resend.com, gratis 100 email/hari).
//   3. Catat yang terkirim di tabel pengingat_terkirim, supaya tidak dobel.
// Aman dipanggil berkali-kali: email yang sudah terkirim tidak dikirim lagi.
//
// Secret yang dibutuhkan (diisi Deo sendiri di Supabase > Edge Functions > Secrets):
//   RESEND_API_KEY   kunci API dari resend.com
//   EMAIL_PENGIRIM   contoh: "Sekretariat STEI-R 26 <pengingat@domainmu.com>"
//                    (tanpa domain sendiri, Resend hanya bisa mengirim ke email pemilik akun Resend;
//                     untuk mencoba boleh "onboarding@resend.dev")
// SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY otomatis disediakan Supabase (tidak ditulis di sini).
//
// Deploy (sekali, dari Terminal di folder proyek):
//   supabase functions deploy pengingat-email
// ============================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

const ALAMAT_WEBSITE = "https://steir26-sekretariat.vercel.app/#tugas";
const KALIMAT = { "H-3": "3 hari lagi", "H-1": "BESOK", "H-0": "HARI INI" } as Record<string, string>;

// Pembantu: kirim jawaban JSON
function jawab(isi: unknown, status = 200) {
  return new Response(JSON.stringify(isi), { status, headers: { "Content-Type": "application/json" } });
}

// Amankan teks sebelum dimasukkan ke HTML email
function aman(teks: string) {
  return String(teks).replace(/[&<>"']/g, (h) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[h]!);
}

// "2026-12-19" -> "19 Desember 2026"
function tanggalPanjang(tgl: string) {
  return new Date(tgl + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return jawab({ error: "Pakai POST." }, 405);

  const kunciResend = Deno.env.get("RESEND_API_KEY");
  const pengirim = Deno.env.get("EMAIL_PENGIRIM");
  // 503 = "belum disiapkan" (GitHub Actions hanya memberi peringatan, bukan gagal)
  if (!kunciResend || !pengirim) return jawab({ error: "Secret RESEND_API_KEY / EMAIL_PENGIRIM belum diisi." }, 503);

  // Klien dengan service_role: boleh membaca antrian & mencatat yang terkirim
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: antrian, error } = await sb.rpc("antrian_pengingat");
  if (error) return jawab({ error: "Gagal membaca antrian: " + error.message }, 500);

  let terkirim = 0;
  const gagal: string[] = [];
  for (const a of antrian ?? []) {
    const kapan = KALIMAT[a.jenis] ?? a.jenis;
    const subjek = `[Pengingat] ${a.judul}: tenggat ${kapan}`;
    const html = `
      <p>Halo ${aman(a.nama)},</p>
      <p>Tugas <b>${aman(a.judul)}</b> yang kamu pegang (PIC) bertenggat <b>${kapan}</b>, ${tanggalPanjang(a.tanggal)}.</p>
      <p><a href="${ALAMAT_WEBSITE}">Buka Quest Board</a> untuk melihat detail atau menandainya selesai.</p>
      <p style="color:#777;font-size:13px">Email ini dikirim otomatis oleh website Sekretariat STEI-R 2026.
      Tidak mau menerima lagi? Kosongkan email di dialog PROFIL website.</p>`;

    // Kirim lewat Resend (https://resend.com/docs/api-reference/emails/send-email)
    const respons = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${kunciResend}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: pengirim, to: [a.email], subject: subjek, html }),
    });
    if (!respons.ok) {
      gagal.push(`${a.judul} (${a.jenis}): ${respons.status} ${await respons.text()}`);
      continue;
    }
    // Catat supaya tidak terkirim dua kali
    await sb.from("pengingat_terkirim").insert({ tenggat_id: a.tenggat_id, user_id: a.user_id, jenis: a.jenis });
    terkirim += 1;
  }

  return jawab({ antrian: antrian?.length ?? 0, terkirim, gagal });
});
