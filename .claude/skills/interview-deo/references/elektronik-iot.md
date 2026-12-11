# Modul Elektronik, Mikrokontroler & IoT

Tanda: tanpa tanda = Default & Mendalam · `(M)` = Mendalam saja · `→ jika …` = bersyarat.

---

## E1 — Tujuan & Konsep Sistem (Lapisan 1–2)
- E1.1 Sistem ini mengukur, mengendalikan, atau menampilkan apa? Jelaskan dalam satu kalimat.
- E1.2 Jenis luaran? Opsi: simulasi saja / prototipe breadboard / prototipe solder (PCB lubang/stripboard) / PCB custom / produk siap pakai
- E1.3 Siapa yang memakai alat ini, dan di mana?
- E1.4 Alat ini bekerja otomatis, dikendalikan manual, atau keduanya?
- (M) E1.5 Sudah ada produk komersial yang serupa? Apa bedanya alatmu?
- (M) E1.6 Gambarkan skenario penggunaan dari awal sampai akhir: alat dinyalakan → … → hasil.
- (M) E1.7 Berapa lama alat harus bekerja? Opsi: demo beberapa menit / beberapa hari / berbulan-bulan terus-menerus

## E2 — Lingkungan Operasi
- E2.1 Lokasi alat? Opsi: dalam ruangan / luar ruangan / kendaraan / dekat air / tempat panas (dapur, kandang)
- (M) E2.2 Rentang suhu dan kelembapan yang dihadapi?
- (M) E2.3 Ada debu, getaran, air, hewan, atau gangguan elektromagnetik (motor, inverter)?
- (M) E2.4 Alat dipasang permanen atau dibawa-bawa?
- (M) E2.5 Siapa saja yang bisa menyentuh alat? (anak-anak, hewan, orang awam)

## E3 — Input: Sensor & Antarmuka Masukan
- E3.1 Besaran apa saja yang diukur? (suhu, arus, tegangan, daya, jarak, gerak, cahaya, gas, kelembapan, berat)
- E3.2 Sudah ada sensor yang dipilih atau dimiliki? Sebutkan modelnya.
  - → jika belum: Berapa rentang dan ketelitian yang dibutuhkan untuk setiap besaran?
- E3.3 Seberapa sering pengukuran dilakukan? Opsi: tiap detik / tiap menit / saat ada kejadian / sesuai permintaan
- (M) E3.4 Akurasi yang dibutuhkan untuk setiap sensor? Perlu kalibrasi terhadap alat ukur acuan?
- (M) E3.5 Antarmuka sensor yang dipakai: analog, digital, I2C, SPI, UART, 1-Wire?
- (M) E3.6 Ada input dari pengguna? (tombol, keypad, potensiometer, layar sentuh, RFID, aplikasi)
- (M) E3.7 Perlu filter sinyal atau penanganan noise? (debounce tombol, moving average, filter RC)
- (M) E3.8 Jarak kabel dari sensor ke mikrokontroler?

## E4 — Output: Aktuator & Tampilan
- E4.1 Apa yang dikendalikan atau dinyalakan? (LED, relay, motor DC/servo/stepper, buzzer, lampu, AC, pompa, solenoid)
- E4.2 Ada tampilan lokal? Opsi: tidak / LED indikator / LCD 16x2 / OLED / TFT / 7-segment
- (M) E4.3 Untuk setiap beban: tegangan, arus, dan jenisnya (DC/AC)?
  - → jika beban AC PLN: Pengendalian lewat relay, SSR, atau triac? Siapa yang menangani pengkabelan tegangan tinggi?
- (M) E4.4 Perlu driver? (transistor, MOSFET, L298N, ULN2003, driver motor khusus)
- (M) E4.5 Perlu umpan balik dari aktuator? (encoder, limit switch)
- (M) E4.6 Apa yang harus terjadi pada aktuator saat sistem error atau mati daya? (fail-safe)

## E5 — Otak: Mikrokontroler & Pemrosesan
- E5.1 Mikrokontroler yang dipakai atau diwajibkan? Opsi: Arduino Uno/Nano / ESP32 / ESP8266 (NodeMCU) / Raspberry Pi Pico / Raspberry Pi / STM32 / tanpa MCU (analog/digital diskrit) / terserah
- E5.2 Bahasa pemrograman? Opsi: Arduino C++ / MicroPython / C (register/HAL) / terserah
- (M) E5.3 Jumlah pin yang dibutuhkan: digital, analog (ADC), PWM? Cukup untuk MCU yang dipilih?
- (M) E5.4 Ada kebutuhan waktu nyata (timing ketat, interrupt, sampling cepat)?
- (M) E5.5 Perlu RTC (jam waktu nyata)? Atau cukup sinkron dengan NTP lewat internet?
- (M) E5.6 Perlu penyimpanan lokal? (EEPROM, SD card, flash)
- (M) E5.7 Ada logika atau algoritma khusus? (kontrol PID, state machine, penjadwalan, deteksi okupansi)

## E6 — Daya
- E6.1 Sumber daya? Opsi: USB / adaptor / baterai / PLN langsung / panel surya / gabungan
- E6.2 Tegangan kerja tiap bagian? (5V, 3.3V, 12V) Perlu regulator atau konverter (buck/boost)?
- (M) E6.3 Perkiraan konsumsi arus total, termasuk saat puncak (motor start, WiFi transmit)?
- (M) E6.4 → jika baterai: Jenis baterai, target lama hidup, perlu charging, perlu deep sleep?
- (M) E6.5 Perlu proteksi? (sekering, dioda polaritas terbalik, TVS, proteksi arus lebih)
- (M) E6.6 Apa yang terjadi saat listrik padam lalu menyala lagi? Sistem harus pulih sendiri?
- (M) E6.7 Perlu memantau level baterai atau konsumsi daya alat itu sendiri?

## E7 — Konektivitas & Komunikasi (IoT)
- E7.1 Perlu terhubung ke jaringan? Opsi: tidak (standalone) / WiFi / Bluetooth/BLE / LoRa / GSM/4G / kabel (Ethernet/RS485)
- → jika terhubung:
  - E7.2 Data dikirim ke mana? Opsi: dashboard web / aplikasi HP / Google Sheets / platform IoT (Blynk, ThingSpeak, Firebase, Node-RED) / server sendiri / bot Telegram/WA
  - E7.3 Protokol? Opsi: HTTP / MQTT / WebSocket / terserah
  - (M) E7.4 Seberapa sering data dikirim? Apa yang terjadi saat koneksi putus (buffer, kirim ulang)?
  - (M) E7.5 Perlu kontrol jarak jauh (dari HP atau web mengendalikan alat)?
  - (M) E7.6 Bagaimana alat mendapat kredensial WiFi? (hardcode / WiFiManager portal / Bluetooth provisioning)
  - (M) E7.7 Keamanan: perlu autentikasi atau enkripsi? Siapa yang boleh mengendalikan alat?
  - (M) E7.8 Perlu update firmware jarak jauh (OTA)?
  - (M) E7.9 Ada beberapa perangkat yang saling berkomunikasi? Topologinya?

## E8 — Data, Pengolahan & Tampilan Data
- E8.1 Data apa yang ditampilkan atau dicatat, dan dalam bentuk apa? (angka live, grafik, log, laporan harian)
- (M) E8.2 Perlu riwayat data? Berapa lama disimpan?
- (M) E8.3 Perlu peringatan atau notifikasi saat ambang tertentu terlampaui? Ambangnya berapa?
- (M) E8.4 Ada perhitungan turunan? (energi kWh dari daya, biaya listrik, rata-rata, estimasi vs aktual)
- (M) E8.5 Data perlu diolah lebih lanjut di Python/Excel untuk laporan?
- → jika ada dashboard web: lanjutkan dengan modul `website.md` (W3–W7 terutama).

## E9 — Desain Rangkaian & Skematik (Lapisan 4)
- E9.1 Perlu skematik formal? Opsi: tidak / sketsa sederhana / skematik rapi di software
- E9.2 Software desain atau simulasi yang dipakai atau diwajibkan? Opsi: Tinkercad / Proteus / Fritzing / KiCad / EasyEDA / LTspice / Multisim / Wokwi / terserah
- (M) E9.3 Ada perhitungan desain yang harus ditunjukkan? (resistor LED, pembagi tegangan, pull-up, daya disipasi, filter)
- (M) E9.4 Standar penulisan skematik atau penomoran komponen yang harus diikuti?
- (M) E9.5 Perlu simulasi sebelum dirakit? Bagian mana yang paling perlu disimulasikan?
- (M) E9.6 Level logika campuran (3.3V vs 5V)? Perlu level shifter?
- (M) E9.7 Perlu pertimbangan grounding, decoupling capacitor, atau tata letak untuk sinyal analog yang sensitif?

## E10 — Perakitan, PCB & Mekanik
- E10.1 Metode perakitan? Opsi: breadboard / PCB lubang/stripboard / PCB custom cetak pabrik / modul siap pakai disambung kabel
- (M) E10.2 → jika PCB custom: Ukuran maksimum, jumlah layer, SMD atau THT, dicetak di mana (lokal atau pabrik luar)?
- (M) E10.3 Perlu casing atau enclosure? Opsi: tidak / kotak plastik jadi / cetak 3D / akrilik potong laser
  - → jika ya: Ukuran maksimum, posisi lubang konektor dan tampilan, perlu ventilasi atau tahan air?
- (M) E10.4 Konektor antarbagian? (jumper, terminal block, JST, header)
- (M) E10.5 Kerapian kabel dan pelabelan penting untuk penilaian atau demo?
- (M) E10.6 Alat apa yang kamu punya untuk merakit? (solder, multimeter, osiloskop, catu daya lab, printer 3D)

## E11 — Komponen, BOM & Pengadaan
- E11.1 Komponen apa yang sudah kamu punya?
- E11.2 Anggaran komponen total?
- (M) E11.3 Beli di mana? Opsi: toko online lokal (Tokopedia/Shopee) / toko elektronik offline (misalnya di Bandung) / dipinjami lab / impor
- (M) E11.4 Berapa lama waktu tunggu pengiriman yang masih bisa diterima?
- (M) E11.5 Perlu BOM (daftar komponen) lengkap dengan harga dan link?
- (M) E11.6 Perlu cadangan komponen untuk antisipasi rusak?

## E12 — Firmware & Perangkat Lunak
- E12.1 Fitur firmware wajib? Sebutkan yang harus dilakukan kode.
- E12.2 Gaya kode? Opsi: sesederhana mungkin dan banyak komentar / modular rapi / optimal efisien
- (M) E12.3 Pustaka (library) yang wajib atau dilarang?
- (M) E12.4 Perlu mode debug atau serial monitor yang informatif?
- (M) E12.5 Struktur program? Opsi: loop sederhana / state machine / berbasis millis() non-blocking / RTOS
- (M) E12.6 Perlu konfigurasi yang bisa diubah tanpa upload ulang? (ambang, jadwal, kredensial)
- (M) E12.7 Kode disimpan di GitHub? Perlu README dan diagram alir?

## E13 — Pengujian, Kalibrasi & Validasi
- E13.1 Bagaimana membuktikan alat bekerja dengan benar? Sebutkan skenario uji.
- (M) E13.2 Alat ukur pembanding untuk kalibrasi? (multimeter, termometer acuan, meteran listrik PLN)
- (M) E13.3 Perlu data pengujian untuk laporan? (tabel, grafik error, persentase akurasi)
- (M) E13.4 Uji ketahanan: berapa lama alat dinyalakan terus-menerus saat pengujian?
- (M) E13.5 Uji kasus ekstrem: sensor dicabut, WiFi mati, tegangan turun, nilai di luar rentang?

## E14 — Keselamatan & Standar (Lapisan 5)
- E14.1 Ada bagian yang bersentuhan dengan tegangan PLN (220V AC)?
  - → jika ya: Siapa yang ahli mengerjakan bagian ini, dan apa langkah isolasi serta proteksinya? (Claude wajib memberi peringatan keselamatan dan menyarankan modul terisolasi atau didampingi asisten/laboran.)
- (M) E14.2 Ada risiko panas berlebih, api, baterai lithium, atau bagian bergerak yang berbahaya?
- (M) E14.3 Ada standar atau regulasi yang relevan? (standar kelistrikan, frekuensi radio)
- (M) E14.4 Ada data pribadi yang direkam? (kamera, lokasi, kehadiran orang)

## E15 — Dokumentasi & Demo
- E15.1 Dokumentasi apa yang dibutuhkan? Opsi: tidak ada / foto dan video demo / laporan teknis / manual pengguna / poster
- (M) E15.2 Bagaimana bentuk demonya? (langsung di kelas, video, pameran) Berapa lama?
- (M) E15.3 Perlu diagram blok sistem dan diagram alir program?
- (M) E15.4 Apa rencana cadangan kalau alat gagal saat demo? (video rekaman, data simulasi)
