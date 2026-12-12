// ============================================================
// config.js — Pengaturan sambungan ke Supabase
// ------------------------------------------------------------
// Yang BOLEH ditulis di sini: URL proyek dan kunci "anon" (publik).
// Yang TIDAK BOLEH: kunci "service_role". Kunci itu hanya disimpan
// sebagai secret Edge Function, tidak pernah di kode tampilan.
//
// Selama dua nilai di bawah masih kosong, website memakai
// DATA CONTOH dari js/data-contoh.js (mode pratinjau).
// Nanti di Fase C kita isi bersama.
// ============================================================

const SUPABASE_URL = "https://rrhhtuvxtygpnwnkpqno.supabase.co";       // contoh: "https://abcdxyz.supabase.co"
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaGh0dXZ4dHlncG53bmtwcW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMTY0ODEsImV4cCI6MjExMjU5MjQ4MX0.YwzvurMF6NOl-kcEICcH5-jR5iEkyDelc1JT1zlaJ-U";  // kunci anon (publik), boleh ada di sini

// Domain email semu untuk login username (lihat js/akun.js). Tidak perlu diubah.
const DOMAIN_EMAIL = "steir26.local";
