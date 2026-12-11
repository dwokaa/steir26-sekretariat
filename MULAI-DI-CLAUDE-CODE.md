# Mulai di Claude Code: panduan Deo

## 1. Akun yang perlu dibuat (semua gratis)

| # | Akun | Untuk apa | Cara daftar |
|---|------|-----------|-------------|
| 1 | **GitHub** | Menyimpan kode, sekaligus portofolio | github.com, Sign up. Pakai username profesional (contoh `deo-oka`). Nyalakan 2FA di Settings, Password and authentication. |
| 2 | **Supabase** | Database, login, storage | supabase.com, Start your project, **Continue with GitHub**. Cukup buat akun; proyeknya dibuat nanti bersama Claude Code. |
| 3 | **Vercel** | Menayangkan website | vercel.com, Sign Up, pilih **Hobby**, **Continue with GitHub**. |
| 4 | **Claude (paket berbayar)** | Menjalankan Claude Code | Cek paketmu di claude.ai, Settings, Billing. |

Saat membuat proyek Supabase nanti:
- Nama proyek: `steir26-sekretariat`
- Region: **Southeast Asia (Singapore)** supaya cepat dari Indonesia
- Database password: buat yang kuat, **simpan di password manager**, jangan dikirim ke Claude

## 2. Siapkan laptop (sekali saja)

Buka **Terminal** (Cmd + Spasi, ketik Terminal), jalankan satu per satu:

```
xcode-select --install
```
Klik Install di jendela yang muncul (ini memasang git). Cek: `git --version`

```
curl -fsSL https://claude.ai/install.sh | bash
```
Tutup Terminal, buka lagi, lalu cek: `claude --version`

## 3. Buka proyek di Claude Code

```
cd ~/Documents/steir26-sekretariat
claude
```
Pertama kali, Claude Code meminta login lewat browser. Ikuti saja.

## 4. Pesan pertama (salin dan tempel)

> Baca CLAUDE.md, BRIEF.md, dan assets/README-BACA-DULU.txt, lalu ringkas proyek ini dalam 5 poin.
> Setelah itu kerjakan berurutan, tanya saya di setiap langkah yang butuh akun atau persetujuan:
> 1. Pindahkan folder referensi/skill-interview-deo ke .claude/skills/interview-deo.
> 2. Jalankan git init dan buat commit pertama (pastikan .gitignore sudah benar).
> 3. Kerjakan Fase B di BRIEF.md: beranda pixel (bar status, menu RPG, Party Stats, Quest Log,
>    Event Schedule, pengumuman, mode Siang/Malam, karakter acak, suara) memakai aset di assets/,
>    jalankan di laptop dan tunjukkan ke saya untuk Review 3.
> 4. Setelah Review 3 disetujui, pandu saya membuat repo GitHub, proyek Supabase (schema.sql +
>    policies.sql sesuai BRIEF bagian 7), dan deploy ke Vercel (Fase C).

## 5. Aturan penting

- **Jangan pernah** menempelkan password atau kunci `service_role` Supabase ke chat. Kunci `anon` boleh.
- Setiap ada keputusan baru, minta: "catat keputusan ini di CLAUDE.md".
- File berisi data pribadi (data massa, surat dengan nomor HP/NIM) taruh di `referensi/pribadi/`.
  Folder itu tidak ikut ke GitHub.
- File `steir26-assets.zip` boleh dihapus kalau folder `assets/` sudah ada (cadangan saja, tidak ikut ke GitHub).

## 6. Isi folder ini

```
CLAUDE.md                  aturan tetap untuk Claude Code (dibaca otomatis tiap sesi)
BRIEF.md                   semua keputusan desain dan fitur (hasil wawancara 140 pertanyaan)
MULAI-DI-CLAUDE-CODE.md    panduan ini
assets/                    paket desain Fase A (logo, karakter, banner, ikon, UI, panduan merek)
referensi/                 logo asli, brosur makna logo, skill interview-deo
referensi/pribadi/         taruh data pribadi di sini (tidak ikut ke GitHub)
```
