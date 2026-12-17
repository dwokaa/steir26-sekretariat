// ============================================================
// Edge Function: ttd-sekali  (TANDA TANGAN SEKALI PAKAI)
// ------------------------------------------------------------
// Satu-satunya jalan masuk ke folder ttd-sekali/ di bucket privat "ttd".
// Website tidak bisa membaca / list / mengunggah / menghapus folder itu langsung
// (aturan storage di supabase/migrasi-ttd-sekali.sql).
//
// Aksi (dikirim di body JSON: { aksi: "...", surat_id: 12, ... }):
//   url        -> link gambar TTD surat itu, berumur 5 MENIT (untuk pratinjau, cetak, Word)
//   pasang     -> unggah gambar PNG (data URL, maks 2 MB) lalu kunci ke surat itu
//                 (sekaligus "ganti": file lama dihapus)
//   lepas      -> lepaskan TTD dari surat yang belum FINAL, file dihapus
//   bersihkan  -> hapus file yang suratnya sudah dihapus / sudah tidak dipakai
//
// Semua aksi hanya untuk PENGURUS yang login. Aturan "terkunci setelah FINAL/DISETUJUI"
// dan pencatatan Log dijaga fungsi database pasang_ttd_sekali / lepas_ttd_sekali,
// yang dipanggil ATAS NAMA pengurus (jadi Log mencatat siapa pelakunya).
//
// Kunci service_role TIDAK ditulis di sini: Supabase menyediakannya otomatis.
// Deploy (sekali): supabase functions deploy ttd-sekali
// ============================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const BUCKET = "ttd";
const UMUR_LINK = 300;                 // detik (5 menit)
const MAKS_BYTE = 2 * 1024 * 1024;     // 2 MB

// Pembantu: kirim jawaban JSON
function jawab(isi: unknown, status = 200) {
  return new Response(JSON.stringify(isi), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

// Data URL "data:image/png;base64,...." -> byte. Hanya PNG asli yang diterima.
function bacaPng(dataUrl: string): Uint8Array | null {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || "");
  if (!m) return null;
  const biner = atob(m[1]);
  const byte = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i++) byte[i] = biner.charCodeAt(i);
  // 8 byte pertama file PNG selalu sama ("tanda tangan" format PNG)
  const KEPALA_PNG = [137, 80, 78, 71, 13, 10, 26, 10];
  return KEPALA_PNG.every((b, i) => byte[i] === b) ? byte : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return jawab({ error: "Pakai POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // 1. Klien ATAS NAMA pemanggil (RLS & fungsi database berlaku seperti di website)
  const klien = createClient(url, anon, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: { user } } = await klien.auth.getUser();
  if (!user) return jawab({ error: "Harus login." }, 401);
  const { data: pengurus } = await klien.rpc("is_pengurus");
  if (pengurus !== true) return jawab({ error: "Khusus pengurus." }, 403);

  // 2. Klien service_role: HANYA untuk menyentuh file storage
  const gudang = createClient(url, serviceRole).storage.from(BUCKET);

  let isi: { aksi?: string; surat_id?: number; gambar?: string; sisi?: string; nama?: string; jabatan?: string; setuju?: boolean };
  try { isi = await req.json(); } catch { return jawab({ error: "Format permintaan salah." }, 400); }
  const idSurat = Number(isi.surat_id);

  // ----- bersihkan: file yatim (surat terhapus) atau file lama yang tidak dipakai -----
  if (isi.aksi === "bersihkan") {
    const { data: folder } = await gudang.list("ttd-sekali", { limit: 1000 });
    const admin = createClient(url, serviceRole);
    let dihapus = 0;
    for (const f of folder || []) {
      const id = Number(f.name);
      if (!Number.isInteger(id)) continue;
      const { data: surat } = await admin.from("surat").select("ttd_sekali_path").eq("id", id).maybeSingle();
      const { data: berkas } = await gudang.list(`ttd-sekali/${id}`, { limit: 100 });
      const buang = (berkas || []).map((b) => `ttd-sekali/${id}/${b.name}`).filter((p) => p !== surat?.ttd_sekali_path);
      if (buang.length) { await gudang.remove(buang); dihapus += buang.length; }
    }
    return jawab({ ok: true, dihapus });
  }

  if (!Number.isInteger(idSurat) || idSurat <= 0) return jawab({ error: "surat_id wajib diisi." }, 400);

  // Surat dibaca atas nama pemanggil (pengurus saja yang bisa membaca tabel surat)
  const { data: surat, error: galatSurat } = await klien.from("surat").select("id, ttd_sekali_path").eq("id", idSurat).maybeSingle();
  if (galatSurat) return jawab({ error: galatSurat.message }, 400);
  if (!surat) return jawab({ error: "Surat tidak ditemukan." }, 404);

  // ----- url: link berumur 5 menit -----
  if (isi.aksi === "url") {
    if (!surat.ttd_sekali_path) return jawab({ url: null });
    const { data, error } = await gudang.createSignedUrl(surat.ttd_sekali_path, UMUR_LINK);
    if (error) return jawab({ error: "Gambar TTD tidak ditemukan." }, 404);
    return jawab({ url: data.signedUrl, berlaku_detik: UMUR_LINK });
  }

  // ----- pasang / ganti -----
  if (isi.aksi === "pasang") {
    const png = bacaPng(isi.gambar ?? "");
    if (!png) return jawab({ error: "Gambar harus PNG." }, 400);
    if (png.length > MAKS_BYTE) return jawab({ error: "Gambar terlalu besar (maks 2 MB)." }, 400);

    const path = `ttd-sekali/${idSurat}/${crypto.randomUUID()}.png`;
    const unggah = await gudang.upload(path, png, { contentType: "image/png", upsert: false });
    if (unggah.error) return jawab({ error: "Gagal menyimpan gambar: " + unggah.error.message }, 500);

    // Kunci ke surat (cek FINAL/DISETUJUI, persetujuan, dan Log ada di fungsi database)
    const { data: lama, error } = await klien.rpc("pasang_ttd_sekali", {
      p_surat_id: idSurat, p_path: path, p_sisi: isi.sisi, p_nama: isi.nama, p_jabatan: isi.jabatan ?? "", p_setuju: isi.setuju === true,
    });
    if (error) {
      await gudang.remove([path]);              // batal: file baru dibuang lagi
      return jawab({ error: error.message }, 400);
    }
    if (lama) await gudang.remove([lama]);      // ganti: file lama dibuang
    return jawab({ ok: true });
  }

  // ----- lepas -----
  if (isi.aksi === "lepas") {
    const { data: lama, error } = await klien.rpc("lepas_ttd_sekali", { p_surat_id: idSurat });
    if (error) return jawab({ error: error.message }, 400);
    if (lama) await gudang.remove([lama]);
    return jawab({ ok: true });
  }

  return jawab({ error: "Aksi tidak dikenal." }, 400);
});
