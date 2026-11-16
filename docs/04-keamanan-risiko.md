# 04 — Keamanan dan Identifikasi Risiko

## 1. Aset yang dilindungi

| Aset | Mengapa penting |
|------|-----------------|
| Data keuangan (pencatatan, kas, saldo) | Kepercayaan warga terhadap pengurus RT |
| Data pribadi warga (nama KK, alamat, nomor HP) | Kewajiban UU PDP No. 27/2022 |
| Akun Super Admin | Akses penuh ke semua data dan kas |
| Akun dan HP petugas | Dapat membuat pencatatan atas nama petugas |
| Token QR rumah | Dasar bukti kunjungan petugas |
| Server STB dan backup | Satu-satunya lokasi data produksi |

## 2. Daftar risiko

Skala: **K** = kemungkinan, **D** = dampak (R = rendah, S = sedang, T = tinggi).

### 2.1 Risiko bisnis dan integritas data

| ID | Risiko | K | D | Mitigasi |
|----|--------|---|---|----------|
| R-01 | Petugas mencatat rumah tanpa benar-benar datang (input manual palsu) | S | S | QR wajib secara default; input manual wajib alasan (A-23) dan ditandai di laporan; Admin melihat rasio QR vs manual per petugas; lokasi GPS opsional (T-02) |
| R-02 | QR difoto/disalin, lalu dipindai dari tempat lain | S | R | QR **bukan** bukti pembayaran (A-52); QR dapat dicabut dan diganti (A-51); lokasi GPS opsional; pola mencurigakan terlihat di laporan (banyak rumah dalam waktu sangat singkat) |
| R-03 | Uang yang diserahkan petugas berbeda dari yang tercatat | S | S | Verifikasi wajib (K-14); Admin mengisi uang yang benar-benar diterima; selisih tercatat dan wajib dijelaskan (A-32); laporan selisih per petugas |
| R-04 | Pencatatan ganda karena dua petugas offline mencatat rumah yang sama | S | R | Partial unique index + status `konflik` untuk diputuskan Admin (A-24) |
| R-05 | Data terkirim dua kali karena sinyal putus saat sinkronisasi | T | S | UUID dari perangkat + push idempoten (lihat arsitektur §3) |
| R-06 | Transaksi kas dihapus atau diubah untuk menutupi selisih | R | T | Larangan hapus/ubah ditegakkan **di database** (trigger), koreksi hanya via pembalik (K-20, A-30), audit log append-only |
| R-07 | Verifikasi ganda sehingga kas masuk tercatat dua kali | R | S | `UNIQUE (tugas_id)` di kas, `SELECT ... FOR UPDATE` saat verifikasi, maks satu verifikasi `disetujui` |
| R-08 | Admin memverifikasi transaksinya sendiri (tidak ada pemisahan tugas) | S | S | Diterima untuk tahap 1 (A-34); semua tercatat di audit log; opsi *maker-checker* disiapkan untuk tahap berikutnya |
| R-09 | Perubahan nominal default diam-diam memengaruhi laporan lama | R | S | Snapshot `nominal_tagihan` (A-20) + `riwayat_nominal_rumah` |

### 2.2 Risiko absensi dan waktu

| ID | Risiko | K | D | Mitigasi |
|----|--------|---|---|----------|
| R-10 | Petugas mengubah jam HP agar terlihat tepat waktu | S | S | Waktu resmi selalu dari server (K-30); waktu HP hanya disimpan sebagai pembanding |
| R-11 | Absensi offline disalahgunakan (klaim absen padahal tidak hadir) | S | S | Absensi offline diberi tanda `perlu_tinjauan` dan wajib dikonfirmasi Admin (A-41) |
| R-12 | GPS palsu (*mock location*) | S | R | GPS hanya pendukung dan tidak memblokir (A-42); aplikasi membaca flag *mock location* Android dan menandainya |
| R-13 | **Jam STB salah setelah listrik padam** (STB tanpa baterai RTC), sehingga semua waktu server salah | **T** | **T** | Chrony/NTP wajib (A-74); aplikasi memeriksa status sinkron NTP saat start dan menolak absensi jika jam belum tersinkron; health check menampilkan status NTP; alert jika selisih jam > 1 menit |

### 2.3 Risiko akun dan aplikasi

| ID | Risiko | K | D | Mitigasi |
|----|--------|---|---|----------|
| R-20 | Password lemah atau ditebak (*brute force*) | S | T | Rate limiting login (5 percobaan/menit per username+IP, lalu jeda bertahap); password minimal 8 karakter dan ditolak jika umum; hash bcrypt/argon2id; log login gagal di audit |
| R-21 | HP petugas hilang atau dicuri | S | S | Token dapat dicabut per perangkat (A-61); SQLite terenkripsi (A-64); PIN/biometrik aplikasi opsional; token berlaku 30 hari |
| R-22 | Akun petugas dipakai untuk login ke Web Admin, atau sebaliknya | R | T | Pemeriksaan peran di **server** pada endpoint login dan setiap rute (K-04, K-05); prefix rute terpisah `/admin` dan `/mobile` dengan middleware berbeda |
| R-23 | Petugas mengakses data petugas lain (IDOR) | S | S | Policy per model; query selalu difilter `petugas_id` milik token; uji otomatis otorisasi |
| R-24 | XSS di Web Admin melalui catatan/keterangan | R | T | React melakukan escape secara default; larangan `dangerouslySetInnerHTML`; header CSP; validasi input |
| R-25 | CSRF pada Web Admin | R | S | Sanctum SPA dengan token CSRF; cookie `SameSite=Lax`, `Secure`, `HttpOnly` |
| R-26 | SQL injection | R | T | Eloquent/Query Builder dengan parameter binding; larangan raw query dengan input pengguna |
| R-27 | Unggahan berbahaya (lampiran kas) | R | S | Hanya izinkan JPG/PNG/PDF, batas ukuran 5 MB, rename acak, simpan di luar web root, sajikan melalui controller yang memeriksa akses |
| R-28 | APK dimodifikasi atau disebar ke orang lain | R | S | APK ditandatangani; server tetap menjadi penentu semua aturan; akun wajib dibuat Admin |
| R-29 | Super Admin terakhir menonaktifkan dirinya sehingga terkunci | R | T | Validasi minimal satu Super Admin aktif; prosedur pemulihan via perintah `artisan` di server |

### 2.4 Risiko infrastruktur (STB Home Server)

| ID | Risiko | K | D | Mitigasi |
|----|--------|---|---|----------|
| R-30 | Kartu SD/eMMC aus atau rusak sehingga data hilang | **T** | **T** | Data PostgreSQL dan lampiran di SSD/HDD USB (A-72); kurangi log tulis ke eMMC (log2ram/journald volatile) |
| R-31 | Listrik padam sehingga database korup atau server mati | T | S | UPS mini; PostgreSQL dengan `fsync=on` dan `full_page_writes=on` (jangan dimatikan demi performa); filesystem ext4 berjurnal; layanan otomatis jalan saat boot |
| R-32 | Tidak ada backup atau backup tidak bisa dipulihkan | S | T | Backup harian terenkripsi ke luar STB (A-73); **uji restore berkala** (bulanan); skrip restore terdokumentasi |
| R-33 | Server terbuka ke internet dan diserang | S | T | Cloudflare Tunnel tanpa membuka port router (A-71); SSH hanya via jaringan lokal/Tailscale dan dengan key, bukan password; firewall `ufw` default deny; PostgreSQL hanya mendengarkan `localhost` |
| R-34 | IP rumah berubah (dinamis) | T | S | Cloudflare Tunnel tidak bergantung pada IP publik |
| R-35 | Internet rumah mati sehingga Android tidak bisa sinkron | S | R | Offline-first (K-45); data aman di HP sampai server kembali |
| R-36 | RAM/CPU STB tidak cukup | S | S | Tanpa Redis/Docker berat; PHP-FPM `pm=ondemand`; pengaturan PostgreSQL untuk RAM kecil; monitoring disk dan RAM (T-05) |
| R-37 | Disk penuh (log, backup lokal) | S | S | logrotate; retensi backup lokal terbatas; alert ketika disk > 80% |
| R-38 | Paket OS/PHP tidak di-update | S | S | `unattended-upgrades` untuk patch keamanan; jadwal update manual bulanan |
| R-39 | Kebocoran secret (`.env`, kunci backup) | R | T | `.env` tidak masuk git (`.gitignore`); permission file 600; kunci enkripsi backup disimpan terpisah (pengelola password) |

### 2.5 Risiko proyek

| ID | Risiko | Mitigasi |
|----|--------|----------|
| R-40 | Petugas kurang terbiasa dengan aplikasi | UI sederhana (NF-06), panduan bergambar, uji coba dengan 1–2 petugas sebelum rilis |
| R-41 | Kebutuhan berubah di tengah jalan | Keputusan tercatat di `00-keputusan-dan-asumsi.md`; perubahan dibahas sebelum coding |
| R-42 | Hanya satu orang yang memahami server | Dokumentasi `infra/README.md` lengkap, termasuk prosedur restore |

## 3. Kebutuhan keamanan (wajib diterapkan saat coding)

### 3.1 Autentikasi dan sesi
- [ ] Password di-hash dengan bcrypt (cost ≥ 12) atau argon2id.
- [ ] Rate limit login dan endpoint sensitif (`throttle` Laravel).
- [ ] Login Web Admin hanya untuk `super_admin`, login Android hanya untuk `petugas`. Pemeriksaan dilakukan di server.
- [ ] Akun nonaktif langsung tidak bisa mengakses API (cek di middleware dan cabut token).
- [ ] Ganti password wajib saat login pertama (A-60); semua token lain dicabut setelah ganti/reset password.
- [ ] Sesi Web Admin kedaluwarsa setelah tidak aktif (default 60 menit, dapat diatur).
- [ ] Token Android memiliki masa berlaku (30 hari) dan terikat ke `perangkat`.

### 3.2 Otorisasi
- [ ] Middleware peran pada grup rute `/api/v1/admin/*` dan `/api/v1/mobile/*`.
- [ ] Policy Laravel untuk setiap model yang diakses petugas.
- [ ] Tes otomatis: petugas A tidak dapat membaca/mengubah tugas petugas B; petugas tidak dapat memanggil endpoint admin.

### 3.3 Integritas data
- [ ] Semua use-case keuangan dijalankan dalam transaksi database + lock baris.
- [ ] Constraint dan trigger dari draf skema diterapkan di migration.
- [ ] Audit log untuk: login (berhasil/gagal), CRUD master, perubahan nominal, QR dibuat/dicabut, pencatatan dibatalkan/konflik diselesaikan, verifikasi, semua aksi kas, perubahan pengaturan, pencabutan perangkat, dan konfirmasi absensi.

### 3.4 Transport dan header
- [ ] HTTPS wajib (Cloudflare) dengan HSTS.
- [ ] Header: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`.
- [ ] `APP_DEBUG=false` di produksi; pesan error tidak membocorkan detail teknis.

### 3.5 Data pribadi (UU PDP)
- [ ] Minimisasi data (A-07): tanpa NIK/KK.
- [ ] Data warga hanya terlihat oleh Super Admin dan petugas yang login.
- [ ] Aplikasi Android menyimpan data seperlunya dan terenkripsi; data dihapus saat logout setelah semua data tersinkron.
- [ ] Persetujuan petugas untuk lokasi GPS jika fitur ini diaktifkan (T-02).
- [ ] Backup terenkripsi.

### 3.6 QR
- [ ] Token dari CSPRNG (`random_bytes(32)`), base64url (A-50).
- [ ] Validasi format `JRT1:` sebelum lookup; QR tidak dikenal atau dicabut ditolak dengan pesan jelas.
- [ ] Tidak ada data pribadi di dalam QR (hanya token).

### 3.7 Android
- [ ] Token di `flutter_secure_storage` (Android Keystore).
- [ ] SQLite terenkripsi (SQLCipher), kunci disimpan di Keystore.
- [ ] `android:allowBackup="false"`; tidak ada log data sensitif di build rilis.
- [ ] Hanya HTTPS di build produksi (`usesCleartextTraffic=false`).
- [ ] Penanganan 401/403: kunci aplikasi tanpa menghapus outbox yang belum terkirim.

### 3.8 Server
- [ ] Firewall default deny; tanpa port masuk dari internet (Cloudflare Tunnel).
- [ ] SSH key-only; login root dimatikan.
- [ ] PostgreSQL hanya `localhost`; user database aplikasi bukan superuser.
- [ ] NTP aktif dan dipantau (R-13).
- [ ] Backup harian terenkripsi + uji restore bulanan.
