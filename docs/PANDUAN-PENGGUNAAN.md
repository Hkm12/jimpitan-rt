# Panduan Penggunaan Jimpitan RT

Panduan praktis untuk **pengurus RT (Super Admin/bendahara)** dan **petugas**. Isinya mencakup cara menjalankan, mengisi data, melakukan penarikan mingguan, setoran, kas, denda, uji coba aplikasi, dan mengatasi kendala.

> Dokumen teknis untuk pengembang ada di `docs/00`–`05` dan README tiap folder.
> Semua aturan resmi (kode K-xx/A-xx) tercatat di [`docs/00-keputusan-dan-asumsi.md`](00-keputusan-dan-asumsi.md).

## Daftar isi

1. [Gambaran singkat](#1-gambaran-singkat)
2. [Menjalankan di laptop (pertama kali)](#2-menjalankan-di-laptop-pertama-kali)
3. [Memperbarui ke versi terbaru](#3-memperbarui-ke-versi-terbaru)
4. [Akun & login](#4-akun--login)
5. [Menyiapkan data](#5-menyiapkan-data)
6. [Penarikan mingguan di HP petugas](#6-penarikan-mingguan-di-hp-petugas)
7. [Kapan petugas bisa melakukan penarikan](#7-kapan-petugas-bisa-melakukan-penarikan)
8. [Pantau & setoran ke bendahara](#8-pantau--setoran-ke-bendahara)
9. [Buku kas](#9-buku-kas)
10. [Denda petugas tidak hadir](#10-denda-petugas-tidak-hadir)
11. [Laporan & cetak](#11-laporan--cetak)
12. [Uji coba aplikasi di HP](#12-uji-coba-aplikasi-di-hp)
13. [Server & hosting](#13-server--hosting)
14. [Mengubah tampilan atau kode](#14-mengubah-tampilan-atau-kode)
15. [iPhone (iOS)](#15-iphone-ios)
16. [Mengatasi kendala](#16-mengatasi-kendala)
17. [Yang belum diuji](#17-yang-belum-diuji)

---

## 1. Gambaran singkat

| Bagian | Dipakai oleh | Fungsi |
|--------|--------------|--------|
| **Web Admin** (browser) | Super Admin / bendahara | Mengelola rumah, petugas, jadwal, QR, verifikasi & setoran, kas, denda, laporan |
| **Aplikasi Android** | Petugas | Absen, scan QR rumah, mencatat jimpitan (bisa tanpa internet), melihat regu & rekap |
| **Server** (backend + database) | — | Menyimpan semua data. Web Admin dan HP membaca/menulis **database yang sama** |

**Alur satu minggu:**

```
Admin membuat jadwal (tanggal + zona/regu)
   → Petugas absen masuk → scan QR rumah → catat nominal → (otomatis terkirim ke server)
   → Petugas absen pulang → serahkan tugas
   → Bendahara memantau per regu → menghitung uang regu → "Setor regu ini"
   → Kas masuk tercatat → laporan
Petugas yang tidak hadir → denda otomatis (H+2) → dibayar ke Kas Denda / dibebaskan
```

---

## 2. Menjalankan di laptop (pertama kali)

Cocok untuk mencoba-coba sebelum dipasang di server (STB/VPS).

**Program yang dibutuhkan:**

| Program | Versi | Catatan |
|---------|-------|---------|
| PHP | ≥ 8.3 | Laragon bisa dipakai. Aktifkan ekstensi `pdo_pgsql` & `pgsql` |
| Composer | 2.x | Sudah ada di Laragon |
| **PostgreSQL** | 16 | **Wajib PostgreSQL**, bukan MySQL bawaan Laragon. Pasang dari postgresql.org (sekalian pgAdmin) |
| Node.js | ≥ 22 | Untuk Web Admin |
| Git | — | Untuk mengambil kode |

> **Mengapa harus PostgreSQL?** Banyak pengaman data hanya tersedia di PostgreSQL, misalnya: kas terverifikasi tidak bisa dihapus, satu rumah hanya satu catatan per minggu, dan audit log tidak bisa diubah. Dengan MySQL, migrasi database akan gagal.

**Langkah:**

1. **Ambil kode:**
   ```bash
   cd C:\laragon\www
   git clone https://github.com/Hkm12/jimpitan-rt.git
   ```
2. **Buat database.** Di pgAdmin → *Query Tool*, jalankan:
   ```sql
   CREATE ROLE jimpitan LOGIN PASSWORD 'jimpitan_dev';
   CREATE DATABASE jimpitan OWNER jimpitan;
   ```
3. **Siapkan backend:**
   ```bash
   cd C:\laragon\www\jimpitan-rt\apps\backend
   copy .env.example .env
   ```
   Buka `.env`, lalu isi `DB_PASSWORD=jimpitan_dev` dan `JIMPITAN_ADMIN_PASSWORD=` (password admin awal). Setelah itu:
   ```bash
   composer setup
   php artisan db:seed --class=DataContohSeeder
   php artisan serve
   ```
   Perintah `DataContohSeeder` opsional: ia mengisi 3 zona, 24 rumah + QR, petugas `petugas1`/`petugas2` (password `petugas123`), dan jadwal hari ini.
4. **Jalankan Web Admin** di terminal kedua:
   ```bash
   cd C:\laragon\www\jimpitan-rt\apps\web-admin
   npm ci
   npm run dev
   ```
5. Buka **http://localhost:5173**. Gunakan `localhost`, bukan `127.0.0.1`. Login dengan `admin` + password dari langkah 3, lalu Anda akan diminta mengganti password.

Untuk mematikan, tekan `Ctrl + C` di kedua terminal. Untuk menyalakan lagi, cukup jalankan `php artisan serve` dan `npm run dev`.

---

## 3. Memperbarui ke versi terbaru

**Tidak perlu mulai dari awal. Data yang sudah diisi tetap aman.**

1. Matikan `php artisan serve` dan `npm run dev` (`Ctrl + C`).
2. Ambil kode terbaru:
   ```bash
   cd C:\laragon\www\jimpitan-rt
   git pull
   ```
3. Perbarui backend & database:
   ```bash
   cd apps\backend
   composer install
   php artisan migrate
   php artisan optimize:clear
   php artisan serve
   ```
4. Perbarui Web Admin di terminal kedua:
   ```bash
   cd C:\laragon\www\jimpitan-rt\apps\web-admin
   npm ci
   npm run dev
   ```
5. Di browser, tekan **Ctrl + F5**.

> ⚠️ **Jangan jalankan `php artisan migrate:fresh`.** Perintah itu **menghapus semua data**.
> Jika `git pull` menolak karena *"Your local changes would be overwritten"*, jalankan `git stash`, lalu `git pull`, lalu `git stash pop`.

---

## 4. Akun & login

| Akun | Dibuat di | Login di |
|------|-----------|----------|
| Super Admin | Pertama kali lewat `.env` (`JIMPITAN_ADMIN_PASSWORD`), berikutnya di menu **Super Admin** | **Web Admin saja** |
| Petugas | Menu **Petugas → Tambah petugas** | **Aplikasi Android saja** |

**Membuat akun petugas** (menu **Petugas**):

- **Nama**, mis. *Budi Santoso*.
- **Username**: minimal 3 karakter; huruf kecil, angka, titik, `_`, atau `-` (contoh `budi`).
- **Password awal**: minimal **8 karakter** dan berisi **huruf dan angka** (contoh `ronda2026`).
- Kode petugas boleh dikosongkan; sistem mengisi otomatis P001, P002, dst.

**Aturan login:**

- Saat pertama kali login, petugas **wajib mengganti password**.
- Satu akun petugas hanya **aktif di satu HP**. Jika login di HP lain, aplikasi meminta konfirmasi lalu HP lama keluar otomatis.
- Satu HP boleh dipakai bergantian oleh beberapa petugas, **asal data petugas sebelumnya sudah terkirim semua**.
- Setiap petugas memakai **akun sendiri**, walaupun bertugas dalam satu regu. Dengan begitu tercatat rumah mana ditarik oleh siapa, dan kehadiran serta tanggung jawab uang jelas per orang.

**Masalah akun** (menu **Petugas**):

| Kejadian | Tindakan |
|----------|----------|
| Lupa password | **Reset password** → beri password sementara (petugas wajib menggantinya lagi) |
| HP hilang / ganti HP | **Lihat perangkat → Cabut** |
| Berhenti bertugas | **Nonaktifkan** (data lama tetap tersimpan) |

---

## 5. Menyiapkan data

Lakukan berurutan di Web Admin.

1. **Pengaturan**: isi nama RT, alamat, nominal jimpitan default, dan nominal denda.
2. **Rumah & Zona**:
   - Buat zona, mis. **Blok A, Blok B, Blok C**. **Zona = regu.**
   - Tambah rumah satu per satu, atau **Impor CSV** (ada templat untuk diunduh; pratinjau dulu sebelum disimpan).
   - Setiap rumah punya **nominal default sendiri**.
3. **QR Rumah**: klik **Buat QR massal** → **Cetak label** (A4, 3 kolom) → tempel di setiap rumah → **Tandai sudah dicetak**.
   - Jika stiker rusak atau disalin orang, gunakan **Ganti QR**; QR lama langsung tidak berlaku.
4. **Jimpitan Mingguan**: periode **dibuat otomatis** setiap minggu (Senin–Minggu). Bisa juga dibuat manual dengan **Buat periode**.
5. **Jadwal Petugas**:
   - Buat jadwal untuk setiap petugas: **tanggal penarikan** (mis. Sabtu) dan **zona/regu**.
   - Satu jadwal per petugas per minggu sudah cukup. Hari lain dibiarkan kosong.
   - **Salin dari periode lain** menyalin pola jadwal ke minggu berikutnya.
   - Petugas yang **izin** cukup **dibatalkan** jadwalnya sebelum hari tugas, agar tidak didenda.

> **Regu** = petugas dengan **tanggal dan zona yang sama**. Contoh: Sabtu + Blok A = Regu Blok A.
> Jadwal tanpa zona digabung menjadi regu "Tanpa zona".

---

## 6. Penarikan mingguan di HP petugas

1. **Login** (lihat bagian 4).
2. Di **Beranda**, lihat jadwal hari ini, lalu tekan **Absen masuk**.
   - Jam yang tercatat adalah **jam server**, bukan jam HP.
   - Jika tidak ada sinyal, absen tetap tersimpan dan ditandai **perlu tinjauan** untuk dikonfirmasi Admin.
3. **Scan QR** rumah → isi **nominal diterima** → pilih **status**:

   | Status | Kapan |
   |--------|-------|
   | Terkumpul | Uang ≥ tagihan |
   | Sebagian | Uang > 0 tetapi < tagihan (**catatan wajib**) |
   | Belum bayar | Penghuni ada, tidak membayar |
   | Tidak ada penghuni | Rumah kosong |

   - QR rusak? Gunakan **input manual** dari daftar rumah (**catatan wajib**).
   - Jika rumah sudah ditarik petugas lain, muncul peringatan **"Ditarik oleh …"**.
4. Data **tersimpan di HP dulu**, lalu **otomatis terkirim** ±1,5 detik setelah disimpan (bila ada sinyal). Tanpa sinyal, data aman di HP dan terkirim saat internet kembali.
5. **Regu Saya** menampilkan total uang regu, anggota, serta rumah sudah/belum ditarik beserta penariknya. Layar ini diperbarui otomatis tiap ±15 detik.
6. Selesai berkeliling: **Absen pulang** → **Rekap tugas** → **Serahkan tugas**.
   - Layar ringkasan menampilkan **total uang sendiri (angka besar)** dan **total regu**; tunjukkan layar ini ke bendahara.
   - Isian uang diserahkan terisi otomatis. Jika diubah dan berbeda dari total, catatan wajib diisi.
7. **Rekap Saya** berisi kehadiran (hadir/tidak hadir/%), riwayat jadwal, dan **tunggakan denda**.

> ⚠️ **Jangan hapus aplikasi atau "hapus data aplikasi" sebelum semua data terkirim.** Pastikan penanda "belum terkirim" di Beranda sudah **0**.

---

## 7. Kapan petugas bisa melakukan penarikan

Penarikan hanya bisa dilakukan **jika diberi jadwal dari Web Admin**. Aturan ini diperiksa di server.

| Kondisi | Absen & mencatat |
|---------|------------------|
| Tidak punya jadwal | ❌ (masih bisa login & melihat rekap) |
| Punya jadwal, belum absen masuk | ❌ harus absen masuk dulu |
| Absen pada **tanggal jadwal atau keesokan harinya** | ✅ (keesokan hari untuk ronda yang lewat tengah malam) |
| Absen di luar tanggal itu | ❌ ditolak |
| Sudah absen masuk | ✅ sampai tugas **diserahkan** atau periode ditutup |
| Tugas sudah diserahkan | ❌ terkunci (kecuali Admin **menolak** → bisa diperbaiki & diserahkan ulang) |
| Jadwal dibatalkan | ❌ |

> Catatan: setelah absen masuk, pencatatan **tidak dibatasi jam** selama tugas belum diserahkan dan periode belum ditutup. Jika ingin dibatasi, aturan ini bisa diubah.

---

## 8. Pantau & setoran ke bendahara

**Pantau Penarikan** (menu Operasional) menampilkan setiap regu pada tanggal penarikan:

- total uang regu & total semua regu;
- anggota beserta totalnya, status absen/serah;
- rumah sudah/belum ditarik, penarik, nominal, dan tanda konflik;
- diperbarui otomatis tiap ±10 detik.

Status regu berjalan **Berlangsung** → **Siap disetor** (semua anggota sudah menyerahkan) → **Sudah disetor**.

**Setor regu ini** (cara utama, satu total per regu):

1. Bendahara menghitung uang fisik dari regu.
2. Di kartu regu, klik **Setor regu ini**. Anggota yang sudah menyerahkan otomatis tercentang.
3. Isi **uang dihitung bendahara**. Selisih langsung tampil, dan **catatan wajib** bila berbeda.
4. Simpan. Sistem membuat **satu kas masuk** (nomor KM-…) dan semua tugas anggota menjadi terverifikasi.
5. Anggota yang terlambat bisa disetor menyusul.

**Verifikasi per petugas** (menu **Verifikasi Tugas**): untuk **menolak** satu petugas (alasan wajib; petugas memperbaiki lalu menyerahkan ulang).

> Petugas yang sudah disetujui lewat verifikasi per petugas **tidak ikut** setoran regu. Untuk penarikan rutin, gunakan **Setor regu ini**.

**Konflik** (dua petugas mencatat rumah yang sama): selesaikan di **Jimpitan Mingguan → detail periode** dengan memilih catatan yang benar. Setoran dan penutupan periode menunggu konflik selesai.

---

## 9. Buku kas

Menu **Buku Kas** punya dua buku terpisah:

| Buku | Isi | Nomor |
|------|-----|-------|
| **Kas RT** | Jimpitan (dari setoran) dan kas umum RT | KM-… masuk / KK-… keluar |
| **Kas Denda** | Pembayaran denda petugas dan penggunaannya | DM-… masuk / DK-… keluar |

- **Transaksi manual** (mis. sumbangan, belanja perlengkapan) dibuat sebagai **draft**, lalu **diverifikasi**. Draft boleh diubah, dibatalkan, atau dihapus. Bukti nota (JPG/PNG/PDF ≤ 5 MB) boleh dilampirkan.
- Transaksi **terverifikasi tidak bisa dihapus atau diubah**. Jika salah, gunakan **Balik transaksi** (alasan wajib); sistem membuat transaksi pembalik di buku yang sama.
- Saldo selalu dihitung dari transaksi terverifikasi.

---

## 10. Denda petugas tidak hadir

| Aturan | Keterangan |
|--------|------------|
| Kapan didenda | Punya jadwal tetapi **tidak absen masuk sama sekali** (absen offline tetap dihitung hadir) |
| Kapan muncul | Otomatis pukul 00:15 WIB, **2 hari setelah jadwal** (H+2). Contoh: jadwal Sabtu → denda muncul Senin |
| Nominal | **Rp10.000**, bisa diubah di **Pengaturan** (0 = nonaktif) |
| Tidak berlaku mundur | Hanya jadwal mulai tanggal di **Pengaturan → Denda berlaku mulai** |
| Izin | Batalkan jadwal **sebelum** hari tugas. Jika denda sudah muncul, Admin bisa **Bebaskan** dengan alasan |
| Bayar | **Tandai lunas** → tercatat di **Kas Denda** (DM-…), terpisah dari Kas RT |

Menu **Denda Petugas** berisi ringkasan tunggakan, daftar denda, **Tandai lunas**, **Bebaskan**, dan **Proses denda sekarang**.
Di laptop, scheduler biasanya tidak berjalan. Gunakan tombol **Proses denda sekarang**, atau jalankan `php artisan schedule:work` di terminal tambahan.

Petugas dapat melihat tunggakan dendanya di HP lewat **Rekap Saya**; muncul juga peringatan di Beranda.

---

## 11. Laporan & cetak

Menu **Laporan**:

- **Rekap jimpitan per periode**: per rumah, termasuk yang tidak didatangi.
- **Tunggakan**: kekurangan bayar per rumah.
- **Kinerja petugas**: kehadiran, rumah dicatat, total, selisih, denda.
- **Buku kas**: pilih Kas RT atau Kas Denda; menampilkan saldo awal, transaksi, dan saldo akhir.

Setiap laporan punya tombol **Cetak** (pilih *Simpan sebagai PDF* bila ingin berkas) dan **Unduh CSV** (langsung rapi di Excel).
Di **Pantau Penarikan** ada **Cetak ringkasan regu** untuk pegangan bendahara (lengkap dengan kolom paraf & tanda tangan).

---

## 12. Uji coba aplikasi di HP

APK dibuat otomatis oleh GitHub. Agar bisa login, APK harus diarahkan ke server yang **bisa dijangkau HP dan memakai HTTPS**. Saat uji coba di laptop, gunakan Cloudflare *quick tunnel*.

1. **Siapkan data di Web Admin** (bagian 5): periode minggu ini, zona, rumah + QR, 2 petugas, dan **jadwal hari ini dengan zona**.
2. **Buka jalur ke laptop.** Unduh `cloudflared` untuk Windows (gratis, tanpa akun), lalu dengan `php artisan serve` tetap berjalan:
   ```bash
   cloudflared tunnel --url http://localhost:8000
   ```
   Catat alamat `https://….trycloudflare.com`. Uji dari browser HP: `https://….trycloudflare.com/api/v1/health` harus menampilkan `"status":"sehat"`.
3. **Buat APK.** Di GitHub: **Actions → CI → Run workflow**, isi alamat server dengan `https://….trycloudflare.com/api/v1`, lalu jalankan. Tunggu ±7 menit dan unduh artefak **`apk-petugas`**.
4. **Pasang.** Di HP, **hapus aplikasi lama** dulu, lalu pasang APK baru (izinkan "sumber tidak dikenal").
5. **Skenario uji:**

| No | Langkah | Hasil yang diharapkan |
|----|---------|----------------------|
| 1 | Login petugas A | Diminta ganti password → Beranda |
| 2 | Absen masuk | Muncul di Web Admin → Absensi |
| 3 | Scan QR & catat | Muncul di Pantau Penarikan ±10 detik |
| 4 | Status Sebagian | Catatan wajib |
| 5 | HP kedua login petugas B (regu sama), catat rumah lain | Regu Saya di kedua HP menampilkan total & penarik |
| 6 | B scan rumah yang sudah dicatat A | Peringatan "Ditarik oleh A" |
| 7 | Matikan internet HP → catat → nyalakan | Data terkirim otomatis |
| 8 | Absen pulang → Serahkan | Uang terisi otomatis |
| 9 | Web Admin → Setor regu ini | Kas KM-… terbentuk, regu "Sudah disetor" |
| 10 | HP → Rekap Saya | Kehadiran & denda sesuai |

> Alamat `trycloudflare.com` **berganti setiap kali `cloudflared` dijalankan ulang**, sehingga APK perlu dibuat ulang. Untuk pemakaian tetap, gunakan server dengan domain tetap (bagian 13), lalu isi variabel **`API_BASE_URL`** di GitHub (Settings → Secrets and variables → Actions → Variables) sekali saja.

---

## 13. Server & hosting

- **Aplikasi Android tidak perlu hosting.** APK dipasang langsung di HP, tanpa Play Store.
- **Server** (backend + database) harus bisa dijangkau dari internet:

| Pilihan | Biaya kira-kira | Catatan |
|---------|-----------------|---------|
| **STB di rumah** (rencana utama) | Listrik, internet, domain murah (mis. `.my.id`); Cloudflare Tunnel gratis | Panduan lengkap: [`infra/README.md`](../infra/README.md). Disarankan UPS & SSD USB |
| **VPS** | ± puluhan ribu–Rp100 ribu/bulan | Bila internet/listrik rumah sering mati; skrip yang sama bisa dipakai |
| Shared hosting/cPanel | Murah | **Kurang cocok**: umumnya hanya MySQL, tanpa scheduler/SSH |

Backup harian otomatis dan terenkripsi sudah disiapkan (lihat `infra/README.md` §6). **Simpan kunci backup dan `APP_KEY` di luar server.**

---

## 14. Mengubah tampilan atau kode

**Isi data** (nama RT, nominal, rumah, petugas, kategori kas, nominal denda) cukup diubah lewat menu Web Admin, tanpa menyentuh kode.

**Web Admin** (`apps/web-admin/src/`):

- Halaman per fitur ada di `src/features/<fitur>/pages/`; menu ada di `src/app/layout/AppLayout.tsx`.
- Selama `npm run dev` berjalan, perubahan langsung terlihat. Setelah selesai: `git add`, `git commit`, `git push`, lalu deploy (`infra/README.md` §5).

**Aplikasi Android** (`apps/mobile/lib/`, Flutter/Dart):

| Ingin mengubah | Lokasi |
|----------------|--------|
| Login | `lib/features/auth/` |
| Beranda | `lib/features/dashboard/` |
| Absensi | `lib/features/absensi/` |
| Scan QR | `lib/features/scan_qr/` |
| Form pencatatan | `lib/features/pencatatan/` |
| Daftar rumah / riwayat | `lib/features/rumah/`, `lib/features/riwayat/` |
| Rekap & serahkan | `lib/features/rekap_tugas/` |
| Regu Saya / Rekap Saya | `lib/features/regu/`, `lib/features/rekap_saya/` |
| Warna & tema | `lib/core/ui/` |

- **Cara termudah:** edit, lalu push ke GitHub. CI memeriksa kode dan membuat APK baru.
- **Cara cepat dengan HP lewat kabel:** butuh Flutter + Android Studio, lalu jalankan `flutter run --dart-define=API_BASE_URL=http://IP-LAPTOP:8000/api/v1`.

Yang wajib diperhatikan:

- Naikkan `version:` di `pubspec.yaml` setiap membuat APK baru.
- **Jangan ubah `lib/core/sync/` dan `lib/core/database/` tanpa paham betul.** Bagian ini menjamin data offline tidak hilang atau dobel. Jika struktur tabel diubah, naikkan `schemaVersion`, tambahkan migrasi, dan jalankan `dart run build_runner build`.
- Perubahan aturan atau data biasanya juga butuh perubahan backend.
- Jangan pernah commit keystore (`*.jks`, `key.properties`).

---

## 15. iPhone (iOS)

- **Web Admin** sudah bisa dibuka di Safari iPhone/iPad.
- **Aplikasi petugas** saat ini hanya untuk Android. Kodenya (Flutter) bisa dipakai untuk iOS, tetapi butuh **akun Apple Developer (± US$99/tahun)** dan Mac/CI macOS. Distribusinya lewat TestFlight (build kedaluwarsa tiap 90 hari) atau App Store.
- Saran: fokus Android dulu; pertimbangkan iOS bila banyak petugas memakai iPhone.

---

## 16. Mengatasi kendala

| Gejala | Kemungkinan penyebab & solusi |
|--------|-------------------------------|
| Login Web Admin berputar / galat 419 | Buka `localhost:5173`, bukan `127.0.0.1`. Di server: samakan `APP_URL` & `SANCTUM_STATEFUL_DOMAINS` dengan domain |
| Halaman kosong / galat jaringan | Backend mati → jalankan `php artisan serve` (server: `systemctl restart php8.3-fpm nginx`) |
| `could not find driver` | Ekstensi `pdo_pgsql` belum aktif → aktifkan, lalu restart Laragon |
| `Connection refused` / `password authentication failed` | PostgreSQL mati, atau password di `.env` salah |
| `Your PHP version ... does not satisfy` | PHP masih di bawah 8.3 |
| Aplikasi: login "tidak terhubung" | APK masih mengarah ke alamat contoh, tidak memakai `/api/v1`, `cloudflared`/`php artisan serve` mati, atau alamat tunnel sudah berganti → buat APK lagi lewat *Run workflow* |
| Aplikasi: "Login gagal" | Username/password salah, atau akun dinonaktifkan |
| Tidak bisa absen / mencatat | Tidak ada jadwal **hari ini**, periode belum dibuat, atau belum absen masuk |
| Absen ditolak "jam server belum sinkron" | Server belum tersinkron NTP (biasanya STB baru menyala tanpa internet) |
| Regu Saya / Pantau kosong | Jadwal tidak diisi **zona** |
| APK gagal dipasang | Hapus aplikasi lama dulu |
| Periode tidak bisa ditutup | Masih ada tugas belum diverifikasi atau pencatatan konflik |
| Denda tidak muncul di laptop | Scheduler tidak berjalan → klik **Proses denda sekarang**; cek juga **Denda berlaku mulai** di Pengaturan |
| Galat lain | Lihat `apps/backend/storage/logs/laravel.log`, lalu kirim pesan galat + langkah yang dilakukan ke pengembang |

---

## 17. Yang belum diuji

- Aplikasi Android **belum dijalankan di HP sungguhan**: kamera, sinkron latar belakang, enkripsi database di perangkat.
- **Pemasangan di STB** belum dilakukan; skrip provisioning & deploy baru diperiksa sintaksnya.
- Dialog cetak browser (label QR & laporan) baru diuji lewat tampilan cetak, belum lewat cetak sungguhan.
- Belum ada: kunci PIN di aplikasi, ikon aplikasi khusus, keystore rilis resmi.

Catat setiap kejanggalan saat uji coba (screenshot + langkah), lalu laporkan untuk diperbaiki.
