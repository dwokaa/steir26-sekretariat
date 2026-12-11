PAKET ASET PIXEL STEI-R 26  ·  versi 1.0, Desember 2026
Sekretariat STEI-R ITB Angkatan 2026

Logo asli: Dena Nathania Calya · Adaptasi pixel: Sekretariat STEI-R 26
Lihat guide/brand-guide.pdf untuk aturan pakai.

ISI FOLDER
logo/        Logo utama + 4 varian (emblem Pilar, monogram 26, inti energi, title screen)
             *-1x.png       ukuran asli pixel (untuk website / diperbesar sendiri)
             *-8x.png       diperbesar 8x, tajam
             *.svg          bisa diperbesar tanpa batas (spanduk, kaos, cetak)
             *-day*         versi Siang: garis tepi tinta, untuk latar terang
             *-night-glow*  versi Malam: glow, latar transparan
             *-night-on-bg* versi Malam di latar biru malam #0A1124
characters/  Ganesha, EP, ET, EL, EB
             frames/        15 frame per karakter (1x dan 8x)
             gif/           animasi per pose: idle, happy, panic, sleep, wave, walk (night & day)
             *-spritesheet.png + .json   semua frame dalam satu gambar (untuk kode/game)
             *-avatar*      potongan kepala untuk foto profil
banners/     banner website 1600x400, logo bulat 1080, latar Zoom/Discord 1920x1080,
             template post IG 1080x1350 (pengumuman, quest/tenggat, agenda),
             template story 1080x1920, ig-highlight/ (cover sorotan 6 modul)
icons/       21 ikon 16x16 (16, 32, 128 px + SVG). Urutan sheet: icons-sheet-order.txt
favicon/     favicon.ico, favicon 16-64 px, apple-touch-icon-180.png
cursor/      kursor panah dan kursor petir (32 px)
ui/          tombol (normal/ditekan), kotak dialog RPG (+ 9-slice), bar progres,
             lencana prioritas ⚡1-3, kotak centang, garis pemisah. Bisa dipakai di Canva/PPT.
patterns/    pola latar yang bisa diulang (bintang malam, sirkuit, siang)
particles/   percikan petir untuk animasi
scene/       hiasan adegan website (SVG pixel): awan, burung 2 frame, tile tanah siang/malam
guide/       panduan merek (PNG dan PDF)
fonts/       info font dan tautannya

CATATAN PEMAKAIAN
- Perbesar gambar pixel hanya dengan kelipatan bulat (2x, 4x, 8x). Di CSS pakai:
  image-rendering: pixelated;
- Latar gelap: versi Malam. Latar terang: versi Siang. Jangan glow di latar terang.
- Template IG: kotak dialog dibiarkan kosong, isi teksnya di Canva.
- 9-slice dialog: sudut 8x8 pixel, bagian tengah tepi boleh diulang/diregangkan.
